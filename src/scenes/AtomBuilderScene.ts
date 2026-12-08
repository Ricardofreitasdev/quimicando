import Phaser from 'phaser';
import {
  atomBuilderLevels,
  campaignLevels,
  findElementByAtomicNumber,
  getElementBySymbol,
  locateCampaignLevel,
} from '../content/contentRepository';
import { SceneKeys, type AtomBuilderSceneData } from '../config/sceneKeys';
import { fontFamily, textureKeys, themeColors, toColorNumber } from '../config/theme';
import {
  getAtomicNumber,
  getElectricCharge,
  getMassNumber,
  type AtomComposition,
} from '../domain/atom/Atom';
import { toCalendarDay, type CalendarDay } from '../domain/daily/calendarDay';
import { listDailyCandidates, pickDailyTarget } from '../domain/daily/dailyChallenge';
import { recordDailyCompletion } from '../domain/daily/dailyStreak';
import type { ElementDefinition } from '../domain/element/ElementDefinition';
import { classifyIon, classifyIonElectronMistake } from '../domain/ion/ionCharge';
import {
  evaluateAttempt,
  getTargetComposition,
  type AttemptMistake,
} from '../domain/level/evaluateAttempt';
import {
  determineGuideStep,
  particleBuildOrder,
  type ParticleCountKey,
} from '../domain/level/guideSteps';
import type { LevelDefinition } from '../domain/level/LevelDefinition';
import {
  isLevelCompleted,
  recordElementDiscovery,
  recordLevelCompletion,
  type LevelCompletionResult,
} from '../domain/progression/PlayerProgress';
import { calculateStarRating, type StarRating } from '../domain/progression/starRating';
import { localize, translate } from '../services/i18n/i18n';
import { saveService, soundService, toggleSoundMuted } from '../services/serviceRegistry';
import { AtomView } from '../ui/AtomView';
import { createButton, type Button } from '../ui/Button';
import { createElementTile } from '../ui/ElementTile';
import { formatCharge } from '../ui/formatCharge';
import { formatIonSymbol } from '../ui/ionText';
import { showIonDirectionQuestion } from '../ui/IonDirectionQuestion';
import { createIsotopeNotation } from '../ui/IsotopeNotation';
import { showLevelResultPanel, type LevelResultPanelOptions } from '../ui/LevelResultPanel';
import { LessonSequence } from '../ui/lessons/LessonSequence';
import { Mascot } from '../ui/mascot/Mascot';
import { MissionPanel } from '../ui/MissionPanel';
import { createPanel } from '../ui/Panel';
import { ParticleDispenser } from '../ui/ParticleDispenser';
import { nameParticleCount, particleAppearances } from '../ui/particleAppearance';
import { drawSceneBackground } from '../ui/SceneBackground';
import { StepGuide } from '../ui/StepGuide';

const maximumParticlesOfEachKind = 30;
const atomCenter = { x: 640, y: 410 } as const;
const atomDropRadius = 230;
const leftColumnX = 190;
const rightColumnX = 1080;
const dispenserRowsY: Readonly<Record<ParticleCountKey, number>> = {
  protonCount: 240,
  neutronCount: 340,
  electronCount: 440,
};
const resultPanelDelayMilliseconds = 900;
const mascotPosition = { x: 425, y: 118 } as const;
const cheerKeys = ['mascot.cheer.first', 'mascot.cheer.second', 'mascot.cheer.third'] as const;
const tileOpeningKeys = [
  'mascot.levelStart.tile.first',
  'mascot.levelStart.tile.second',
  'mascot.levelStart.tile.third',
] as const;
const notationOpeningKeys = [
  'mascot.levelStart.notation.first',
  'mascot.levelStart.notation.second',
  'mascot.levelStart.notation.third',
] as const;
/** Tempo para ler a introdução antes de o tutorial passo a passo começar a falar. */
const introReadingMilliseconds = 2600;

export class AtomBuilderScene extends Phaser.Scene {
  private levelIndex = 0;
  private isDailyChallenge = false;
  private today: CalendarDay = toCalendarDay(new Date());
  private level!: LevelDefinition;
  private targetElement!: ElementDefinition;
  private targetComposition!: AtomComposition;
  private currentComposition: AtomComposition = emptyComposition();
  private mistakeCount = 0;
  private isLevelFinished = false;

  private atomView!: AtomView;
  private dispensers!: Record<ParticleCountKey, ParticleDispenser>;
  private missionPanel!: MissionPanel;
  private stepGuide?: StepGuide;
  private confirmButton!: Button;
  private mascot!: Mascot;
  private readoutElementText?: Phaser.GameObjects.Text;
  private readoutValuesText?: Phaser.GameObjects.Text;

  constructor() {
    super(SceneKeys.AtomBuilder);
  }

  init(sceneData: AtomBuilderSceneData): void {
    this.today = toCalendarDay(new Date());
    this.isDailyChallenge = sceneData.mode === 'daily';
    this.level =
      sceneData.mode === 'daily'
        ? this.createDailyLevel()
        : this.findCampaignLevel(sceneData.levelIndex);
    const level = this.level;
    this.targetElement = getElementBySymbol(level.targetSymbol);
    this.targetComposition = getTargetComposition(
      this.targetElement,
      level.targetMassNumber,
      level.targetCharge ?? 0,
    );
    this.currentComposition = emptyComposition();
    this.mistakeCount = 0;
    this.isLevelFinished = false;
    this.stepGuide = undefined;
    this.readoutElementText = undefined;
    this.readoutValuesText = undefined;
  }

  /** Desafio do dia: átomo sorteado pela data, em notação, sem painel e sem ajuda. */
  private createDailyLevel(): LevelDefinition {
    const dailyTarget = pickDailyTarget(this.today, listDailyCandidates(atomBuilderLevels));
    return {
      id: `daily-${this.today}`,
      ...dailyTarget,
      presentation: 'notation',
      guidance: 'none',
      showLiveReadout: false,
    };
  }

  private findCampaignLevel(requestedIndex: number): LevelDefinition {
    this.levelIndex = Phaser.Math.Clamp(requestedIndex, 0, campaignLevels.length - 1);
    const level = campaignLevels[this.levelIndex];
    if (level === undefined) {
      throw new Error(`Fase inexistente: índice ${this.levelIndex}`);
    }
    return level;
  }

  private get targetCharge(): number {
    return this.level.targetCharge ?? 0;
  }

  private get isIon(): boolean {
    return this.targetCharge !== 0;
  }

  private get ionSymbol(): string {
    return formatIonSymbol(this.targetElement.symbol, this.targetCharge);
  }

  create(): void {
    drawSceneBackground(this);
    this.createHeader();
    this.createTargetPanel();
    this.missionPanel = new MissionPanel(
      this,
      leftColumnX,
      325,
      this.level.guidance,
      this.targetComposition,
      this.isIon,
    );
    this.createReadoutPanel();
    this.createAtomArea();
    this.createDispensers();
    this.createConfirmButton();
    this.mascot = new Mascot(this, mascotPosition.x, mascotPosition.y, {
      pixelScale: 3,
      bubbleMaximumWidth: 430,
    });
    this.refreshAll();
    this.showLessonsThenStart();
  }

  /** Na primeira vez numa fase com lições, o Bóris explica antes de começar. */
  private showLessonsThenStart(): void {
    const lessonIds = this.level.lessonIds ?? [];
    const isFirstTime = !isLevelCompleted(saveService.loadProgress(), this.level.id);
    if (this.isDailyChallenge || lessonIds.length === 0 || !isFirstTime) {
      this.askDirectionThenStart();
      return;
    }
    new LessonSequence(this, {
      cardIds: lessonIds,
      finishLabelKey: 'lesson.play',
      canSkip: false,
      isOverlay: true,
      onFinish: () => this.askDirectionThenStart(),
    });
  }

  /** Fases de íon com pergunta: "perde ou ganha elétrons?" antes de montar. */
  private askDirectionThenStart(): void {
    if (this.level.askDirection !== true) {
      this.startGuidance();
      return;
    }
    showIonDirectionQuestion(this, {
      elementName: localize(this.targetElement.name),
      ionSymbol: this.ionSymbol,
      charge: this.targetCharge,
      onWrongAnswer: () => this.countMistake(),
      onCorrectAnswer: () => this.startGuidance(),
    });
  }

  /** No tutorial, errar faz parte de aprender: não custa estrela. */
  private countMistake(): void {
    if (this.level.guidance !== 'step-by-step') {
      this.mistakeCount += 1;
    }
  }

  private createHeader(): void {
    const headerTitle = this.isDailyChallenge
      ? translate('level.dailyTitle')
      : this.describeCampaignPosition();
    this.add.text(30, 22, headerTitle, {
      fontFamily,
      fontSize: '22px',
      fontStyle: 'bold',
      color: this.isDailyChallenge ? themeColors.accent : themeColors.textMuted,
    });

    this.add
      .text(atomCenter.x, 40, this.describeMission(), {
        fontFamily,
        fontSize: '34px',
        fontStyle: 'bold',
        color: themeColors.primary,
        // Margem para o brilho não ser cortado em retângulo.
        padding: { x: 32, y: 32 },
      })
      .setOrigin(0.5)
      .setShadow(0, 0, themeColors.primary, 14, true, true);

    const soundButton = createButton(this, 975, 40, {
      label: translate(soundService.isMuted() ? 'sound.off' : 'sound.on'),
      variant: 'secondary',
      fontSize: 20,
      onClick: () => {
        const isMuted = toggleSoundMuted();
        soundButton.setLabel(translate(isMuted ? 'sound.off' : 'sound.on'));
      },
    });
    createButton(this, 1095, 40, {
      label: '?',
      variant: 'secondary',
      fontSize: 22,
      onClick: () => this.openRecipeReminder(),
    });
    createButton(this, 1200, 40, {
      label: translate('level.menu'),
      variant: 'secondary',
      fontSize: 22,
      onClick: () => this.scene.start(SceneKeys.Menu),
    });
  }

  private describeCampaignPosition(): string {
    const location = locateCampaignLevel(this.levelIndex);
    return translate('level.worldTitle', {
      world: translate(`world.${location.world.id}.name`),
      number: location.levelIndexInWorld + 1,
      total: location.levelCountInWorld,
    });
  }

  private describeMission(): string {
    if (this.level.presentation === 'notation') {
      return translate(this.isIon ? 'mission.ionNotation' : 'mission.notation');
    }
    if (this.isIon) {
      return translate('mission.ionTile', {
        ion: this.ionSymbol,
        element: localize(this.targetElement.name),
        massNumber: this.level.targetMassNumber,
      });
    }
    return translate('mission.tile', {
      element: localize(this.targetElement.name),
      massNumber: this.level.targetMassNumber,
    });
  }

  private createTargetPanel(): void {
    createPanel(this, leftColumnX, 195, 330, 230, { borderColor: themeColors.primary });
    this.add
      .text(leftColumnX, 98, translate('mission.targetLabel'), {
        fontFamily,
        fontSize: '16px',
        fontStyle: 'bold',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);

    const showsFormulaHint = this.level.guidance !== 'none';

    if (this.level.presentation === 'notation') {
      createIsotopeNotation(this, leftColumnX, 195, {
        symbol: this.targetElement.symbol,
        massNumber: this.level.targetMassNumber,
        atomicNumber: this.targetElement.atomicNumber,
        fontSize: 100,
        charge: this.targetCharge,
      });
      if (showsFormulaHint) {
        this.createTargetHint(translate('level.notationHint'));
      }
      return;
    }

    if (this.isIon) {
      this.createIonTileTarget(showsFormulaHint);
      return;
    }
    createElementTile(this, leftColumnX, 172, {
      size: 110,
      symbol: this.targetElement.symbol,
      atomicNumber: this.targetElement.atomicNumber,
      name: localize(this.targetElement.name),
      accentColor: themeColors.primary,
    });
    this.add
      .text(
        leftColumnX,
        258,
        translate('level.massNumber', { massNumber: this.level.targetMassNumber }),
        { fontFamily, fontSize: '22px', fontStyle: 'bold', color: themeColors.highlight },
      )
      .setOrigin(0.5);
    if (showsFormulaHint) {
      this.createTargetHint(translate('level.massNumberHint'));
    }
  }

  /** Íon no cartão: elemento, A e a carga (com cátion ou ânion por extenso). */
  private createIonTileTarget(showsFormulaHint: boolean): void {
    createElementTile(this, leftColumnX, 162, {
      size: 96,
      symbol: this.targetElement.symbol,
      atomicNumber: this.targetElement.atomicNumber,
      name: localize(this.targetElement.name),
      accentColor: themeColors.primary,
    });
    const ionKind = classifyIon(this.targetCharge) === 'cation' ? 'cation' : 'anion';
    const labels = [
      {
        text: translate('level.massNumber', { massNumber: this.level.targetMassNumber }),
        positionY: 230,
        color: themeColors.highlight,
      },
      {
        text: translate('level.ionCharge', {
          charge: formatCharge(this.targetCharge),
          kind: translate(`ion.kind.${ionKind}`),
        }),
        positionY: 258,
        color: themeColors.accent,
      },
    ];
    for (const label of labels) {
      this.add
        .text(leftColumnX, label.positionY, label.text, {
          fontFamily,
          fontSize: '20px',
          fontStyle: 'bold',
          color: label.color,
        })
        .setOrigin(0.5);
    }
    if (showsFormulaHint) {
      this.createTargetHint(translate('level.chargeHint'));
    }
  }

  /** Lembrete da fórmula, só nas fases que ainda dão ajuda. */
  private createTargetHint(hint: string): void {
    this.add
      .text(leftColumnX, 287, hint, {
        fontFamily,
        fontSize: '16px',
        fontStyle: 'bold',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);
  }

  private createReadoutPanel(): void {
    const panelCenterY = 580;
    createPanel(this, leftColumnX, panelCenterY, 330, 120);

    if (!this.level.showLiveReadout) {
      this.add
        .text(leftColumnX, panelCenterY, translate('readout.hidden'), {
          fontFamily,
          fontSize: '22px',
          fontStyle: 'bold',
          color: themeColors.accent,
          align: 'center',
        })
        .setOrigin(0.5);
      return;
    }

    this.add
      .text(leftColumnX, panelCenterY - 38, translate('readout.title'), {
        fontFamily,
        fontSize: '16px',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);
    this.readoutElementText = this.add
      .text(leftColumnX, panelCenterY - 4, '', {
        fontFamily,
        fontSize: '26px',
        fontStyle: 'bold',
        color: themeColors.primary,
      })
      .setOrigin(0.5);
    this.readoutValuesText = this.add
      .text(leftColumnX, panelCenterY + 34, '', {
        fontFamily,
        fontSize: '17px',
        color: themeColors.textPrimary,
      })
      .setOrigin(0.5);
  }

  private createAtomArea(): void {
    const glowColor = toColorNumber(themeColors.primary);
    this.add.circle(atomCenter.x, atomCenter.y, 120, glowColor, 0.04);
    this.add.circle(atomCenter.x, atomCenter.y, 70, glowColor, 0.05);
    this.atomView = new AtomView(this, atomCenter.x, atomCenter.y);
    this.add
      .text(atomCenter.x, 648, translate('level.modelNote'), {
        fontFamily,
        fontSize: '15px',
        fontStyle: 'italic',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);
  }

  private createDispensers(): void {
    createPanel(this, rightColumnX, 340, 340, 380);
    this.add
      .text(rightColumnX, 175, translate('level.dragHint'), {
        fontFamily,
        fontSize: '17px',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);

    const dropTarget = { positionX: atomCenter.x, positionY: atomCenter.y, radius: atomDropRadius };
    const createDispenser = (particleKey: ParticleCountKey): ParticleDispenser => {
      const appearance = particleAppearances[particleKey];
      return new ParticleDispenser(this, rightColumnX, dispenserRowsY[particleKey], {
        label: translate(appearance.nameKey),
        appearance,
        dropTarget,
        onAdd: () => this.changeParticleCount(particleKey, 1),
        onRemove: () => this.changeParticleCount(particleKey, -1),
      });
    };

    this.dispensers = {
      protonCount: createDispenser('protonCount'),
      neutronCount: createDispenser('neutronCount'),
      electronCount: createDispenser('electronCount'),
    };
  }

  private createConfirmButton(): void {
    this.confirmButton = createButton(this, rightColumnX, 590, {
      label: translate('level.confirm'),
      variant: 'success',
      fontSize: 34,
      onClick: () => this.confirmAttempt(),
    });
  }

  /** O mascote é a voz do jogo: fala a introdução e, no tutorial, cada passo. */
  private startGuidance(): void {
    this.mascot.say(this.describeOpeningLine(), 'idle');
    if (this.level.guidance !== 'step-by-step') {
      return;
    }
    const tutorialDelay = this.level.intro === undefined ? 0 : introReadingMilliseconds;
    this.time.delayedCall(tutorialDelay, () => {
      if (this.isLevelFinished) {
        return;
      }
      this.stepGuide = new StepGuide(this, {
        atomCenter,
        dispensers: this.dispensers,
        confirmButton: this.confirmButton,
        announce: (instruction, hasAdvanced) =>
          this.mascot.say(instruction, hasAdvanced ? 'happy' : 'idle'),
      });
      this.refreshAll();
    });
  }

  private describeOpeningLine(): string {
    if (this.isDailyChallenge) {
      return translate('mascot.dailyStart');
    }
    if (this.level.intro !== undefined) {
      return localize(this.level.intro);
    }
    if (this.level.presentation === 'notation') {
      return translate(Phaser.Utils.Array.GetRandom([...notationOpeningKeys]));
    }
    return translate(Phaser.Utils.Array.GetRandom([...tileOpeningKeys]), {
      element: this.isIon ? this.ionSymbol : localize(this.targetElement.name),
    });
  }

  private changeParticleCount(particleKey: ParticleCountKey, delta: number): void {
    if (this.isLevelFinished) {
      return;
    }
    const updatedCount = Phaser.Math.Clamp(
      this.currentComposition[particleKey] + delta,
      0,
      maximumParticlesOfEachKind,
    );
    if (updatedCount === this.currentComposition[particleKey]) {
      return;
    }
    this.currentComposition = { ...this.currentComposition, [particleKey]: updatedCount };
    this.dispensers[particleKey].showCountChange(delta);
    if (delta > 0) {
      soundService.playParticleAdded(updatedCount);
    } else {
      soundService.playParticleRemoved();
    }
    this.mascot.lookAt(atomCenter.x, atomCenter.y);
    if (this.stepGuide === undefined) {
      this.mascot.react('curious');
    }
    this.refreshAll();
    this.atomView.playPulse();
  }

  private refreshAll(): void {
    this.atomView.render(this.currentComposition);
    for (const particleKey of particleBuildOrder) {
      this.dispensers[particleKey].setCount(this.currentComposition[particleKey]);
    }
    this.missionPanel.update(this.currentComposition);
    this.refreshReadout();
    this.stepGuide?.show(determineGuideStep(this.currentComposition, this.targetComposition));
  }

  private refreshReadout(): void {
    if (this.readoutElementText === undefined || this.readoutValuesText === undefined) {
      return;
    }
    const atomicNumber = getAtomicNumber(this.currentComposition);
    const formedElement = findElementByAtomicNumber(atomicNumber);

    let elementLabel = translate('readout.noElement');
    if (formedElement !== undefined) {
      elementLabel = translate('readout.element', { element: localize(formedElement.name) });
    } else if (atomicNumber > 0) {
      elementLabel = translate('readout.unknownElement', { atomicNumber });
    }

    this.readoutElementText.setText(elementLabel);
    this.readoutValuesText.setText(
      translate('readout.values', {
        atomicNumber,
        massNumber: getMassNumber(this.currentComposition),
        charge: formatCharge(getElectricCharge(this.currentComposition)),
      }),
    );
  }

  private confirmAttempt(): void {
    if (this.isLevelFinished) {
      return;
    }
    const evaluation = evaluateAttempt(this.currentComposition, this.targetComposition);
    const mostImportantMistake = evaluation.mistakes[0];
    if (mostImportantMistake === undefined) {
      this.completeLevel();
      return;
    }
    this.countMistake();
    soundService.playMistake();
    this.mascot.say(this.describeMistake(mostImportantMistake), 'sad');
    this.cameras.main.shake(180, 0.006);
  }

  private describeMistake(mistake: AttemptMistake): string {
    const { protonCount } = this.currentComposition;
    switch (mistake) {
      case 'wrong-proton-count': {
        if (protonCount === 0) {
          return translate('feedback.noProtons');
        }
        const formedElement = findElementByAtomicNumber(protonCount);
        return formedElement === undefined
          ? translate('feedback.wrongElementUnknown')
          : translate('feedback.wrongElement', {
              count: protonCount,
              particle: nameParticleCount('protonCount', protonCount),
              formedElement: localize(formedElement.name),
            });
      }
      case 'wrong-neutron-count':
        return translate('feedback.wrongNeutrons');
      case 'wrong-electron-count':
        if (this.isIon) {
          return this.describeIonElectronMistake();
        }
        return translate('feedback.wrongElectrons', {
          charge: formatCharge(getElectricCharge(this.currentComposition)),
        });
    }
  }

  private describeIonElectronMistake(): string {
    const currentCharge = formatCharge(getElectricCharge(this.currentComposition));
    switch (classifyIonElectronMistake(this.currentComposition, this.targetComposition)) {
      case 'kept-neutral': {
        const changedElectrons = Math.abs(this.targetCharge);
        return translate('feedback.ion.keptNeutral', {
          ion: this.ionSymbol,
          charge: formatCharge(this.targetCharge),
          action: translate(
            this.targetCharge > 0 ? 'feedback.ion.action.lost' : 'feedback.ion.action.gained',
          ),
          count: changedElectrons,
          particle: nameParticleCount('electronCount', changedElectrons),
        });
      }
      case 'wrong-direction':
        return translate('feedback.ion.wrongDirection', { charge: currentCharge });
      case 'wrong-amount':
        return translate('feedback.ion.wrongAmount', {
          charge: currentCharge,
          targetCharge: formatCharge(this.targetCharge),
        });
    }
  }

  private completeLevel(): void {
    this.isLevelFinished = true;
    this.stepGuide?.stop();
    for (const dispenser of Object.values(this.dispensers)) {
      dispenser.setEnabled(false);
    }

    const stars = calculateStarRating(this.mistakeCount);
    const resultPanelOptions = this.isDailyChallenge
      ? this.saveDailyCompletion(stars)
      : this.saveCampaignCompletion(stars);

    const cheerKey = Phaser.Utils.Array.GetRandom([...cheerKeys]);
    this.mascot.say(translate(cheerKey), 'celebrating');
    soundService.playVictory();
    this.atomView.playPulse();
    this.celebrate();

    this.time.delayedCall(resultPanelDelayMilliseconds, () => {
      showLevelResultPanel(this, resultPanelOptions);
    });
  }

  private saveCampaignCompletion(stars: StarRating): LevelResultPanelOptions {
    const previousProgress = saveService.loadProgress();
    const isFirstCompletion = !isLevelCompleted(previousProgress, this.level.id);
    const completion = recordLevelCompletion(previousProgress, {
      levelId: this.level.id,
      stars,
      elementSymbol: this.targetElement.symbol,
    });
    saveService.saveProgress(completion.updatedProgress);
    const hasNextLevel = this.levelIndex < campaignLevels.length - 1;
    return {
      ...this.describeResultBasics(stars, completion),
      highlightLine: isFirstCompletion ? this.describeUnlockedWorld() : undefined,
      onNext: hasNextLevel ? () => this.startLevel(this.levelIndex + 1) : undefined,
      closingMessage: translate('result.allLevelsDone'),
      onRetry: () => this.startLevel(this.levelIndex),
    };
  }

  /** Ao concluir a última fase de um mundo, anuncia o próximo. */
  private describeUnlockedWorld(): string | undefined {
    const location = locateCampaignLevel(this.levelIndex);
    const isLastOfWorld = location.levelIndexInWorld === location.levelCountInWorld - 1;
    if (!isLastOfWorld || this.levelIndex >= campaignLevels.length - 1) {
      return undefined;
    }
    const nextWorld = locateCampaignLevel(this.levelIndex + 1).world;
    return translate('result.worldUnlocked', { world: translate(`world.${nextWorld.id}.name`) });
  }

  /** Desafio do dia: conta a sequência de dias e descobre o elemento, sem estrelas de fase. */
  private saveDailyCompletion(stars: StarRating): LevelResultPanelOptions {
    const completion = recordElementDiscovery(
      saveService.loadProgress(),
      this.targetElement.symbol,
    );
    saveService.saveProgress(completion.updatedProgress);
    const { updatedStreak, usedProtection } = recordDailyCompletion(
      saveService.loadDailyStreak(),
      this.today,
    );
    saveService.saveDailyStreak(updatedStreak);

    const streakDays = updatedStreak.currentStreak;
    const streakLine = translate(
      streakDays === 1 ? 'result.dailyStreak.one' : 'result.dailyStreak.other',
      { days: streakDays },
    );
    return {
      ...this.describeResultBasics(stars, completion),
      highlightLine: usedProtection
        ? `${streakLine}\n${translate('result.dailyProtection')}`
        : streakLine,
      closingMessage: translate('result.dailyComeBack'),
      onRetry: () => this.scene.start(SceneKeys.AtomBuilder, { mode: 'daily' }),
    };
  }

  private describeResultBasics(
    stars: StarRating,
    completion: LevelCompletionResult,
  ): Pick<LevelResultPanelOptions, 'stars' | 'newlyDiscoveredElement' | 'onMenu' | 'titleKey'> {
    return {
      stars,
      titleKey: this.isIon ? 'result.ionSuccess' : 'result.success',
      newlyDiscoveredElement: completion.isNewElementDiscovery ? this.targetElement : undefined,
      onMenu: () => this.scene.start(SceneKeys.Menu),
    };
  }

  private celebrate(): void {
    const celebrationEmitter = this.add.particles(atomCenter.x, atomCenter.y, textureKeys.spark, {
      speed: { min: 150, max: 480 },
      lifespan: 900,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [
        toColorNumber(themeColors.primary),
        toColorNumber(themeColors.accent),
        toColorNumber(themeColors.highlight),
        toColorNumber(themeColors.success),
      ],
      emitting: false,
    });
    celebrationEmitter.explode(70);
  }

  /** Lembrete da receita por cima da fase: nada do que foi montado se perde. */
  private openRecipeReminder(): void {
    if (this.isLevelFinished) {
      return;
    }
    new LessonSequence(this, {
      cardIds: [this.isIon ? 'ionRecipe' : 'recipe'],
      finishLabelKey: 'lesson.gotIt',
      canSkip: false,
      isOverlay: true,
      onFinish: () => undefined,
    });
  }

  private startLevel(levelIndex: number): void {
    const sceneData: AtomBuilderSceneData = { mode: 'campaign', levelIndex };
    this.scene.start(SceneKeys.AtomBuilder, sceneData);
  }
}

function emptyComposition(): AtomComposition {
  return { protonCount: 0, neutronCount: 0, electronCount: 0 };
}

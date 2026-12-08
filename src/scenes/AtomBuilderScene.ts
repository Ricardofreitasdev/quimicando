import Phaser from 'phaser';
import {
  atomBuilderLevels,
  campaignLevels,
  findElementByAtomicNumber,
  getElementBySymbol,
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
import { isAtomLevel, type LevelDefinition } from '../domain/level/LevelDefinition';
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
import { byOrientation } from '../ui/layout';
import { StepGuide } from '../ui/StepGuide';
import {
  describeCampaignPosition,
  describeUnlockedWorld,
  hasNextCampaignLevel,
  startCampaignLevel,
} from './campaignNavigation';

const maximumParticlesOfEachKind = 30;
const atomDropRadius = 230;
const resultPanelDelayMilliseconds = 900;

interface ScreenPosition {
  readonly x: number;
  readonly y: number;
}

/** Onde cada bloco da fase fica; o cartão do alvo é a referência dos textos dele. */
interface AtomBuilderLayout {
  readonly soundButtonX: number;
  readonly helpButtonX: number;
  readonly menuButtonX: number;
  readonly mission: ScreenPosition;
  readonly missionFontSize: number;
  readonly mascot: ScreenPosition;
  readonly mascotBubbleWidth: number;
  readonly targetPanel: ScreenPosition;
  readonly missionPanel: ScreenPosition;
  readonly readout: ScreenPosition & { readonly width: number; readonly isSingleRow: boolean };
  readonly atomCenter: ScreenPosition;
  readonly modelNote: ScreenPosition;
  readonly dispenserPanel: ScreenPosition & { readonly width: number; readonly height: number };
  readonly dragHint: ScreenPosition;
  readonly dispensers: Readonly<Record<ParticleCountKey, ScreenPosition>>;
  readonly confirmButton: ScreenPosition;
}

const landscapeLayout: AtomBuilderLayout = {
  soundButtonX: 975,
  helpButtonX: 1095,
  menuButtonX: 1200,
  mission: { x: 640, y: 40 },
  missionFontSize: 34,
  mascot: { x: 425, y: 118 },
  mascotBubbleWidth: 430,
  targetPanel: { x: 190, y: 195 },
  missionPanel: { x: 190, y: 325 },
  readout: { x: 190, y: 580, width: 330, isSingleRow: false },
  atomCenter: { x: 640, y: 410 },
  modelNote: { x: 640, y: 648 },
  dispenserPanel: { x: 1080, y: 340, width: 340, height: 380 },
  dragHint: { x: 1080, y: 175 },
  dispensers: {
    protonCount: { x: 1080, y: 240 },
    neutronCount: { x: 1080, y: 340 },
    electronCount: { x: 1080, y: 440 },
  },
  confirmButton: { x: 1080, y: 590 },
};

/** Celular em pé: alvo e partículas lado a lado em cima, átomo no meio, botões embaixo. */
const portraitLayout: AtomBuilderLayout = {
  soundButtonX: 425,
  helpButtonX: 530,
  menuButtonX: 635,
  mission: { x: 360, y: 108 },
  missionFontSize: 30,
  mascot: { x: 60, y: 185 },
  mascotBubbleWidth: 560,
  targetPanel: { x: 185, y: 360 },
  missionPanel: { x: 535, y: 245 },
  readout: { x: 360, y: 520, width: 690, isSingleRow: true },
  atomCenter: { x: 360, y: 800 },
  modelNote: { x: 360, y: 1262 },
  dispenserPanel: { x: 360, y: 1135, width: 700, height: 210 },
  dragHint: { x: 360, y: 575 },
  dispensers: {
    protonCount: { x: 190, y: 1085 },
    neutronCount: { x: 190, y: 1185 },
    electronCount: { x: 535, y: 1085 },
  },
  confirmButton: { x: 535, y: 1185 },
};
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

  private layout: AtomBuilderLayout = landscapeLayout;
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
    if (level === undefined || !isAtomLevel(level)) {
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
    this.layout = byOrientation(landscapeLayout, portraitLayout);
    drawSceneBackground(this);
    this.createHeader();
    this.createTargetPanel();
    this.missionPanel = new MissionPanel(
      this,
      this.layout.missionPanel.x,
      this.layout.missionPanel.y,
      this.level.guidance,
      this.targetComposition,
      this.isIon,
    );
    this.createReadoutPanel();
    this.createAtomArea();
    this.createDispensers();
    this.createConfirmButton();
    this.mascot = new Mascot(this, this.layout.mascot.x, this.layout.mascot.y, {
      pixelScale: 3,
      bubbleMaximumWidth: this.layout.mascotBubbleWidth,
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
      : describeCampaignPosition(this.levelIndex);
    this.add.text(byOrientation(30, 22), 22, headerTitle, {
      fontFamily,
      fontSize: byOrientation('22px', '20px'),
      fontStyle: 'bold',
      color: this.isDailyChallenge ? themeColors.accent : themeColors.textMuted,
    });

    this.add
      .text(this.layout.mission.x, this.layout.mission.y, this.describeMission(), {
        fontFamily,
        fontSize: `${this.layout.missionFontSize}px`,
        fontStyle: 'bold',
        color: themeColors.primary,
        align: 'center',
        wordWrap: { width: byOrientation(620, 680) },
        // Margem para o brilho não ser cortado em retângulo.
        padding: { x: 32, y: 32 },
      })
      .setOrigin(0.5)
      .setShadow(0, 0, themeColors.primary, 14, true, true);

    const soundButton = createButton(this, this.layout.soundButtonX, 40, {
      label: translate(soundService.isMuted() ? 'sound.off' : 'sound.on'),
      variant: 'secondary',
      fontSize: 20,
      onClick: () => {
        const isMuted = toggleSoundMuted();
        soundButton.setLabel(translate(isMuted ? 'sound.off' : 'sound.on'));
      },
    });
    createButton(this, this.layout.helpButtonX, 40, {
      label: '?',
      variant: 'secondary',
      fontSize: 22,
      onClick: () => this.openRecipeReminder(),
    });
    createButton(this, this.layout.menuButtonX, 40, {
      label: translate('level.menu'),
      variant: 'secondary',
      fontSize: 22,
      onClick: () => this.scene.start(SceneKeys.Menu),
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

  /** Posição vertical no cartão do alvo, medida no layout de paisagem (centro em 195). */
  private targetY(landscapeY: number): number {
    return this.layout.targetPanel.y + landscapeY - landscapeLayout.targetPanel.y;
  }

  private createTargetPanel(): void {
    createPanel(this, this.layout.targetPanel.x, this.targetY(195), 330, 230, {
      borderColor: themeColors.primary,
    });
    this.add
      .text(this.layout.targetPanel.x, this.targetY(98), translate('mission.targetLabel'), {
        fontFamily,
        fontSize: '16px',
        fontStyle: 'bold',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);

    const showsFormulaHint = this.level.guidance !== 'none';

    if (this.level.presentation === 'notation') {
      createIsotopeNotation(this, this.layout.targetPanel.x, this.targetY(195), {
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
    createElementTile(this, this.layout.targetPanel.x, this.targetY(172), {
      size: 110,
      symbol: this.targetElement.symbol,
      atomicNumber: this.targetElement.atomicNumber,
      name: localize(this.targetElement.name),
      accentColor: themeColors.primary,
    });
    this.add
      .text(
        this.layout.targetPanel.x,
        this.targetY(258),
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
    createElementTile(this, this.layout.targetPanel.x, this.targetY(162), {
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
        positionY: this.targetY(230),
        color: themeColors.highlight,
      },
      {
        text: translate('level.ionCharge', {
          charge: formatCharge(this.targetCharge),
          kind: translate(`ion.kind.${ionKind}`),
        }),
        positionY: this.targetY(258),
        color: themeColors.accent,
      },
    ];
    for (const label of labels) {
      this.add
        .text(this.layout.targetPanel.x, label.positionY, label.text, {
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
      .text(this.layout.targetPanel.x, this.targetY(287), hint, {
        fontFamily,
        fontSize: '16px',
        fontStyle: 'bold',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);
  }

  private createReadoutPanel(): void {
    const readout = this.layout.readout;
    createPanel(this, readout.x, readout.y, readout.width, readout.isSingleRow ? 70 : 120);

    if (!this.level.showLiveReadout) {
      this.add
        .text(readout.x, readout.y, translate('readout.hidden'), {
          fontFamily,
          fontSize: '22px',
          fontStyle: 'bold',
          color: themeColors.accent,
          align: 'center',
          wordWrap: { width: readout.width - 30 },
        })
        .setOrigin(0.5);
      return;
    }

    // Em retrato, as três linhas viram uma faixa: título, elemento e valores lado a lado.
    const rowOffsetX = readout.isSingleRow ? readout.width / 3 : 0;
    const titleY = readout.isSingleRow ? readout.y : readout.y - 38;
    const elementY = readout.isSingleRow ? readout.y : readout.y - 4;
    const valuesY = readout.isSingleRow ? readout.y : readout.y + 34;
    this.add
      .text(readout.x - rowOffsetX, titleY, translate('readout.title'), {
        fontFamily,
        fontSize: '16px',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);
    this.readoutElementText = this.add
      .text(readout.x, elementY, '', {
        fontFamily,
        fontSize: '26px',
        fontStyle: 'bold',
        color: themeColors.primary,
      })
      .setOrigin(0.5);
    this.readoutValuesText = this.add
      .text(readout.x + rowOffsetX, valuesY, '', {
        fontFamily,
        fontSize: '17px',
        color: themeColors.textPrimary,
      })
      .setOrigin(0.5);
  }

  private createAtomArea(): void {
    const glowColor = toColorNumber(themeColors.primary);
    const atomCenter = this.layout.atomCenter;
    this.add.circle(atomCenter.x, atomCenter.y, 120, glowColor, 0.04);
    this.add.circle(atomCenter.x, atomCenter.y, 70, glowColor, 0.05);
    this.atomView = new AtomView(this, atomCenter.x, atomCenter.y);
    this.add
      .text(this.layout.modelNote.x, this.layout.modelNote.y, translate('level.modelNote'), {
        fontFamily,
        fontSize: '15px',
        fontStyle: 'italic',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);
  }

  private createDispensers(): void {
    const { dispenserPanel, dragHint, atomCenter } = this.layout;
    createPanel(
      this,
      dispenserPanel.x,
      dispenserPanel.y,
      dispenserPanel.width,
      dispenserPanel.height,
    );
    this.add
      .text(dragHint.x, dragHint.y, translate('level.dragHint'), {
        fontFamily,
        fontSize: '17px',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);

    const dropTarget = { positionX: atomCenter.x, positionY: atomCenter.y, radius: atomDropRadius };
    const createDispenser = (particleKey: ParticleCountKey): ParticleDispenser => {
      const appearance = particleAppearances[particleKey];
      const position = this.layout.dispensers[particleKey];
      return new ParticleDispenser(this, position.x, position.y, {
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
    this.confirmButton = createButton(
      this,
      this.layout.confirmButton.x,
      this.layout.confirmButton.y,
      {
        label: translate('level.confirm'),
        variant: 'success',
        fontSize: 34,
        onClick: () => this.confirmAttempt(),
      },
    );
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
        atomCenter: this.layout.atomCenter,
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
    this.mascot.lookAt(this.layout.atomCenter.x, this.layout.atomCenter.y);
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
    const hasNextLevel = hasNextCampaignLevel(this.levelIndex);
    return {
      ...this.describeResultBasics(stars, completion),
      highlightLine: isFirstCompletion ? describeUnlockedWorld(this.levelIndex) : undefined,
      onNext: hasNextLevel ? () => startCampaignLevel(this, this.levelIndex + 1) : undefined,
      closingMessage: translate('result.allLevelsDone'),
      onRetry: () => startCampaignLevel(this, this.levelIndex),
    };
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
    const { atomCenter } = this.layout;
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
}

function emptyComposition(): AtomComposition {
  return { protonCount: 0, neutronCount: 0, electronCount: 0 };
}

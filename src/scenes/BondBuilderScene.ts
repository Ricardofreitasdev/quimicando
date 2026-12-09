import Phaser from 'phaser';
import { campaignLevels, getElementBySymbol } from '../content/contentRepository';
import { SceneKeys, type BondBuilderSceneData } from '../config/sceneKeys';
import {
  fontFamily,
  portraitFontSizes,
  portraitMetrics,
  textureKeys,
  themeColors,
  toColorNumber,
} from '../config/theme';
import {
  addBond,
  countFreeElectrons,
  evaluateMolecule,
  removeBond,
  type BondRefusal,
  type CovalentBond,
} from '../domain/bond/covalentBonding';
import {
  createIonicParticipant,
  findIncompleteParticipant,
  getIonicCharge,
  transferElectron,
  type ElectronTransferRefusal,
  type IonicParticipant,
} from '../domain/bond/ionicBonding';
import {
  classifyBondingRole,
  countElectronsToCompleteShell,
  countValenceElectrons,
} from '../domain/bond/valence';
import type { ElementDefinition } from '../domain/element/ElementDefinition';
import { isBondLevel, type BondLevelDefinition } from '../domain/level/LevelDefinition';
import { isLevelCompleted, recordLevelCompletion } from '../domain/progression/PlayerProgress';
import { calculateStarRating } from '../domain/progression/starRating';
import { localize, translate, type TranslationKey } from '../services/i18n/i18n';
import { saveService, soundService, toggleSoundMuted } from '../services/serviceRegistry';
import { BondAtomView, bondAtomRadius, bondAtomTouchAreaSize } from '../ui/bond/BondAtomView';
import {
  findNearestSide,
  layoutCovalentDots,
  layoutIonicDots,
  type LewisSide,
} from '../ui/bond/lewisDotLayout';
import { createBondTouchZone } from '../ui/bondTouchZone';
import { createButton } from '../ui/Button';
import { isPortraitLayout } from '../ui/layout';
import {
  createLevelTopBar,
  createPortraitActionRow,
  measurePortraitLevelFrame,
} from '../ui/levelFrame';
import { LessonSequence } from '../ui/lessons/LessonSequence';
import { showLevelResultPanel } from '../ui/LevelResultPanel';
import { Mascot } from '../ui/mascot/Mascot';
import { createPanel } from '../ui/Panel';
import { nameParticleCount } from '../ui/particleAppearance';
import { drawSceneBackground } from '../ui/SceneBackground';
import {
  describeCampaignPosition,
  describeUnlockedWorld,
  hasNextCampaignLevel,
  startCampaignLevel,
} from './campaignNavigation';

interface ScreenPosition {
  readonly x: number;
  readonly y: number;
}

interface BondBuilderLayout {
  readonly isPortrait: boolean;
  readonly soundButtonX: number;
  readonly helpButtonX: number;
  readonly menuButtonX: number;
  readonly mission: ScreenPosition;
  readonly missionFontSize: number;
  readonly mascot: ScreenPosition;
  readonly mascotBubbleWidth: number;
  readonly targetPanel: ScreenPosition & { readonly width: number; readonly height: number };
  readonly targetFormula: ScreenPosition;
  readonly targetName: ScreenPosition;
  readonly targetBondType: ScreenPosition;
  readonly legendPanel: ScreenPosition & { readonly width: number; readonly height: number };
  readonly legendRows: readonly ScreenPosition[];
  readonly moleculeCenter: ScreenPosition;
  /** Meia largura e meia altura livres em volta da molécula, e o zoom máximo. */
  readonly moleculeArea: {
    readonly halfWidth: number;
    readonly halfHeight: number;
    readonly maximumScale: number;
  };
  readonly hint: ScreenPosition;
  readonly resetButton: ScreenPosition;
  readonly confirmButton: ScreenPosition;
  readonly fontSizes: {
    readonly targetName: number;
    readonly targetBondType: number;
    readonly legend: number;
    readonly hint: number;
  };
  readonly legendTextWidth: number;
  readonly hintWidth: number;
}

const landscapeLayout: BondBuilderLayout = {
  isPortrait: false,
  soundButtonX: 975,
  helpButtonX: 1095,
  menuButtonX: 90,
  mission: { x: 640, y: 40 },
  missionFontSize: 34,
  mascot: { x: 425, y: 118 },
  mascotBubbleWidth: 430,
  targetPanel: { x: 190, y: 215, width: 330, height: 230 },
  targetFormula: { x: 190, y: 190 },
  targetName: { x: 190, y: 262 },
  targetBondType: { x: 190, y: 298 },
  legendPanel: { x: 190, y: 450, width: 330, height: 170 },
  legendRows: [
    { x: 50, y: 400 },
    { x: 50, y: 450 },
    { x: 50, y: 500 },
  ],
  moleculeCenter: { x: 790, y: 400 },
  moleculeArea: { halfWidth: 430, halfHeight: 215, maximumScale: 1.25 },
  hint: { x: 790, y: 612 },
  resetButton: { x: 870, y: 668 },
  confirmButton: { x: 1110, y: 668 },
  fontSizes: { targetName: 22, targetBondType: 20, legend: 19, hint: 18 },
  legendTextWidth: 280,
  hintWidth: 620,
};

const portraitTargetCardWidth = 300;
const portraitCardHeight = 190;
const portraitHintHeight = 72;

/**
 * Celular em pé: alvo e legenda lado a lado abaixo do Bóris, molécula no espaço que
 * sobra, dica logo acima da linha de ação (Recomeçar e Confirmar).
 */
function createPortraitLayout(): BondBuilderLayout {
  const frame = measurePortraitLevelFrame();
  const { sideMargin, contentWidth, gap } = portraitMetrics;
  const designWidth = sideMargin * 2 + contentWidth;
  const cardsTop = frame.contentTop;
  const cardsCenterY = cardsTop + portraitCardHeight / 2;
  const targetX = sideMargin + portraitTargetCardWidth / 2;
  const legendWidth = contentWidth - portraitTargetCardWidth - gap;
  const legendLeft = designWidth - sideMargin - legendWidth;
  const hintY = frame.actionRowTop - portraitHintHeight / 2;
  const moleculeTop = cardsTop + portraitCardHeight + gap;
  const moleculeBottom = hintY - portraitHintHeight / 2 - gap;
  return {
    isPortrait: true,
    soundButtonX: 0,
    helpButtonX: 0,
    menuButtonX: 0,
    mission: { x: 0, y: 0 },
    missionFontSize: 0,
    mascot: frame.mascot,
    mascotBubbleWidth: frame.mascotBubbleWidth,
    targetPanel: {
      x: targetX,
      y: cardsCenterY,
      width: portraitTargetCardWidth,
      height: portraitCardHeight,
    },
    targetFormula: { x: targetX, y: cardsTop + 66 },
    targetName: { x: targetX, y: cardsTop + 126 },
    targetBondType: { x: targetX, y: cardsTop + 162 },
    legendPanel: {
      x: legendLeft + legendWidth / 2,
      y: cardsCenterY,
      width: legendWidth,
      height: portraitCardHeight,
    },
    legendRows: [
      { x: legendLeft + 12, y: cardsTop + 40 },
      { x: legendLeft + 12, y: cardsTop + 95 },
      { x: legendLeft + 12, y: cardsTop + 150 },
    ],
    moleculeCenter: { x: designWidth / 2, y: (moleculeTop + moleculeBottom) / 2 },
    moleculeArea: {
      halfWidth: contentWidth / 2,
      halfHeight: (moleculeBottom - moleculeTop) / 2,
      maximumScale: 1.8,
    },
    hint: { x: designWidth / 2, y: hintY },
    resetButton: { x: 0, y: frame.actionRowY },
    confirmButton: { x: 0, y: frame.actionRowY },
    fontSizes: {
      targetName: 26,
      targetBondType: 24,
      legend: 22,
      hint: portraitFontSizes.caption,
    },
    legendTextWidth: legendWidth - 50,
    hintWidth: contentWidth,
  };
}

const portraitResetButtonWidth = 230;

const resultPanelDelayMilliseconds = 900;
const electronFlightMilliseconds = 350;
const bondLineSpacing = 10;
const cheerKeys = ['mascot.cheer.first', 'mascot.cheer.second', 'mascot.cheer.third'] as const;

interface BondAtom {
  readonly element: ElementDefinition;
  readonly view: BondAtomView;
  readonly position: ScreenPosition;
  readonly isMetal: boolean;
  readonly valenceElectrons: number;
  /** Elétrons que completam a camada: no ametal, também o número de ligações. */
  readonly electronsToComplete: number;
}

/**
 * Mundo 3: ligações. Na iônica, o jogador passa elétrons do metal para o ametal;
 * na covalente, liga dois ametais para que dividam pares de elétrons.
 */
/** Posição da fase, à direita do Voltar (deitado). */
const landscapeStageLabelX = 172;

export class BondBuilderScene extends Phaser.Scene {
  private layout: BondBuilderLayout = landscapeLayout;
  private levelIndex = 0;
  private level!: BondLevelDefinition;
  private atoms: BondAtom[] = [];
  private participants: readonly IonicParticipant[] = [];
  private bonds: readonly CovalentBond[] = [];
  private selectedAtomIndex?: number;
  private wasSelectedOnThisPress = false;
  private mistakeCount = 0;
  private isLevelFinished = false;
  private mascot!: Mascot;
  private bondGraphics!: Phaser.GameObjects.Graphics;
  private dragLine!: Phaser.GameObjects.Graphics;
  private bondTouchAreas: Phaser.GameObjects.Zone[] = [];
  private moleculeScale = 1;

  constructor() {
    super(SceneKeys.BondBuilder);
  }

  init(sceneData: BondBuilderSceneData): void {
    this.levelIndex = Phaser.Math.Clamp(sceneData.levelIndex, 0, campaignLevels.length - 1);
    const level = campaignLevels[this.levelIndex];
    if (level === undefined || !isBondLevel(level)) {
      throw new Error(`A fase ${this.levelIndex} não é de ligação`);
    }
    this.level = level;
    this.atoms = [];
    this.bonds = [];
    this.participants = [];
    this.selectedAtomIndex = undefined;
    this.wasSelectedOnThisPress = false;
    this.mistakeCount = 0;
    this.isLevelFinished = false;
    this.bondTouchAreas = [];
  }

  private get isIonic(): boolean {
    return this.level.bondType === 'ionic';
  }

  create(): void {
    this.layout = isPortraitLayout() ? createPortraitLayout() : landscapeLayout;
    drawSceneBackground(this);
    if (this.layout.isPortrait) {
      createLevelTopBar(this, {
        title: describeCampaignPosition(this.levelIndex),
        hasUnsavedProgress: () => !this.isLevelFinished && this.hasStartedBonding(),
        onHelp: () => this.openLessonReminder(),
      });
    } else {
      this.createHeader();
    }
    this.createTargetPanel();
    this.createLegend();
    this.bondGraphics = this.add.graphics();
    this.dragLine = this.add.graphics();
    this.createAtoms();
    this.createBottomControls();
    this.mascot = new Mascot(this, this.layout.mascot.x, this.layout.mascot.y, {
      pixelScale: 3,
      bubbleMaximumWidth: this.layout.mascotBubbleWidth,
    });
    this.resetBonds();
    this.listenToDrag();
    this.showLessonsThenStart();
  }

  /** Já ligou ou passou algum elétron? */
  private hasStartedBonding(): boolean {
    return (
      this.bonds.length > 0 ||
      this.participants.some((participant) => participant.transferredElectrons > 0)
    );
  }

  private createHeader(): void {
    this.add
      .text(landscapeStageLabelX, 40, describeCampaignPosition(this.levelIndex), {
        fontFamily,
        fontSize: '18px',
        fontStyle: 'bold',
        color: themeColors.textMuted,
      })
      .setOrigin(0, 0.5);
    this.add
      .text(
        this.layout.mission.x,
        this.layout.mission.y,
        translate(this.isIonic ? 'mission.ionic' : 'mission.covalent', {
          formula: this.level.formula,
        }),
        {
          fontFamily,
          fontSize: `${this.layout.missionFontSize}px`,
          fontStyle: 'bold',
          color: themeColors.textPrimary,
          align: 'center',
          wordWrap: { width: 620 },
          padding: { x: 32, y: 32 },
        },
      )
      .setOrigin(0.5);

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
      onClick: () => this.openLessonReminder(),
    });
    // Voltar no canto esquerdo, igual às outras telas.
    createButton(this, this.layout.menuButtonX, 40, {
      label: translate('topBar.back'),
      variant: 'secondary',
      hasBackChevron: true,
      fontSize: 22,
      onClick: () => this.scene.start(SceneKeys.Menu),
    });
  }

  private createTargetPanel(): void {
    const { targetPanel, targetFormula, targetName, targetBondType } = this.layout;
    createPanel(this, targetPanel.x, targetPanel.y, targetPanel.width, targetPanel.height, {
      borderColor: themeColors.primary,
    });
    this.add
      .text(targetFormula.x, targetFormula.y, this.level.formula, {
        fontFamily,
        fontSize: '64px',
        fontStyle: 'bold',
        color: themeColors.primary,
      })
      .setOrigin(0.5);
    this.add
      .text(targetName.x, targetName.y, localize(this.level.name), {
        fontFamily,
        fontSize: `${this.layout.fontSizes.targetName}px`,
        fontStyle: 'bold',
        color: themeColors.textPrimary,
      })
      .setOrigin(0.5);
    this.add
      .text(
        targetBondType.x,
        targetBondType.y,
        translate(this.isIonic ? 'bond.type.ionic' : 'bond.type.covalent'),
        {
          fontFamily,
          fontSize: `${this.layout.fontSizes.targetBondType}px`,
          fontStyle: 'bold',
          color: themeColors.textSecondary,
        },
      )
      .setOrigin(0.5);
  }

  /** Legenda dos pontinhos: muda conforme o tipo de ligação. */
  private createLegend(): void {
    const { legendPanel, legendRows } = this.layout;
    createPanel(this, legendPanel.x, legendPanel.y, legendPanel.width, legendPanel.height);
    const legendEntries: readonly {
      color: string;
      isHollow: boolean;
      labelKey: TranslationKey;
    }[] = this.isIonic
      ? [
          { color: themeColors.electron, isHollow: false, labelKey: 'bond.legend.electron' },
          { color: themeColors.textMuted, isHollow: true, labelKey: 'bond.legend.empty' },
          {
            color: themeColors.electronReceived,
            isHollow: false,
            labelKey: 'bond.legend.received',
          },
        ]
      : [
          { color: themeColors.electron, isHollow: false, labelKey: 'bond.legend.freeElectron' },
          { color: themeColors.textMuted, isHollow: false, labelKey: 'bond.legend.lonePair' },
          { color: themeColors.primary, isHollow: false, labelKey: 'bond.legend.bond' },
        ];
    legendEntries.forEach((entry, entryIndex) => {
      const row = legendRows[entryIndex];
      if (row === undefined) {
        return;
      }
      const marker = this.add.circle(row.x + 10, row.y, 8, toColorNumber(entry.color));
      if (entry.isHollow) {
        marker.setFillStyle(0, 0).setStrokeStyle(2, toColorNumber(entry.color));
      }
      this.add
        .text(row.x + 30, row.y, translate(entry.labelKey), {
          fontFamily,
          fontSize: `${this.layout.fontSizes.legend}px`,
          color: themeColors.textPrimary,
          wordWrap: { width: this.layout.legendTextWidth },
        })
        .setOrigin(0, 0.5);
    });
  }

  /** Zoom da molécula: o maior que cabe na área, sem passar do máximo do layout. */
  private findMoleculeScale(): number {
    const atomReach = bondAtomRadius + 34;
    const widestOffset = Math.max(...this.level.atoms.map((atom) => Math.abs(atom.offsetX)));
    const tallestOffset = Math.max(...this.level.atoms.map((atom) => Math.abs(atom.offsetY)));
    const { halfWidth, halfHeight, maximumScale } = this.layout.moleculeArea;
    return Math.min(
      maximumScale,
      halfWidth / (widestOffset + atomReach),
      halfHeight / (tallestOffset + atomReach),
    );
  }

  private createAtoms(): void {
    const center = this.layout.moleculeCenter;
    this.moleculeScale = this.findMoleculeScale();
    this.atoms = this.level.atoms.map((placement, atomIndex) => {
      const element = getElementBySymbol(placement.symbol);
      const isMetal = classifyBondingRole(element) === 'metal';
      const position = {
        x: center.x + placement.offsetX * this.moleculeScale,
        y: center.y + placement.offsetY * this.moleculeScale,
      };
      const view = new BondAtomView(this, position.x, position.y, {
        symbol: element.symbol,
        isMetal,
        scale: this.moleculeScale,
      });
      view.touchArea.on('pointerdown', () => this.pressAtom(atomIndex));
      view.touchArea.on('pointerup', () => this.releaseOnAtom(atomIndex));
      return {
        element,
        view,
        position,
        isMetal,
        valenceElectrons: countValenceElectrons(element.group),
        electronsToComplete: isMetal
          ? countValenceElectrons(element.group)
          : countElectronsToCompleteShell(element),
      };
    });
  }

  private createBottomControls(): void {
    this.add
      .text(
        this.layout.hint.x,
        this.layout.hint.y,
        translate(this.isIonic ? 'bond.hint.ionic' : 'bond.hint.covalent'),
        {
          fontFamily,
          fontSize: `${this.layout.fontSizes.hint}px`,
          color: themeColors.textMuted,
          align: 'center',
          wordWrap: { width: this.layout.hintWidth },
        },
      )
      .setOrigin(0.5);
    const resetBonding = (): void => {
      if (!this.isLevelFinished) {
        soundService.playParticleRemoved();
        this.resetBonds();
        this.speakTutorialStep();
      }
    };
    if (this.layout.isPortrait) {
      createPortraitActionRow(this, {
        positionY: this.layout.confirmButton.y,
        leadingButton: {
          label: translate('bond.reset'),
          width: portraitResetButtonWidth,
          onClick: resetBonding,
        },
        confirmButton: { label: translate('level.confirm'), onClick: () => this.confirmAttempt() },
      });
      return;
    }
    createButton(this, this.layout.resetButton.x, this.layout.resetButton.y, {
      label: translate('bond.reset'),
      variant: 'secondary',
      fontSize: 26,
      onClick: resetBonding,
    });
    createButton(this, this.layout.confirmButton.x, this.layout.confirmButton.y, {
      label: translate('level.confirm'),
      variant: 'accent',
      fontSize: 34,
      onClick: () => this.confirmAttempt(),
    });
  }

  /** Arrastar de um átomo a outro desenha uma linha até o dedo. */
  private listenToDrag(): void {
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.dragLine.clear();
      const selectedAtom = this.findSelectedAtom();
      if (selectedAtom === undefined || !pointer.isDown) {
        return;
      }
      this.dragLine
        .lineStyle(4, toColorNumber(themeColors.electronReceived), 0.7)
        .lineBetween(
          selectedAtom.position.x,
          selectedAtom.position.y,
          pointer.worldX,
          pointer.worldY,
        );
    });
    this.input.on(
      'pointerup',
      (_pointer: Phaser.Input.Pointer, objectsUnderPointer: Phaser.GameObjects.GameObject[]) => {
        this.dragLine.clear();
        // Tocar no fundo desfaz a seleção (exceto logo após escolher o átomo).
        if (objectsUnderPointer.length === 0 && !this.wasSelectedOnThisPress) {
          this.selectAtom(undefined);
        }
        this.wasSelectedOnThisPress = false;
      },
    );
  }

  private findSelectedAtom(): BondAtom | undefined {
    return this.selectedAtomIndex === undefined ? undefined : this.atoms[this.selectedAtomIndex];
  }

  private pressAtom(atomIndex: number): void {
    if (this.isLevelFinished || this.selectedAtomIndex !== undefined) {
      return;
    }
    soundService.playClick();
    this.selectAtom(atomIndex);
    this.wasSelectedOnThisPress = true;
    this.speakTutorialStep();
  }

  private releaseOnAtom(atomIndex: number): void {
    if (this.isLevelFinished || this.selectedAtomIndex === undefined) {
      return;
    }
    if (this.selectedAtomIndex === atomIndex) {
      // Segundo toque no mesmo átomo: desfaz a seleção.
      if (!this.wasSelectedOnThisPress) {
        this.selectAtom(undefined);
        this.speakTutorialStep();
      }
      return;
    }
    const firstAtomIndex = this.selectedAtomIndex;
    this.selectAtom(undefined);
    if (this.isIonic) {
      this.tryTransferElectron(firstAtomIndex, atomIndex);
    } else {
      this.tryAddBond(firstAtomIndex, atomIndex);
    }
  }

  private selectAtom(atomIndex: number | undefined): void {
    this.selectedAtomIndex = atomIndex;
    this.atoms.forEach((atom, index) => atom.view.setSelected(index === atomIndex));
  }

  private tryTransferElectron(donorIndex: number, receiverIndex: number): void {
    const result = transferElectron(this.participants, donorIndex, receiverIndex);
    if (!result.isAccepted) {
      this.refuseMove(this.describeTransferRefusal(result.refusal, donorIndex, receiverIndex), [
        donorIndex,
        receiverIndex,
      ]);
      return;
    }
    this.participants = result.participants;
    this.flyElectron(donorIndex, receiverIndex);
    soundService.playParticleAdded(this.countTransferredElectrons());
  }

  private tryAddBond(atomIndex: number, otherAtomIndex: number): void {
    const result = addBond(this.listBondCapacities(), this.bonds, atomIndex, otherAtomIndex);
    if (!result.isAccepted) {
      const blamedAtomIndex = result.atomIndex ?? atomIndex;
      this.refuseMove(this.describeBondRefusal(result.refusal, blamedAtomIndex), [blamedAtomIndex]);
      return;
    }
    this.bonds = result.bonds;
    soundService.playParticleAdded(this.bonds.length);
    this.refreshAtoms();
    this.speakTutorialStep();
  }

  /** Jogada que a química não permite: o Bóris explica e conta como erro (fora do tutorial). */
  private refuseMove(message: string | undefined, atomIndexes: readonly number[]): void {
    if (message === undefined) {
      return;
    }
    this.countMistake();
    soundService.playMistake();
    this.mascot.say(message, 'sad');
    for (const atomIndex of atomIndexes) {
      this.atoms[atomIndex]?.view.shake();
    }
  }

  private countMistake(): void {
    if (this.level.isTutorial !== true) {
      this.mistakeCount += 1;
    }
  }

  private describeTransferRefusal(
    refusal: ElectronTransferRefusal,
    donorIndex: number,
    receiverIndex: number,
  ): string | undefined {
    const donorSymbol = this.atoms[donorIndex]?.element.symbol ?? '';
    const receiverSymbol = this.atoms[receiverIndex]?.element.symbol ?? '';
    switch (refusal) {
      case 'same-atom':
        return undefined;
      case 'donor-is-nonmetal':
        return translate('bond.refusal.donorIsNonmetal', { symbol: donorSymbol });
      case 'receiver-is-metal':
        return translate('bond.refusal.receiverIsMetal', { symbol: receiverSymbol });
      case 'donor-has-no-electrons':
        return translate('bond.refusal.donorEmpty', { symbol: donorSymbol });
      case 'receiver-is-full':
        return translate('bond.refusal.receiverFull', { symbol: receiverSymbol });
    }
  }

  private describeBondRefusal(refusal: BondRefusal, atomIndex: number): string | undefined {
    const atom = this.atoms[atomIndex];
    switch (refusal) {
      case 'same-atom':
        return undefined;
      case 'atom-is-full':
        return translate('bond.refusal.atomFull', {
          symbol: atom?.element.symbol ?? '',
          bonds: describeBondCount(atom?.electronsToComplete ?? 0),
        });
      case 'maximum-order':
        return translate('bond.refusal.maximumOrder');
    }
  }

  private countTransferredElectrons(): number {
    return this.participants
      .filter((participant) => participant.role === 'metal')
      .reduce((total, participant) => total + participant.transferredElectrons, 0);
  }

  /** O elétron voa do metal até a vaga do ametal; só então os pontinhos mudam. */
  private flyElectron(donorIndex: number, receiverIndex: number): void {
    const donor = this.atoms[donorIndex];
    const receiver = this.atoms[receiverIndex];
    if (donor === undefined || receiver === undefined) {
      return;
    }
    const flyingElectron = this.add
      .circle(donor.position.x, donor.position.y, 9, toColorNumber(themeColors.electron))
      .setDepth(20);
    this.tweens.add({
      targets: flyingElectron,
      x: receiver.position.x,
      y: receiver.position.y,
      duration: electronFlightMilliseconds,
      ease: 'Quad.easeIn',
      onComplete: () => {
        flyingElectron.destroy();
        this.refreshAtoms();
        this.speakTutorialStep();
      },
    });
  }

  private listBondCapacities(): number[] {
    return this.atoms.map((atom) => atom.electronsToComplete);
  }

  private resetBonds(): void {
    this.participants = this.atoms.map((atom) =>
      createIonicParticipant(atom.isMetal ? 'metal' : 'nonmetal', atom.electronsToComplete),
    );
    this.bonds = [];
    this.selectAtom(undefined);
    this.refreshAtoms();
  }

  private refreshAtoms(): void {
    if (this.isIonic) {
      this.refreshIonicAtoms();
    } else {
      this.refreshCovalentAtoms();
    }
  }

  private refreshIonicAtoms(): void {
    this.atoms.forEach((atom, atomIndex) => {
      const participant = this.participants[atomIndex];
      if (participant === undefined) {
        return;
      }
      atom.view.showDots(
        layoutIonicDots({
          valenceElectrons: atom.valenceElectrons,
          receivedElectrons: atom.isMetal ? 0 : participant.transferredElectrons,
          donatedElectrons: atom.isMetal ? participant.transferredElectrons : 0,
          isMetal: atom.isMetal,
        }),
      );
      atom.view.setCharge(getIonicCharge(participant));
    });
  }

  private refreshCovalentAtoms(): void {
    const capacities = this.listBondCapacities();
    const freeElectronCounts = this.atoms.map((_, atomIndex) =>
      countFreeElectrons(capacities, this.bonds, atomIndex),
    );
    this.atoms.forEach((atom, atomIndex) => {
      const bondedSides = this.bonds
        .filter((bond) => bond.firstAtomIndex === atomIndex || bond.secondAtomIndex === atomIndex)
        .map((bond) => {
          const partnerIndex =
            bond.firstAtomIndex === atomIndex ? bond.secondAtomIndex : bond.firstAtomIndex;
          const partner = this.atoms[partnerIndex];
          return this.findSideToward(atom.position, partner?.position ?? atom.position);
        });
      const partner = this.findNearestAtomWithFreeElectrons(atomIndex, freeElectronCounts);
      const target = partner?.position ?? this.findMoleculeCentroid();
      const towardMolecule = { x: target.x - atom.position.x, y: target.y - atom.position.y };
      const isCentralAtom = Math.hypot(towardMolecule.x, towardMolecule.y) < 1;
      atom.view.showDots(
        layoutCovalentDots({
          freeElectrons: freeElectronCounts[atomIndex] ?? 0,
          lonePairs: (atom.valenceElectrons - atom.electronsToComplete) / 2,
          bondedSides,
          towardMolecule: isCentralAtom ? { x: 1, y: 0 } : towardMolecule,
        }),
      );
    });
    this.drawBonds();
  }

  /** Os elétrons livres viram para o vizinho mais próximo que também ainda pode ligar. */
  private findNearestAtomWithFreeElectrons(
    atomIndex: number,
    freeElectronCounts: readonly number[],
  ): BondAtom | undefined {
    const atom = this.atoms[atomIndex];
    if (atom === undefined) {
      return undefined;
    }
    const distanceTo = (other: BondAtom): number =>
      Math.hypot(other.position.x - atom.position.x, other.position.y - atom.position.y);
    return this.atoms
      .filter(
        (_, otherIndex) => otherIndex !== atomIndex && (freeElectronCounts[otherIndex] ?? 0) > 0,
      )
      .sort((first, second) => distanceTo(first) - distanceTo(second))[0];
  }

  private findSideToward(from: ScreenPosition, to: ScreenPosition): LewisSide {
    return findNearestSide({ x: to.x - from.x, y: to.y - from.y });
  }

  private findMoleculeCentroid(): ScreenPosition {
    const total = this.atoms.reduce(
      (sum, atom) => ({ x: sum.x + atom.position.x, y: sum.y + atom.position.y }),
      { x: 0, y: 0 },
    );
    return { x: total.x / this.atoms.length, y: total.y / this.atoms.length };
  }

  /** Um traço por par compartilhado; tocar no meio da ligação desfaz um traço. */
  private drawBonds(): void {
    this.bondGraphics.clear();
    for (const touchArea of this.bondTouchAreas) {
      touchArea.destroy();
    }
    this.bondTouchAreas = this.bonds.map((bond) => {
      const from = this.atoms[bond.firstAtomIndex]?.position ?? { x: 0, y: 0 };
      const to = this.atoms[bond.secondAtomIndex]?.position ?? { x: 0, y: 0 };
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      const unitX = (to.x - from.x) / length;
      const unitY = (to.y - from.y) / length;
      const trim = (bondAtomRadius + 6) * this.moleculeScale;
      for (let lineIndex = 0; lineIndex < bond.order; lineIndex += 1) {
        const offset = (lineIndex - (bond.order - 1) / 2) * bondLineSpacing * this.moleculeScale;
        this.bondGraphics
          .lineStyle(5 * this.moleculeScale, toColorNumber(themeColors.primary), 1)
          .lineBetween(
            from.x + unitX * trim - unitY * offset,
            from.y + unitY * trim + unitX * offset,
            to.x - unitX * trim - unitY * offset,
            to.y - unitY * trim + unitX * offset,
          );
      }
      // A área da ligação começa onde termina a área de toque dos átomos.
      const atomTouchHalfSize = (bondAtomTouchAreaSize / 2) * this.moleculeScale;
      const touchArea = createBondTouchZone(this, from, to, atomTouchHalfSize);
      touchArea.on('pointerup', () => this.weakenBond(bond));
      return touchArea;
    });
  }

  private weakenBond(bond: CovalentBond): void {
    if (this.isLevelFinished || this.selectedAtomIndex !== undefined) {
      return;
    }
    soundService.playParticleRemoved();
    this.bonds = removeBond(this.bonds, bond.firstAtomIndex, bond.secondAtomIndex);
    this.refreshAtoms();
  }

  private showLessonsThenStart(): void {
    const lessonIds = this.level.lessonIds ?? [];
    const isFirstTime = !isLevelCompleted(saveService.loadProgress(), this.level.id);
    if (lessonIds.length === 0 || !isFirstTime) {
      this.startLevel();
      return;
    }
    new LessonSequence(this, {
      cardIds: lessonIds,
      finishLabelKey: 'lesson.play',
      canSkip: false,
      isOverlay: true,
      onFinish: () => this.startLevel(),
    });
  }

  private startLevel(): void {
    if (this.level.isTutorial === true) {
      this.speakTutorialStep();
      return;
    }
    this.mascot.say(localize(this.level.intro ?? this.level.name), 'idle');
  }

  /** Tutorial: o Bóris diz o próximo toque e o átomo certo pulsa. */
  private speakTutorialStep(): void {
    if (this.level.isTutorial !== true || this.isLevelFinished) {
      return;
    }
    const isReady = this.isIonic
      ? findIncompleteParticipant(this.participants) === undefined
      : evaluateMolecule(this.listBondCapacities(), this.bonds).kind === 'complete';
    let hintedAtomIndex: number | undefined;
    if (isReady) {
      this.mascot.say(
        translate(this.isIonic ? 'tutorial.ionic.ready' : 'tutorial.covalent.ready'),
        'happy',
      );
    } else if (this.selectedAtomIndex === undefined) {
      hintedAtomIndex = this.isIonic ? this.atoms.findIndex((atom) => atom.isMetal) : 0;
      this.mascot.say(
        translate(this.isIonic ? 'tutorial.ionic.start' : 'tutorial.covalent.start'),
        'idle',
      );
    } else {
      hintedAtomIndex = this.isIonic
        ? this.atoms.findIndex((atom) => !atom.isMetal)
        : this.atoms.findIndex((_, index) => index !== this.selectedAtomIndex);
      this.mascot.say(
        translate(this.isIonic ? 'tutorial.ionic.selected' : 'tutorial.covalent.selected'),
        'curious',
      );
    }
    this.atoms.forEach((atom, atomIndex) => atom.view.setHinted(atomIndex === hintedAtomIndex));
  }

  private confirmAttempt(): void {
    if (this.isLevelFinished) {
      return;
    }
    const problem = this.isIonic ? this.describeIonicProblem() : this.describeCovalentProblem();
    if (problem === undefined) {
      this.completeLevel();
      return;
    }
    this.countMistake();
    soundService.playMistake();
    this.mascot.say(problem.message, 'sad');
    if (problem.atomIndex !== undefined) {
      this.atoms[problem.atomIndex]?.view.shake();
    }
  }

  private describeIonicProblem(): { message: string; atomIndex?: number } | undefined {
    const atomIndex = findIncompleteParticipant(this.participants);
    if (atomIndex === undefined) {
      return undefined;
    }
    const atom = this.atoms[atomIndex];
    const participant = this.participants[atomIndex];
    if (atom === undefined || participant === undefined) {
      return undefined;
    }
    const missingElectrons = participant.electronCapacity - participant.transferredElectrons;
    return {
      atomIndex,
      message: translate(atom.isMetal ? 'bond.confirm.metalLeft' : 'bond.confirm.nonmetalLeft', {
        symbol: atom.element.symbol,
        electrons: `${missingElectrons} ${nameParticleCount('electronCount', missingElectrons)}`,
      }),
    };
  }

  private describeCovalentProblem(): { message: string; atomIndex?: number } | undefined {
    const capacities = this.listBondCapacities();
    const evaluation = evaluateMolecule(capacities, this.bonds);
    switch (evaluation.kind) {
      case 'complete':
        return undefined;
      case 'disconnected':
        return { message: translate('bond.confirm.disconnected') };
      case 'free-electrons': {
        const atom = this.atoms[evaluation.atomIndex];
        const freeElectrons = countFreeElectrons(capacities, this.bonds, evaluation.atomIndex);
        return {
          atomIndex: evaluation.atomIndex,
          message: translate('bond.confirm.freeElectrons', {
            symbol: atom?.element.symbol ?? '',
            electrons: `${freeElectrons} ${nameParticleCount('electronCount', freeElectrons)}`,
          }),
        };
      }
    }
  }

  private completeLevel(): void {
    this.isLevelFinished = true;
    this.selectAtom(undefined);
    this.atoms.forEach((atom) => atom.view.setHinted(false));
    soundService.playVictory();
    this.celebrate();
    this.mascot.say(translate(Phaser.Utils.Array.GetRandom([...cheerKeys])), 'celebrating');

    const stars = calculateStarRating(this.mistakeCount);
    const previousProgress = saveService.loadProgress();
    const isFirstCompletion = !isLevelCompleted(previousProgress, this.level.id);
    const completion = recordLevelCompletion(previousProgress, { levelId: this.level.id, stars });
    saveService.saveProgress(completion.updatedProgress);
    const hasNextLevel = hasNextCampaignLevel(this.levelIndex);

    this.time.delayedCall(resultPanelDelayMilliseconds, () => {
      showLevelResultPanel(this, {
        titleKey: 'result.bondSuccess',
        stars,
        featuredFact: { headline: this.level.formula, text: localize(this.level.curiosity) },
        highlightLine: isFirstCompletion ? describeUnlockedWorld(this.levelIndex) : undefined,
        onNext: hasNextLevel ? () => startCampaignLevel(this, this.levelIndex + 1) : undefined,
        closingMessage: translate('result.allLevelsDone'),
        onRetry: () => startCampaignLevel(this, this.levelIndex),
        onMenu: () => this.scene.start(SceneKeys.Menu),
      });
    });
  }

  private celebrate(): void {
    const center = this.layout.moleculeCenter;
    const celebrationEmitter = this.add.particles(center.x, center.y, textureKeys.spark, {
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

  /** Lembrete da lição por cima da fase: nada do que foi feito se perde. */
  private openLessonReminder(): void {
    if (this.isLevelFinished) {
      return;
    }
    new LessonSequence(this, {
      cardIds: this.isIonic ? ['ionicBond', 'ionicFormula'] : ['covalentBond', 'covalentValence'],
      finishLabelKey: 'lesson.gotIt',
      canSkip: false,
      isOverlay: true,
      onFinish: () => undefined,
    });
  }
}

function describeBondCount(bondCount: number): string {
  return bondCount === 1
    ? translate('bond.count.one')
    : translate('bond.count.other', { count: bondCount });
}

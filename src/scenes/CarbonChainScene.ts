import Phaser from 'phaser';
import { campaignLevels } from '../content/contentRepository';
import { SceneKeys, type CarbonChainSceneData } from '../config/sceneKeys';
import {
  fontFamily,
  portraitFontSizes,
  portraitMetrics,
  textureKeys,
  themeColors,
  toColorNumber,
} from '../config/theme';
import {
  addCarbon,
  canRemoveCarbon,
  classifyHydrocarbon,
  countHydrogens,
  createSingleCarbonChain,
  cycleBondOrder,
  formatCarbonGroup,
  formatMolecularFormula,
  isSameHydrocarbon,
  listOpenCells,
  maximumNamedCarbonCount,
  nameLinearHydrocarbon,
  removeCarbon,
  summarizeChain,
  type CarbonChain,
  type GridCell,
  type HydrocarbonClass,
  type HydrocarbonName,
  type NamingVocabulary,
  type OpenCell,
  type Unsaturation,
} from '../domain/carbon/carbonChain';
import { isCarbonLevel, type CarbonLevelDefinition } from '../domain/level/LevelDefinition';
import { isLevelCompleted, recordLevelCompletion } from '../domain/progression/PlayerProgress';
import { calculateStarRating } from '../domain/progression/starRating';
import { localize, translate, type TranslationKey } from '../services/i18n/i18n';
import { saveService, soundService, toggleSoundMuted } from '../services/serviceRegistry';
import { createBondTouchZone } from '../ui/bondTouchZone';
import { createButton } from '../ui/Button';
import { ChoiceChip } from '../ui/carbon/ChoiceChip';
import { NameSlots, type NamePart } from '../ui/carbon/NameSlots';
import { byOrientation, isPortraitLayout } from '../ui/layout';
import {
  createLevelTopBar,
  createPortraitActionRow,
  measurePortraitLevelFrame,
} from '../ui/levelFrame';
import { LessonSequence } from '../ui/lessons/LessonSequence';
import { showLevelResultPanel } from '../ui/LevelResultPanel';
import { Mascot } from '../ui/mascot/Mascot';
import { createPanel } from '../ui/Panel';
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

interface PanelBox extends ScreenPosition {
  readonly width: number;
  readonly height: number;
}

interface ChainGrid {
  readonly center: ScreenPosition;
  readonly cellWidth: number;
  readonly cellHeight: number;
}

interface CarbonChainLayout {
  readonly isPortrait: boolean;
  readonly soundButtonX: number;
  readonly helpButtonX: number;
  readonly menuButtonX: number;
  readonly mission: ScreenPosition;
  readonly missionFontSize: number;
  readonly mascot: ScreenPosition;
  readonly mascotBubbleWidth: number;
  readonly targetPanel: PanelBox;
  readonly targetTitle: ScreenPosition;
  readonly targetDetail: ScreenPosition;
  readonly livePanel: PanelBox;
  readonly liveLabel: ScreenPosition;
  readonly liveFormula: ScreenPosition;
  readonly liveClass: ScreenPosition;
  readonly buildGrid: ChainGrid;
  readonly nameGrid: ChainGrid;
  readonly carbonRadius: number;
  readonly carbonFontSize: number;
  readonly namePreview: ScreenPosition;
  readonly chipRowLabelX: number;
  readonly chipRowCenterX: number;
  readonly chipRowYs: readonly number[];
  readonly chipWidth: number;
  readonly chipHeight: number;
  readonly chipFontSize: number;
  readonly chipGap: number;
  /** Em pé, o nome da fileira fica acima das peças, que ocupam a largura toda. */
  readonly chipLabelOffsetY: number;
  readonly hint: ScreenPosition;
  readonly resetButton: ScreenPosition;
  readonly confirmButton: ScreenPosition;
  readonly nameConfirmButton: ScreenPosition;
  readonly fontSizes: {
    readonly targetDetail: number;
    readonly liveLabel: number;
    readonly liveClass: number;
    readonly chipLabel: number;
    readonly hint: number;
  };
}

const landscapeLayout: CarbonChainLayout = {
  isPortrait: false,
  soundButtonX: 975,
  helpButtonX: 1095,
  menuButtonX: 90,
  mission: { x: 640, y: 40 },
  missionFontSize: 34,
  mascot: { x: 425, y: 118 },
  mascotBubbleWidth: 430,
  targetPanel: { x: 190, y: 215, width: 330, height: 230 },
  targetTitle: { x: 190, y: 195 },
  targetDetail: { x: 190, y: 270 },
  livePanel: { x: 190, y: 455, width: 330, height: 180 },
  liveLabel: { x: 190, y: 395 },
  liveFormula: { x: 190, y: 452 },
  liveClass: { x: 190, y: 510 },
  buildGrid: { center: { x: 790, y: 360 }, cellWidth: 132, cellHeight: 112 },
  nameGrid: { center: { x: 790, y: 265 }, cellWidth: 132, cellHeight: 110 },
  carbonRadius: 38,
  carbonFontSize: 26,
  namePreview: { x: 790, y: 395 },
  chipRowLabelX: 470,
  chipRowCenterX: 830,
  chipRowYs: [470, 538, 606],
  chipWidth: 96,
  chipHeight: 54,
  chipFontSize: 26,
  chipGap: 12,
  chipLabelOffsetY: 0,
  hint: { x: 790, y: 575 },
  resetButton: { x: 870, y: 668 },
  confirmButton: { x: 1110, y: 668 },
  nameConfirmButton: { x: 1150, y: 668 },
  fontSizes: { targetDetail: 21, liveLabel: 19, liveClass: 21, chipLabel: 19, hint: 18 },
};

const portraitTargetPanelHeight = 150;
const portraitLivePanelHeight = 90;
const portraitHintHeight = 72;
const portraitChipRowSpacing = 124;
const portraitChipHeight = 76;
const portraitChipGap = 10;
const portraitChipLabelOffsetY = -68;
const portraitNamePreviewHeight = 84;
const portraitNameGridCellHeightRange = { minimum: 76, maximum: 110 };
const portraitResetButtonWidth = 230;

/**
 * Celular em pé: alvo (e, ao montar, a fórmula ao vivo) em faixas abaixo do Bóris,
 * cadeia no meio e, perto do polegar, as peças do nome ou a dica e a linha de ação.
 */
function createPortraitLayout(): CarbonChainLayout {
  const frame = measurePortraitLevelFrame();
  const { sideMargin, contentWidth, gap } = portraitMetrics;
  const designWidth = sideMargin * 2 + contentWidth;
  const centerX = designWidth / 2;
  const targetCenterY = frame.contentTop + portraitTargetPanelHeight / 2;
  const targetBottom = frame.contentTop + portraitTargetPanelHeight;
  const liveCenterY = targetBottom + gap + portraitLivePanelHeight / 2;
  const liveBottom = targetBottom + gap + portraitLivePanelHeight;
  const hintY = frame.actionRowTop - portraitHintHeight / 2;
  const buildGridCenterY = (liveBottom + gap + hintY - portraitHintHeight / 2 - gap) / 2;

  const lastChipRowY = frame.actionRowTop - portraitChipHeight / 2 - 4;
  const chipRowYs = [2, 1, 0].map((rowsAbove) => lastChipRowY - rowsAbove * portraitChipRowSpacing);
  const firstChipRowY = chipRowYs[0] ?? lastChipRowY;
  const namePreviewY =
    firstChipRowY + portraitChipLabelOffsetY - 24 - portraitNamePreviewHeight / 2;
  const nameGridTop = targetBottom + gap;
  const nameGridBottom = namePreviewY - portraitNamePreviewHeight / 2;
  const nameGridCellHeight = Phaser.Math.Clamp(
    (nameGridBottom - nameGridTop) / 3,
    portraitNameGridCellHeightRange.minimum,
    portraitNameGridCellHeightRange.maximum,
  );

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
      x: centerX,
      y: targetCenterY,
      width: contentWidth,
      height: portraitTargetPanelHeight,
    },
    // Empilhado: a instrução em cima, o nome ou a fórmula grande embaixo.
    targetTitle: { x: centerX, y: frame.contentTop + 96 },
    targetDetail: { x: centerX, y: frame.contentTop + 34 },
    livePanel: { x: centerX, y: liveCenterY, width: contentWidth, height: portraitLivePanelHeight },
    liveLabel: { x: 130, y: liveCenterY },
    liveFormula: { x: centerX, y: liveCenterY },
    liveClass: { x: 580, y: liveCenterY },
    buildGrid: { center: { x: centerX, y: buildGridCenterY }, cellWidth: 100, cellHeight: 120 },
    nameGrid: {
      center: { x: centerX, y: (nameGridTop + nameGridBottom) / 2 },
      cellWidth: 112,
      cellHeight: nameGridCellHeight,
    },
    carbonRadius: 40,
    carbonFontSize: 28,
    namePreview: { x: centerX, y: namePreviewY },
    chipRowLabelX: sideMargin,
    chipRowCenterX: centerX,
    chipRowYs,
    chipWidth:
      (contentWidth - (maximumNamedCarbonCount - 1) * portraitChipGap) / maximumNamedCarbonCount,
    chipHeight: portraitChipHeight,
    chipFontSize: portraitFontSizes.body,
    chipGap: portraitChipGap,
    chipLabelOffsetY: portraitChipLabelOffsetY,
    hint: { x: centerX, y: hintY },
    resetButton: { x: 0, y: frame.actionRowY },
    confirmButton: { x: 0, y: frame.actionRowY },
    nameConfirmButton: { x: 0, y: frame.actionRowY },
    fontSizes: { targetDetail: 26, liveLabel: 22, liveClass: 26, chipLabel: 22, hint: 24 },
  };
}

/** Grade de montagem: 7 colunas (até 6 carbonos em fila) e 3 linhas (galhos em cima e embaixo). */
const buildGridSize = { columns: 7, rows: 3 };
const startingCell: GridCell = { column: 1, row: 1 };
const resultPanelDelayMilliseconds = 900;
const bondLineSpacing = 9;
const ghostRadius = 22;
/** O encaixe vazio aceita toque na célula inteira, menos uma folga entre células. */
const ghostTouchMargin = 8;
const cheerKeys = ['mascot.cheer.first', 'mascot.cheer.second', 'mascot.cheer.third'] as const;

const prefixKeys = [
  'carbon.prefix.one',
  'carbon.prefix.two',
  'carbon.prefix.three',
  'carbon.prefix.four',
  'carbon.prefix.five',
  'carbon.prefix.six',
] as const satisfies readonly TranslationKey[];

const infixKeys: Readonly<Record<Unsaturation, TranslationKey>> = {
  none: 'carbon.infix.none',
  double: 'carbon.infix.double',
  triple: 'carbon.infix.triple',
};

const classKeys: Readonly<Record<HydrocarbonClass, TranslationKey>> = {
  alkane: 'carbon.class.alkane',
  alkene: 'carbon.class.alkene',
  alkyne: 'carbon.class.alkyne',
  other: 'carbon.class.other',
};

const unsaturations: readonly Unsaturation[] = ['none', 'double', 'triple'];

function createNamingVocabulary(): NamingVocabulary {
  return {
    prefixes: prefixKeys.map((key) => translate(key)),
    infixes: {
      none: translate(infixKeys.none),
      double: translate(infixKeys.double),
      triple: translate(infixKeys.triple),
    },
    suffix: translate('carbon.suffix'),
  };
}

/** Resposta do Bóris ao Confirmar: só conta erro se a química estiver errada. */
interface ConfirmProblem {
  readonly message: string;
  readonly isMistake: boolean;
}

/** Peças que o jogador escolheu para o nome; undefined = ainda não escolheu. */
interface NameChoice {
  carbonCount?: number;
  unsaturation?: Unsaturation;
  position?: number;
}

/**
 * Mundo 4: química do carbono. Na tarefa build, o jogador monta a cadeia pelo nome;
 * na tarefa name, vê a cadeia e monta o nome (prefixo, posição da insaturação e infixo).
 */
/** Posição da fase, à direita do Voltar (deitado). */
const landscapeStageLabelX = 172;

export class CarbonChainScene extends Phaser.Scene {
  private layout: CarbonChainLayout = landscapeLayout;
  private levelIndex = 0;
  private level!: CarbonLevelDefinition;
  private chain: CarbonChain = createSingleCarbonChain(startingCell);
  private mistakeCount = 0;
  private isLevelFinished = false;
  private mascot!: Mascot;
  private chainObjects: Phaser.GameObjects.GameObject[] = [];
  private hintTweens: Phaser.Tweens.Tween[] = [];
  private liveFormulaText?: Phaser.GameObjects.Text;
  private liveClassText?: Phaser.GameObjects.Text;
  private namePreview?: NameSlots;
  private nameChoice: NameChoice = {};
  private vocabulary!: NamingVocabulary;

  constructor() {
    super(SceneKeys.CarbonChain);
  }

  init(sceneData: CarbonChainSceneData): void {
    this.levelIndex = Phaser.Math.Clamp(sceneData.levelIndex, 0, campaignLevels.length - 1);
    const level = campaignLevels[this.levelIndex];
    if (level === undefined || !isCarbonLevel(level)) {
      throw new Error(`A fase ${this.levelIndex} não é de química do carbono`);
    }
    this.level = level;
    this.chain = createSingleCarbonChain(startingCell);
    this.mistakeCount = 0;
    this.isLevelFinished = false;
    this.chainObjects = [];
    this.hintTweens = [];
    this.nameChoice = {};
  }

  private get isBuildTask(): boolean {
    return this.level.task === 'build';
  }

  /** Nome certo da cadeia da fase (só existe para cadeia normal; as fases name são assim). */
  private get expectedName(): HydrocarbonName | undefined {
    return nameLinearHydrocarbon(this.level.structure);
  }

  private get needsPosition(): boolean {
    return this.expectedName?.position !== undefined;
  }

  create(): void {
    this.layout = isPortraitLayout() ? createPortraitLayout() : landscapeLayout;
    this.vocabulary = createNamingVocabulary();
    drawSceneBackground(this);
    if (this.layout.isPortrait) {
      createLevelTopBar(this, {
        title: describeCampaignPosition(this.levelIndex),
        hasUnsavedProgress: () =>
          !this.isLevelFinished && this.isBuildTask && this.chain.carbons.length > 1,
        onHelp: () => this.openLessonReminder(),
      });
    } else {
      this.createHeader();
    }
    this.createTargetPanel();
    if (this.isBuildTask) {
      this.createLivePanel();
      this.createBuildControls();
    } else {
      this.chain = this.level.structure;
      this.createNameControls();
    }
    this.mascot = new Mascot(this, this.layout.mascot.x, this.layout.mascot.y, {
      pixelScale: 3,
      bubbleMaximumWidth: this.layout.mascotBubbleWidth,
    });
    this.refreshChain();
    this.showLessonsThenStart();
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
    const missionText = this.isBuildTask
      ? translate('mission.carbonBuild', { name: localize(this.level.name) })
      : translate('mission.carbonName');
    this.add
      .text(this.layout.mission.x, this.layout.mission.y, missionText, {
        fontFamily,
        fontSize: `${this.layout.missionFontSize}px`,
        fontStyle: 'bold',
        color: themeColors.textPrimary,
        align: 'center',
        wordWrap: { width: 620 },
        padding: { x: 32, y: 32 },
      })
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

  /** Build: o nome a montar. Name: a fórmula molecular e a pergunta. */
  private createTargetPanel(): void {
    const { targetPanel, targetTitle, targetDetail } = this.layout;
    createPanel(this, targetPanel.x, targetPanel.y, targetPanel.width, targetPanel.height, {
      borderColor: themeColors.primary,
    });
    const title = this.isBuildTask
      ? localize(this.level.name)
      : formatMolecularFormula(this.level.structure);
    this.add
      .text(targetTitle.x, targetTitle.y, title, {
        fontFamily,
        fontSize: this.isBuildTask ? '44px' : '60px',
        fontStyle: 'bold',
        color: themeColors.primary,
        align: 'center',
        wordWrap: { width: byOrientation(310, 320) },
      })
      .setOrigin(0.5);
    this.add
      .text(
        targetDetail.x,
        targetDetail.y,
        translate(this.isBuildTask ? 'carbon.task.build' : 'carbon.task.name'),
        {
          fontFamily,
          fontSize: `${this.layout.fontSizes.targetDetail}px`,
          fontStyle: 'bold',
          color: themeColors.textSecondary,
          align: 'center',
          wordWrap: { width: 300 },
        },
      )
      .setOrigin(0.5);
  }

  /** Fórmula e classe do que o jogador montou, ao vivo. */
  private createLivePanel(): void {
    const { livePanel, liveLabel, liveFormula, liveClass } = this.layout;
    createPanel(this, livePanel.x, livePanel.y, livePanel.width, livePanel.height);
    this.add
      .text(liveLabel.x, liveLabel.y, translate('carbon.live.label'), {
        fontFamily,
        fontSize: `${this.layout.fontSizes.liveLabel}px`,
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);
    this.liveFormulaText = this.add
      .text(liveFormula.x, liveFormula.y, '', {
        fontFamily,
        fontSize: '40px',
        fontStyle: 'bold',
        color: themeColors.textPrimary,
      })
      .setOrigin(0.5);
    this.liveClassText = this.add
      .text(liveClass.x, liveClass.y, '', {
        fontFamily,
        fontSize: `${this.layout.fontSizes.liveClass}px`,
        fontStyle: 'bold',
        color: themeColors.textSecondary,
      })
      .setOrigin(0.5);
  }

  private createBuildControls(): void {
    this.add
      .text(this.layout.hint.x, this.layout.hint.y, translate('carbon.hint.build'), {
        fontFamily,
        fontSize: `${this.layout.fontSizes.hint}px`,
        color: themeColors.textMuted,
        align: 'center',
        wordWrap: { width: byOrientation(720, portraitMetrics.contentWidth) },
      })
      .setOrigin(0.5);
    const resetChain = (): void => {
      if (!this.isLevelFinished) {
        soundService.playParticleRemoved();
        this.chain = createSingleCarbonChain(startingCell);
        this.refreshChain();
        this.speakTutorialStep();
      }
    };
    if (this.layout.isPortrait) {
      createPortraitActionRow(this, {
        positionY: this.layout.confirmButton.y,
        leadingButton: {
          label: translate('bond.reset'),
          width: portraitResetButtonWidth,
          onClick: resetChain,
        },
        confirmButton: { label: translate('level.confirm'), onClick: () => this.confirmAttempt() },
      });
      return;
    }
    createButton(this, this.layout.resetButton.x, this.layout.resetButton.y, {
      label: translate('bond.reset'),
      variant: 'secondary',
      fontSize: 26,
      onClick: resetChain,
    });
    createButton(this, this.layout.confirmButton.x, this.layout.confirmButton.y, {
      label: translate('level.confirm'),
      variant: 'accent',
      fontSize: 34,
      onClick: () => this.confirmAttempt(),
    });
  }

  /**
   * Três fileiras de peças: prefixo, posição (só quando o nome leva número) e infixo.
   * Em pé, as fileiras usadas ficam encostadas no Confirmar, perto do polegar.
   */
  private createNameControls(): void {
    const rowCount = this.needsPosition ? 3 : 2;
    const chipRowYs = this.layout.isPortrait
      ? this.layout.chipRowYs.slice(this.layout.chipRowYs.length - rowCount)
      : this.layout.chipRowYs;
    const namePreview = this.layout.isPortrait
      ? {
          x: this.layout.namePreview.x,
          y:
            (chipRowYs[0] ?? 0) + this.layout.chipLabelOffsetY - 24 - portraitNamePreviewHeight / 2,
        }
      : this.layout.namePreview;
    this.namePreview = new NameSlots(this, namePreview.x, namePreview.y, byOrientation(42, 52));

    this.createChipRow(
      chipRowYs[0] ?? 0,
      'carbon.name.prefix',
      prefixKeys.map((key) => translate(key)),
      (choiceIndex) => {
        this.nameChoice.carbonCount = choiceIndex + 1;
      },
    );
    let infixRowY = chipRowYs[1] ?? 0;
    if (this.needsPosition) {
      const positionCount = this.level.structure.carbons.length - 1;
      this.createChipRow(
        chipRowYs[1] ?? 0,
        'carbon.name.position',
        Array.from({ length: positionCount }, (_, index) => String(index + 1)),
        (choiceIndex) => {
          this.nameChoice.position = choiceIndex + 1;
        },
      );
      infixRowY = chipRowYs[2] ?? 0;
    }
    this.createChipRow(
      infixRowY,
      'carbon.name.infix',
      unsaturations.map((unsaturation) => translate(infixKeys[unsaturation])),
      (choiceIndex) => {
        this.nameChoice.unsaturation = unsaturations[choiceIndex];
      },
    );

    if (this.layout.isPortrait) {
      createPortraitActionRow(this, {
        positionY: this.layout.nameConfirmButton.y,
        confirmButton: { label: translate('level.confirm'), onClick: () => this.confirmAttempt() },
      });
    } else {
      createButton(this, this.layout.nameConfirmButton.x, this.layout.nameConfirmButton.y, {
        label: translate('level.confirm'),
        variant: 'accent',
        fontSize: 34,
        onClick: () => this.confirmAttempt(),
      });
    }
    this.refreshNamePreview();
  }

  private createChipRow(
    rowY: number,
    labelKey: TranslationKey,
    labels: readonly string[],
    onChoose: (choiceIndex: number) => void,
  ): void {
    const { chipRowLabelX, chipRowCenterX, chipWidth, chipGap } = this.layout;
    this.add
      .text(chipRowLabelX, rowY + this.layout.chipLabelOffsetY, translate(labelKey), {
        fontFamily,
        fontSize: `${this.layout.fontSizes.chipLabel}px`,
        fontStyle: 'bold',
        color: themeColors.textMuted,
      })
      .setOrigin(byOrientation(1, 0), byOrientation(0.5, 0));
    const maximumChipsInRow = maximumNamedCarbonCount;
    const rowWidth = maximumChipsInRow * chipWidth + (maximumChipsInRow - 1) * chipGap;
    const firstChipX = chipRowCenterX - rowWidth / 2 + chipWidth / 2;
    const chips: ChoiceChip[] = labels.map(
      (label, choiceIndex) =>
        new ChoiceChip(this, firstChipX + choiceIndex * (chipWidth + chipGap), rowY, {
          label,
          width: chipWidth,
          height: this.layout.chipHeight,
          fontSize: this.layout.chipFontSize,
          onSelect: () => {
            if (this.isLevelFinished) {
              return;
            }
            soundService.playClick();
            onChoose(choiceIndex);
            chips.forEach((chip, index) => chip.setSelected(index === choiceIndex));
            this.refreshNamePreview();
          },
        }),
    );
  }

  /** Nome montado até agora, com encaixes vazios no que falta: [but]-[ ]-[en]o. */
  private refreshNamePreview(): void {
    const { carbonCount, unsaturation, position } = this.nameChoice;
    const parts: NamePart[] = [
      {
        kind: 'slot',
        text: carbonCount === undefined ? undefined : this.vocabulary.prefixes[carbonCount - 1],
        emptyWidthInCharacters: 3,
      },
    ];
    if (this.needsPosition) {
      parts.push(
        { kind: 'fixed', text: '-' },
        {
          kind: 'slot',
          text: position === undefined ? undefined : `${position}`,
          emptyWidthInCharacters: 1,
        },
        { kind: 'fixed', text: '-' },
      );
    }
    parts.push(
      {
        kind: 'slot',
        text: unsaturation === undefined ? undefined : this.vocabulary.infixes[unsaturation],
        emptyWidthInCharacters: 2,
      },
      { kind: 'fixed', text: this.vocabulary.suffix },
    );
    this.namePreview?.setParts(parts);
  }

  private get activeGrid(): ChainGrid {
    return this.isBuildTask ? this.layout.buildGrid : this.layout.nameGrid;
  }

  /**
   * Centro da casa na tela. A cadeia fica sempre centrada na horizontal e se
   * reposiciona conforme cresce; na montagem, as linhas seguem a grade.
   */
  private locateCell(cell: GridCell): ScreenPosition {
    const grid = this.activeGrid;
    const columns = this.chain.carbons.map((carbon) => carbon.column);
    const rows = this.chain.carbons.map((carbon) => carbon.row);
    const centerColumn = (Math.min(...columns) + Math.max(...columns)) / 2;
    const centerRow = this.isBuildTask
      ? (buildGridSize.rows - 1) / 2
      : (Math.min(...rows) + Math.max(...rows)) / 2;
    return {
      x: grid.center.x + (cell.column - centerColumn) * grid.cellWidth,
      y: grid.center.y + (cell.row - centerRow) * grid.cellHeight,
    };
  }

  /** Redesenha a cadeia inteira: ligações, carbonos e as casas livres com "+". */
  private refreshChain(): void {
    for (const chainObject of this.chainObjects) {
      chainObject.destroy();
    }
    this.chainObjects = [];
    this.drawBonds();
    this.drawCarbons();
    if (this.isBuildTask && !this.isLevelFinished) {
      this.drawOpenCells();
    }
    this.liveFormulaText?.setText(formatMolecularFormula(this.chain));
    this.liveClassText?.setText(translate(classKeys[classifyHydrocarbon(this.chain)]));
  }

  private drawBonds(): void {
    const bondGraphics = this.add.graphics();
    this.chainObjects.push(bondGraphics);
    this.chain.bonds.forEach((bond, bondIndex) => {
      const from = this.locateCell(this.chain.carbons[bond.firstCarbonIndex] ?? startingCell);
      const to = this.locateCell(this.chain.carbons[bond.secondCarbonIndex] ?? startingCell);
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      const unitX = (to.x - from.x) / length;
      const unitY = (to.y - from.y) / length;
      for (let lineIndex = 0; lineIndex < bond.order; lineIndex += 1) {
        const offset = (lineIndex - (bond.order - 1) / 2) * bondLineSpacing;
        bondGraphics
          .lineStyle(5, toColorNumber(themeColors.primary), 1)
          .lineBetween(
            from.x - unitY * offset,
            from.y + unitX * offset,
            to.x - unitY * offset,
            to.y + unitX * offset,
          );
      }
      if (this.isBuildTask) {
        const touchArea = createBondTouchZone(this, from, to, this.layout.carbonRadius).setDepth(5);
        touchArea.on('pointerup', () => this.changeBondOrder(bondIndex));
        this.chainObjects.push(touchArea);
      }
    });
  }

  private drawCarbons(): void {
    const { carbonRadius, carbonFontSize } = this.layout;
    this.chain.carbons.forEach((carbon, carbonIndex) => {
      const position = this.locateCell(carbon);
      const circle = this.add
        .circle(position.x, position.y, carbonRadius, toColorNumber(themeColors.surface))
        .setStrokeStyle(4, toColorNumber(themeColors.primary));
      const groupText = this.add
        .text(position.x, position.y, formatCarbonGroup(countHydrogens(this.chain, carbonIndex)), {
          fontFamily,
          fontSize: `${carbonFontSize}px`,
          fontStyle: 'bold',
          color: themeColors.textPrimary,
        })
        .setOrigin(0.5);
      this.chainObjects.push(circle, groupText);
      if (this.isBuildTask) {
        circle.setInteractive({ useHandCursor: true });
        circle.on('pointerup', () => this.tryRemoveCarbon(carbonIndex));
      }
    });
  }

  private drawOpenCells(): void {
    const openCells = listOpenCells(this.chain, buildGridSize);
    const hintedCell = this.findTutorialHintedCell(openCells);
    for (const openCell of openCells) {
      const position = this.locateCell(openCell.cell);
      const ghost = this.add
        .circle(position.x, position.y, ghostRadius, toColorNumber(themeColors.surfaceRaised), 1)
        .setStrokeStyle(2, toColorNumber(themeColors.borderStrong), 1);
      const ghostTouchArea = this.add
        .zone(
          position.x,
          position.y,
          this.activeGrid.cellWidth - ghostTouchMargin,
          this.activeGrid.cellHeight - ghostTouchMargin,
        )
        .setInteractive({ useHandCursor: true });
      const plusText = this.add
        .text(position.x, position.y, '+', {
          fontFamily,
          fontSize: '30px',
          fontStyle: 'bold',
          color: themeColors.textPrimary,
        })
        .setOrigin(0.5);
      ghostTouchArea.on('pointerup', () => this.placeCarbon(openCell));
      this.chainObjects.push(ghost, plusText, ghostTouchArea);
      if (openCell === hintedCell) {
        this.hintTweens.push(
          this.tweens.add({
            targets: [ghost, plusText],
            scale: 1.35,
            duration: 450,
            yoyo: true,
            repeat: -1,
          }),
        );
      }
    }
  }

  /** No tutorial, o "+" à direita do último carbono pulsa enquanto falta carbono. */
  private findTutorialHintedCell(openCells: readonly OpenCell[]): OpenCell | undefined {
    for (const tween of this.hintTweens) {
      tween.remove();
    }
    this.hintTweens = [];
    const isMissingCarbon = this.chain.carbons.length < this.level.structure.carbons.length;
    if (this.level.isTutorial !== true || !isMissingCarbon) {
      return undefined;
    }
    const lastCarbon = this.chain.carbons[this.chain.carbons.length - 1] ?? startingCell;
    return openCells.find(
      (openCell) =>
        openCell.cell.row === lastCarbon.row && openCell.cell.column === lastCarbon.column + 1,
    );
  }

  private placeCarbon(openCell: OpenCell): void {
    if (this.isLevelFinished) {
      return;
    }
    this.chain = addCarbon(this.chain, openCell);
    soundService.playParticleAdded(this.chain.carbons.length);
    this.refreshChain();
    this.speakTutorialStep();
  }

  private tryRemoveCarbon(carbonIndex: number): void {
    if (this.isLevelFinished) {
      return;
    }
    if (!canRemoveCarbon(this.chain, carbonIndex)) {
      this.mascot.say(translate('carbon.refusal.notEnd'), 'curious');
      return;
    }
    this.chain = removeCarbon(this.chain, carbonIndex);
    soundService.playParticleRemoved();
    this.refreshChain();
    this.speakTutorialStep();
  }

  private changeBondOrder(bondIndex: number): void {
    if (this.isLevelFinished) {
      return;
    }
    const result = cycleBondOrder(this.chain, bondIndex);
    this.chain = result.chain;
    soundService.playClick();
    this.refreshChain();
    if (result.wasLimitedByValence) {
      this.mascot.say(translate('carbon.bond.limited'), 'curious');
      return;
    }
    this.speakTutorialStep();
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

  /** Tutorial: o Bóris diz o próximo toque e o "+" certo pulsa. */
  private speakTutorialStep(): void {
    if (this.level.isTutorial !== true || this.isLevelFinished) {
      return;
    }
    if (isSameHydrocarbon(this.chain, this.level.structure)) {
      this.mascot.say(
        translate('tutorial.carbon.ready', { formula: formatMolecularFormula(this.chain) }),
        'happy',
      );
    } else if (this.chain.carbons.length < this.level.structure.carbons.length) {
      this.mascot.say(translate('tutorial.carbon.start'), 'idle');
    } else {
      this.mascot.say(translate('tutorial.carbon.fix'), 'curious');
    }
  }

  private confirmAttempt(): void {
    if (this.isLevelFinished) {
      return;
    }
    const problem = this.isBuildTask ? this.describeBuildProblem() : this.describeNameProblem();
    if (problem === undefined) {
      this.completeLevel();
      return;
    }
    if (problem.isMistake) {
      this.countMistake();
      soundService.playMistake();
    }
    this.mascot.say(problem.message, problem.isMistake ? 'sad' : 'curious');
  }

  private countMistake(): void {
    if (this.level.isTutorial !== true) {
      this.mistakeCount += 1;
    }
  }

  /** O que falta para a cadeia montada ser a do nome, do mais visível ao mais sutil. */
  private describeBuildProblem(): ConfirmProblem | undefined {
    if (isSameHydrocarbon(this.chain, this.level.structure)) {
      return undefined;
    }
    const name = localize(this.level.name);
    const built = summarizeChain(this.chain);
    const target = summarizeChain(this.level.structure);
    const mistake = (
      key: TranslationKey,
      values?: Record<string, string | number>,
    ): ConfirmProblem => ({
      message: translate(key, { name, ...values }),
      isMistake: true,
    });
    if (built.carbonCount !== target.carbonCount) {
      return mistake('carbon.build.wrongCarbonCount', {
        target: target.carbonCount,
        current: built.carbonCount,
      });
    }
    const hasSameBonds =
      built.doubleBondCount === target.doubleBondCount &&
      built.tripleBondCount === target.tripleBondCount;
    if (!hasSameBonds) {
      if (target.tripleBondCount > 0) {
        return mistake('carbon.build.needsTriple');
      }
      return mistake(
        target.doubleBondCount > 0 ? 'carbon.build.needsDouble' : 'carbon.build.onlySingle',
      );
    }
    if (built.branchCount !== target.branchCount) {
      return mistake(
        target.branchCount === 0 ? 'carbon.build.noBranch' : 'carbon.build.needsBranch',
      );
    }
    return mistake('carbon.build.wrongPlace');
  }

  private describeNameProblem(): ConfirmProblem | undefined {
    const expected = this.expectedName;
    if (expected === undefined) {
      return undefined;
    }
    const { carbonCount, unsaturation, position } = this.nameChoice;
    const isIncomplete =
      carbonCount === undefined ||
      unsaturation === undefined ||
      (this.needsPosition && position === undefined);
    if (isIncomplete) {
      return { message: translate('carbon.name.incomplete'), isMistake: false };
    }
    if (carbonCount !== expected.carbonCount) {
      return {
        message: translate('carbon.name.wrongPrefix', { count: expected.carbonCount }),
        isMistake: true,
      };
    }
    if (unsaturation !== expected.unsaturation) {
      return { message: translate('carbon.name.wrongInfix'), isMistake: true };
    }
    if (this.needsPosition && position !== expected.position) {
      return { message: translate('carbon.name.wrongPosition'), isMistake: true };
    }
    return undefined;
  }

  private completeLevel(): void {
    this.isLevelFinished = true;
    for (const tween of this.hintTweens) {
      tween.remove();
    }
    this.refreshChain();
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
        titleKey: 'result.carbonSuccess',
        stars,
        featuredFact: {
          headline: formatMolecularFormula(this.level.structure),
          text: localize(this.level.curiosity),
        },
        highlightLine: isFirstCompletion ? describeUnlockedWorld(this.levelIndex) : undefined,
        onNext: hasNextLevel ? () => startCampaignLevel(this, this.levelIndex + 1) : undefined,
        closingMessage: translate('result.allLevelsDone'),
        onRetry: () => startCampaignLevel(this, this.levelIndex),
        onMenu: () => this.scene.start(SceneKeys.Menu),
      });
    });
  }

  private celebrate(): void {
    const center = this.activeGrid.center;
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
      cardIds: this.isBuildTask
        ? ['carbonTetravalence', 'nomenclature']
        : ['nomenclature', 'unsaturationPosition'],
      finishLabelKey: 'lesson.gotIt',
      canSkip: false,
      isOverlay: true,
      onFinish: () => undefined,
    });
  }
}

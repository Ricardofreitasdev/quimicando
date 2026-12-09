import Phaser from 'phaser';
import {
  campaignLevels,
  campaignWorlds,
  locateCampaignLevel,
  type CampaignWorld,
} from '../content/contentRepository';
import { SceneKeys } from '../config/sceneKeys';
import {
  fontFamily,
  portraitFontSizes,
  portraitMetrics,
  themeColors,
  toColorNumber,
} from '../config/theme';
import { formatMolecularFormula } from '../domain/carbon/carbonChain';
import { isBondLevel, isCarbonLevel, type CampaignLevel } from '../domain/level/LevelDefinition';
import { firstCampaignIndexOfWorld } from '../domain/progression/campaign';
import { findNextLockedSkin, starsRequiredBySkin } from '../domain/progression/mascotSkins';
import {
  countTotalStars,
  findNextLevelIndex,
  isLevelCompleted,
  type PlayerProgress,
} from '../domain/progression/PlayerProgress';
import { translate } from '../services/i18n/i18n';
import { saveService, soundService } from '../services/serviceRegistry';
import { createButton, type Button } from '../ui/Button';
import { formatNuclideLabel } from '../ui/ionText';
import { byOrientation, getDesignCenter, getVisibleBounds, isPortraitLayout } from '../ui/layout';
import { translateSkinName } from '../ui/mascot/skinNames';
import { drawSceneBackground } from '../ui/SceneBackground';
import { createTopBar, getTopBarBottom } from '../ui/TopBar';
import { startCampaignLevel } from './campaignNavigation';

type LevelCellState = 'completed' | 'next' | 'locked';

export interface LevelSelectSceneData {
  /** Mundo aberto ao entrar. Sem valor: o mundo da próxima fase a jogar. */
  readonly worldIndex?: number;
}

const landscapeCellHeight = 105;
const landscapeGridTop = 238;
const landscapeTabRowY = 180;
/** No celular em pé as abas ficam em grade 2×2 abaixo da barra superior. */
const portraitTabColumns = 2;
const portraitTabWidth = (portraitMetrics.contentWidth - portraitMetrics.gap) / 2;
const portraitTabHeight = 84;
const portraitTabRowSpacing = portraitMetrics.touchTargetMinimum;
const portraitSkinGoalHeight = 56;
const portraitCellHeightRange = { minimum: 96, maximum: 150 };
const tabGap = 16;

interface LevelGridGeometry {
  readonly columnCount: number;
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly cellGap: number;
  readonly top: number;
}

/** Linha das abas de mundo (a primeira, no retrato). */
function getTabRowY(): number {
  return byOrientation(
    landscapeTabRowY,
    getTopBarBottom() + portraitSkinGoalHeight + portraitTabHeight / 2,
  );
}

/**
 * Em pé, a grade ocupa todo o espaço até a base da tela: as células ficam
 * tão altas quanto couber, para o dedo e para a leitura.
 */
function computeGridGeometry(levelCount: number): LevelGridGeometry {
  if (!isPortraitLayout()) {
    return {
      columnCount: 6,
      cellWidth: 160,
      cellHeight: landscapeCellHeight,
      cellGap: 20,
      top: landscapeGridTop,
    };
  }
  const columnCount = 4;
  const cellGap = portraitMetrics.gap;
  const tabRowCount = Math.ceil(campaignWorlds.length / portraitTabColumns);
  const top = getTabRowY() + (tabRowCount - 1) * portraitTabRowSpacing + portraitTabHeight / 2 + 32;
  const rowCount = Math.ceil(levelCount / columnCount);
  const availableHeight = getVisibleBounds().bottom - portraitMetrics.sideMargin - top;
  const fittedCellHeight = (availableHeight - (rowCount - 1) * cellGap) / rowCount;
  return {
    columnCount,
    cellWidth: (portraitMetrics.contentWidth - (columnCount - 1) * cellGap) / columnCount,
    cellHeight: Phaser.Math.Clamp(
      fittedCellHeight,
      portraitCellHeightRange.minimum,
      portraitCellHeightRange.maximum,
    ),
    cellGap,
    top,
  };
}
const maximumStarsPerLevel = 3;
const levelCountsByWorld = campaignWorlds.map((world) => world.levels.length);

/** Mapa das fases por mundo: estrelas de cada uma e rejogar as concluídas. */
/** Cantos dos cartões de fase, iguais aos dos botões. */
const levelCellRadius = 16;

export class LevelSelectScene extends Phaser.Scene {
  private selectedWorldIndex = 0;

  constructor() {
    super(SceneKeys.LevelSelect);
  }

  init(sceneData: LevelSelectSceneData): void {
    const nextLevelIndex = this.findNextLevelIndex(saveService.loadProgress());
    this.selectedWorldIndex =
      sceneData.worldIndex ?? locateCampaignLevel(nextLevelIndex).worldIndex;
  }

  create(): void {
    const progress = saveService.loadProgress();
    drawSceneBackground(this);
    this.createHeader(progress);
    this.createWorldTabs(progress);

    const world = campaignWorlds[this.selectedWorldIndex];
    if (world === undefined) {
      return;
    }
    if (!this.isWorldUnlocked(this.selectedWorldIndex, progress)) {
      this.add
        .text(
          getDesignCenter().x,
          byOrientation(420, getDesignCenter().y),
          translate('levelSelect.worldLocked'),
          {
            fontFamily,
            fontSize: `${byOrientation(26, portraitFontSizes.body)}px`,
            fontStyle: 'bold',
            color: themeColors.textMuted,
          },
        )
        .setOrigin(0.5);
      return;
    }
    this.createLevelGrid(world, progress);
  }

  private findNextLevelIndex(progress: PlayerProgress): number {
    return findNextLevelIndex(
      campaignLevels.map((level) => level.id),
      progress,
    );
  }

  /** Um mundo abre quando todas as fases dos mundos anteriores estão concluídas. */
  private isWorldUnlocked(worldIndex: number, progress: PlayerProgress): boolean {
    return campaignWorlds
      .slice(0, worldIndex)
      .every((world) => world.levels.every((level) => isLevelCompleted(progress, level.id)));
  }

  private createHeader(progress: PlayerProgress): void {
    if (isPortraitLayout()) {
      this.createPortraitHeader(progress);
      return;
    }
    const centerX = getDesignCenter().x;
    createButton(this, 100, 45, {
      label: translate('levelSelect.back'),
      variant: 'secondary',
      fontSize: 22,
      onClick: () => this.scene.start(SceneKeys.Menu),
    });
    this.add
      .text(centerX, 50, translate('levelSelect.title'), {
        fontFamily,
        fontSize: '44px',
        fontStyle: 'bold',
        color: themeColors.textPrimary,
        padding: { x: 24, y: 24 },
      })
      .setOrigin(0.5);

    const totalStars = countTotalStars(progress);
    this.add
      .text(
        centerX,
        100,
        translate('levelSelect.stars', {
          stars: totalStars,
          total: campaignLevels.length * maximumStarsPerLevel,
        }),
        { fontFamily, fontSize: '24px', fontStyle: 'bold', color: themeColors.highlight },
      )
      .setOrigin(0.5);
    this.add
      .text(centerX, 130, this.describeNextSkinGoal(totalStars), {
        fontFamily,
        fontSize: '17px',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);
  }

  /** Em pé: barra superior com estrelas no título e a meta do visual logo abaixo. */
  private createPortraitHeader(progress: PlayerProgress): void {
    const totalStars = countTotalStars(progress);
    createTopBar(this, {
      title: `${translate('levelSelect.title')}  ★ ${totalStars}`,
      titleColor: themeColors.highlight,
      onBack: () => this.scene.start(SceneKeys.Menu),
    });
    this.add
      .text(
        getDesignCenter().x,
        getTopBarBottom() + portraitSkinGoalHeight / 2 - 8,
        this.describeNextSkinGoal(totalStars),
        {
          fontFamily,
          fontSize: `${portraitFontSizes.caption}px`,
          color: themeColors.textMuted,
          align: 'center',
          wordWrap: { width: portraitMetrics.contentWidth },
        },
      )
      .setOrigin(0.5);
  }

  private createWorldTabs(progress: PlayerProgress): void {
    const tabs = campaignWorlds.map((world, worldIndex) => {
      const isSelected = worldIndex === this.selectedWorldIndex;
      const worldName = byOrientation(
        translate(`world.${world.id}.name`),
        translate(`world.${world.id}.shortName`),
      );
      const tab: Button = createButton(this, 0, getTabRowY(), {
        label: `${worldIndex + 1}. ${worldName}`,
        variant: isSelected ? 'selected' : 'secondary',
        fontSize: byOrientation(24, portraitFontSizes.body),
        minWidth: byOrientation(0, portraitTabWidth),
        minHeight: byOrientation(0, portraitTabHeight),
        onClick: () => {
          soundService.playClick();
          const sceneData: LevelSelectSceneData = { worldIndex };
          this.scene.restart(sceneData);
        },
      });
      if (!this.isWorldUnlocked(worldIndex, progress)) {
        tab.setAlpha(0.5);
      }
      return tab;
    });
    if (isPortraitLayout()) {
      placeTabsInGrid(tabs);
    } else {
      placeTabsInRow(tabs);
    }
  }

  private describeNextSkinGoal(totalStars: number): string {
    const nextSkin = findNextLockedSkin(totalStars);
    if (nextSkin === undefined) {
      return translate('levelSelect.allSkins');
    }
    return translate('levelSelect.nextSkin', {
      skin: translateSkinName(nextSkin),
      stars: starsRequiredBySkin[nextSkin],
    });
  }

  private createLevelGrid(world: CampaignWorld, progress: PlayerProgress): void {
    const nextLevelIndex = this.findNextLevelIndex(progress);
    const geometry = computeGridGeometry(world.levels.length);
    const firstIndex = firstCampaignIndexOfWorld(levelCountsByWorld, this.selectedWorldIndex);
    world.levels.forEach((level, levelIndexInWorld) => {
      const campaignIndex = firstIndex + levelIndexInWorld;
      let cellState: LevelCellState = 'locked';
      if (isLevelCompleted(progress, level.id)) {
        cellState = 'completed';
      } else if (campaignIndex <= nextLevelIndex) {
        cellState = 'next';
      }
      this.createLevelCell(level, levelIndexInWorld, campaignIndex, cellState, progress, geometry);
    });
  }

  private createLevelCell(
    level: CampaignLevel,
    levelIndexInWorld: number,
    campaignIndex: number,
    cellState: LevelCellState,
    progress: PlayerProgress,
    geometry: LevelGridGeometry,
  ): void {
    const { columnCount, cellWidth, cellHeight, cellGap } = geometry;
    const gridWidth = columnCount * cellWidth + (columnCount - 1) * cellGap;
    const column = levelIndexInWorld % columnCount;
    const row = Math.floor(levelIndexInWorld / columnCount);
    const cellX =
      getDesignCenter().x - gridWidth / 2 + cellWidth / 2 + column * (cellWidth + cellGap);
    const cellY = geometry.top + cellHeight / 2 + row * (cellHeight + cellGap);

    // Só a próxima fase tem neon: as concluídas já mostram o estado pelas estrelas.
    const cellStyleByState: Readonly<
      Record<LevelCellState, { face: string; border: string; borderWidth: number }>
    > = {
      completed: { face: themeColors.surfaceRaised, border: themeColors.border, borderWidth: 2 },
      next: { face: themeColors.surfaceRaised, border: themeColors.accent, borderWidth: 3 },
      locked: { face: themeColors.surface, border: themeColors.border, borderWidth: 2 },
    };
    const cellStyle = cellStyleByState[cellState];
    const cellFace = this.add.graphics({ x: cellX, y: cellY });
    cellFace
      .fillStyle(toColorNumber(cellStyle.face), 1)
      .fillRoundedRect(-cellWidth / 2, -cellHeight / 2, cellWidth, cellHeight, levelCellRadius)
      .lineStyle(cellStyle.borderWidth, toColorNumber(cellStyle.border), 1)
      .strokeRoundedRect(-cellWidth / 2, -cellHeight / 2, cellWidth, cellHeight, levelCellRadius);
    const background = this.add.zone(cellX, cellY, cellWidth, cellHeight);

    const isLocked = cellState === 'locked';
    const levelNumber = this.add.text(
      cellX - cellWidth / 2 + 10,
      cellY - cellHeight / 2 + 6,
      `${levelIndexInWorld + 1}`,
      {
        fontFamily,
        fontSize: `${byOrientation(16, portraitFontSizes.caption)}px`,
        fontStyle: 'bold',
        color: themeColors.textMuted,
      },
    );
    const targetLabel = describeTargetLabel(level);
    const atomLabel = this.add
      .text(cellX, cellY - cellHeight * 0.08, isLocked ? '?' : targetLabel, {
        fontFamily,
        fontSize: `${byOrientation(28, portraitFontSizes.emphasis)}px`,
        fontStyle: 'bold',
        color: isLocked ? themeColors.textDisabled : themeColors.textPrimary,
      })
      .setOrigin(0.5);

    const earnedStars = progress.levelStarsById[level.id] ?? 0;
    const starRow = Array.from({ length: maximumStarsPerLevel }, (_, starIndex) =>
      this.add
        .text(cellX + (starIndex - 1) * byOrientation(26, 30), cellY + cellHeight * 0.29, '★', {
          fontFamily,
          fontSize: `${byOrientation(24, 28)}px`,
          color: starIndex < earnedStars ? themeColors.highlight : themeColors.border,
        })
        .setOrigin(0.5),
    );

    if (isLocked) {
      levelNumber.setColor(themeColors.textDisabled);
      for (const star of starRow) {
        star.setAlpha(0.5);
      }
      return;
    }

    if (cellState === 'next') {
      // A próxima fase "respira": cresce um pouco e volta.
      this.tweens.add({
        targets: [cellFace, levelNumber, atomLabel, ...starRow],
        scale: 1.04,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    // Só abre a fase se o toque começou nesta célula.
    let isPressed = false;
    background
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        isPressed = true;
      })
      .on('pointerout', () => {
        isPressed = false;
      })
      .on('pointerup', () => {
        if (isPressed) {
          this.startLevel(campaignIndex);
        }
      });
  }

  private startLevel(campaignIndex: number): void {
    soundService.playClick();
    startCampaignLevel(this, campaignIndex);
  }
}

/** Paisagem: abas lado a lado, espaçadas pela largura real de cada uma. */
function placeTabsInRow(tabs: readonly Button[]): void {
  const rowWidth =
    tabs.reduce((totalWidth, tab) => totalWidth + tab.width, 0) + (tabs.length - 1) * tabGap;
  let tabLeft = getDesignCenter().x - rowWidth / 2;
  for (const tab of tabs) {
    tab.setX(tabLeft + tab.width / 2);
    tabLeft += tab.width + tabGap;
  }
}

/** Retrato: abas de largura fixa em grade 2×2. */
function placeTabsInGrid(tabs: readonly Button[]): void {
  tabs.forEach((tab, tabIndex) => {
    const column = tabIndex % portraitTabColumns;
    const row = Math.floor(tabIndex / portraitTabColumns);
    const columnOffset = (column - (portraitTabColumns - 1) / 2) * (portraitTabWidth + tabGap);
    tab.setPosition(getDesignCenter().x + columnOffset, getTabRowY() + row * portraitTabRowSpacing);
  });
}

/** Rótulo da fase na grade: núcleo (Mundos 1 e 2) ou fórmula (Mundos 3 e 4). */
function describeTargetLabel(level: CampaignLevel): string {
  if (isBondLevel(level)) {
    return level.formula;
  }
  if (isCarbonLevel(level)) {
    return formatMolecularFormula(level.structure);
  }
  return formatNuclideLabel(level.targetSymbol, level.targetMassNumber, level.targetCharge ?? 0);
}

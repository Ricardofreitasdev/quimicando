import Phaser from 'phaser';
import {
  campaignLevels,
  campaignWorlds,
  locateCampaignLevel,
  type CampaignWorld,
} from '../content/contentRepository';
import { SceneKeys } from '../config/sceneKeys';
import { fontFamily, themeColors, toColorNumber } from '../config/theme';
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
import { byOrientation, getDesignCenter, isPortraitLayout } from '../ui/layout';
import { translateSkinName } from '../ui/mascot/skinNames';
import { drawSceneBackground } from '../ui/SceneBackground';
import { startCampaignLevel } from './campaignNavigation';

type LevelCellState = 'completed' | 'next' | 'locked';

export interface LevelSelectSceneData {
  /** Mundo aberto ao entrar. Sem valor: o mundo da próxima fase a jogar. */
  readonly worldIndex?: number;
}

const cellHeight = 105;
const tabRowY = 180;
/** No celular em pé as abas ficam em grade 2×2, e a grade de fases desce uma linha. */
const portraitTabColumns = 2;
const portraitTabWidth = 320;
const portraitTabRowSpacing = 84;
const tabGap = 16;
const maximumStarsPerLevel = 3;
const levelCountsByWorld = campaignWorlds.map((world) => world.levels.length);

/** Mapa das fases por mundo: estrelas de cada uma e rejogar as concluídas. */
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
        .text(getDesignCenter().x, byOrientation(420, 600), translate('levelSelect.worldLocked'), {
          fontFamily,
          fontSize: '26px',
          fontStyle: 'bold',
          color: themeColors.textMuted,
        })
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
        color: themeColors.primary,
        padding: { x: 24, y: 24 },
      })
      .setOrigin(0.5)
      .setShadow(0, 0, themeColors.primary, 14, true, true);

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

  private createWorldTabs(progress: PlayerProgress): void {
    const tabs = campaignWorlds.map((world, worldIndex) => {
      const isSelected = worldIndex === this.selectedWorldIndex;
      const worldName = byOrientation(
        translate(`world.${world.id}.name`),
        translate(`world.${world.id}.shortName`),
      );
      const tab: Button = createButton(this, 0, tabRowY, {
        label: `${worldIndex + 1}. ${worldName}`,
        variant: isSelected ? 'accent' : 'secondary',
        fontSize: 24,
        minWidth: byOrientation(0, portraitTabWidth),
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
    const firstIndex = firstCampaignIndexOfWorld(levelCountsByWorld, this.selectedWorldIndex);
    world.levels.forEach((level, levelIndexInWorld) => {
      const campaignIndex = firstIndex + levelIndexInWorld;
      let cellState: LevelCellState = 'locked';
      if (isLevelCompleted(progress, level.id)) {
        cellState = 'completed';
      } else if (campaignIndex <= nextLevelIndex) {
        cellState = 'next';
      }
      this.createLevelCell(level, levelIndexInWorld, campaignIndex, cellState, progress);
    });
  }

  private createLevelCell(
    level: CampaignLevel,
    levelIndexInWorld: number,
    campaignIndex: number,
    cellState: LevelCellState,
    progress: PlayerProgress,
  ): void {
    const columnCount = byOrientation(6, 4);
    const cellWidth = byOrientation(160, 150);
    const cellGap = byOrientation(20, 16);
    const gridWidth = columnCount * cellWidth + (columnCount - 1) * cellGap;
    const column = levelIndexInWorld % columnCount;
    const row = Math.floor(levelIndexInWorld / columnCount);
    const cellX =
      getDesignCenter().x - gridWidth / 2 + cellWidth / 2 + column * (cellWidth + cellGap);
    const gridTop = byOrientation(238, 238 + portraitTabRowSpacing);
    const cellY = gridTop + cellHeight / 2 + row * (cellHeight + cellGap);

    const borderColorByState: Readonly<Record<LevelCellState, string>> = {
      completed: themeColors.primary,
      next: themeColors.accent,
      locked: themeColors.border,
    };
    const background = this.add
      .rectangle(cellX, cellY, cellWidth, cellHeight, toColorNumber(themeColors.surface), 0.9)
      .setStrokeStyle(3, toColorNumber(borderColorByState[cellState]));

    const isLocked = cellState === 'locked';
    const levelNumber = this.add.text(
      cellX - cellWidth / 2 + 10,
      cellY - cellHeight / 2 + 6,
      `${levelIndexInWorld + 1}`,
      { fontFamily, fontSize: '16px', fontStyle: 'bold', color: themeColors.textMuted },
    );
    const targetLabel = describeTargetLabel(level);
    const atomLabel = this.add
      .text(cellX, cellY - 8, isLocked ? '?' : targetLabel, {
        fontFamily,
        fontSize: '28px',
        fontStyle: 'bold',
        color: isLocked ? themeColors.textMuted : themeColors.textPrimary,
      })
      .setOrigin(0.5);

    const earnedStars = progress.levelStarsById[level.id] ?? 0;
    const starRow = Array.from({ length: maximumStarsPerLevel }, (_, starIndex) =>
      this.add
        .text(cellX + (starIndex - 1) * 26, cellY + 30, '★', {
          fontFamily,
          fontSize: '24px',
          color: starIndex < earnedStars ? themeColors.highlight : themeColors.border,
        })
        .setOrigin(0.5),
    );

    if (isLocked) {
      for (const cellPart of [background, levelNumber, atomLabel, ...starRow]) {
        cellPart.setAlpha(0.45);
      }
      return;
    }

    if (cellState === 'next') {
      this.tweens.add({
        targets: background,
        alpha: 0.55,
        duration: 700,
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
    tab.setPosition(getDesignCenter().x + columnOffset, tabRowY + row * portraitTabRowSpacing);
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

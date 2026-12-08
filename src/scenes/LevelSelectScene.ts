import Phaser from 'phaser';
import { atomBuilderLevels } from '../content/contentRepository';
import { SceneKeys, type AtomBuilderSceneData } from '../config/sceneKeys';
import { fontFamily, themeColors, toColorNumber } from '../config/theme';
import type { LevelDefinition } from '../domain/level/LevelDefinition';
import { findNextLockedSkin, starsRequiredBySkin } from '../domain/progression/mascotSkins';
import {
  countTotalStars,
  findNextLevelIndex,
  isLevelCompleted,
  type PlayerProgress,
} from '../domain/progression/PlayerProgress';
import { translate } from '../services/i18n/i18n';
import { saveService, soundService } from '../services/serviceRegistry';
import { createButton } from '../ui/Button';
import { designCenter } from '../ui/layout';
import { translateSkinName } from '../ui/mascot/skinNames';
import { drawSceneBackground } from '../ui/SceneBackground';

type LevelCellState = 'completed' | 'next' | 'locked';

const columnCount = 6;
const cellWidth = 160;
const cellHeight = 105;
const cellGap = 20;
const gridTop = 200;
const maximumStarsPerLevel = 3;

/** Mapa das fases: mostra as estrelas de cada uma e deixa rejogar as concluídas. */
export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.LevelSelect);
  }

  create(): void {
    const progress = saveService.loadProgress();
    drawSceneBackground(this);
    this.createHeader(progress);

    const nextLevelIndex = findNextLevelIndex(
      atomBuilderLevels.map((level) => level.id),
      progress,
    );
    atomBuilderLevels.forEach((level, levelIndex) => {
      let cellState: LevelCellState = 'locked';
      if (isLevelCompleted(progress, level.id)) {
        cellState = 'completed';
      } else if (levelIndex <= nextLevelIndex) {
        cellState = 'next';
      }
      this.createLevelCell(level, levelIndex, cellState, progress);
    });
  }

  private createHeader(progress: PlayerProgress): void {
    const centerX = designCenter.x;
    createButton(this, 100, 45, {
      label: translate('levelSelect.back'),
      variant: 'secondary',
      fontSize: 22,
      onClick: () => this.scene.start(SceneKeys.Menu),
    });
    this.add
      .text(centerX, 55, translate('levelSelect.title'), {
        fontFamily,
        fontSize: '48px',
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
        112,
        translate('levelSelect.stars', {
          stars: totalStars,
          total: atomBuilderLevels.length * maximumStarsPerLevel,
        }),
        { fontFamily, fontSize: '26px', fontStyle: 'bold', color: themeColors.highlight },
      )
      .setOrigin(0.5);
    this.add
      .text(centerX, 146, this.describeNextSkinGoal(totalStars), {
        fontFamily,
        fontSize: '18px',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);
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

  private createLevelCell(
    level: LevelDefinition,
    levelIndex: number,
    cellState: LevelCellState,
    progress: PlayerProgress,
  ): void {
    const gridWidth = columnCount * cellWidth + (columnCount - 1) * cellGap;
    const column = levelIndex % columnCount;
    const row = Math.floor(levelIndex / columnCount);
    const cellX = designCenter.x - gridWidth / 2 + cellWidth / 2 + column * (cellWidth + cellGap);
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
      `${levelIndex + 1}`,
      {
        fontFamily,
        fontSize: '16px',
        fontStyle: 'bold',
        color: themeColors.textMuted,
      },
    );
    const atomLabel = this.add
      .text(cellX, cellY - 8, isLocked ? '?' : `${level.targetSymbol}-${level.targetMassNumber}`, {
        fontFamily,
        fontSize: '30px',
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
    background
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.startLevel(levelIndex));
  }

  private startLevel(levelIndex: number): void {
    soundService.playClick();
    const sceneData: AtomBuilderSceneData = { mode: 'campaign', levelIndex };
    this.scene.start(SceneKeys.AtomBuilder, sceneData);
  }
}

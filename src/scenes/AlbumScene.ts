import Phaser from 'phaser';
import { byOrientation, getDesignCenter, getDesignSize, isPortraitLayout } from '../ui/layout';
import { elementDefinitions } from '../content/contentRepository';
import { SceneKeys } from '../config/sceneKeys';
import { fontFamily, themeColors } from '../config/theme';
import type { ElementDefinition } from '../domain/element/ElementDefinition';
import { localize, translate } from '../services/i18n/i18n';
import { saveService } from '../services/serviceRegistry';
import { createElementTile } from '../ui/ElementTile';
import { createButton } from '../ui/Button';
import { drawSceneBackground } from '../ui/SceneBackground';

const periodicTableGroupCount = 18;
/** Em retrato, só os grupos 1, 2 e 13–18 (os únicos com elementos até Z = 20). */
const mainGroupColumnCount = 8;
const firstGroupAfterTransitionMetals = 13;
const tileGap = 6;
const gridTopY = 190;

export class AlbumScene extends Phaser.Scene {
  private detailText?: Phaser.GameObjects.Text;

  constructor() {
    super(SceneKeys.Album);
  }

  create(): void {
    drawSceneBackground(this);
    const centerX = getDesignCenter().x;
    const discoveredSymbols = new Set(saveService.loadProgress().discoveredElementSymbols);

    this.add
      .text(centerX, 50, translate('album.title'), {
        fontFamily,
        fontSize: '48px',
        fontStyle: 'bold',
        color: themeColors.primary,
      })
      .setOrigin(0.5);

    this.add
      .text(
        centerX,
        105,
        translate('album.progress', {
          discovered: discoveredSymbols.size,
          total: elementDefinitions.length,
        }),
        { fontFamily, fontSize: '24px', color: themeColors.highlight },
      )
      .setOrigin(0.5);

    for (const element of elementDefinitions) {
      this.createAlbumTile(element, discoveredSymbols.has(element.symbol));
    }

    this.detailText = this.add
      .text(centerX, byOrientation(560, 760), translate('album.selectHint'), {
        fontFamily,
        fontSize: '24px',
        color: themeColors.textMuted,
        align: 'center',
        wordWrap: { width: byOrientation(1000, 640) },
      })
      .setOrigin(0.5);

    createButton(this, centerX, byOrientation(665, 1150), {
      label: translate('album.back'),
      variant: 'secondary',
      fontSize: 28,
      onClick: () => this.scene.start(SceneKeys.Menu),
    });
  }

  private createAlbumTile(element: ElementDefinition, isDiscovered: boolean): void {
    const columnCount = isPortraitLayout() ? mainGroupColumnCount : periodicTableGroupCount;
    const tileSize = byOrientation(58, 80);
    const gridWidth = columnCount * (tileSize + tileGap) - tileGap;
    const gridLeftX = (getDesignSize().width - gridWidth) / 2 + tileSize / 2;
    const tileX = gridLeftX + this.findColumn(element.group) * (tileSize + tileGap);
    const tileY = gridTopY + (element.period - 1) * (tileSize + tileGap);

    const tile = createElementTile(this, tileX, tileY, {
      size: tileSize,
      symbol: isDiscovered ? element.symbol : '?',
      atomicNumber: element.atomicNumber,
      accentColor: themeColors.primary,
      isDimmed: !isDiscovered,
    });

    tile.setInteractive({ useHandCursor: true });
    tile.on('pointerup', () => this.showElementDetail(element, isDiscovered));
  }

  private findColumn(group: number): number {
    if (!isPortraitLayout() || group < firstGroupAfterTransitionMetals) {
      return group - 1;
    }
    return group - firstGroupAfterTransitionMetals + 2;
  }

  private showElementDetail(element: ElementDefinition, isDiscovered: boolean): void {
    if (!isDiscovered) {
      this.detailText?.setText(translate('album.locked')).setColor(themeColors.textMuted);
      return;
    }
    const title = `${localize(element.name)} (${element.symbol})`;
    this.detailText
      ?.setText(`${title}\n${localize(element.curiosity)}`)
      .setColor(themeColors.textPrimary);
  }
}

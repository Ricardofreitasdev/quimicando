import Phaser from 'phaser';
import { designCenter, designWidth } from '../ui/layout';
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
const tileSize = 58;
const tileGap = 6;
const gridTopY = 190;

export class AlbumScene extends Phaser.Scene {
  private detailText?: Phaser.GameObjects.Text;

  constructor() {
    super(SceneKeys.Album);
  }

  create(): void {
    drawSceneBackground(this);
    const centerX = designCenter.x;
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
      .text(centerX, 560, translate('album.selectHint'), {
        fontFamily,
        fontSize: '24px',
        color: themeColors.textMuted,
        align: 'center',
        wordWrap: { width: 1000 },
      })
      .setOrigin(0.5);

    createButton(this, centerX, 665, {
      label: translate('album.back'),
      variant: 'secondary',
      fontSize: 28,
      onClick: () => this.scene.start(SceneKeys.Menu),
    });
  }

  private createAlbumTile(element: ElementDefinition, isDiscovered: boolean): void {
    const gridWidth = periodicTableGroupCount * (tileSize + tileGap) - tileGap;
    const gridLeftX = (designWidth - gridWidth) / 2 + tileSize / 2;
    const tileX = gridLeftX + (element.group - 1) * (tileSize + tileGap);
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

import Phaser from 'phaser';
import {
  byOrientation,
  getDesignCenter,
  getDesignSize,
  getVisibleBounds,
  isPortraitLayout,
} from '../ui/layout';
import { createPanel } from '../ui/Panel';
import { createTopBar, getTopBarBottom } from '../ui/TopBar';
import { elementDefinitions } from '../content/contentRepository';
import { SceneKeys } from '../config/sceneKeys';
import {
  fontFamily,
  portraitFontSizes,
  portraitMetrics,
  themeColors,
  toColorNumber,
} from '../config/theme';
import type { ElementDefinition } from '../domain/element/ElementDefinition';
import { localize, translate } from '../services/i18n/i18n';
import { saveService } from '../services/serviceRegistry';
import { createElementTile } from '../ui/ElementTile';
import { createButton } from '../ui/Button';
import { drawSceneBackground } from '../ui/SceneBackground';

/** Só os grupos 1, 2 e 13–18 (os únicos com elementos até Z = 20): sem o vão dos metais de transição. */
const mainGroupColumnCount = 8;
const firstGroupAfterTransitionMetals = 13;
const landscapeTileGap = 8;
const portraitTileGap = 8;
const landscapeGridTopY = 200;
const landscapeTileSize = 84;
const landscapeDetailTileSize = 110;
const periodCount = 4;
const progressBarHeight = 16;
const maximumDetailTileSize = 150;
const landscapeProgressBarWidth = 420;
/** Em pé, as peças ocupam a largura toda e o número atômico fica legível. */
const portraitTileSize = Math.floor(
  (portraitMetrics.contentWidth - (mainGroupColumnCount - 1) * portraitTileGap) /
    mainGroupColumnCount,
);
const portraitMinimumNumberFontSize = 18;

function getGridTopY(): number {
  return byOrientation(landscapeGridTopY, getTopBarBottom() + 110);
}

export class AlbumScene extends Phaser.Scene {
  private detailText?: Phaser.GameObjects.Text;
  /** Em pé: nome do elemento em destaque, acima da curiosidade. */
  private detailTitleText?: Phaser.GameObjects.Text;
  private detailCard?: {
    readonly tileX: number;
    readonly tileY: number;
    readonly tileSize: number;
    readonly topY: number;
    readonly height: number;
    /** Em pé: peça, nome e texto empilhados e centrados (recalculado a cada toque). */
    readonly isStacked: boolean;
  };
  /** Peças da grade por símbolo, para marcar a que está aberta. */
  private albumTiles = new Map<string, Phaser.GameObjects.Container>();
  private selectionOutline?: Phaser.GameObjects.Graphics;
  private detailTile?: Phaser.GameObjects.Container;

  constructor() {
    super(SceneKeys.Album);
  }

  create(): void {
    // A cena é reaproveitada ao voltar: limpa o que apontava para a visita anterior.
    this.detailCard = undefined;
    this.detailTile = undefined;
    this.detailTitleText = undefined;
    this.albumTiles = new Map();
    this.selectionOutline = undefined;
    drawSceneBackground(this);
    const centerX = getDesignCenter().x;
    const discoveredSymbols = new Set(saveService.loadProgress().discoveredElementSymbols);
    const isPortrait = isPortraitLayout();
    const progressText = translate('album.progress', {
      discovered: discoveredSymbols.size,
      total: elementDefinitions.length,
    });

    if (isPortrait) {
      createTopBar(this, {
        title: translate('album.title'),
        onBack: () => this.scene.start(SceneKeys.Menu),
      });
      this.add
        .text(centerX, getTopBarBottom() + 40, progressText, {
          fontFamily,
          fontSize: `${portraitFontSizes.body}px`,
          color: themeColors.highlight,
        })
        .setOrigin(0.5);
    } else {
      this.createLandscapeHeader(centerX, progressText);
      this.drawProgressBar(
        centerX - landscapeProgressBarWidth / 2,
        138,
        landscapeProgressBarWidth,
        discoveredSymbols.size / elementDefinitions.length,
      );
    }

    for (const element of elementDefinitions) {
      this.createAlbumTile(element, discoveredSymbols.has(element.symbol));
    }

    const gridBottomY = getGridTopY() + periodCount * (this.tileSize() + this.tileGap());
    const detailTopY = isPortrait
      ? this.createPortraitProgress(gridBottomY + 32, discoveredSymbols)
      : 0;
    if (isPortrait) {
      this.createPortraitDetailCard(detailTopY, discoveredSymbols);
    } else {
      // Deitado, o topo da grade é o centro da primeira linha: desconta meia peça.
      this.createLandscapeDetailCard(gridBottomY - landscapeTileSize / 2 + 14, discoveredSymbols);
    }

    if (!isPortrait) {
      createButton(this, 100, 45, {
        label: translate('topBar.back'),
        variant: 'secondary',
        hasBackChevron: true,
        fontSize: 22,
        onClick: () => this.scene.start(SceneKeys.Menu),
      });
    }
  }

  /**
   * Em pé, a metade de baixo vira uma carta de coleção: peça grande, nome e
   * curiosidade. Começa com o último elemento descoberto e troca ao tocar.
   */
  private createPortraitDetailCard(topY: number, discoveredSymbols: ReadonlySet<string>): void {
    const { contentWidth } = portraitMetrics;
    const centerX = getDesignCenter().x;
    const bottomY = getVisibleBounds().bottom - portraitMetrics.wideGap;
    const cardHeight = Math.max(200, bottomY - topY);
    createPanel(this, centerX, topY + cardHeight / 2, contentWidth, cardHeight, {
      cornerRadius: 24,
      surfaceAlpha: 1,
    });
    // Telas baixas (iPhone SE): a peça encolhe para a curiosidade caber.
    const tileSize = Phaser.Math.Clamp(cardHeight - 320, 80, maximumDetailTileSize);
    this.detailCard = {
      tileX: centerX,
      tileY: topY + 40 + tileSize / 2,
      tileSize,
      topY,
      height: cardHeight,
      isStacked: true,
    };
    this.detailTitleText = this.add
      .text(centerX, topY + 40 + tileSize + 44, '', {
        fontFamily,
        fontSize: `${portraitFontSizes.title}px`,
        fontStyle: '800',
        color: themeColors.primary,
      })
      .setOrigin(0.5);
    this.detailText = this.add
      .text(centerX, topY + 40 + tileSize + 96, translate('album.selectHint'), {
        fontFamily,
        fontSize: `${portraitFontSizes.body}px`,
        color: themeColors.textMuted,
        align: 'center',
        lineSpacing: 6,
        wordWrap: { width: contentWidth - 96 },
      })
      .setOrigin(0.5, 0);
    const lastDiscovered = [...elementDefinitions]
      .filter((element) => discoveredSymbols.has(element.symbol))
      .sort((first, second) => second.atomicNumber - first.atomicNumber)[0];
    if (lastDiscovered !== undefined) {
      this.showElementDetail(lastDiscovered, true);
    }
  }

  /**
   * Deitado: painel horizontal na largura da grade, com a peça à esquerda e o
   * nome e a curiosidade à direita.
   */
  private createLandscapeDetailCard(topY: number, discoveredSymbols: ReadonlySet<string>): void {
    const gridWidth =
      mainGroupColumnCount * (landscapeTileSize + landscapeTileGap) - landscapeTileGap;
    const centerX = getDesignCenter().x;
    const left = centerX - gridWidth / 2;
    const cardHeight = landscapeDetailTileSize + 40;
    createPanel(this, centerX, topY + cardHeight / 2, gridWidth, cardHeight, {
      cornerRadius: 24,
      surfaceAlpha: 1,
    });
    const tileX = left + 28 + landscapeDetailTileSize / 2;
    const textLeft = tileX + landscapeDetailTileSize / 2 + 28;
    this.detailCard = {
      tileX,
      tileY: topY + cardHeight / 2,
      tileSize: landscapeDetailTileSize,
      topY,
      height: cardHeight,
      isStacked: false,
    };
    this.detailTitleText = this.add
      .text(textLeft, topY + 24, '', {
        fontFamily,
        fontSize: '30px',
        fontStyle: '800',
        color: themeColors.primary,
      })
      .setOrigin(0, 0);
    this.detailText = this.add
      .text(textLeft, topY + 66, translate('album.selectHint'), {
        fontFamily,
        fontSize: '20px',
        color: themeColors.textMuted,
        lineSpacing: 4,
        wordWrap: { width: left + gridWidth - 28 - textLeft },
      })
      .setOrigin(0, 0);
    const lastDiscovered = [...elementDefinitions]
      .filter((element) => discoveredSymbols.has(element.symbol))
      .sort((first, second) => second.atomicNumber - first.atomicNumber)[0];
    if (lastDiscovered !== undefined) {
      this.showElementDetail(lastDiscovered, true);
    }
  }

  /** Peça grande da carta de detalhe, trocada a cada toque. */
  private showDetailTile(element: ElementDefinition, isDiscovered: boolean): void {
    if (this.detailCard === undefined) {
      return;
    }
    this.detailTile?.destroy();
    this.detailTile = createElementTile(this, this.detailCard.tileX, this.detailCard.tileY, {
      size: this.detailCard.tileSize,
      symbol: isDiscovered ? element.symbol : '?',
      atomicNumber: element.atomicNumber,
      accentColor: themeColors.primary,
      isDimmed: !isDiscovered,
      appearance: 'filled',
    });
  }

  /**
   * Em pé, embaixo da tabela: barra de progresso da coleção e o próximo elemento
   * a descobrir. Devolve onde o detalhe do elemento tocado começa.
   */
  private createPortraitProgress(topY: number, discoveredSymbols: ReadonlySet<string>): number {
    const { contentWidth } = portraitMetrics;
    const left = getDesignCenter().x - contentWidth / 2;
    this.drawProgressBar(
      left,
      topY,
      contentWidth,
      discoveredSymbols.size / elementDefinitions.length,
    );
    const nextElement = [...elementDefinitions]
      .sort((first, second) => first.atomicNumber - second.atomicNumber)
      .find((element) => !discoveredSymbols.has(element.symbol));
    if (nextElement === undefined) {
      return topY + progressBarHeight + 40;
    }
    this.add
      .text(
        left,
        topY + progressBarHeight + 28,
        translate('album.nextToDiscover', {
          element: localize(nextElement.name),
          symbol: nextElement.symbol,
          atomicNumber: nextElement.atomicNumber,
        }),
        {
          fontFamily,
          fontSize: `${portraitFontSizes.caption}px`,
          fontStyle: '700',
          color: themeColors.textMuted,
        },
      )
      .setOrigin(0, 0.5);
    return topY + progressBarHeight + 80;
  }

  /** Barra da coleção: trilho elevado e preenchimento amarelo (recompensa). */
  private drawProgressBar(left: number, topY: number, width: number, ratio: number): void {
    this.add
      .graphics()
      .fillStyle(toColorNumber(themeColors.surfaceRaised), 1)
      .fillRoundedRect(left, topY, width, progressBarHeight, progressBarHeight / 2)
      .fillStyle(toColorNumber(themeColors.highlight), 1)
      .fillRoundedRect(
        left,
        topY,
        Math.max(progressBarHeight, width * ratio),
        progressBarHeight,
        progressBarHeight / 2,
      );
  }

  private createLandscapeHeader(centerX: number, progressText: string): void {
    this.add
      .text(centerX, 50, translate('album.title'), {
        fontFamily,
        fontSize: '48px',
        fontStyle: 'bold',
        color: themeColors.textPrimary,
      })
      .setOrigin(0.5);

    this.add
      .text(centerX, 105, progressText, {
        fontFamily,
        fontSize: '24px',
        color: themeColors.highlight,
      })
      .setOrigin(0.5);
  }

  private tileSize(): number {
    return byOrientation(landscapeTileSize, portraitTileSize);
  }

  private tileGap(): number {
    return byOrientation(landscapeTileGap, portraitTileGap);
  }

  private createAlbumTile(element: ElementDefinition, isDiscovered: boolean): void {
    const columnCount = mainGroupColumnCount;
    const tileSize = this.tileSize();
    const tileGap = this.tileGap();
    const gridWidth = columnCount * (tileSize + tileGap) - tileGap;
    const gridLeftX = (getDesignSize().width - gridWidth) / 2 + tileSize / 2;
    const tileX = gridLeftX + this.findColumn(element.group) * (tileSize + tileGap);
    // Em pé, o topo da grade é a borda das peças; em paisagem, o centro da primeira linha.
    const tileY =
      getGridTopY() + byOrientation(0, tileSize / 2) + (element.period - 1) * (tileSize + tileGap);

    const tile = createElementTile(this, tileX, tileY, {
      size: tileSize,
      symbol: isDiscovered ? element.symbol : '?',
      atomicNumber: element.atomicNumber,
      accentColor: themeColors.primary,
      isDimmed: !isDiscovered,
      appearance: 'filled',
      minimumNumberFontSize: byOrientation(0, portraitMinimumNumberFontSize),
    });

    this.albumTiles.set(element.symbol, tile);
    tile.setInteractive({ useHandCursor: true });
    tile.on('pointerup', () => this.showElementDetail(element, isDiscovered));
  }

  private findColumn(group: number): number {
    if (group < firstGroupAfterTransitionMetals) {
      return group - 1;
    }
    return group - firstGroupAfterTransitionMetals + 2;
  }

  /** Contorno ciano na peça aberta da grade (só uma por vez). */
  private markSelectedTile(symbol: string): void {
    const tile = this.albumTiles.get(symbol);
    if (tile === undefined) {
      return;
    }
    const size = this.tileSize() + 6;
    this.selectionOutline?.destroy();
    this.selectionOutline = this.add
      .graphics({ x: tile.x, y: tile.y })
      .lineStyle(3, toColorNumber(themeColors.primary), 1)
      .strokeRoundedRect(-size / 2, -size / 2, size, size, 14);
  }

  /**
   * Em pé, a peça, o nome e a curiosidade ficam centrados na carta: o texto
   * muda de tamanho a cada elemento, então o bloco é recalculado a cada toque.
   */
  private centerDetailCardContent(): void {
    const card = this.detailCard;
    if (
      card === undefined ||
      !card.isStacked ||
      this.detailTitleText === undefined ||
      this.detailText === undefined
    ) {
      return;
    }
    const titleGap = 44;
    const textGap = 24;
    const titleHeight = this.detailTitleText.text === '' ? 0 : this.detailTitleText.height;
    const blockHeight = card.tileSize + titleGap + titleHeight + textGap + this.detailText.height;
    const blockTop = card.topY + Math.max(32, (card.height - blockHeight) / 2);
    this.detailTile?.setY(blockTop + card.tileSize / 2);
    this.detailTitleText.setY(blockTop + card.tileSize + titleGap + titleHeight / 2 - 10);
    this.detailText.setY(blockTop + card.tileSize + titleGap + titleHeight + textGap - 10);
  }

  private showElementDetail(element: ElementDefinition, isDiscovered: boolean): void {
    this.markSelectedTile(element.symbol);
    this.showDetailTile(element, isDiscovered);
    if (!isDiscovered) {
      this.detailTitleText?.setText('');
      this.detailText?.setText(translate('album.locked')).setColor(themeColors.textMuted);
    } else if (this.detailTitleText !== undefined) {
      this.detailTitleText.setText(localize(element.name));
      this.detailText?.setText(localize(element.curiosity)).setColor(themeColors.textPrimary);
    } else {
      const title = `${localize(element.name)} (${element.symbol})`;
      this.detailText
        ?.setText(`${title}\n${localize(element.curiosity)}`)
        .setColor(themeColors.textPrimary);
    }
    this.centerDetailCardContent();
  }
}

import Phaser from 'phaser';
import { addScreenBackdrop, byOrientation, getDesignCenter } from './layout';
import { fontFamily, themeColors, toColorNumber } from '../config/theme';
import type { ElementDefinition } from '../domain/element/ElementDefinition';
import type { StarRating } from '../domain/progression/starRating';
import { localize, translate, type TranslationKey } from '../services/i18n/i18n';
import { soundService } from '../services/serviceRegistry';
import { createElementTile } from './ElementTile';
import { createButton } from './Button';
import { Mascot } from './mascot/Mascot';

export interface LevelResultPanelOptions {
  /** Título do painel; padrão "Átomo completo!". */
  readonly titleKey?: TranslationKey;
  readonly stars: StarRating;
  readonly newlyDiscoveredElement?: ElementDefinition;
  /** Destaque com fórmula e curiosidade (fases de ligação), no lugar do elemento descoberto. */
  readonly featuredFact?: { readonly headline: string; readonly text: string };
  /** Linha extra de destaque abaixo das estrelas (ex.: sequência de dias). */
  readonly highlightLine?: string;
  /** Sem valor: no lugar do botão "Próxima" aparece `closingMessage`. */
  readonly onNext?: () => void;
  readonly closingMessage: string;
  readonly onRetry: () => void;
  readonly onMenu: () => void;
}

const maximumStars = 3;
const starRevealDelayMilliseconds = 250;
const panelHeight = 520;
const overlayDepth = 200;

type LayeredGameObject = Phaser.GameObjects.Components.Depth;

export function showLevelResultPanel(scene: Phaser.Scene, options: LevelResultPanelOptions): void {
  const { x: centerX, y: centerY } = getDesignCenter();
  const panelWidth = byOrientation(720, 690);
  const panelTop = centerY - panelHeight / 2;

  // Overlay interativo impede cliques no jogo por trás do painel.
  addScreenBackdrop(scene, 0x000000, 0.7).setDepth(overlayDepth);

  const panelElements: LayeredGameObject[] = [
    scene.add
      .rectangle(centerX, centerY, panelWidth, panelHeight, toColorNumber(themeColors.surface))
      .setStrokeStyle(3, toColorNumber(themeColors.primary)),
    scene.add
      .text(centerX, panelTop + 50, translate(options.titleKey ?? 'result.success'), {
        fontFamily,
        fontSize: '44px',
        fontStyle: 'bold',
        color: themeColors.success,
      })
      .setOrigin(0.5),
    ...createStars(scene, centerX, panelTop + 125, options.stars),
  ];

  if (options.highlightLine !== undefined) {
    panelElements.push(
      scene.add
        .text(centerX, panelTop + 178, options.highlightLine, {
          fontFamily,
          fontSize: '24px',
          fontStyle: 'bold',
          color: themeColors.accent,
          align: 'center',
        })
        .setOrigin(0.5),
    );
  }

  const celebratingMascot = new Mascot(scene, centerX - 285, panelTop + 60, { pixelScale: 3 });
  celebratingMascot.react('celebrating');
  panelElements.push(celebratingMascot);

  if (options.newlyDiscoveredElement !== undefined) {
    panelElements.push(
      ...createDiscoverySection(
        scene,
        centerX,
        panelTop + (options.highlightLine === undefined ? 280 : 318),
        options.newlyDiscoveredElement,
      ),
    );
  }

  if (options.featuredFact !== undefined) {
    panelElements.push(
      ...createFactSection(
        scene,
        centerX,
        panelTop + (options.highlightLine === undefined ? 280 : 318),
        options.featuredFact,
      ),
    );
  }

  const buttonsY = panelTop + panelHeight - 55;
  panelElements.push(
    createButton(scene, centerX - 220, buttonsY, {
      label: translate('result.menu'),
      variant: 'secondary',
      fontSize: 26,
      onClick: options.onMenu,
    }),
    createButton(scene, centerX, buttonsY, {
      label: translate('result.retry'),
      variant: 'primary',
      fontSize: 26,
      onClick: options.onRetry,
    }),
  );

  if (options.onNext !== undefined) {
    panelElements.push(
      createButton(scene, centerX + 220, buttonsY, {
        label: translate('result.next'),
        variant: 'accent',
        fontSize: 30,
        onClick: options.onNext,
      }),
    );
  } else {
    panelElements.push(
      scene.add
        .text(centerX + 220, buttonsY, options.closingMessage, {
          fontFamily,
          fontSize: '18px',
          color: themeColors.highlight,
          align: 'center',
          wordWrap: { width: 200 },
        })
        .setOrigin(0.5),
    );
  }

  for (const panelElement of panelElements) {
    panelElement.setDepth(overlayDepth + 1);
  }
}

function createStars(
  scene: Phaser.Scene,
  centerX: number,
  positionY: number,
  earnedStars: StarRating,
): Phaser.GameObjects.Text[] {
  const starSpacing = 90;
  return Array.from({ length: maximumStars }, (_, starIndex) => {
    const isEarned = starIndex < earnedStars;
    const star = scene.add
      .text(centerX + (starIndex - 1) * starSpacing, positionY, '★', {
        fontFamily,
        fontSize: '76px',
        color: isEarned ? themeColors.highlight : themeColors.border,
      })
      .setOrigin(0.5)
      .setScale(0);

    scene.tweens.add({
      targets: star,
      scale: 1,
      delay: starIndex * starRevealDelayMilliseconds,
      duration: 300,
      ease: 'Back.easeOut',
      onStart: () => {
        if (isEarned) {
          soundService.playStar(starIndex);
        }
      },
    });
    return star;
  });
}

function createDiscoverySection(
  scene: Phaser.Scene,
  centerX: number,
  centerY: number,
  element: ElementDefinition,
): LayeredGameObject[] {
  const tileSize = 120;
  const tileX = centerX - 250;
  return [
    scene.add
      .text(centerX, centerY - 95, translate('result.discovered'), {
        fontFamily,
        fontSize: '24px',
        fontStyle: 'bold',
        color: themeColors.highlight,
      })
      .setOrigin(0.5),
    createElementTile(scene, tileX, centerY + 5, {
      size: tileSize,
      symbol: element.symbol,
      atomicNumber: element.atomicNumber,
      name: localize(element.name),
      accentColor: themeColors.primary,
    }),
    scene.add
      .text(tileX + tileSize / 2 + 30, centerY + 5, localize(element.curiosity), {
        fontFamily,
        fontSize: '20px',
        color: themeColors.textPrimary,
        wordWrap: { width: 420 },
      })
      .setOrigin(0, 0.5),
  ];
}

function createFactSection(
  scene: Phaser.Scene,
  centerX: number,
  centerY: number,
  fact: { readonly headline: string; readonly text: string },
): LayeredGameObject[] {
  const headlineX = centerX - 230;
  return [
    scene.add
      .text(centerX, centerY - 95, translate('result.formed'), {
        fontFamily,
        fontSize: '24px',
        fontStyle: 'bold',
        color: themeColors.highlight,
      })
      .setOrigin(0.5),
    scene.add
      .text(headlineX, centerY + 5, fact.headline, {
        fontFamily,
        fontSize: '52px',
        fontStyle: 'bold',
        color: themeColors.primary,
      })
      .setOrigin(0.5),
    scene.add
      .text(headlineX + 100, centerY + 5, fact.text, {
        fontFamily,
        fontSize: '20px',
        color: themeColors.textPrimary,
        wordWrap: { width: 400 },
      })
      .setOrigin(0, 0.5),
  ];
}

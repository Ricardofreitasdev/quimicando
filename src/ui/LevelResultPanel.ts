import Phaser from 'phaser';
import { addScreenBackdrop, getDesignCenter, getVisibleBounds, isPortraitLayout } from './layout';
import { fontFamily, portraitFontSizes, portraitMetrics, themeColors } from '../config/theme';
import type { ElementDefinition } from '../domain/element/ElementDefinition';
import type { StarRating } from '../domain/progression/starRating';
import { localize, translate, type TranslationKey } from '../services/i18n/i18n';
import { soundService } from '../services/serviceRegistry';
import { createElementTile } from './ElementTile';
import { createButton, type Button } from './Button';
import { createPanel } from './Panel';
import { hideSceneMascots, Mascot } from './mascot/Mascot';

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
const sheetPadding = 32;
const portraitTitleBlockHeight = 110;
const portraitStarsBlockHeight = 130;
const portraitHighlightBlockHeight = 60;
const portraitSectionBlockHeight = 250;
const portraitSectionStyle: SectionStyle = {
  headingOffsetY: -100,
  headingFontSize: portraitFontSizes.body,
  bodyFontSize: 26,
  bodyWidth: 410,
  leftOffset: 240,
};
const starRevealDelayMilliseconds = 250;
const overlayDepth = 200;

type LayeredGameObject = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Depth;

export function showLevelResultPanel(scene: Phaser.Scene, options: LevelResultPanelOptions): void {
  // Overlay interativo impede cliques no jogo por trás do painel.
  addScreenBackdrop(scene, 0x02030a, 0.72).setDepth(overlayDepth);
  // O painel tem o próprio Bóris comemorando: o da cena sai de vista.
  hideSceneMascots(scene);
  if (isPortraitLayout()) {
    showPortraitResultSheet(scene, options);
    return;
  }
  showLandscapeResultPanel(scene, options);
}

function showLandscapeResultPanel(scene: Phaser.Scene, options: LevelResultPanelOptions): void {
  const { x: centerX, y: centerY } = getDesignCenter();
  const panelWidth = 720;
  // A altura acompanha o conteúdo: sem curiosidade, nada de vazio no meio.
  const hasSection =
    options.newlyDiscoveredElement !== undefined || options.featuredFact !== undefined;
  const sectionOffsetY = options.highlightLine === undefined ? 280 : 318;
  const contentBottomOffset = hasSection
    ? sectionOffsetY + 90
    : options.highlightLine === undefined
      ? 175
      : 205;
  const buttonsOffsetY = contentBottomOffset + 50;
  const panelHeight = buttonsOffsetY + 55;
  const panelTop = centerY - panelHeight / 2;

  const panelElements: LayeredGameObject[] = [
    createPanel(scene, centerX, centerY, panelWidth, panelHeight, {
      borderColor: themeColors.primary,
      cornerRadius: 28,
      surfaceAlpha: 1,
    }),
    createTitle(scene, centerX, panelTop + 50, options, 44),
    ...createStars(scene, centerX, panelTop + 125, options.stars, 76, 90),
  ];

  if (options.highlightLine !== undefined) {
    panelElements.push(
      createHighlightLine(scene, centerX, panelTop + 178, options.highlightLine, 24),
    );
  }

  const celebratingMascot = new Mascot(scene, centerX - 285, panelTop + 60, { pixelScale: 3 });
  celebratingMascot.react('celebrating');
  panelElements.push(celebratingMascot);

  const sectionCenterY = panelTop + sectionOffsetY;
  if (options.newlyDiscoveredElement !== undefined) {
    panelElements.push(
      ...createDiscoverySection(scene, centerX, sectionCenterY, options.newlyDiscoveredElement),
    );
  }
  if (options.featuredFact !== undefined) {
    panelElements.push(...createFactSection(scene, centerX, sectionCenterY, options.featuredFact));
  }

  const buttonsY = panelTop + buttonsOffsetY;
  panelElements.push(
    createButton(scene, centerX - 220, buttonsY, {
      label: translate('result.menu'),
      variant: 'secondary',
      fontSize: 26,
      onClick: options.onMenu,
    }),
    createButton(scene, centerX, buttonsY, {
      label: translate('result.retry'),
      variant: 'secondary',
      fontSize: 26,
      onClick: options.onRetry,
    }),
  );

  if (options.onNext !== undefined) {
    panelElements.push(createNextButton(scene, centerX + 220, buttonsY, options.onNext, {}));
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

/**
 * Celular em pé: folha que sobe da base com Bóris, estrelas, a descoberta e,
 * no lugar mais fácil para o polegar, "Próxima" na largura toda.
 */
function showPortraitResultSheet(scene: Phaser.Scene, options: LevelResultPanelOptions): void {
  const { sideMargin, contentWidth, gap, primaryButtonHeight, touchTargetMinimum } =
    portraitMetrics;
  const centerX = getDesignCenter().x;
  const { bottom } = getVisibleBounds();
  const sheetWidth = contentWidth + sideMargin;
  const hasSection =
    options.newlyDiscoveredElement !== undefined || options.featuredFact !== undefined;
  const sheetHeight =
    sheetPadding * 2 +
    portraitTitleBlockHeight +
    portraitStarsBlockHeight +
    (options.highlightLine === undefined ? 0 : portraitHighlightBlockHeight) +
    (hasSection ? portraitSectionBlockHeight : 0) +
    touchTargetMinimum +
    gap +
    primaryButtonHeight;
  const sheetTop = bottom - gap - sheetHeight;
  const sheet = scene.add.container(0, 0).setDepth(overlayDepth + 1);

  sheet.add(
    createPanel(scene, centerX, sheetTop + sheetHeight / 2, sheetWidth, sheetHeight, {
      borderColor: themeColors.primary,
      cornerRadius: 36,
      surfaceAlpha: 1,
    }),
  );

  let cursorY = sheetTop + sheetPadding;
  const titleY = cursorY + portraitTitleBlockHeight / 2;
  const celebratingMascot = new Mascot(scene, centerX - 250, titleY, { pixelScale: 3 });
  celebratingMascot.react('celebrating');
  sheet.add([
    celebratingMascot,
    createTitle(scene, centerX + 50, titleY, options, portraitFontSizes.title),
  ]);
  cursorY += portraitTitleBlockHeight;

  sheet.add(
    createStars(scene, centerX, cursorY + portraitStarsBlockHeight / 2, options.stars, 96, 120),
  );
  cursorY += portraitStarsBlockHeight;

  if (options.highlightLine !== undefined) {
    sheet.add(
      createHighlightLine(
        scene,
        centerX,
        cursorY + portraitHighlightBlockHeight / 2,
        options.highlightLine,
        portraitFontSizes.body,
      ),
    );
    cursorY += portraitHighlightBlockHeight;
  }

  if (options.newlyDiscoveredElement !== undefined) {
    sheet.add(
      createDiscoverySection(
        scene,
        centerX,
        cursorY + portraitSectionBlockHeight / 2,
        options.newlyDiscoveredElement,
        portraitSectionStyle,
      ),
    );
  } else if (options.featuredFact !== undefined) {
    sheet.add(
      createFactSection(
        scene,
        centerX,
        cursorY + portraitSectionBlockHeight / 2,
        options.featuredFact,
        portraitSectionStyle,
      ),
    );
  }

  const nextRowY = sheetTop + sheetHeight - sheetPadding - primaryButtonHeight / 2;
  const secondaryRowY = nextRowY - primaryButtonHeight / 2 - gap - touchTargetMinimum / 2;
  const halfWidth = (contentWidth - sideMargin - gap) / 2;
  const rowLeft = centerX - (contentWidth - sideMargin) / 2;
  sheet.add([
    createButton(scene, rowLeft + halfWidth / 2, secondaryRowY, {
      label: translate('result.menu'),
      variant: 'secondary',
      fontSize: portraitFontSizes.body,
      minWidth: halfWidth,
      minHeight: touchTargetMinimum,
      onClick: options.onMenu,
    }),
    createButton(scene, rowLeft + halfWidth * 1.5 + gap, secondaryRowY, {
      label: translate('result.retry'),
      variant: 'secondary',
      fontSize: portraitFontSizes.body,
      minWidth: halfWidth,
      minHeight: touchTargetMinimum,
      onClick: options.onRetry,
    }),
  ]);
  if (options.onNext !== undefined) {
    sheet.add(
      createNextButton(scene, centerX, nextRowY, options.onNext, {
        fontSize: portraitFontSizes.title,
        minWidth: contentWidth - sideMargin,
        minHeight: primaryButtonHeight,
      }),
    );
  } else {
    sheet.add(
      scene.add
        .text(centerX, nextRowY, options.closingMessage, {
          fontFamily,
          fontSize: `${portraitFontSizes.body}px`,
          fontStyle: 'bold',
          color: themeColors.highlight,
          align: 'center',
          wordWrap: { width: contentWidth - sideMargin * 2 },
        })
        .setOrigin(0.5),
    );
  }

  sheet.setY(sheetHeight);
  scene.tweens.add({ targets: sheet, y: 0, duration: 380, ease: 'Back.easeOut' });
}

function createTitle(
  scene: Phaser.Scene,
  positionX: number,
  positionY: number,
  options: LevelResultPanelOptions,
  fontSize: number,
): Phaser.GameObjects.Text {
  return scene.add
    .text(positionX, positionY, translate(options.titleKey ?? 'result.success'), {
      fontFamily,
      fontSize: `${fontSize}px`,
      fontStyle: '900',
      color: themeColors.success,
      // Margem para o brilho não ser cortado em retângulo.
      padding: { x: 20, y: 20 },
    })
    .setOrigin(0.5)
    .setShadow(0, 0, themeColors.success, 18, true, true);
}

function createHighlightLine(
  scene: Phaser.Scene,
  positionX: number,
  positionY: number,
  text: string,
  fontSize: number,
): Phaser.GameObjects.Text {
  return scene.add
    .text(positionX, positionY, text, {
      fontFamily,
      fontSize: `${fontSize}px`,
      fontStyle: 'bold',
      color: themeColors.accent,
      align: 'center',
    })
    .setOrigin(0.5);
}

/** "Próxima" pulsa de leve: é o caminho natural depois de vencer. */
function createNextButton(
  scene: Phaser.Scene,
  positionX: number,
  positionY: number,
  onNext: () => void,
  sizing: { readonly fontSize?: number; readonly minWidth?: number; readonly minHeight?: number },
): Button {
  const nextButton = createButton(scene, positionX, positionY, {
    label: translate('result.next'),
    variant: 'accent',
    fontSize: sizing.fontSize ?? 30,
    minWidth: sizing.minWidth,
    minHeight: sizing.minHeight,
    onClick: onNext,
  });
  scene.tweens.add({
    targets: nextButton,
    scale: 1.04,
    duration: 650,
    delay: 900,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  return nextButton;
}

function createStars(
  scene: Phaser.Scene,
  centerX: number,
  positionY: number,
  earnedStars: StarRating,
  fontSize: number,
  starSpacing: number,
): Phaser.GameObjects.Text[] {
  return Array.from({ length: maximumStars }, (_, starIndex) => {
    const isEarned = starIndex < earnedStars;
    const star = scene.add
      .text(centerX + (starIndex - 1) * starSpacing, positionY, '★', {
        fontFamily,
        fontSize: `${fontSize}px`,
        color: isEarned ? themeColors.highlight : themeColors.border,
        padding: { x: 16, y: 16 },
      })
      .setOrigin(0.5)
      .setScale(0);
    if (isEarned) {
      star.setShadow(0, 0, themeColors.highlight, 20, true, true);
    }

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

interface SectionStyle {
  readonly headingOffsetY: number;
  readonly headingFontSize: number;
  readonly bodyFontSize: number;
  readonly bodyWidth: number;
  readonly leftOffset: number;
}

const landscapeSectionStyle: SectionStyle = {
  headingOffsetY: -95,
  headingFontSize: 24,
  bodyFontSize: 20,
  bodyWidth: 420,
  leftOffset: 250,
};

function createDiscoverySection(
  scene: Phaser.Scene,
  centerX: number,
  centerY: number,
  element: ElementDefinition,
  style: SectionStyle = landscapeSectionStyle,
): LayeredGameObject[] {
  const tileSize = 120;
  const tileX = centerX - style.leftOffset;
  return [
    scene.add
      .text(centerX, centerY + style.headingOffsetY, translate('result.discovered'), {
        fontFamily,
        fontSize: `${style.headingFontSize}px`,
        fontStyle: 'bold',
        color: themeColors.highlight,
      })
      .setOrigin(0.5),
    createElementTile(scene, tileX, centerY + 15, {
      size: tileSize,
      symbol: element.symbol,
      atomicNumber: element.atomicNumber,
      name: localize(element.name),
      accentColor: themeColors.primary,
    }),
    scene.add
      .text(tileX + tileSize / 2 + 30, centerY + 15, localize(element.curiosity), {
        fontFamily,
        fontSize: `${style.bodyFontSize}px`,
        color: themeColors.textPrimary,
        wordWrap: { width: style.bodyWidth },
      })
      .setOrigin(0, 0.5),
  ];
}

function createFactSection(
  scene: Phaser.Scene,
  centerX: number,
  centerY: number,
  fact: { readonly headline: string; readonly text: string },
  style: SectionStyle = landscapeSectionStyle,
): LayeredGameObject[] {
  const headlineX = centerX - style.leftOffset + 20;
  return [
    scene.add
      .text(centerX, centerY + style.headingOffsetY, translate('result.formed'), {
        fontFamily,
        fontSize: `${style.headingFontSize}px`,
        fontStyle: 'bold',
        color: themeColors.highlight,
      })
      .setOrigin(0.5),
    scene.add
      .text(headlineX, centerY + 15, fact.headline, {
        fontFamily,
        fontSize: '52px',
        fontStyle: 'bold',
        color: themeColors.primary,
      })
      .setOrigin(0.5),
    scene.add
      .text(headlineX + 100, centerY + 15, fact.text, {
        fontFamily,
        fontSize: `${style.bodyFontSize}px`,
        color: themeColors.textPrimary,
        wordWrap: { width: style.bodyWidth - 20 },
      })
      .setOrigin(0, 0.5),
  ];
}

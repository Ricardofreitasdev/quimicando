/**
 * Contas da área de design, sem Phaser, para poderem ser testadas.
 * Paisagem: 1280×720 fixo. Retrato: 720 de largura e altura igual à da tela,
 * entre um mínimo (tudo cabe) e um máximo (telas muito compridas sobram nas bordas).
 */
export type ScreenOrientation = 'landscape' | 'portrait';

export interface DesignSize {
  readonly width: number;
  readonly height: number;
}

export interface SafeAreaInsets {
  readonly top: number;
  readonly bottom: number;
}

export interface VisibleBounds {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
}

export const landscapeDesignSize: DesignSize = { width: 1280, height: 720 };
export const portraitDesignWidth = 720;
export const portraitMinimumDesignHeight = 1080;
export const portraitMaximumDesignHeight = 1560;

/** Retrato só quando a tela é claramente mais alta que larga. */
const portraitAspectThreshold = 1.05;

export function detectOrientation(
  viewportWidth: number,
  viewportHeight: number,
): ScreenOrientation {
  return viewportHeight > viewportWidth * portraitAspectThreshold ? 'portrait' : 'landscape';
}

/** Altura de design do retrato que ocupa a tela inteira na largura de 720. */
export function computePortraitDesignHeight(viewportWidth: number, viewportHeight: number): number {
  const fittedHeight = Math.round((portraitDesignWidth * viewportHeight) / viewportWidth);
  return Math.min(portraitMaximumDesignHeight, Math.max(portraitMinimumDesignHeight, fittedHeight));
}

export function computeDesignSize(viewportWidth: number, viewportHeight: number): DesignSize {
  if (detectOrientation(viewportWidth, viewportHeight) === 'landscape') {
    return landscapeDesignSize;
  }
  return {
    width: portraitDesignWidth,
    height: computePortraitDesignHeight(viewportWidth, viewportHeight),
  };
}

/** Quantas unidades de design cabem em um pixel CSS (a tela mostra a área inteira). */
export function designUnitsPerCssPixel(
  viewportWidth: number,
  viewportHeight: number,
  designSize: DesignSize,
): number {
  const scale = Math.min(viewportWidth / designSize.width, viewportHeight / designSize.height);
  return 1 / scale;
}

/** Parte da área de design onde cabem controles: sem notch nem barra de gestos. */
export function computeVisibleBounds(
  designSize: DesignSize,
  safeAreaInsets: SafeAreaInsets,
): VisibleBounds {
  return {
    top: safeAreaInsets.top,
    bottom: designSize.height - safeAreaInsets.bottom,
    left: 0,
    right: designSize.width,
  };
}

/** Maior fator de renderização: acima disso o ganho de nitidez não paga o custo. */
export const maximumRenderScale = 2;

/**
 * Quantos pixels reais da tela cada unidade de design ocupa, entre 1 e o máximo,
 * em passos de 0,25. O canvas é desenhado nesse tamanho para o texto não borrar
 * em telas de alta densidade (iPhone: 3 pixels por ponto).
 */
export function computeRenderScale(
  viewportWidth: number,
  viewportHeight: number,
  designSize: DesignSize,
  devicePixelRatio: number,
): number {
  const devicePixelsPerDesignUnit =
    devicePixelRatio / designUnitsPerCssPixel(viewportWidth, viewportHeight, designSize);
  const steppedScale = Math.ceil(devicePixelsPerDesignUnit * 4) / 4;
  return Math.min(maximumRenderScale, Math.max(1, steppedScale));
}

/**
 * Scroll da câmera (com zoom) que deixa a área de design centralizada na tela.
 * O Phaser aplica o zoom em volta do centro da câmera.
 */
export function computeCenteredCameraScroll(
  gameWidth: number,
  gameHeight: number,
  designSize: DesignSize,
  zoom: number,
): { readonly x: number; readonly y: number } {
  const visibleWidth = gameWidth / zoom;
  const visibleHeight = gameHeight / zoom;
  const worldViewLeft = -(visibleWidth - designSize.width) / 2;
  const worldViewTop = -(visibleHeight - designSize.height) / 2;
  return {
    x: worldViewLeft + visibleWidth / 2 - gameWidth / 2,
    y: worldViewTop + visibleHeight / 2 - gameHeight / 2,
  };
}

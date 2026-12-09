import Phaser from 'phaser';
import {
  computeCenteredCameraScroll,
  computeDesignSize,
  computeRenderScale,
  computeVisibleBounds,
  designUnitsPerCssPixel,
  detectOrientation,
  type DesignSize,
  type SafeAreaInsets,
  type ScreenOrientation,
  type VisibleBounds,
} from './viewport/viewportMath';

export type { DesignSize, ScreenOrientation, VisibleBounds } from './viewport/viewportMath';
export { detectOrientation } from './viewport/viewportMath';

interface ViewportSize {
  readonly width: number;
  readonly height: number;
}

/** Tamanho do elemento onde o jogo é desenhado (100svh: não muda com a barra do navegador). */
function measureViewport(): ViewportSize {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 720 };
  }
  const gameElement = document.getElementById('game');
  const width = gameElement?.clientWidth ?? window.innerWidth;
  const height = gameElement?.clientHeight ?? window.innerHeight;
  if (width === 0 || height === 0) {
    return { width: window.innerWidth, height: window.innerHeight };
  }
  return { width, height };
}

/** Notch e barra de gestos, lidos das variáveis CSS com env(safe-area-inset-*). */
function measureSafeAreaInsets(viewport: ViewportSize, designSize: DesignSize): SafeAreaInsets {
  if (typeof window === 'undefined') {
    return { top: 0, bottom: 0 };
  }
  const rootStyle = window.getComputedStyle(document.documentElement);
  const readInset = (variableName: string): number =>
    Number.parseFloat(rootStyle.getPropertyValue(variableName)) || 0;
  const unitsPerPixel = designUnitsPerCssPixel(viewport.width, viewport.height, designSize);
  return {
    top: readInset('--safe-area-top') * unitsPerPixel,
    bottom: readInset('--safe-area-bottom') * unitsPerPixel,
  };
}

interface ActiveLayout {
  readonly orientation: ScreenOrientation;
  readonly designSize: DesignSize;
  readonly visibleBounds: VisibleBounds;
  readonly renderScale: number;
}

function measureActiveLayout(): ActiveLayout {
  const viewport = measureViewport();
  const designSize = computeDesignSize(viewport.width, viewport.height);
  const devicePixelRatio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  return {
    orientation: detectOrientation(viewport.width, viewport.height),
    designSize,
    visibleBounds: computeVisibleBounds(designSize, measureSafeAreaInsets(viewport, designSize)),
    renderScale: computeRenderScale(viewport.width, viewport.height, designSize, devicePixelRatio),
  };
}

let activeLayout: ActiveLayout = measureActiveLayout();

export function isPortraitLayout(): boolean {
  return activeLayout.orientation === 'portrait';
}

/** Área de design: 1280×720 em paisagem; no retrato, 720 de largura e a altura da tela. */
export function getDesignSize(): DesignSize {
  return activeLayout.designSize;
}

export function getDesignCenter(): { readonly x: number; readonly y: number } {
  const designSize = getDesignSize();
  return { x: designSize.width / 2, y: designSize.height / 2 };
}

/**
 * O canvas tem o tamanho da área de design vezes este fator, e a câmera dá zoom do
 * mesmo tanto: as cenas continuam em unidades de design, mas nítidas.
 */
export function getRenderScale(): number {
  return activeLayout.renderScale;
}

/** Tamanho do jogo (canvas) para a config do Phaser. */
export function getGameSize(): DesignSize {
  const designSize = getDesignSize();
  return {
    width: designSize.width * getRenderScale(),
    height: designSize.height * getRenderScale(),
  };
}

/** Topo e base onde os controles podem ficar, já sem notch e barra de gestos. */
export function getVisibleBounds(): VisibleBounds {
  return activeLayout.visibleBounds;
}

/** Escolhe um valor conforme a orientação atual (paisagem, retrato). */
export function byOrientation<Value>(landscapeValue: Value, portraitValue: Value): Value {
  return isPortraitLayout() ? portraitValue : landscapeValue;
}

/**
 * No modo Scale.EXPAND a tela pode ser maior que a área de design.
 * A câmera é deslocada para manter a área de design centralizada;
 * as sobras nas bordas mostram só o fundo.
 */
export function centerDesignArea(scene: Phaser.Scene): void {
  const recenterCamera = (): void => {
    const { width, height } = scene.scale;
    const zoom = getRenderScale();
    const scroll = computeCenteredCameraScroll(width, height, getDesignSize(), zoom);
    scene.cameras.main.setZoom(zoom).setScroll(scroll.x, scroll.y);
  };

  recenterCamera();
  scene.scale.on(Phaser.Scale.Events.RESIZE, recenterCamera);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.scale.off(Phaser.Scale.Events.RESIZE, recenterCamera);
  });
}

const layoutCheckDelayMilliseconds = 200;
/** Mudanças menores que isso (em unidades de design) não refazem a tela. */
const designHeightChangeTolerance = 80;

/** Mesma regra do aviso "gire o celular" no CSS do index.html. */
const phoneLandscapeQuery =
  '(pointer: coarse) and (orientation: landscape) and (max-height: 500px)';

/**
 * Celular deitado mostra só o aviso para girar: o jogo fica como está, e a montagem
 * não se perde ao voltar para em pé.
 */
function isPhoneTurnedSideways(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(phoneLandscapeQuery).matches;
}

function hasLayoutChanged(previousLayout: ActiveLayout, nextLayout: ActiveLayout): boolean {
  if (isPhoneTurnedSideways()) {
    return false;
  }
  return (
    previousLayout.orientation !== nextLayout.orientation ||
    previousLayout.renderScale !== nextLayout.renderScale ||
    Math.abs(previousLayout.designSize.height - nextLayout.designSize.height) >
      designHeightChangeTolerance
  );
}

/**
 * Ao girar o celular (ou mudar bastante o tamanho da janela), troca a área de design e
 * reabre as cenas ativas com os mesmos dados, para que elas se desenhem no novo layout.
 */
export function watchOrientationChanges(game: Phaser.Game): void {
  let pendingCheck: number | undefined;
  const applyLayout = (): void => {
    const nextLayout = measureActiveLayout();
    if (!hasLayoutChanged(activeLayout, nextLayout)) {
      return;
    }
    activeLayout = nextLayout;
    const gameSize = getGameSize();
    // O modo EXPAND calcula a escala a partir da largura e altura da config do jogo,
    // então elas precisam mudar junto com a área de design.
    const scaleConfig = game.config as unknown as { width: number; height: number };
    scaleConfig.width = gameSize.width;
    scaleConfig.height = gameSize.height;
    game.scale.setGameSize(gameSize.width, gameSize.height);
    for (const activeScene of game.scene.getScenes(true)) {
      activeScene.scene.restart(activeScene.sys.settings.data);
    }
  };
  window.addEventListener('resize', () => {
    window.clearTimeout(pendingCheck);
    pendingCheck = window.setTimeout(applyLayout, layoutCheckDelayMilliseconds);
  });
}

/** Tamanho que cobre qualquer tela, para fundos que escurecem e bloqueiam a fase. */
const backdropSize = 10000;

/** Retângulo escuro e clicável por cima de tudo: impede toques no que está atrás. */
export function addScreenBackdrop(
  scene: Phaser.Scene,
  color: number,
  alpha: number,
): Phaser.GameObjects.Rectangle {
  const center = getDesignCenter();
  return scene.add
    .rectangle(center.x, center.y, backdropSize, backdropSize, color, alpha)
    .setInteractive();
}

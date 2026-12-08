import Phaser from 'phaser';

/**
 * Orientação da tela. Cada uma tem a sua área de design:
 * paisagem (computador, celular deitado) e retrato (celular em pé).
 */
export type ScreenOrientation = 'landscape' | 'portrait';

export interface DesignSize {
  readonly width: number;
  readonly height: number;
}

const designSizeByOrientation: Readonly<Record<ScreenOrientation, DesignSize>> = {
  landscape: { width: 1280, height: 720 },
  portrait: { width: 720, height: 1280 },
};

/** Retrato só quando a tela é claramente mais alta que larga. */
const portraitAspectThreshold = 1.05;

export function detectOrientation(
  viewportWidth: number,
  viewportHeight: number,
): ScreenOrientation {
  return viewportHeight > viewportWidth * portraitAspectThreshold ? 'portrait' : 'landscape';
}

function detectViewportOrientation(): ScreenOrientation {
  if (typeof window === 'undefined') {
    return 'landscape';
  }
  return detectOrientation(window.innerWidth, window.innerHeight);
}

let activeOrientation: ScreenOrientation = detectViewportOrientation();

export function isPortraitLayout(): boolean {
  return activeOrientation === 'portrait';
}

export function getDesignSize(): DesignSize {
  return designSizeByOrientation[activeOrientation];
}

export function getDesignCenter(): { readonly x: number; readonly y: number } {
  const designSize = getDesignSize();
  return { x: designSize.width / 2, y: designSize.height / 2 };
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
    const designSize = getDesignSize();
    scene.cameras.main.setScroll(
      -(width - designSize.width) / 2,
      -(height - designSize.height) / 2,
    );
  };

  recenterCamera();
  scene.scale.on(Phaser.Scale.Events.RESIZE, recenterCamera);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.scale.off(Phaser.Scale.Events.RESIZE, recenterCamera);
  });
}

const orientationCheckDelayMilliseconds = 200;

/**
 * Ao girar o celular, troca a área de design e reabre as cenas ativas
 * com os mesmos dados, para que elas se desenhem no novo layout.
 */
export function watchOrientationChanges(game: Phaser.Game): void {
  let pendingCheck: number | undefined;
  const applyOrientation = (): void => {
    const viewportOrientation = detectViewportOrientation();
    if (viewportOrientation === activeOrientation) {
      return;
    }
    activeOrientation = viewportOrientation;
    const designSize = getDesignSize();
    // O modo EXPAND calcula a escala a partir da largura e altura da config do jogo,
    // então elas precisam mudar junto com a área de design.
    const scaleConfig = game.config as unknown as { width: number; height: number };
    scaleConfig.width = designSize.width;
    scaleConfig.height = designSize.height;
    game.scale.setGameSize(designSize.width, designSize.height);
    for (const activeScene of game.scene.getScenes(true)) {
      activeScene.scene.restart(activeScene.sys.settings.data);
    }
  };
  window.addEventListener('resize', () => {
    window.clearTimeout(pendingCheck);
    pendingCheck = window.setTimeout(applyOrientation, orientationCheckDelayMilliseconds);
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

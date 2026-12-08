import Phaser from 'phaser';

/** Área de design: todo o layout é posicionado dentro deste retângulo. */
export const designWidth = 1280;
export const designHeight = 720;
export const designCenter = { x: designWidth / 2, y: designHeight / 2 } as const;

/**
 * No modo Scale.EXPAND a tela pode ser maior que a área de design.
 * A câmera é deslocada para manter a área de design centralizada;
 * as sobras nas bordas mostram só o fundo.
 */
export function centerDesignArea(scene: Phaser.Scene): void {
  const recenterCamera = (): void => {
    const { width, height } = scene.scale;
    scene.cameras.main.setScroll(-(width - designWidth) / 2, -(height - designHeight) / 2);
  };

  recenterCamera();
  scene.scale.on(Phaser.Scale.Events.RESIZE, recenterCamera);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.scale.off(Phaser.Scale.Events.RESIZE, recenterCamera);
  });
}

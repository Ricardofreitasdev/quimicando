import Phaser from 'phaser';

type TextFactory = (
  this: Phaser.GameObjects.GameObjectFactory,
  positionX: number,
  positionY: number,
  text: string | string[],
  style?: Phaser.Types.GameObjects.Text.TextStyle,
) => Phaser.GameObjects.Text;

/**
 * Todo texto criado com scene.add.text passa a ser desenhado na resolução do canvas.
 * Sem isso, o texto vira uma imagem de 1× que borra com o zoom da câmera.
 * Um estilo que já define resolution continua valendo.
 */
export function renderTextAtResolution(resolution: number): void {
  const factoryPrototype = Phaser.GameObjects.GameObjectFactory.prototype as unknown as {
    text: TextFactory;
  };
  const originalTextFactory = factoryPrototype.text;
  factoryPrototype.text = function (positionX, positionY, text, style) {
    return originalTextFactory.call(this, positionX, positionY, text, { resolution, ...style });
  };
}

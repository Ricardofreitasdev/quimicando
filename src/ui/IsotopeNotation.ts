import Phaser from 'phaser';
import { fontFamily, themeColors } from '../config/theme';

export interface IsotopeNotationOptions {
  readonly symbol: string;
  readonly massNumber: number;
  readonly atomicNumber: number;
  readonly fontSize: number;
}

/** Notação de nuclídeo usada no ENEM: A em cima, Z embaixo, à esquerda do símbolo. */
export function createIsotopeNotation(
  scene: Phaser.Scene,
  positionX: number,
  positionY: number,
  options: IsotopeNotationOptions,
): Phaser.GameObjects.Container {
  const indexFontSize = Math.round(options.fontSize * 0.42);
  const indexGap = options.fontSize * 0.06;

  const symbolText = scene.add
    .text(0, 0, options.symbol, {
      fontFamily,
      fontSize: `${options.fontSize}px`,
      fontStyle: 'bold',
      color: themeColors.primary,
    })
    .setOrigin(0, 0.5);

  const massNumberText = scene.add
    .text(-indexGap, -indexGap, `${options.massNumber}`, {
      fontFamily,
      fontSize: `${indexFontSize}px`,
      color: themeColors.highlight,
    })
    .setOrigin(1, 1);

  const atomicNumberText = scene.add
    .text(-indexGap, indexGap, `${options.atomicNumber}`, {
      fontFamily,
      fontSize: `${indexFontSize}px`,
      color: themeColors.success,
    })
    .setOrigin(1, 0);

  const notation = scene.add.container(positionX, positionY, [
    symbolText,
    massNumberText,
    atomicNumberText,
  ]);
  // Centraliza o conjunto horizontalmente em positionX.
  const totalWidth = symbolText.width + Math.max(massNumberText.width, atomicNumberText.width);
  notation.x += Math.max(massNumberText.width, atomicNumberText.width) - totalWidth / 2;
  return notation;
}

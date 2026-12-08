import Phaser from 'phaser';
import { fontFamily, themeColors } from '../config/theme';
import { formatChargeSuperscript } from './ionText';

export interface IsotopeNotationOptions {
  readonly symbol: string;
  readonly massNumber: number;
  readonly atomicNumber: number;
  readonly fontSize: number;
  /** Carga do íon, escrita no canto de cima à direita. Ausente ou 0: átomo neutro. */
  readonly charge?: number;
}

/** Notação de nuclídeo usada no ENEM: A em cima, Z embaixo, à esquerda; carga à direita. */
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

  const chargeText = scene.add
    .text(symbolText.width + indexGap, -indexGap, formatChargeSuperscript(options.charge ?? 0), {
      fontFamily,
      fontSize: `${Math.round(options.fontSize * 0.5)}px`,
      fontStyle: 'bold',
      color: themeColors.accent,
    })
    .setOrigin(0, 1);

  const notation = scene.add.container(positionX, positionY, [
    symbolText,
    massNumberText,
    atomicNumberText,
    chargeText,
  ]);
  // Centraliza o conjunto horizontalmente em positionX.
  const totalWidth =
    symbolText.width +
    Math.max(massNumberText.width, atomicNumberText.width) +
    (chargeText.width > 0 ? chargeText.width + indexGap : 0);
  notation.x += Math.max(massNumberText.width, atomicNumberText.width) - totalWidth / 2;
  return notation;
}

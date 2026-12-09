import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../config/theme';

export interface ElementTileOptions {
  readonly size: number;
  readonly symbol: string;
  readonly accentColor: string;
  readonly atomicNumber?: number;
  readonly name?: string;
  readonly isDimmed?: boolean;
  /**
   * 'outlined' (padrão): peça da tabela com contorno, para o alvo da fase.
   * 'filled': peça de coleção (álbum), preenchida e arredondada, sem contorno neon.
   */
  readonly appearance?: 'outlined' | 'filled';
  /** Peças pequenas no celular: o número atômico não fica menor que isto. */
  readonly minimumNumberFontSize?: number;
}

/** Cartão no formato de uma célula da tabela periódica. */
export function createElementTile(
  scene: Phaser.Scene,
  positionX: number,
  positionY: number,
  options: ElementTileOptions,
): Phaser.GameObjects.Container {
  const { size, accentColor } = options;
  const halfSize = size / 2;
  // Bloqueada: cores sólidas e apagadas (sem transparência, o "?" continua legível).
  const textColor = options.isDimmed ? themeColors.textDisabled : accentColor;
  const borderColor = options.isDimmed ? themeColors.border : accentColor;
  const isFilled = options.appearance === 'filled';

  const background = isFilled
    ? drawFilledTileBackground(scene, size, options.isDimmed === true)
    : scene.add
        .rectangle(
          0,
          0,
          size,
          size,
          toColorNumber(options.isDimmed ? themeColors.surfaceSunken : themeColors.surface),
        )
        .setStrokeStyle(Math.max(2, size * 0.02), toColorNumber(borderColor));

  // Sem nome embaixo, o símbolo desce um pouco para não encostar no número atômico.
  const symbolOffsetY = options.name === undefined ? (isFilled ? size * 0.08 : 0) : -size * 0.06;
  const symbolText = scene.add
    .text(0, symbolOffsetY, options.symbol, {
      fontFamily,
      fontSize: `${Math.round(size * 0.38)}px`,
      fontStyle: 'bold',
      color: textColor,
    })
    .setOrigin(0.5);

  const tile = scene.add.container(positionX, positionY, [background, symbolText]);

  if (options.atomicNumber !== undefined) {
    tile.add(
      scene.add.text(-halfSize + size * 0.07, -halfSize + size * 0.05, `${options.atomicNumber}`, {
        fontFamily,
        fontSize: `${Math.max(Math.round(size * 0.17), options.minimumNumberFontSize ?? 0)}px`,
        color: options.isDimmed
          ? themeColors.textDisabled
          : isFilled
            ? themeColors.textMuted
            : themeColors.textPrimary,
      }),
    );
  }

  if (options.name !== undefined) {
    tile.add(
      scene.add
        .text(0, size * 0.3, options.name, {
          fontFamily,
          fontSize: `${Math.max(Math.round(size * 0.14), 16)}px`,
          color: themeColors.textSecondary,
        })
        .setOrigin(0.5),
    );
  }

  tile.setSize(size, size);
  return tile;
}

const filledTileRadius = 12;

/** Fundo da peça de coleção: elevada se descoberta, funda com traço se bloqueada. */
function drawFilledTileBackground(
  scene: Phaser.Scene,
  size: number,
  isDimmed: boolean,
): Phaser.GameObjects.Graphics {
  const half = size / 2;
  const graphics = scene.add.graphics();
  graphics
    .fillStyle(toColorNumber(isDimmed ? themeColors.surfaceSunken : themeColors.surfaceRaised), 1)
    .fillRoundedRect(-half, -half, size, size, filledTileRadius);
  if (isDimmed) {
    graphics
      .lineStyle(2, toColorNumber(themeColors.border), 1)
      .strokeRoundedRect(-half, -half, size, size, filledTileRadius);
  }
  return graphics;
}

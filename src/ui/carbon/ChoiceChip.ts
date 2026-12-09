import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../../config/theme';
import { byOrientation } from '../layout';

const defaultChipHeight = 54;
/**
 * A área de toque cresce na vertical; o desenho não muda. Em paisagem as linhas de
 * peças estão a 68 de distância, então a área não pode passar disso.
 */
const chipTouchHeightByOrientation = { landscape: 64, portrait: 80 } as const;
const cornerRadius = 14;

export interface ChoiceChipOptions {
  readonly label: string;
  readonly width: number;
  readonly height?: number;
  readonly fontSize: number;
  readonly onSelect: () => void;
}

/** Peça de escolha (ex.: prefixo "but"): neutra em repouso, ciano quando escolhida. */
export class ChoiceChip extends Phaser.GameObjects.Container {
  private readonly chipGraphics: Phaser.GameObjects.Graphics;
  private readonly labelText: Phaser.GameObjects.Text;
  private readonly chipWidth: number;
  private readonly chipHeight: number;

  constructor(
    scene: Phaser.Scene,
    positionX: number,
    positionY: number,
    options: ChoiceChipOptions,
  ) {
    super(scene, positionX, positionY);
    this.chipWidth = options.width;
    this.chipHeight = options.height ?? defaultChipHeight;
    this.chipGraphics = scene.add.graphics();
    this.labelText = scene.add
      .text(0, 0, options.label, {
        fontFamily,
        fontSize: `${options.fontSize}px`,
        fontStyle: 'bold',
        color: themeColors.textPrimary,
      })
      .setOrigin(0.5);
    this.add([this.chipGraphics, this.labelText]);
    this.setSelected(false);
    scene.add.existing(this);
    scene.add
      .zone(
        positionX,
        positionY,
        options.width,
        Math.max(
          this.chipHeight,
          byOrientation(
            chipTouchHeightByOrientation.landscape,
            chipTouchHeightByOrientation.portrait,
          ),
        ),
      )
      .setInteractive({ useHandCursor: true })
      .on('pointerup', options.onSelect);
  }

  setSelected(isSelected: boolean): void {
    const left = -this.chipWidth / 2;
    const top = -this.chipHeight / 2;
    this.chipGraphics.clear();
    // Em repouso, neutra; escolhida, preenchida de ciano.
    this.chipGraphics
      .fillStyle(toColorNumber(isSelected ? themeColors.primary : themeColors.surfaceRaised), 1)
      .fillRoundedRect(left, top, this.chipWidth, this.chipHeight, cornerRadius)
      .lineStyle(2, toColorNumber(isSelected ? themeColors.primary : themeColors.borderStrong), 1)
      .strokeRoundedRect(left, top, this.chipWidth, this.chipHeight, cornerRadius);
    this.labelText.setColor(isSelected ? themeColors.onAccent : themeColors.textPrimary);
  }
}

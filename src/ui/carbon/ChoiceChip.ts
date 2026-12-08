import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../../config/theme';

const chipHeight = 54;
const cornerRadius = 14;

export interface ChoiceChipOptions {
  readonly label: string;
  readonly width: number;
  readonly fontSize: number;
  readonly onSelect: () => void;
}

/** Peça de escolha (ex.: prefixo "but"): contorno neon, preenchida quando escolhida. */
export class ChoiceChip extends Phaser.GameObjects.Container {
  private readonly chipGraphics: Phaser.GameObjects.Graphics;
  private readonly labelText: Phaser.GameObjects.Text;
  private readonly chipWidth: number;

  constructor(
    scene: Phaser.Scene,
    positionX: number,
    positionY: number,
    options: ChoiceChipOptions,
  ) {
    super(scene, positionX, positionY);
    this.chipWidth = options.width;
    this.chipGraphics = scene.add.graphics();
    this.labelText = scene.add
      .text(0, 0, options.label, {
        fontFamily,
        fontSize: `${options.fontSize}px`,
        fontStyle: 'bold',
        color: themeColors.primary,
      })
      .setOrigin(0.5);
    this.add([this.chipGraphics, this.labelText]);
    this.setSelected(false);
    scene.add.existing(this);
    scene.add
      .zone(positionX, positionY, options.width, chipHeight)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', options.onSelect);
  }

  setSelected(isSelected: boolean): void {
    const left = -this.chipWidth / 2;
    const top = -chipHeight / 2;
    this.chipGraphics.clear();
    this.chipGraphics
      .fillStyle(toColorNumber(isSelected ? themeColors.primary : themeColors.surface), 1)
      .fillRoundedRect(left, top, this.chipWidth, chipHeight, cornerRadius)
      .lineStyle(3, toColorNumber(themeColors.primary), 1)
      .strokeRoundedRect(left, top, this.chipWidth, chipHeight, cornerRadius);
    this.labelText.setColor(isSelected ? themeColors.background : themeColors.primary);
  }
}

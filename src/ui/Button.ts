import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../config/theme';

export type ButtonVariant = 'primary' | 'accent' | 'success' | 'secondary' | 'ghost';

export interface ButtonOptions {
  readonly label: string;
  readonly onClick: () => void;
  readonly variant?: ButtonVariant;
  readonly fontSize?: number;
  readonly minWidth?: number;
}

interface VariantStyle {
  readonly faceColor?: string;
  readonly edgeColor?: string;
  readonly borderColor?: string;
  readonly textColor: string;
}

function neonStyle(neonColor: string, edgeColor: string): VariantStyle {
  return {
    faceColor: themeColors.surface,
    edgeColor,
    borderColor: neonColor,
    textColor: neonColor,
  };
}

const variantStyles: Readonly<Record<ButtonVariant, VariantStyle>> = {
  primary: neonStyle(themeColors.primary, themeColors.primaryDark),
  accent: neonStyle(themeColors.accent, themeColors.accentDark),
  success: neonStyle(themeColors.success, themeColors.successDark),
  secondary: neonStyle(themeColors.textMuted, themeColors.border),
  ghost: { textColor: themeColors.textMuted },
};

const defaultFontSize = 28;
const horizontalPadding = 28;
const verticalPadding = 12;
const edgeDepth = 5;
const cornerRadius = 16;

/** Botão neon arredondado com "borda 3D" que afunda ao ser pressionado. */
export class Button extends Phaser.GameObjects.Container {
  private readonly faceGraphics: Phaser.GameObjects.Graphics;
  private readonly labelText: Phaser.GameObjects.Text;
  private readonly hitZone: Phaser.GameObjects.Zone;
  private readonly style: VariantStyle;
  private readonly minWidth: number;

  constructor(scene: Phaser.Scene, positionX: number, positionY: number, options: ButtonOptions) {
    super(scene, positionX, positionY);
    this.style = variantStyles[options.variant ?? 'primary'];
    this.minWidth = options.minWidth ?? 0;

    this.faceGraphics = scene.add.graphics();
    this.labelText = scene.add
      .text(0, 0, options.label, {
        fontFamily,
        fontSize: `${options.fontSize ?? defaultFontSize}px`,
        fontStyle: '800',
        color: this.style.textColor,
      })
      .setOrigin(0.5);
    this.hitZone = scene.add.zone(0, 0, 1, 1).setInteractive({ useHandCursor: true });

    this.add([this.faceGraphics, this.labelText, this.hitZone]);
    this.redraw(false);

    this.hitZone.on('pointerdown', () => this.redraw(true));
    this.hitZone.on('pointerout', () => this.redraw(false));
    this.hitZone.on('pointerup', () => {
      this.redraw(false);
      options.onClick();
    });

    scene.add.existing(this);
  }

  setLabel(label: string): this {
    this.labelText.setText(label);
    this.redraw(false);
    return this;
  }

  private redraw(isPressed: boolean): void {
    const width = Math.max(this.labelText.width + horizontalPadding * 2, this.minWidth);
    const height = this.labelText.height + verticalPadding * 2;
    const left = -width / 2;
    const top = -height / 2;
    const pressOffset = isPressed ? edgeDepth - 1 : 0;
    const { faceColor, edgeColor, borderColor } = this.style;

    this.faceGraphics.clear();
    if (edgeColor !== undefined) {
      this.faceGraphics.fillStyle(toColorNumber(edgeColor), 1);
      this.faceGraphics.fillRoundedRect(left, top + edgeDepth, width, height, cornerRadius);
    }
    if (faceColor !== undefined) {
      this.faceGraphics.fillStyle(toColorNumber(faceColor), 1);
      this.faceGraphics.fillRoundedRect(left, top + pressOffset, width, height, cornerRadius);
    }
    if (borderColor !== undefined) {
      this.faceGraphics.lineStyle(3, toColorNumber(borderColor), 1);
      this.faceGraphics.strokeRoundedRect(left, top + pressOffset, width, height, cornerRadius);
    }

    this.labelText.setY(pressOffset);
    this.hitZone.setSize(width, height + edgeDepth);
    this.setSize(width, height + edgeDepth);
  }
}

export function createButton(
  scene: Phaser.Scene,
  positionX: number,
  positionY: number,
  options: ButtonOptions,
): Button {
  return new Button(scene, positionX, positionY, options);
}

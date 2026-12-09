import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../config/theme';

export type ButtonVariant =
  'primary' | 'accent' | 'success' | 'reward' | 'secondary' | 'selected' | 'ghost';

export interface ButtonOptions {
  readonly label: string;
  readonly onClick: () => void;
  readonly variant?: ButtonVariant;
  readonly fontSize?: number;
  readonly minWidth?: number;
  /** Altura mínima do desenho (botões principais do celular em pé). */
  readonly minHeight?: number;
  /** Lado mínimo da área de toque, maior que o desenho se preciso. */
  readonly minimumTouchSize?: number;
  /** Seta "voltar" desenhada antes do texto (igual em todas as telas). */
  readonly hasBackChevron?: boolean;
}

interface VariantStyle {
  readonly faceColor?: string;
  readonly edgeColor?: string;
  readonly borderColor?: string;
  readonly textColor: string;
}

/** Botão neutro: face elevada e traço discreto; só a cor do texto muda. */
function raisedStyle(textColor: string): VariantStyle {
  return {
    faceColor: themeColors.surfaceRaised,
    edgeColor: themeColors.surfaceSunken,
    borderColor: themeColors.borderStrong,
    textColor,
  };
}

/**
 * Hierarquia: 'accent' é a única ação principal da tela (Jogar, Confirmar, Próxima),
 * sempre preenchida. Os outros são neutros, para o neon valer como destaque.
 */
const variantStyles: Readonly<Record<ButtonVariant, VariantStyle>> = {
  accent: {
    faceColor: themeColors.accent,
    edgeColor: themeColors.accentDark,
    textColor: themeColors.onAccent,
  },
  primary: raisedStyle(themeColors.primary),
  success: raisedStyle(themeColors.success),
  /** Meta e recompensa (desafio do dia): texto amarelo. */
  reward: raisedStyle(themeColors.highlight),
  secondary: raisedStyle(themeColors.textPrimary),
  /** Opção ativa de um grupo (aba do mundo): fundo tingido de ciano, sem contorno. */
  selected: {
    faceColor: themeColors.surfaceSelected,
    edgeColor: themeColors.surfaceSunken,
    textColor: themeColors.primary,
  },
  ghost: { textColor: themeColors.textMuted },
};

const defaultFontSize = 28;
const horizontalPadding = 28;
const verticalPadding = 12;
const edgeDepth = 6;
const borderWidth = 2;
const cornerRadius = 16;
/** 96 de design viram cerca de 44 a 48 pt num celular em pé: o mínimo para o dedo. */
export const defaultMinimumTouchSize = 96;

/** Botão neon arredondado com "borda 3D" que afunda ao ser pressionado. */
export class Button extends Phaser.GameObjects.Container {
  private readonly faceGraphics: Phaser.GameObjects.Graphics;
  private readonly labelText: Phaser.GameObjects.Text;
  private readonly hitZone: Phaser.GameObjects.Zone;
  private readonly style: VariantStyle;
  private readonly minWidth: number;
  private readonly minHeight: number;
  private readonly minimumTouchSize: number;
  private readonly hasBackChevron: boolean;
  /** A seta acompanha o tamanho da letra, como se fosse um glifo da Nunito. */
  private readonly chevronWidth: number;
  private readonly chevronGap: number;
  private readonly chevronStroke: number;
  /** Só conta o clique se o toque começou neste botão (soltar um arrasto aqui não clica). */
  private isPressed = false;

  constructor(scene: Phaser.Scene, positionX: number, positionY: number, options: ButtonOptions) {
    super(scene, positionX, positionY);
    this.style = variantStyles[options.variant ?? 'primary'];
    this.minWidth = options.minWidth ?? 0;
    this.minHeight = options.minHeight ?? 0;
    this.minimumTouchSize = options.minimumTouchSize ?? defaultMinimumTouchSize;
    this.hasBackChevron = options.hasBackChevron === true;
    const labelFontSize = options.fontSize ?? defaultFontSize;
    this.chevronWidth = Math.round(labelFontSize * 0.28);
    this.chevronGap = Math.round(labelFontSize * 0.28);
    this.chevronStroke = Math.max(3, Math.round(labelFontSize * 0.11));

    this.faceGraphics = scene.add.graphics();
    this.labelText = scene.add
      .text(0, 0, options.label, {
        fontFamily,
        fontSize: `${options.fontSize ?? defaultFontSize}px`,
        fontStyle: '800',
        color: this.style.textColor,
        align: 'center',
      })
      .setOrigin(0.5);
    this.hitZone = scene.add.zone(0, 0, 1, 1).setInteractive({ useHandCursor: true });

    this.add([this.faceGraphics, this.labelText, this.hitZone]);
    this.redraw(false);

    this.hitZone.on('pointerdown', () => {
      this.isPressed = true;
      this.redraw(true);
    });
    this.hitZone.on('pointerout', () => {
      this.isPressed = false;
      this.redraw(false);
    });
    this.hitZone.on('pointerup', () => {
      const wasPressed = this.isPressed;
      this.isPressed = false;
      this.redraw(false);
      if (wasPressed) {
        options.onClick();
      }
    });

    scene.add.existing(this);
  }

  setLabel(label: string): this {
    this.labelText.setText(label);
    this.redraw(false);
    return this;
  }

  private redraw(isPressed: boolean): void {
    const chevronSpace = this.hasBackChevron ? this.chevronWidth + this.chevronGap : 0;
    const width = Math.max(
      this.labelText.width + chevronSpace + horizontalPadding * 2,
      this.minWidth,
    );
    const height = Math.max(this.labelText.height + verticalPadding * 2, this.minHeight);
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
      this.faceGraphics.lineStyle(borderWidth, toColorNumber(borderColor), 1);
      this.faceGraphics.strokeRoundedRect(left, top + pressOffset, width, height, cornerRadius);
    }

    this.labelText.setPosition(chevronSpace / 2, pressOffset);
    if (this.hasBackChevron) {
      this.drawBackChevron(
        chevronSpace / 2 - this.labelText.width / 2 - this.chevronGap,
        pressOffset,
      );
    }
    this.hitZone.setSize(
      Math.max(width, this.minimumTouchSize),
      Math.max(height + edgeDepth, this.minimumTouchSize),
    );
    this.setSize(width, height + edgeDepth);
  }

  /** Seta "voltar" com pontas arredondadas, terminando em rightX. */
  private drawBackChevron(rightX: number, centerY: number): void {
    const halfHeight = this.chevronWidth * 0.9;
    const tipX = rightX - this.chevronWidth;
    const color = toColorNumber(this.style.textColor);
    const radius = this.chevronStroke / 2;
    this.faceGraphics
      .lineStyle(this.chevronStroke, color, 1)
      .lineBetween(rightX, centerY - halfHeight, tipX, centerY)
      .lineBetween(tipX, centerY, rightX, centerY + halfHeight)
      .fillStyle(color, 1)
      .fillCircle(rightX, centerY - halfHeight, radius)
      .fillCircle(tipX, centerY, radius)
      .fillCircle(rightX, centerY + halfHeight, radius);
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

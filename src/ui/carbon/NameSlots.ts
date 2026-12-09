import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../../config/theme';

/** Pedaço do nome: escolhido pelo jogador (lacuna) ou fixo (hífen, sufixo "o"). */
export interface NamePart {
  readonly text?: string;
  readonly kind: 'slot' | 'fixed';
  /** Largura da lacuna vazia, em caracteres aproximados. */
  readonly emptyWidthInCharacters?: number;
}

const slotCornerRadius = 12;
const slotGap = 6;
const slotHorizontalPadding = 10;

/**
 * Nome montado como encaixes: lacuna vazia é uma caixa funda; preenchida, o pedaço
 * aparece em ciano. Substitui o "___o" de sublinhados.
 */
export class NameSlots extends Phaser.GameObjects.Container {
  private readonly fontSize: number;
  private readonly slotHeight: number;

  constructor(scene: Phaser.Scene, positionX: number, positionY: number, fontSize: number) {
    super(scene, positionX, positionY);
    this.fontSize = fontSize;
    this.slotHeight = Math.round(fontSize * 1.35);
    scene.add.existing(this);
  }

  setParts(parts: readonly NamePart[]): void {
    this.removeAll(true);
    const pieces = parts.map((part) => this.createPiece(part));
    const totalWidth =
      pieces.reduce((width, piece) => width + piece.width, 0) + slotGap * (pieces.length - 1);
    let left = -totalWidth / 2;
    for (const piece of pieces) {
      piece.place(left + piece.width / 2);
      left += piece.width + slotGap;
    }
  }

  private createPiece(part: NamePart): { width: number; place: (centerX: number) => void } {
    const isEmptySlot = part.kind === 'slot' && part.text === undefined;
    const label = this.scene.add
      .text(0, 0, part.text ?? '', {
        fontFamily,
        fontSize: `${this.fontSize}px`,
        fontStyle: '800',
        color: part.kind === 'slot' ? themeColors.primary : themeColors.textPrimary,
      })
      .setOrigin(0.5);
    this.add(label);
    if (!isEmptySlot) {
      return { width: label.width, place: (centerX) => label.setX(centerX) };
    }
    const emptyWidth =
      (part.emptyWidthInCharacters ?? 2) * this.fontSize * 0.6 + slotHorizontalPadding * 2;
    const slot = this.scene.add.graphics();
    this.addAt(slot, 0);
    return {
      width: emptyWidth,
      place: (centerX) => {
        slot
          .fillStyle(toColorNumber(themeColors.surfaceSunken), 1)
          .fillRoundedRect(
            centerX - emptyWidth / 2,
            -this.slotHeight / 2,
            emptyWidth,
            this.slotHeight,
            slotCornerRadius,
          )
          .lineStyle(2, toColorNumber(themeColors.borderStrong), 1)
          .strokeRoundedRect(
            centerX - emptyWidth / 2,
            -this.slotHeight / 2,
            emptyWidth,
            this.slotHeight,
            slotCornerRadius,
          );
      },
    };
  }
}

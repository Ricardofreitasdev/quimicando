import Phaser from 'phaser';
import { fontFamily, portraitFontSizes, themeColors, toColorNumber } from '../config/theme';
import { byOrientation } from './layout';

const horizontalPadding = 18;
const verticalPadding = 12;
const tailWidth = 14;
const cornerRadius = 16;
const moodStripeWidth = 4;

/** De que lado fica quem fala: à esquerda (padrão) ou em cima (balão centralizado). */
export type SpeechBubbleTailSide = 'left' | 'top';

/** Balão de fala com "rabinho" apontando para quem fala. */
export class SpeechBubble extends Phaser.GameObjects.Container {
  private readonly bubbleGraphics: Phaser.GameObjects.Graphics;
  private readonly messageText: Phaser.GameObjects.Text;
  private readonly tailSide: SpeechBubbleTailSide;

  constructor(
    scene: Phaser.Scene,
    positionX: number,
    positionY: number,
    maximumWidth: number,
    tailSide: SpeechBubbleTailSide = 'left',
  ) {
    super(scene, positionX, positionY);
    this.tailSide = tailSide;
    this.bubbleGraphics = scene.add.graphics();
    const isTailOnTop = tailSide === 'top';
    this.messageText = scene.add
      .text(
        isTailOnTop ? moodStripeWidth / 2 : tailWidth + horizontalPadding + moodStripeWidth,
        isTailOnTop ? tailWidth + verticalPadding : 0,
        '',
        {
          fontFamily,
          fontSize: `${byOrientation(20, portraitFontSizes.body)}px`,
          fontStyle: '700',
          color: themeColors.textPrimary,
          align: 'left',
          wordWrap: {
            width:
              maximumWidth -
              moodStripeWidth -
              (isTailOnTop ? 0 : tailWidth) -
              horizontalPadding * 2,
          },
          lineSpacing: byOrientation(2, 6),
        },
      )
      .setOrigin(isTailOnTop ? 0.5 : 0, isTailOnTop ? 0 : 0.5);
    this.add([this.bubbleGraphics, this.messageText]);
    this.setVisible(false);
  }

  show(message: string, accentColor: string): void {
    this.messageText.setText(message);
    this.redraw(accentColor);
    this.setVisible(true);
    this.scene.tweens.add({ targets: this, scale: { from: 0.92, to: 1 }, duration: 160 });
  }

  hide(): void {
    this.setVisible(false);
  }

  private redraw(accentColor: string): void {
    const width = this.messageText.width + horizontalPadding * 2 + moodStripeWidth;
    const height = this.messageText.height + verticalPadding * 2;
    if (this.tailSide === 'top') {
      this.redrawWithTailOnTop(accentColor, width, height);
      return;
    }
    const left = tailWidth;
    const top = -height / 2;

    // Balão neutro: o humor aparece só no rabinho e numa faixa à esquerda.
    this.bubbleGraphics.clear();
    this.bubbleGraphics.fillStyle(toColorNumber(themeColors.surfaceRaised), 1);
    this.bubbleGraphics.fillRoundedRect(left, top, width, height, cornerRadius);
    this.bubbleGraphics.lineStyle(2, toColorNumber(themeColors.borderStrong), 1);
    this.bubbleGraphics.strokeRoundedRect(left, top, width, height, cornerRadius);
    this.bubbleGraphics.fillStyle(toColorNumber(accentColor), 1);
    this.bubbleGraphics.fillRoundedRect(left + 6, top + 10, moodStripeWidth, height - 20, 2);
    this.bubbleGraphics.fillTriangle(0, 0, left + 1, -9, left + 1, 9);
  }

  /** Balão centralizado embaixo de quem fala, com o rabinho para cima. */
  private redrawWithTailOnTop(accentColor: string, width: number, height: number): void {
    const left = -width / 2;
    const top = tailWidth;
    this.bubbleGraphics.clear();
    this.bubbleGraphics.fillStyle(toColorNumber(themeColors.surfaceRaised), 1);
    this.bubbleGraphics.fillRoundedRect(left, top, width, height, cornerRadius);
    this.bubbleGraphics.lineStyle(2, toColorNumber(themeColors.borderStrong), 1);
    this.bubbleGraphics.strokeRoundedRect(left, top, width, height, cornerRadius);
    this.bubbleGraphics.fillStyle(toColorNumber(accentColor), 1);
    this.bubbleGraphics.fillRoundedRect(left + 6, top + 10, moodStripeWidth, height - 20, 2);
    this.bubbleGraphics.fillTriangle(0, 0, -10, top + 1, 10, top + 1);
  }
}

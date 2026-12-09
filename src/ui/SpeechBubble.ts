import Phaser from 'phaser';
import { fontFamily, portraitFontSizes, themeColors, toColorNumber } from '../config/theme';
import { byOrientation } from './layout';

const horizontalPadding = 16;
const verticalPadding = 10;
const tailWidth = 14;
const cornerRadius = 14;

/** Balão de fala com "rabinho" à esquerda, apontando para quem fala. */
export class SpeechBubble extends Phaser.GameObjects.Container {
  private readonly bubbleGraphics: Phaser.GameObjects.Graphics;
  private readonly messageText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, positionX: number, positionY: number, maximumWidth: number) {
    super(scene, positionX, positionY);
    this.bubbleGraphics = scene.add.graphics();
    this.messageText = scene.add
      .text(tailWidth + horizontalPadding, 0, '', {
        fontFamily,
        fontSize: `${byOrientation(20, portraitFontSizes.body)}px`,
        fontStyle: '700',
        color: themeColors.textPrimary,
        wordWrap: { width: maximumWidth - tailWidth - horizontalPadding * 2 },
        lineSpacing: 2,
      })
      .setOrigin(0, 0.5);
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
    const width = this.messageText.width + horizontalPadding * 2;
    const height = this.messageText.height + verticalPadding * 2;
    const left = tailWidth;
    const top = -height / 2;

    this.bubbleGraphics.clear();
    this.bubbleGraphics.fillStyle(toColorNumber(themeColors.surface), 0.95);
    this.bubbleGraphics.fillRoundedRect(left, top, width, height, cornerRadius);
    this.bubbleGraphics.fillTriangle(0, 0, left + 1, -9, left + 1, 9);
    this.bubbleGraphics.lineStyle(2, toColorNumber(accentColor), 1);
    this.bubbleGraphics.strokeRoundedRect(left, top, width, height, cornerRadius);
    this.bubbleGraphics.lineBetween(0, 0, left, -9);
    this.bubbleGraphics.lineBetween(0, 0, left, 9);
  }
}

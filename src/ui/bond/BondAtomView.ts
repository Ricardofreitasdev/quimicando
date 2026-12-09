import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../../config/theme';
import { getSideDirection, type LewisDot, type LewisDotKind } from './lewisDotLayout';

export const bondAtomRadius = 44;
const dotDistanceFromCenter = 62;
const pairSpacing = 16;
const dotRadius = 6;
export const bondAtomTouchAreaSize = 130;

const dotColorByKind: Readonly<Record<LewisDotKind, string>> = {
  electron: themeColors.electron,
  received: themeColors.electronReceived,
  empty: themeColors.textMuted,
  lonePair: themeColors.textMuted,
};

/** Átomo da fase de ligação: símbolo num círculo, pontinhos de Lewis e carga do íon. */
export class BondAtomView extends Phaser.GameObjects.Container {
  /** Área de toque maior que o círculo, para dedos no celular. */
  readonly touchArea: Phaser.GameObjects.Zone;
  private readonly atomCircle: Phaser.GameObjects.Arc;
  private readonly homeX: number;
  private readonly selectionRing: Phaser.GameObjects.Arc;
  private readonly chargeText: Phaser.GameObjects.Text;
  private readonly dotsGraphics: Phaser.GameObjects.Graphics;
  private hintTween?: Phaser.Tweens.Tween;

  constructor(
    scene: Phaser.Scene,
    positionX: number,
    positionY: number,
    options: { readonly symbol: string; readonly isMetal: boolean; readonly scale: number },
  ) {
    super(scene, positionX, positionY);
    this.homeX = positionX;
    const accentColor = options.isMetal ? themeColors.metal : themeColors.primary;
    this.selectionRing = scene.add
      .circle(0, 0, bondAtomRadius + 30, toColorNumber(themeColors.electronReceived), 0.18)
      .setStrokeStyle(3, toColorNumber(themeColors.electronReceived))
      .setVisible(false);
    this.atomCircle = scene.add
      .circle(0, 0, bondAtomRadius, toColorNumber(themeColors.surface))
      .setStrokeStyle(4, toColorNumber(accentColor));
    const symbolText = scene.add
      .text(0, 0, options.symbol, {
        fontFamily,
        fontSize: '36px',
        fontStyle: 'bold',
        color: accentColor,
      })
      .setOrigin(0.5);
    this.chargeText = scene.add
      .text(bondAtomRadius - 2, -bondAtomRadius + 2, '', {
        fontFamily,
        fontSize: '24px',
        fontStyle: 'bold',
        color: themeColors.textPrimary,
      })
      .setOrigin(0, 0.5);
    this.dotsGraphics = scene.add.graphics();
    this.add([this.selectionRing, this.atomCircle, symbolText, this.dotsGraphics, this.chargeText]);
    this.setScale(options.scale);
    scene.add.existing(this);

    const scaledTouchAreaSize = bondAtomTouchAreaSize * options.scale;
    this.touchArea = scene.add
      .zone(positionX, positionY, scaledTouchAreaSize, scaledTouchAreaSize)
      .setInteractive({ useHandCursor: true });
  }

  showDots(dots: readonly LewisDot[]): void {
    this.dotsGraphics.clear();
    for (const dot of dots) {
      const direction = getSideDirection(dot.side);
      let spread = 0;
      if (dot.slot === 'first') {
        spread = -pairSpacing / 2;
      } else if (dot.slot === 'second') {
        spread = pairSpacing / 2;
      }
      // O par se espalha na direção perpendicular ao lado.
      const dotX = direction.x * dotDistanceFromCenter - direction.y * spread;
      const dotY = direction.y * dotDistanceFromCenter + direction.x * spread;
      const color = toColorNumber(dotColorByKind[dot.kind]);
      if (dot.kind === 'empty') {
        this.dotsGraphics.lineStyle(2, color, 0.9).strokeCircle(dotX, dotY, dotRadius);
      } else {
        this.dotsGraphics.fillStyle(color, 1).fillCircle(dotX, dotY, dotRadius);
      }
    }
  }

  /** Carga como nos livros, mas em tamanho legível: +, 2+, −, 3−. */
  setCharge(charge: number): void {
    if (charge === 0) {
      this.chargeText.setText('');
      return;
    }
    const magnitude = Math.abs(charge) === 1 ? '' : String(Math.abs(charge));
    this.chargeText.setText(`${magnitude}${charge > 0 ? '+' : '−'}`);
  }

  setSelected(isSelected: boolean): void {
    this.selectionRing.setVisible(isSelected);
  }

  /** Pulsa para mostrar onde tocar (tutorial). */
  setHinted(isHinted: boolean): void {
    this.hintTween?.stop();
    this.hintTween = undefined;
    this.atomCircle.setScale(1);
    if (isHinted) {
      this.hintTween = this.scene.tweens.add({
        targets: this.atomCircle,
        scale: 1.15,
        duration: 500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  shake(): void {
    this.scene.tweens.killTweensOf(this);
    this.setX(this.homeX);
    this.scene.tweens.add({
      targets: this,
      x: this.homeX + 8,
      duration: 50,
      yoyo: true,
      repeat: 3,
    });
  }
}

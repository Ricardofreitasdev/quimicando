import Phaser from 'phaser';
import { themeColors } from '../../config/theme';
import type { MascotSkinId } from '../../domain/progression/mascotSkins';
import { saveService } from '../../services/serviceRegistry';
import { SpeechBubble } from '../SpeechBubble';
import {
  borisCenterX,
  borisCenterY,
  borisGridHeight,
  borisGridWidth,
  borisOrbit,
  drawBorisPixels,
  drawElectronPixels,
  orbitPoint,
  type BorisFace,
  type BorisMood,
} from './borisPixelArt';
import { ensurePixelTexture } from './pixelTexture';

export type MascotMood = BorisMood;

export interface MascotOptions {
  /** Tamanho de cada pixel da arte na tela (inteiro, para pixels nítidos). */
  readonly pixelScale: number;
  /** Largura máxima do balão de fala, à direita do mascote. Sem valor: sem balão. */
  readonly bubbleMaximumWidth?: number;
  /** Balão à direita (padrão) ou centralizado embaixo do Bóris. */
  readonly bubblePlacement?: 'right' | 'below';
  /** Visual do Bóris. Sem valor: o escolhido pelo jogador. */
  readonly skinId?: MascotSkinId;
}

const electronTextureKey = 'boris-electron';
const electronOrbitMilliseconds = 2400;
const moodDurationMilliseconds = 1600;
const blinkMilliseconds = 130;
const blinkIntervalMilliseconds = 3200;
const lookDeadZone = 24;

const bubbleColorByMood: Readonly<Record<MascotMood, string>> = {
  idle: themeColors.primary,
  curious: themeColors.primary,
  happy: themeColors.success,
  sad: themeColors.danger,
  celebrating: themeColors.highlight,
};

/**
 * Bóris, o mascote, em pixel art retrô: pisca, olha para onde o jogador
 * mexe, comemora acertos e fica triste com erros.
 */
export class Mascot extends Phaser.GameObjects.Container {
  private readonly pixelScale: number;
  private skinId: MascotSkinId;
  private readonly figure: Phaser.GameObjects.Container;
  private readonly bodyImage: Phaser.GameObjects.Image;
  private readonly electronImage: Phaser.GameObjects.Image;
  private readonly speechBubble?: SpeechBubble;
  private readonly blinkTimer: Phaser.Time.TimerEvent;
  private face: BorisFace = { mood: 'idle', isBlinking: false, lookX: 1, lookY: 1 };
  private moodResetTimer?: Phaser.Time.TimerEvent;
  private moodTween?: Phaser.Tweens.Tween | Phaser.Tweens.TweenChain;

  constructor(scene: Phaser.Scene, positionX: number, positionY: number, options: MascotOptions) {
    super(scene, positionX, positionY);
    this.pixelScale = Math.max(1, Math.round(options.pixelScale));
    this.skinId = options.skinId ?? saveService.loadSettings().mascotSkinId;

    ensurePixelTexture(scene, electronTextureKey, drawElectronPixels());
    this.bodyImage = scene.add
      .image(0, 0, this.prepareFaceTexture())
      .setScale(this.pixelScale)
      .setOrigin((borisCenterX + 0.5) / borisGridWidth, (borisCenterY + 0.5) / borisGridHeight);
    this.electronImage = scene.add.image(0, 0, electronTextureKey).setScale(this.pixelScale);
    this.figure = scene.add.container(0, 0, [this.bodyImage, this.electronImage]);

    const bobbingLayer = scene.add.container(0, 0, [this.figure]);
    this.add(bobbingLayer);

    if (options.bubbleMaximumWidth !== undefined) {
      if (options.bubblePlacement === 'below') {
        const bodyBottomEdge = borisGridHeight - borisCenterY;
        this.speechBubble = new SpeechBubble(
          scene,
          0,
          bodyBottomEdge * this.pixelScale + 8,
          options.bubbleMaximumWidth,
          'top',
        );
      } else {
        const orbitRightEdge = Math.ceil(borisOrbit.horizontalRadius) + 1;
        this.speechBubble = new SpeechBubble(
          scene,
          orbitRightEdge * this.pixelScale,
          0,
          options.bubbleMaximumWidth,
        );
      }
      this.add(this.speechBubble);
    }

    this.startBobbing(bobbingLayer);
    this.startElectronOrbit();
    this.blinkTimer = scene.time.addEvent({
      delay: blinkIntervalMilliseconds,
      loop: true,
      callback: () => this.blink(),
    });
    scene.add.existing(this);
  }

  say(message: string, mood: MascotMood = this.face.mood): void {
    this.react(mood);
    this.speechBubble?.show(message, bubbleColorByMood[mood]);
  }

  /** Muda a expressão por um instante e depois volta ao normal. */
  react(mood: MascotMood): void {
    this.moodResetTimer?.remove();
    this.moodTween?.stop();
    this.figure.setPosition(0, 0).setAngle(0);
    this.updateFace({ mood });
    this.playMoodAnimation(mood);

    if (mood !== 'idle') {
      this.moodResetTimer = this.scene.time.delayedCall(moodDurationMilliseconds, () => {
        if (this.active) {
          this.updateFace({ mood: 'idle', lookX: 1, lookY: 1 });
        }
      });
    }
  }

  setSkin(skinId: MascotSkinId): void {
    this.skinId = skinId;
    this.updateFace({});
  }

  /** Vira os olhos na direção de um ponto da tela. */
  lookAt(targetX: number, targetY: number): void {
    this.updateFace({
      lookX: lookIndex(targetX - this.x),
      lookY: lookIndex(targetY - this.y),
    });
  }

  override destroy(fromScene?: boolean): void {
    this.blinkTimer.remove();
    this.moodResetTimer?.remove();
    super.destroy(fromScene);
  }

  private updateFace(changes: Partial<BorisFace>): void {
    this.face = { ...this.face, ...changes };
    this.bodyImage.setTexture(this.prepareFaceTexture());
  }

  private prepareFaceTexture(): string {
    const { mood, isBlinking, lookX, lookY } = this.face;
    const eyeState = isBlinking ? 'blink' : 'open';
    const textureKey = `boris-${this.skinId}-${mood}-${eyeState}-${lookX}-${lookY}`;
    ensurePixelTexture(this.scene, textureKey, drawBorisPixels(this.face, this.skinId));
    return textureKey;
  }

  /** Respiração retrô: sobe e desce 1 pixel, sem interpolação. */
  private startBobbing(bobbingLayer: Phaser.GameObjects.Container): void {
    this.scene.tweens.add({
      targets: bobbingLayer,
      y: -this.pixelScale,
      duration: 550,
      yoyo: true,
      repeat: -1,
      ease: 'Stepped',
      easeParams: [1],
    });
  }

  /** O elétron passa atrás do corpo na metade de trás da órbita. */
  private startElectronOrbit(): void {
    const orbitAngle = { value: 0 };
    this.scene.tweens.add({
      targets: orbitAngle,
      value: Math.PI * 2,
      duration: electronOrbitMilliseconds,
      repeat: -1,
      onUpdate: () => {
        const [orbitX, orbitY] = orbitPoint(orbitAngle.value);
        this.electronImage.setPosition(
          Math.round(orbitX) * this.pixelScale,
          Math.round(orbitY) * this.pixelScale,
        );
        const isBehindBody = Math.sin(orbitAngle.value) < 0;
        if (isBehindBody) {
          this.figure.sendToBack(this.electronImage);
        } else {
          this.figure.bringToTop(this.electronImage);
        }
      },
    });
  }

  private playMoodAnimation(mood: MascotMood): void {
    const hopHeight = this.pixelScale * 4;
    switch (mood) {
      case 'happy':
        this.moodTween = this.scene.tweens.add({
          targets: this.figure,
          y: -hopHeight,
          duration: 150,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
        return;
      case 'celebrating':
        this.moodTween = this.scene.tweens.chain({
          targets: this.figure,
          tweens: [
            { y: -hopHeight * 1.5, duration: 170, ease: 'Quad.easeOut' },
            { y: 0, duration: 150, ease: 'Quad.easeIn' },
            { y: -hopHeight * 1.5, duration: 170, ease: 'Quad.easeOut' },
            { y: 0, duration: 150, ease: 'Quad.easeIn' },
          ],
        });
        return;
      case 'sad':
        this.moodTween = this.scene.tweens.add({
          targets: this.figure,
          x: this.pixelScale,
          duration: 60,
          yoyo: true,
          repeat: 3,
          ease: 'Stepped',
        });
        return;
      case 'curious':
        this.moodTween = this.scene.tweens.add({
          targets: this.figure,
          y: -this.pixelScale * 2,
          duration: 90,
          yoyo: true,
        });
        return;
      case 'idle':
        return;
    }
  }

  private blink(): void {
    if (this.face.mood === 'celebrating') {
      return;
    }
    this.updateFace({ isBlinking: true });
    this.scene.time.delayedCall(blinkMilliseconds, () => {
      if (this.active) {
        this.updateFace({ isBlinking: false });
      }
    });
  }
}

function lookIndex(distance: number): 0 | 1 | 2 {
  if (distance < -lookDeadZone) {
    return 0;
  }
  return distance > lookDeadZone ? 2 : 1;
}

/**
 * Esconde os Bóris que já estão na cena (para uma sobreposição com o próprio Bóris
 * não mostrar dois). Devolve a função que os mostra de novo.
 */
export function hideSceneMascots(scene: Phaser.Scene): () => void {
  const hiddenMascots = scene.children.list.filter(
    (child): child is Mascot => child instanceof Mascot && child.visible,
  );
  for (const mascot of hiddenMascots) {
    mascot.setVisible(false);
  }
  return () => {
    for (const mascot of hiddenMascots) {
      if (mascot.active) {
        mascot.setVisible(true);
      }
    }
  };
}

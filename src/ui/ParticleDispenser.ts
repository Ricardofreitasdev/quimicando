import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../config/theme';
import type { ParticleAppearance } from './particleAppearance';

export interface DropTarget {
  readonly positionX: number;
  readonly positionY: number;
  readonly radius: number;
}

export interface ParticleDispenserOptions {
  readonly label: string;
  readonly appearance: ParticleAppearance;
  readonly dropTarget: DropTarget;
  readonly onAdd: () => void;
  readonly onRemove: () => void;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

const dispenserRadius = 32;
const draggedParticleRadius = 14;
const tapDistanceThreshold = 12;
const flyToAtomMilliseconds = 140;
const sourceOffsetX = -100;
const removeButtonOffsetX = 110;
const dimmedAlpha = 0.45;
/** Segurar o dedo repete a ação, cada vez mais rápido. */
const holdDelayMilliseconds = 380;
const firstRepeatIntervalMilliseconds = 170;
const fastestRepeatIntervalMilliseconds = 55;
const repeatAcceleration = 0.8;

/**
 * Fonte de partículas: arraste até o átomo (ou só toque) para adicionar;
 * segure para adicionar várias. O botão − remove (e também repete se segurado).
 */
export class ParticleDispenser extends Phaser.GameObjects.Container {
  private readonly countText: Phaser.GameObjects.Text;
  private readonly highlightRing: Phaser.GameObjects.Arc;
  private readonly options: ParticleDispenserOptions;
  private highlightTween?: Phaser.Tweens.Tween;
  private repeatTimer?: Phaser.Time.TimerEvent;
  private isEnabled = true;

  constructor(
    scene: Phaser.Scene,
    positionX: number,
    positionY: number,
    options: ParticleDispenserOptions,
  ) {
    super(scene, positionX, positionY);
    this.options = options;
    const particleColor = toColorNumber(options.appearance.color);

    this.highlightRing = scene.add
      .circle(sourceOffsetX, 0, dispenserRadius + 10)
      .setStrokeStyle(4, toColorNumber(themeColors.success))
      .setVisible(false);

    const particleGlow = scene.add.circle(
      sourceOffsetX,
      0,
      dispenserRadius + 6,
      particleColor,
      0.2,
    );
    const particleSource = scene.add
      .circle(sourceOffsetX, 0, dispenserRadius, particleColor)
      .setStrokeStyle(3, 0xffffff, 0.7)
      .setInteractive({ useHandCursor: true });
    particleSource.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.startDrag(pointer));

    const chargeSymbolText = scene.add
      .text(sourceOffsetX, 0, options.appearance.chargeSymbol, {
        fontFamily,
        fontSize: '30px',
        fontStyle: 'bold',
        color: themeColors.background,
      })
      .setOrigin(0.5);

    const labelText = scene.add
      .text(-48, -14, options.label, {
        fontFamily,
        fontSize: '22px',
        fontStyle: 'bold',
        color: options.appearance.color,
      })
      .setOrigin(0, 0.5);

    this.countText = scene.add
      .text(-48, 14, '× 0', { fontFamily, fontSize: '22px', color: themeColors.textPrimary })
      .setOrigin(0, 0.5);

    const removeButton = scene.add
      .text(removeButtonOffsetX, 0, '−', {
        fontFamily,
        fontSize: '32px',
        fontStyle: 'bold',
        color: themeColors.textPrimary,
        backgroundColor: themeColors.border,
        padding: { x: 14, y: 0 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    removeButton.on('pointerdown', () => {
      if (!this.isEnabled) {
        return;
      }
      options.onRemove();
      this.startRepeating(() => options.onRemove());
    });
    removeButton.on('pointerup', () => this.stopRepeating());
    removeButton.on('pointerout', () => this.stopRepeating());

    this.add([
      this.highlightRing,
      particleGlow,
      particleSource,
      chargeSymbolText,
      labelText,
      this.countText,
      removeButton,
    ]);
    scene.add.existing(this);
  }

  getSourcePoint(): ScreenPoint {
    return { x: this.x + sourceOffsetX, y: this.y };
  }

  getRemoveButtonPoint(): ScreenPoint {
    return { x: this.x + removeButtonOffsetX, y: this.y };
  }

  setCount(particleCount: number): void {
    this.countText.setText(`× ${particleCount}`);
  }

  setEnabled(isEnabled: boolean): void {
    this.isEnabled = isEnabled;
    if (!isEnabled) {
      this.stopRepeating();
    }
  }

  /** "+1" ou "−1" subindo ao lado da contagem. */
  showCountChange(delta: number): void {
    const changeLabel = delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`;
    const floatingText = this.scene.add
      .text(this.x + 40, this.y + 14, changeLabel, {
        fontFamily,
        fontSize: '22px',
        fontStyle: 'bold',
        color: delta > 0 ? this.options.appearance.color : themeColors.textMuted,
      })
      .setOrigin(0, 0.5)
      .setDepth(50);
    this.scene.tweens.add({
      targets: floatingText,
      y: floatingText.y - 34,
      alpha: 0,
      duration: 520,
      ease: 'Quad.easeOut',
      onComplete: () => floatingText.destroy(),
    });
  }

  override destroy(fromScene?: boolean): void {
    this.stopRepeating();
    super.destroy(fromScene);
  }

  /** Destaque do tutorial: anel pulsante; os demais dispensers ficam esmaecidos. */
  setFocusState(focusState: 'highlighted' | 'dimmed' | 'normal'): void {
    this.highlightTween?.stop();
    this.highlightTween = undefined;
    this.highlightRing
      .setVisible(focusState === 'highlighted')
      .setScale(1)
      .setAlpha(1);
    this.setAlpha(focusState === 'dimmed' ? dimmedAlpha : 1);

    if (focusState === 'highlighted') {
      this.highlightTween = this.scene.tweens.add({
        targets: this.highlightRing,
        scale: 1.25,
        alpha: 0.2,
        duration: 650,
        yoyo: true,
        repeat: -1,
      });
    }
  }

  private startDrag(pointer: Phaser.Input.Pointer): void {
    if (!this.isEnabled) {
      return;
    }
    const startX = pointer.worldX;
    const startY = pointer.worldY;
    const draggedParticle = this.scene.add
      .circle(startX, startY, draggedParticleRadius, toColorNumber(this.options.appearance.color))
      .setStrokeStyle(2, 0xffffff, 0.8)
      .setDepth(100);

    let isHoldingToRepeat = false;
    const holdTimer = this.scene.time.delayedCall(holdDelayMilliseconds, () => {
      isHoldingToRepeat = true;
      this.fadeOut(draggedParticle);
      this.addParticleWithFlight();
      this.startRepeating(() => this.addParticleWithFlight(), firstRepeatIntervalMilliseconds);
    });

    const followPointer = (movingPointer: Phaser.Input.Pointer): void => {
      draggedParticle.setPosition(movingPointer.worldX, movingPointer.worldY);
      const movedDistance = Phaser.Math.Distance.Between(
        startX,
        startY,
        movingPointer.worldX,
        movingPointer.worldY,
      );
      if (movedDistance >= tapDistanceThreshold) {
        holdTimer.remove();
      }
    };

    const releaseParticle = (releasedPointer: Phaser.Input.Pointer): void => {
      this.scene.input.off(Phaser.Input.Events.POINTER_MOVE, followPointer);
      this.scene.input.off(Phaser.Input.Events.POINTER_UP, releaseParticle);
      this.scene.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, releaseParticle);
      holdTimer.remove();
      if (isHoldingToRepeat) {
        this.stopRepeating();
        return;
      }

      const dragDistance = Phaser.Math.Distance.Between(
        startX,
        startY,
        releasedPointer.worldX,
        releasedPointer.worldY,
      );
      const wasTap = dragDistance < tapDistanceThreshold;
      if (wasTap || this.isInsideDropTarget(releasedPointer.worldX, releasedPointer.worldY)) {
        this.flyIntoAtom(draggedParticle);
      } else {
        this.fadeOut(draggedParticle);
      }
    };

    this.scene.input.on(Phaser.Input.Events.POINTER_MOVE, followPointer);
    this.scene.input.on(Phaser.Input.Events.POINTER_UP, releaseParticle);
    this.scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, releaseParticle);
  }

  /** Repete a ação enquanto o dedo estiver pressionado, acelerando aos poucos. */
  private startRepeating(
    repeatAction: () => void,
    initialDelayMilliseconds = holdDelayMilliseconds,
  ): void {
    this.stopRepeating();
    let intervalMilliseconds = firstRepeatIntervalMilliseconds;
    const scheduleNext = (delayMilliseconds: number): void => {
      this.repeatTimer = this.scene.time.delayedCall(delayMilliseconds, () => {
        if (!this.isEnabled) {
          return;
        }
        repeatAction();
        intervalMilliseconds = Math.max(
          fastestRepeatIntervalMilliseconds,
          intervalMilliseconds * repeatAcceleration,
        );
        scheduleNext(intervalMilliseconds);
      });
    };
    scheduleNext(initialDelayMilliseconds);
  }

  private stopRepeating(): void {
    this.repeatTimer?.remove();
    this.repeatTimer = undefined;
  }

  /** Partícula nova saindo da fonte até o átomo (usada ao segurar). */
  private addParticleWithFlight(): void {
    const sourcePoint = this.getSourcePoint();
    const flyingParticle = this.scene.add
      .circle(
        sourcePoint.x,
        sourcePoint.y,
        draggedParticleRadius,
        toColorNumber(this.options.appearance.color),
      )
      .setStrokeStyle(2, 0xffffff, 0.8)
      .setDepth(100);
    this.flyIntoAtom(flyingParticle);
  }

  private isInsideDropTarget(pointerX: number, pointerY: number): boolean {
    const { positionX, positionY, radius } = this.options.dropTarget;
    return Phaser.Math.Distance.Between(pointerX, pointerY, positionX, positionY) <= radius;
  }

  /** Conta a partícula na hora; o voo até o átomo é só visual. */
  private flyIntoAtom(draggedParticle: Phaser.GameObjects.Arc): void {
    if (this.isEnabled) {
      this.options.onAdd();
    }
    this.scene.tweens.add({
      targets: draggedParticle,
      x: this.options.dropTarget.positionX,
      y: this.options.dropTarget.positionY,
      scale: 0.4,
      duration: flyToAtomMilliseconds,
      ease: 'Quad.easeIn',
      onComplete: () => draggedParticle.destroy(),
    });
  }

  private fadeOut(draggedParticle: Phaser.GameObjects.Arc): void {
    this.scene.tweens.add({
      targets: draggedParticle,
      alpha: 0,
      duration: 150,
      onComplete: () => draggedParticle.destroy(),
    });
  }
}

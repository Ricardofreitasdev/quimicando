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
  /**
   * row: fonte, nome e − numa linha (paisagem). column: compacto para três colunas
   * lado a lado no celular em pé, com textos maiores.
   */
  readonly arrangement?: DispenserArrangement;
}

export type DispenserArrangement = 'row' | 'column';

interface DispenserGeometry {
  readonly source: ScreenPoint;
  readonly sourceRadius: number;
  readonly removeButton: ScreenPoint;
  readonly label: ScreenPoint & { readonly originX: number };
  readonly count: ScreenPoint & { readonly originX: number };
  readonly labelFontSize: number;
  readonly countFontSize: number;
  readonly removeFontSize: number;
  readonly removePaddingX: number;
}

const geometryByArrangement: Readonly<Record<DispenserArrangement, DispenserGeometry>> = {
  row: {
    source: { x: -100, y: 0 },
    sourceRadius: 32,
    removeButton: { x: 110, y: 0 },
    label: { x: -48, y: -14, originX: 0 },
    count: { x: -48, y: 14, originX: 0 },
    labelFontSize: 22,
    countFontSize: 22,
    removeFontSize: 32,
    removePaddingX: 14,
  },
  column: {
    source: { x: -40, y: -10 },
    sourceRadius: 40,
    removeButton: { x: 58, y: 28 },
    label: { x: -40, y: 54, originX: 0.5 },
    count: { x: 58, y: -36, originX: 0.5 },
    labelFontSize: 24,
    countFontSize: 32,
    removeFontSize: 40,
    removePaddingX: 20,
  },
};

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

const draggedParticleRadius = 22;
/** A partícula arrastada fica acima do dedo, para o jogador vê-la. */
const draggedParticleOffsetY = -70;
/** Abaixo disso o gesto é um toque: um dedo sempre treme um pouco. */
const tapDistanceThreshold = 24;
/** Área de toque invisível da fonte e do −, maior que o desenho. */
const touchAreaSize = 100;
const flyToAtomMilliseconds = 140;
const returnToSourceMilliseconds = 200;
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
const removeButtonRadius = 12;

export class ParticleDispenser extends Phaser.GameObjects.Container {
  private readonly countText: Phaser.GameObjects.Text;
  private readonly highlightRing: Phaser.GameObjects.Arc;
  private readonly options: ParticleDispenserOptions;
  private readonly geometry: DispenserGeometry;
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
    this.geometry = geometryByArrangement[options.arrangement ?? 'row'];
    const { source, sourceRadius, removeButton: removePoint, label, count } = this.geometry;
    const particleColor = toColorNumber(options.appearance.color);

    this.highlightRing = scene.add
      .circle(source.x, source.y, sourceRadius + 10)
      .setStrokeStyle(4, toColorNumber(themeColors.success))
      .setVisible(false);

    const particleGlow = scene.add.circle(source.x, source.y, sourceRadius + 6, particleColor, 0.2);
    const particleSource = scene.add
      .circle(source.x, source.y, sourceRadius, particleColor)
      .setStrokeStyle(3, 0xffffff, 0.7);
    const sourceTouchArea = scene.add
      .zone(source.x, source.y, touchAreaSize, touchAreaSize)
      .setInteractive({ useHandCursor: true });
    sourceTouchArea.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.startDrag(pointer));

    const chargeSymbolText = scene.add
      .text(source.x, source.y, options.appearance.chargeSymbol, {
        fontFamily,
        fontSize: '30px',
        fontStyle: 'bold',
        color: themeColors.background,
      })
      .setOrigin(0.5);

    const labelText = scene.add
      .text(label.x, label.y, options.label, {
        fontFamily,
        fontSize: `${this.geometry.labelFontSize}px`,
        fontStyle: 'bold',
        color: options.appearance.color,
      })
      .setOrigin(label.originX, 0.5);

    this.countText = scene.add
      .text(count.x, count.y, '× 0', {
        fontFamily,
        fontSize: `${this.geometry.countFontSize}px`,
        fontStyle: 'bold',
        color: themeColors.textPrimary,
      })
      .setOrigin(count.originX, 0.5);

    // "−" como botão pequeno do mesmo sistema: face elevada, cantos arredondados.
    const removeFaceWidth = this.geometry.removeFontSize * 0.6 + this.geometry.removePaddingX * 2;
    const removeFaceHeight = this.geometry.removeFontSize * 1.25;
    const removeButtonFace = scene.add
      .graphics({ x: removePoint.x, y: removePoint.y })
      .fillStyle(toColorNumber(themeColors.surfaceRaised), 1)
      .fillRoundedRect(
        -removeFaceWidth / 2,
        -removeFaceHeight / 2,
        removeFaceWidth,
        removeFaceHeight,
        removeButtonRadius,
      )
      .lineStyle(2, toColorNumber(themeColors.borderStrong), 1)
      .strokeRoundedRect(
        -removeFaceWidth / 2,
        -removeFaceHeight / 2,
        removeFaceWidth,
        removeFaceHeight,
        removeButtonRadius,
      );
    const removeButton = scene.add
      .text(removePoint.x, removePoint.y, '−', {
        fontFamily,
        fontSize: `${this.geometry.removeFontSize}px`,
        fontStyle: 'bold',
        color: themeColors.textPrimary,
      })
      .setOrigin(0.5);
    const removeTouchArea = scene.add
      .zone(removePoint.x, removePoint.y, touchAreaSize, touchAreaSize)
      .setInteractive({ useHandCursor: true });
    removeTouchArea.on('pointerdown', () => {
      if (!this.isEnabled) {
        return;
      }
      options.onRemove();
      this.startRepeating(() => options.onRemove());
    });
    removeTouchArea.on('pointerup', () => this.stopRepeating());
    removeTouchArea.on('pointerout', () => this.stopRepeating());

    this.add([
      this.highlightRing,
      particleGlow,
      particleSource,
      chargeSymbolText,
      labelText,
      this.countText,
      removeButtonFace,
      removeButton,
      sourceTouchArea,
      removeTouchArea,
    ]);
    scene.add.existing(this);
  }

  getSourcePoint(): ScreenPoint {
    return { x: this.x + this.geometry.source.x, y: this.y + this.geometry.source.y };
  }

  getRemoveButtonPoint(): ScreenPoint {
    return { x: this.x + this.geometry.removeButton.x, y: this.y + this.geometry.removeButton.y };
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
      .text(
        this.x + this.countText.x + this.countText.width * (1 - this.countText.originX) + 8,
        this.y + this.countText.y,
        changeLabel,
        {
          fontFamily,
          fontSize: `${this.geometry.labelFontSize}px`,
          fontStyle: 'bold',
          color: delta > 0 ? this.options.appearance.color : themeColors.textMuted,
        },
      )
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
      .circle(
        startX,
        startY + draggedParticleOffsetY,
        draggedParticleRadius,
        toColorNumber(this.options.appearance.color),
      )
      .setStrokeStyle(2, 0xffffff, 0.8)
      .setDepth(100);
    const dropTargetRing = this.createDropTargetRing();

    let isHoldingToRepeat = false;
    const holdTimer = this.scene.time.delayedCall(holdDelayMilliseconds, () => {
      isHoldingToRepeat = true;
      this.fadeOut(draggedParticle);
      this.addParticleWithFlight();
      this.startRepeating(() => this.addParticleWithFlight(), firstRepeatIntervalMilliseconds);
    });

    const followPointer = (movingPointer: Phaser.Input.Pointer): void => {
      draggedParticle.setPosition(
        movingPointer.worldX,
        movingPointer.worldY + draggedParticleOffsetY,
      );
      dropTargetRing.setVisible(this.isInsideDropTarget(draggedParticle.x, draggedParticle.y));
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
      dropTargetRing.destroy();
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
      if (wasTap || this.isInsideDropTarget(draggedParticle.x, draggedParticle.y)) {
        this.flyIntoAtom(draggedParticle);
      } else {
        this.returnToSource(draggedParticle);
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

  private isInsideDropTarget(particleX: number, particleY: number): boolean {
    const { positionX, positionY, radius } = this.options.dropTarget;
    return Phaser.Math.Distance.Between(particleX, particleY, positionX, positionY) <= radius;
  }

  /** Anel no átomo que acende quando soltar ali conta a partícula. */
  private createDropTargetRing(): Phaser.GameObjects.Arc {
    const { positionX, positionY, radius } = this.options.dropTarget;
    return this.scene.add
      .circle(positionX, positionY, radius)
      .setStrokeStyle(4, toColorNumber(this.options.appearance.color), 0.6)
      .setDepth(90)
      .setVisible(false);
  }

  /** Soltou fora do átomo: a partícula volta para a fonte em vez de sumir. */
  private returnToSource(draggedParticle: Phaser.GameObjects.Arc): void {
    const sourcePoint = this.getSourcePoint();
    this.scene.tweens.add({
      targets: draggedParticle,
      x: sourcePoint.x,
      y: sourcePoint.y,
      scale: 0.5,
      alpha: 0,
      duration: returnToSourceMilliseconds,
      ease: 'Quad.easeIn',
      onComplete: () => draggedParticle.destroy(),
    });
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

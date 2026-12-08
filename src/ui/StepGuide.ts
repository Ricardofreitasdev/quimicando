import Phaser from 'phaser';
import { themeColors, toColorNumber } from '../config/theme';
import {
  particleBuildOrder,
  type GuideStep,
  type ParticleCountKey,
} from '../domain/level/guideSteps';
import { translate } from '../services/i18n/i18n';
import type { Button } from './Button';
import type { ParticleDispenser, ScreenPoint } from './ParticleDispenser';
import { nameParticleCount, particleAppearances } from './particleAppearance';

export interface StepGuideOptions {
  readonly atomCenter: ScreenPoint;
  readonly dispensers: Readonly<Record<ParticleCountKey, ParticleDispenser>>;
  readonly confirmButton: Button;
  /** Recebe a instrução do passo; hasAdvanced indica que o jogador concluiu um passo. */
  readonly announce: (instruction: string, hasAdvanced: boolean) => void;
}

const demonstrationFlightMilliseconds = 900;
const demonstrationPauseMilliseconds = 500;
const guideDepth = 50;

/**
 * Tutorial interativo: anuncia um passo por vez, destaca o dispenser certo
 * e demonstra o gesto com uma partícula-fantasma voando até o átomo.
 */
export class StepGuide {
  private demonstrationParticle?: Phaser.GameObjects.Arc;
  private demonstrationTween?: Phaser.Tweens.TweenChain;
  private confirmPulseTween?: Phaser.Tweens.Tween;
  private currentStepSignature = '';
  private currentStepNumber = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly options: StepGuideOptions,
  ) {}

  show(step: GuideStep): void {
    const stepSignature = JSON.stringify(step);
    if (stepSignature === this.currentStepSignature) {
      return;
    }
    const hasAdvanced = this.currentStepNumber > 0 && step.stepNumber > this.currentStepNumber;
    this.currentStepSignature = stepSignature;
    this.currentStepNumber = step.stepNumber;
    this.clearAnimations();

    const stepLabel = translate('guide.step', {
      stepNumber: step.stepNumber,
      totalSteps: step.totalSteps,
    });
    this.options.announce(`${stepLabel}\n${describeStep(step)}`, hasAdvanced);

    if (step.kind === 'confirm') {
      this.focusDispenser(undefined);
      this.pulseConfirmButton();
      return;
    }

    this.focusDispenser(step.particleKey);
    if (step.kind === 'add-particles') {
      const sourcePoint = this.options.dispensers[step.particleKey].getSourcePoint();
      this.playDemonstration(step.particleKey, sourcePoint, this.options.atomCenter);
    }
  }

  stop(): void {
    this.clearAnimations();
    this.focusDispenser(undefined);
  }

  private focusDispenser(focusedParticleKey: ParticleCountKey | undefined): void {
    for (const particleKey of particleBuildOrder) {
      let focusState: 'highlighted' | 'dimmed' | 'normal' = 'normal';
      if (focusedParticleKey !== undefined) {
        focusState = particleKey === focusedParticleKey ? 'highlighted' : 'dimmed';
      }
      this.options.dispensers[particleKey].setFocusState(focusState);
    }
  }

  private playDemonstration(
    particleKey: ParticleCountKey,
    from: ScreenPoint,
    to: ScreenPoint,
  ): void {
    const appearance = particleAppearances[particleKey];
    this.demonstrationParticle = this.scene.add
      .circle(from.x, from.y, 14, toColorNumber(appearance.color), 0.8)
      .setStrokeStyle(3, toColorNumber(themeColors.success))
      .setDepth(guideDepth);

    this.demonstrationTween = this.scene.tweens.chain({
      targets: this.demonstrationParticle,
      loop: -1,
      tweens: [
        { x: from.x, y: from.y, alpha: 0.9, scale: 1, duration: 0 },
        { x: to.x, y: to.y, duration: demonstrationFlightMilliseconds, ease: 'Sine.easeInOut' },
        { alpha: 0, scale: 0.4, duration: 250 },
        { alpha: 0, duration: demonstrationPauseMilliseconds },
      ],
    });
  }

  private pulseConfirmButton(): void {
    this.confirmPulseTween = this.scene.tweens.add({
      targets: this.options.confirmButton,
      scale: 1.12,
      duration: 450,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private clearAnimations(): void {
    this.demonstrationTween?.stop();
    this.demonstrationTween = undefined;
    this.demonstrationParticle?.destroy();
    this.demonstrationParticle = undefined;
    this.confirmPulseTween?.stop();
    this.confirmPulseTween = undefined;
    this.options.confirmButton.setScale(1);
  }
}

function describeStep(step: GuideStep): string {
  switch (step.kind) {
    case 'confirm':
      return translate('guide.confirm');
    case 'add-particles':
      return translate(
        step.particleKey === 'electronCount' ? 'guide.add.shells' : 'guide.add.nucleus',
        {
          count: step.particleDifference,
          particle: nameParticleCount(step.particleKey, step.particleDifference),
        },
      );
    case 'remove-particles':
      return translate('guide.remove', {
        particle: nameParticleCount(step.particleKey, 2),
        count: step.particleDifference,
      });
  }
}

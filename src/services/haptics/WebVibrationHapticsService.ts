import type { HapticMoment, HapticsService } from './HapticsService';

/** Padrões curtos: um toque leve, um acerto firme e um erro em dois tempos. */
const vibrationPatternByMoment: Readonly<Record<HapticMoment, number | number[]>> = {
  particleAdded: 10,
  success: 30,
  mistake: [20, 40, 20],
};

/**
 * Vibração pela Vibration API (Android). O iPhone não tem a API: lá nada acontece.
 * @param isEnabled consultado a cada pulso (ex.: desligado junto com o som).
 */
export class WebVibrationHapticsService implements HapticsService {
  constructor(private readonly isEnabled: () => boolean) {}

  pulse(moment: HapticMoment): void {
    if (!this.isEnabled() || typeof navigator === 'undefined' || !('vibrate' in navigator)) {
      return;
    }
    navigator.vibrate(vibrationPatternByMoment[moment]);
  }
}

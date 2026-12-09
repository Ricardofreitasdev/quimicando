/** Momentos que vibram o celular. */
export type HapticMoment = 'particleAdded' | 'success' | 'mistake';

/** Vibração do aparelho. Só via esta interface, como o som. */
export interface HapticsService {
  pulse(moment: HapticMoment): void;
}

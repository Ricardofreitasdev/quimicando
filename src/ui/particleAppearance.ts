import { themeColors } from '../config/theme';
import type { ParticleCountKey } from '../domain/level/guideSteps';
import { translate, type TranslationKey } from '../services/i18n/i18n';

export interface ParticleAppearance {
  readonly color: string;
  /** Sinal da carga desenhado sobre a partícula; vazio para o nêutron, que não tem carga. */
  readonly chargeSymbol: string;
  readonly nameKey: TranslationKey;
}

export const particleAppearances: Readonly<Record<ParticleCountKey, ParticleAppearance>> = {
  protonCount: { color: themeColors.proton, chargeSymbol: '+', nameKey: 'particle.proton' },
  neutronCount: { color: themeColors.neutron, chargeSymbol: '', nameKey: 'particle.neutron' },
  electronCount: { color: themeColors.electron, chargeSymbol: '−', nameKey: 'particle.electron' },
};

/** Nome da partícula concordando com a quantidade: "1 próton", "2 prótons". */
export function nameParticleCount(particleKey: ParticleCountKey, count: number): string {
  return translate(count === 1 ? `particle.one.${particleKey}` : `particle.other.${particleKey}`);
}

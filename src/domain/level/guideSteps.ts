import type { AtomComposition } from '../atom/Atom';

export type ParticleCountKey = keyof AtomComposition;

/** Ordem pedagógica: primeiro o núcleo (define o elemento), depois a eletrosfera. */
export const particleBuildOrder: readonly ParticleCountKey[] = [
  'protonCount',
  'neutronCount',
  'electronCount',
];

interface GuideStepPosition {
  readonly stepNumber: number;
  readonly totalSteps: number;
}

export type GuideStep =
  | (GuideStepPosition & {
      readonly kind: 'add-particles' | 'remove-particles';
      readonly particleKey: ParticleCountKey;
      readonly particleDifference: number;
    })
  | (GuideStepPosition & { readonly kind: 'confirm' });

/**
 * Próximo passo do tutorial: ajustar o primeiro tipo de partícula fora do alvo
 * (na ordem prótons, nêutrons, elétrons) ou, se tudo bate, confirmar.
 */
export function determineGuideStep(current: AtomComposition, target: AtomComposition): GuideStep {
  const requiredParticleKeys = particleBuildOrder.filter((particleKey) => target[particleKey] > 0);
  const totalSteps = requiredParticleKeys.length + 1;

  for (const particleKey of particleBuildOrder) {
    const particleDifference = target[particleKey] - current[particleKey];
    if (particleDifference === 0) {
      continue;
    }
    const requiredStepsBefore = requiredParticleKeys.filter(
      (requiredKey) =>
        particleBuildOrder.indexOf(requiredKey) < particleBuildOrder.indexOf(particleKey),
    ).length;
    return {
      kind: particleDifference > 0 ? 'add-particles' : 'remove-particles',
      particleKey,
      particleDifference: Math.abs(particleDifference),
      stepNumber: Math.min(requiredStepsBefore + 1, totalSteps),
      totalSteps,
    };
  }

  return { kind: 'confirm', stepNumber: totalSteps, totalSteps };
}

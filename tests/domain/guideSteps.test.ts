import { describe, expect, it } from 'vitest';
import { determineGuideStep } from '../../src/domain/level/guideSteps';

const hydrogen1 = { protonCount: 1, neutronCount: 0, electronCount: 1 };
const helium4 = { protonCount: 2, neutronCount: 2, electronCount: 2 };
const empty = { protonCount: 0, neutronCount: 0, electronCount: 0 };

describe('determineGuideStep', () => {
  it('começa pelos prótons', () => {
    expect(determineGuideStep(empty, helium4)).toEqual({
      kind: 'add-particles',
      particleKey: 'protonCount',
      particleDifference: 2,
      stepNumber: 1,
      totalSteps: 4,
    });
  });

  it('pula nêutrons quando o alvo não tem nenhum (hidrogênio-1)', () => {
    const withProton = { ...empty, protonCount: 1 };
    expect(determineGuideStep(withProton, hydrogen1)).toEqual({
      kind: 'add-particles',
      particleKey: 'electronCount',
      particleDifference: 1,
      stepNumber: 2,
      totalSteps: 3,
    });
  });

  it('pede para remover partículas em excesso', () => {
    const tooManyNeutrons = { ...hydrogen1, neutronCount: 2 };
    expect(determineGuideStep(tooManyNeutrons, hydrogen1)).toMatchObject({
      kind: 'remove-particles',
      particleKey: 'neutronCount',
      particleDifference: 2,
    });
  });

  it('pede confirmação quando tudo bate', () => {
    expect(determineGuideStep(helium4, helium4)).toEqual({
      kind: 'confirm',
      stepNumber: 4,
      totalSteps: 4,
    });
  });
});

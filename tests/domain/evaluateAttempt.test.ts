import { describe, expect, it } from 'vitest';
import { getElementBySymbol } from '../../src/content/contentRepository';
import { evaluateAttempt, getTargetComposition } from '../../src/domain/level/evaluateAttempt';

describe('getTargetComposition', () => {
  it('tira elétrons do cátion e põe no ânion', () => {
    expect(getTargetComposition(getElementBySymbol('Na'), 23, 1).electronCount).toBe(10);
    expect(getTargetComposition(getElementBySymbol('O'), 16, -2).electronCount).toBe(10);
    expect(getTargetComposition(getElementBySymbol('H'), 1, 1).electronCount).toBe(0);
  });

  it('recusa carga que deixaria elétrons negativos', () => {
    expect(() => getTargetComposition(getElementBySymbol('H'), 1, 2)).toThrow(RangeError);
  });

  it('calcula prótons = Z, nêutrons = A − Z e elétrons = Z', () => {
    expect(getTargetComposition(getElementBySymbol('C'), 14)).toEqual({
      protonCount: 6,
      neutronCount: 8,
      electronCount: 6,
    });
  });

  it('rejeita número de massa menor que Z', () => {
    expect(() => getTargetComposition(getElementBySymbol('C'), 5)).toThrow(RangeError);
  });
});

describe('evaluateAttempt', () => {
  const carbon12 = { protonCount: 6, neutronCount: 6, electronCount: 6 };

  it('aceita a composição exata', () => {
    expect(evaluateAttempt(carbon12, carbon12)).toEqual({ isCorrect: true, mistakes: [] });
  });

  it('lista erros na ordem prótons, nêutrons, elétrons', () => {
    const attempt = { protonCount: 5, neutronCount: 7, electronCount: 4 };
    expect(evaluateAttempt(attempt, carbon12).mistakes).toEqual([
      'wrong-proton-count',
      'wrong-neutron-count',
      'wrong-electron-count',
    ]);
  });

  it('aponta só os elétrons quando o núcleo está certo', () => {
    const cation = { protonCount: 6, neutronCount: 6, electronCount: 5 };
    expect(evaluateAttempt(cation, carbon12)).toEqual({
      isCorrect: false,
      mistakes: ['wrong-electron-count'],
    });
  });
});

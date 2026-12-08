import { describe, expect, it } from 'vitest';
import { classifyIon, classifyIonElectronMistake } from '../../src/domain/ion/ionCharge';

const sodiumCation = { protonCount: 11, neutronCount: 12, electronCount: 10 };
const oxideAnion = { protonCount: 8, neutronCount: 8, electronCount: 10 };

describe('classifyIon', () => {
  it('separa cátion, ânion e neutro pela carga', () => {
    expect(classifyIon(2)).toBe('cation');
    expect(classifyIon(-1)).toBe('anion');
    expect(classifyIon(0)).toBe('neutral');
  });
});

describe('classifyIonElectronMistake', () => {
  it('detecta quem montou o átomo neutro', () => {
    expect(classifyIonElectronMistake({ ...sodiumCation, electronCount: 11 }, sodiumCation)).toBe(
      'kept-neutral',
    );
  });

  it('detecta o sinal trocado (cátion que ganhou elétrons)', () => {
    expect(classifyIonElectronMistake({ ...sodiumCation, electronCount: 12 }, sodiumCation)).toBe(
      'wrong-direction',
    );
    expect(classifyIonElectronMistake({ ...oxideAnion, electronCount: 6 }, oxideAnion)).toBe(
      'wrong-direction',
    );
  });

  it('detecta sinal certo com quantidade errada', () => {
    expect(classifyIonElectronMistake({ ...oxideAnion, electronCount: 9 }, oxideAnion)).toBe(
      'wrong-amount',
    );
  });
});

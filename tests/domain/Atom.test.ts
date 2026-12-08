import { describe, expect, it } from 'vitest';
import {
  createAtom,
  getAtomicNumber,
  getElectricCharge,
  getMassNumber,
  isNeutral,
} from '../../src/domain/atom/Atom';

describe('Atom', () => {
  const neutralCarbon12 = createAtom({ protonCount: 6, neutronCount: 6, electronCount: 6 });

  it('usa o número de prótons como número atômico (Z)', () => {
    expect(getAtomicNumber(neutralCarbon12)).toBe(6);
  });

  it('soma prótons e nêutrons no número de massa (A)', () => {
    expect(getMassNumber(neutralCarbon12)).toBe(12);
  });

  it('considera neutro o átomo com prótons igual a elétrons', () => {
    expect(isNeutral(neutralCarbon12)).toBe(true);
    expect(getElectricCharge(neutralCarbon12)).toBe(0);
  });

  it('calcula carga positiva para cátion (perdeu elétrons)', () => {
    const sodiumCation = createAtom({ protonCount: 11, neutronCount: 12, electronCount: 10 });
    expect(getElectricCharge(sodiumCation)).toBe(1);
  });

  it('calcula carga negativa para ânion (ganhou elétrons)', () => {
    const chlorideAnion = createAtom({ protonCount: 17, neutronCount: 18, electronCount: 18 });
    expect(getElectricCharge(chlorideAnion)).toBe(-1);
  });

  it('rejeita quantidade de partículas negativa ou fracionária', () => {
    expect(() => createAtom({ protonCount: -1, neutronCount: 0, electronCount: 0 })).toThrow(
      RangeError,
    );
    expect(() => createAtom({ protonCount: 1.5, neutronCount: 0, electronCount: 0 })).toThrow(
      RangeError,
    );
  });
});

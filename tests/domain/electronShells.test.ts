import { describe, expect, it } from 'vitest';
import { distributeElectronsByShell } from '../../src/domain/atom/electronShells';

describe('distributeElectronsByShell', () => {
  it.each([
    [0, []],
    [1, [1]],
    [2, [2]],
    [3, [2, 1]],
    [10, [2, 8]],
    [11, [2, 8, 1]],
    [18, [2, 8, 8]],
    [19, [2, 8, 8, 1]],
    [20, [2, 8, 8, 2]],
    [26, [2, 8, 14, 2]],
  ])('distribui %i elétrons como %j (ordem de Linus Pauling)', (electronCount, expected) => {
    expect(distributeElectronsByShell(electronCount)).toEqual(expected);
  });

  it('rejeita quantidade negativa ou fracionária', () => {
    expect(() => distributeElectronsByShell(-1)).toThrow(RangeError);
    expect(() => distributeElectronsByShell(2.5)).toThrow(RangeError);
  });
});

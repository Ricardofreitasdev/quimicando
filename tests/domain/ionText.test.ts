import { describe, expect, it } from 'vitest';
import { formatChargeSuperscript, formatIonSymbol, formatNuclideLabel } from '../../src/ui/ionText';

describe('ionText', () => {
  it('escreve a carga em sobrescrito, omitindo o 1', () => {
    expect(formatIonSymbol('Na', 1)).toBe('Na⁺');
    expect(formatIonSymbol('O', -2)).toBe('O²⁻');
    expect(formatIonSymbol('Al', 3)).toBe('Al³⁺');
    expect(formatIonSymbol('Ne', 0)).toBe('Ne');
  });

  it('formata cargas com mais de um dígito', () => {
    expect(formatChargeSuperscript(-12)).toBe('¹²⁻');
  });

  it('escreve o nuclídeo com A em sobrescrito', () => {
    expect(formatNuclideLabel('C', 14)).toBe('¹⁴C');
    expect(formatNuclideLabel('O', 16, -2)).toBe('¹⁶O²⁻');
  });
});

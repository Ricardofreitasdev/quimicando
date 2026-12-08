const superscriptDigits = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

function toSuperscript(value: number): string {
  return [...String(value)].map((digit) => superscriptDigits[Number(digit)] ?? '').join('');
}

/** Carga em sobrescrito como nos livros: ⁺, ²⁺, ⁻, ³⁻ (vazio para neutro). */
export function formatChargeSuperscript(charge: number): string {
  if (charge === 0) {
    return '';
  }
  const magnitude = Math.abs(charge);
  const magnitudeText = magnitude === 1 ? '' : toSuperscript(magnitude);
  return `${magnitudeText}${charge > 0 ? '⁺' : '⁻'}`;
}

/** Nuclídeo em uma linha: ¹⁴C, ²³Na⁺, ¹⁶O²⁻. */
export function formatNuclideLabel(symbol: string, massNumber: number, charge = 0): string {
  return `${toSuperscript(massNumber)}${formatIonSymbol(symbol, charge)}`;
}

/** Símbolo do íon: Na⁺, O²⁻, Al³⁺. */
export function formatIonSymbol(symbol: string, charge: number): string {
  return `${symbol}${formatChargeSuperscript(charge)}`;
}

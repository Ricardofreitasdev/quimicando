const minusSign = '−';

/** Formata carga elétrica como nos livros: +1, −2, 0. */
export function formatCharge(charge: number): string {
  if (charge > 0) {
    return `+${charge}`;
  }
  if (charge < 0) {
    return `${minusSign}${Math.abs(charge)}`;
  }
  return '0';
}

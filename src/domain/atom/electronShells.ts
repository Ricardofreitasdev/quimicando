interface Subshell {
  readonly shellNumber: number;
  readonly capacity: number;
}

const sCapacity = 2;
const pCapacity = 6;
const dCapacity = 10;
const fCapacity = 14;

/** Ordem crescente de energia dos subníveis (diagrama de Linus Pauling). */
const subshellsInEnergyOrder: readonly Subshell[] = [
  { shellNumber: 1, capacity: sCapacity }, // 1s
  { shellNumber: 2, capacity: sCapacity }, // 2s
  { shellNumber: 2, capacity: pCapacity }, // 2p
  { shellNumber: 3, capacity: sCapacity }, // 3s
  { shellNumber: 3, capacity: pCapacity }, // 3p
  { shellNumber: 4, capacity: sCapacity }, // 4s
  { shellNumber: 3, capacity: dCapacity }, // 3d
  { shellNumber: 4, capacity: pCapacity }, // 4p
  { shellNumber: 5, capacity: sCapacity }, // 5s
  { shellNumber: 4, capacity: dCapacity }, // 4d
  { shellNumber: 5, capacity: pCapacity }, // 5p
  { shellNumber: 6, capacity: sCapacity }, // 6s
  { shellNumber: 4, capacity: fCapacity }, // 4f
  { shellNumber: 5, capacity: dCapacity }, // 5d
  { shellNumber: 6, capacity: pCapacity }, // 6p
  { shellNumber: 7, capacity: sCapacity }, // 7s
  { shellNumber: 5, capacity: fCapacity }, // 5f
  { shellNumber: 6, capacity: dCapacity }, // 6d
  { shellNumber: 7, capacity: pCapacity }, // 7p
];

const maximumElectronCount = subshellsInEnergyOrder.reduce(
  (total, subshell) => total + subshell.capacity,
  0,
);

/**
 * Distribui elétrons nas camadas (K, L, M, N...) seguindo a ordem de energia
 * de Linus Pauling. Retorna a quantidade de elétrons por camada, da K para fora.
 * Exceções reais (ex.: Cr, Cu) não são tratadas: fora do escopo do ensino médio.
 */
export function distributeElectronsByShell(electronCount: number): number[] {
  if (!Number.isInteger(electronCount) || electronCount < 0) {
    throw new RangeError(
      `electronCount deve ser um inteiro não negativo. Recebido: ${electronCount}`,
    );
  }
  if (electronCount > maximumElectronCount) {
    throw new RangeError(`electronCount acima do máximo suportado (${maximumElectronCount}).`);
  }

  const electronsPerShell: number[] = [];
  let remainingElectrons = electronCount;

  for (const subshell of subshellsInEnergyOrder) {
    if (remainingElectrons === 0) {
      break;
    }
    const electronsInSubshell = Math.min(subshell.capacity, remainingElectrons);
    const shellIndex = subshell.shellNumber - 1;
    while (electronsPerShell.length <= shellIndex) {
      electronsPerShell.push(0);
    }
    electronsPerShell[shellIndex] = (electronsPerShell[shellIndex] ?? 0) + electronsInSubshell;
    remainingElectrons -= electronsInSubshell;
  }

  return electronsPerShell;
}

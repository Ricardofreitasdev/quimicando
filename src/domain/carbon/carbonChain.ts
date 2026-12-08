/**
 * Cadeia carbônica de um hidrocarboneto: carbonos numa grade e as ligações entre eles.
 * Os hidrogênios ficam implícitos: cada carbono completa 4 ligações com H.
 */

export type CarbonBondOrder = 1 | 2 | 3;

export interface GridCell {
  readonly column: number;
  readonly row: number;
}

export interface CarbonChainBond {
  readonly firstCarbonIndex: number;
  readonly secondCarbonIndex: number;
  readonly order: CarbonBondOrder;
}

export interface CarbonChain {
  readonly carbons: readonly GridCell[];
  readonly bonds: readonly CarbonChainBond[];
}

export interface GridSize {
  readonly columns: number;
  readonly rows: number;
}

/** Tetravalência: o carbono sempre faz 4 ligações. */
export const carbonValence = 4;

const maximumBondOrder = 3;

export function createSingleCarbonChain(cell: GridCell): CarbonChain {
  return { carbons: [cell], bonds: [] };
}

export function listCarbonBonds(chain: CarbonChain, carbonIndex: number): CarbonChainBond[] {
  return chain.bonds.filter(
    (bond) => bond.firstCarbonIndex === carbonIndex || bond.secondCarbonIndex === carbonIndex,
  );
}

/** Ligações que o carbono já faz com outros carbonos (dupla conta 2, tripla conta 3). */
export function countCarbonBondOrders(chain: CarbonChain, carbonIndex: number): number {
  return listCarbonBonds(chain, carbonIndex).reduce((total, bond) => total + bond.order, 0);
}

export function countHydrogens(chain: CarbonChain, carbonIndex: number): number {
  return carbonValence - countCarbonBondOrders(chain, carbonIndex);
}

export function countTotalHydrogens(chain: CarbonChain): number {
  return chain.carbons.reduce(
    (total, _, carbonIndex) => total + countHydrogens(chain, carbonIndex),
    0,
  );
}

export function listCarbonNeighbors(chain: CarbonChain, carbonIndex: number): number[] {
  return listCarbonBonds(chain, carbonIndex).map((bond) =>
    bond.firstCarbonIndex === carbonIndex ? bond.secondCarbonIndex : bond.firstCarbonIndex,
  );
}

function isSameCell(first: GridCell, second: GridCell): boolean {
  return first.column === second.column && first.row === second.row;
}

function listAdjacentCells(cell: GridCell): GridCell[] {
  return [
    { column: cell.column, row: cell.row - 1 },
    { column: cell.column + 1, row: cell.row },
    { column: cell.column, row: cell.row + 1 },
    { column: cell.column - 1, row: cell.row },
  ];
}

function findCarbonAt(chain: CarbonChain, cell: GridCell): number {
  return chain.carbons.findIndex((carbon) => isSameCell(carbon, cell));
}

function isInsideGrid(cell: GridCell, gridSize: GridSize): boolean {
  return (
    cell.column >= 0 && cell.row >= 0 && cell.column < gridSize.columns && cell.row < gridSize.rows
  );
}

export interface OpenCell {
  readonly cell: GridCell;
  readonly parentCarbonIndex: number;
}

/**
 * Casas onde dá para pôr um carbono novo: vazias, dentro da grade, vizinhas de um carbono
 * que ainda tem H para trocar e de nenhum outro (assim a cadeia nunca fecha um anel).
 */
export function listOpenCells(chain: CarbonChain, gridSize: GridSize): OpenCell[] {
  const openCells: OpenCell[] = [];
  chain.carbons.forEach((carbon, carbonIndex) => {
    if (countHydrogens(chain, carbonIndex) === 0) {
      return;
    }
    for (const cell of listAdjacentCells(carbon)) {
      const isFree = isInsideGrid(cell, gridSize) && findCarbonAt(chain, cell) === -1;
      const touchesOnlyParent = listAdjacentCells(cell).every((neighborCell) => {
        const neighborIndex = findCarbonAt(chain, neighborCell);
        return neighborIndex === -1 || neighborIndex === carbonIndex;
      });
      const isAlreadyListed = openCells.some((openCell) => isSameCell(openCell.cell, cell));
      if (isFree && touchesOnlyParent && !isAlreadyListed) {
        openCells.push({ cell, parentCarbonIndex: carbonIndex });
      }
    }
  });
  return openCells;
}

/** Liga um carbono novo ao pai por uma ligação simples. */
export function addCarbon(chain: CarbonChain, openCell: OpenCell): CarbonChain {
  const newCarbonIndex = chain.carbons.length;
  return {
    carbons: [...chain.carbons, openCell.cell],
    bonds: [
      ...chain.bonds,
      { firstCarbonIndex: openCell.parentCarbonIndex, secondCarbonIndex: newCarbonIndex, order: 1 },
    ],
  };
}

/** Só sai carbono da ponta (com um vizinho só), e a cadeia nunca fica vazia. */
export function canRemoveCarbon(chain: CarbonChain, carbonIndex: number): boolean {
  return chain.carbons.length > 1 && listCarbonNeighbors(chain, carbonIndex).length === 1;
}

export function removeCarbon(chain: CarbonChain, carbonIndex: number): CarbonChain {
  if (!canRemoveCarbon(chain, carbonIndex)) {
    return chain;
  }
  const shiftIndex = (index: number): number => (index > carbonIndex ? index - 1 : index);
  return {
    carbons: chain.carbons.filter((_, index) => index !== carbonIndex),
    bonds: chain.bonds
      .filter(
        (bond) => bond.firstCarbonIndex !== carbonIndex && bond.secondCarbonIndex !== carbonIndex,
      )
      .map((bond) => ({
        ...bond,
        firstCarbonIndex: shiftIndex(bond.firstCarbonIndex),
        secondCarbonIndex: shiftIndex(bond.secondCarbonIndex),
      })),
  };
}

export interface BondCycleResult {
  readonly chain: CarbonChain;
  /** Verdadeiro quando a ligação voltou a simples porque um carbono já fazia 4 ligações. */
  readonly wasLimitedByValence: boolean;
}

/** Tocar na ligação: simples → dupla → tripla → simples, sem passar de 4 ligações por carbono. */
export function cycleBondOrder(chain: CarbonChain, bondIndex: number): BondCycleResult {
  const bond = chain.bonds[bondIndex];
  if (bond === undefined) {
    return { chain, wasLimitedByValence: false };
  }
  const bothCarbonsHaveHydrogen =
    countHydrogens(chain, bond.firstCarbonIndex) > 0 &&
    countHydrogens(chain, bond.secondCarbonIndex) > 0;
  const canStrengthen = bond.order < maximumBondOrder && bothCarbonsHaveHydrogen;
  const nextOrder: CarbonBondOrder = canStrengthen ? ((bond.order + 1) as CarbonBondOrder) : 1;
  return {
    chain: {
      carbons: chain.carbons,
      bonds: chain.bonds.map((existingBond, index) =>
        index === bondIndex ? { ...existingBond, order: nextOrder } : existingBond,
      ),
    },
    wasLimitedByValence: bond.order < maximumBondOrder && !bothCarbonsHaveHydrogen,
  };
}

export interface ChainSummary {
  readonly carbonCount: number;
  readonly hydrogenCount: number;
  readonly doubleBondCount: number;
  readonly tripleBondCount: number;
  /** Galhos: cada vizinho de carbono além de 2 conta um (CH com 3 vizinhos = 1 galho). */
  readonly branchCount: number;
}

export function summarizeChain(chain: CarbonChain): ChainSummary {
  return {
    carbonCount: chain.carbons.length,
    hydrogenCount: countTotalHydrogens(chain),
    doubleBondCount: chain.bonds.filter((bond) => bond.order === 2).length,
    tripleBondCount: chain.bonds.filter((bond) => bond.order === 3).length,
    branchCount: chain.carbons.reduce(
      (total, _, carbonIndex) =>
        total + Math.max(0, listCarbonNeighbors(chain, carbonIndex).length - 2),
      0,
    ),
  };
}

export type HydrocarbonClass = 'alkane' | 'alkene' | 'alkyne' | 'other';

/** Alcano: só simples. Alceno: uma dupla. Alcino: uma tripla. Outros ficam para depois. */
export function classifyHydrocarbon(chain: CarbonChain): HydrocarbonClass {
  const { doubleBondCount, tripleBondCount } = summarizeChain(chain);
  if (doubleBondCount === 0 && tripleBondCount === 0) {
    return 'alkane';
  }
  if (doubleBondCount === 1 && tripleBondCount === 0) {
    return 'alkene';
  }
  if (doubleBondCount === 0 && tripleBondCount === 1) {
    return 'alkyne';
  }
  return 'other';
}

const subscriptDigits = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

function formatSubscript(count: number): string {
  return count === 1
    ? ''
    : [...String(count)].map((digit) => subscriptDigits[Number(digit)]).join('');
}

/** Fórmula molecular: C₃H₈. */
export function formatMolecularFormula(chain: CarbonChain): string {
  const { carbonCount, hydrogenCount } = summarizeChain(chain);
  return `C${formatSubscript(carbonCount)}H${formatSubscript(hydrogenCount)}`;
}

/** Grupo na fórmula condensada: CH₃, CH₂, CH ou C. */
export function formatCarbonGroup(hydrogenCount: number): string {
  return hydrogenCount === 0 ? 'C' : `CH${formatSubscript(hydrogenCount)}`;
}

/** Descrição da cadeia a partir de um carbono, com os galhos em ordem fixa. */
function describeFrom(chain: CarbonChain, carbonIndex: number, parentIndex: number): string {
  const branches = listCarbonBonds(chain, carbonIndex)
    .map((bond) => {
      const neighborIndex =
        bond.firstCarbonIndex === carbonIndex ? bond.secondCarbonIndex : bond.firstCarbonIndex;
      return { bond, neighborIndex };
    })
    .filter(({ neighborIndex }) => neighborIndex !== parentIndex)
    .map(
      ({ bond, neighborIndex }) =>
        `${bond.order}${describeFrom(chain, neighborIndex, carbonIndex)}`,
    )
    .sort();
  return `(${branches.join('')})`;
}

/**
 * Chave que não depende do desenho: duas cadeias com a mesma chave são a mesma substância
 * (mesmos carbonos, ligações e galhos), não importa a posição na grade nem por onde começou.
 */
export function describeChainShape(chain: CarbonChain): string {
  const descriptions = chain.carbons.map((_, carbonIndex) => describeFrom(chain, carbonIndex, -1));
  return descriptions.sort()[0] ?? '';
}

export function isSameHydrocarbon(first: CarbonChain, second: CarbonChain): boolean {
  return describeChainShape(first) === describeChainShape(second);
}

export type Unsaturation = 'none' | 'double' | 'triple';

/** Nome de um hidrocarboneto de cadeia normal: prefixo + posição + infixo + o. */
export interface HydrocarbonName {
  readonly carbonCount: number;
  readonly unsaturation: Unsaturation;
  /** Carbono onde começa a dupla ou a tripla; só aparece a partir de 4 carbonos. */
  readonly position?: number;
}

/** Menor cadeia que precisa do número da insaturação no nome (but-1-eno, but-2-eno). */
export const firstCarbonCountWithPosition = 4;

/** Carbonos em fila, de uma ponta à outra; undefined se a cadeia tem galho. */
function orderAlongChain(chain: CarbonChain): number[] | undefined {
  if (summarizeChain(chain).branchCount > 0) {
    return undefined;
  }
  if (chain.carbons.length === 1) {
    return [0];
  }
  const endIndex = chain.carbons.findIndex(
    (_, carbonIndex) => listCarbonNeighbors(chain, carbonIndex).length === 1,
  );
  const orderedIndexes = [endIndex];
  let previousIndex = -1;
  let currentIndex = endIndex;
  while (orderedIndexes.length < chain.carbons.length) {
    const nextIndex = listCarbonNeighbors(chain, currentIndex).find(
      (neighborIndex) => neighborIndex !== previousIndex,
    );
    if (nextIndex === undefined) {
      return undefined;
    }
    orderedIndexes.push(nextIndex);
    previousIndex = currentIndex;
    currentIndex = nextIndex;
  }
  return orderedIndexes;
}

/**
 * Nome IUPAC de cadeia normal com no máximo uma insaturação. Numera pela ponta mais
 * perto da dupla ou da tripla (menor número). undefined para cadeias fora desse caso.
 */
export function nameLinearHydrocarbon(chain: CarbonChain): HydrocarbonName | undefined {
  const hydrocarbonClass = classifyHydrocarbon(chain);
  const orderedIndexes = orderAlongChain(chain);
  if (orderedIndexes === undefined || hydrocarbonClass === 'other') {
    return undefined;
  }
  const carbonCount = chain.carbons.length;
  if (hydrocarbonClass === 'alkane') {
    return { carbonCount, unsaturation: 'none' };
  }
  const unsaturation: Unsaturation = hydrocarbonClass === 'alkene' ? 'double' : 'triple';
  if (carbonCount < firstCarbonCountWithPosition) {
    return { carbonCount, unsaturation };
  }
  const startFromFirstEnd = orderedIndexes.findIndex((carbonIndex, chainPosition) => {
    const nextIndex = orderedIndexes[chainPosition + 1];
    return chain.bonds.some(
      (bond) =>
        bond.order > 1 &&
        ((bond.firstCarbonIndex === carbonIndex && bond.secondCarbonIndex === nextIndex) ||
          (bond.secondCarbonIndex === carbonIndex && bond.firstCarbonIndex === nextIndex)),
    );
  });
  const positionFromFirstEnd = startFromFirstEnd + 1;
  const positionFromOtherEnd = carbonCount - positionFromFirstEnd;
  return {
    carbonCount,
    unsaturation,
    position: Math.min(positionFromFirstEnd, positionFromOtherEnd),
  };
}

/** Prefixos de 1 a 6 carbonos, na ordem: met, et, prop, but, pent, hex. */
export const maximumNamedCarbonCount = 6;

export interface NamingVocabulary {
  /** Índice 0 = 1 carbono. */
  readonly prefixes: readonly string[];
  readonly infixes: Readonly<Record<Unsaturation, string>>;
  readonly suffix: string;
}

/** Monta o nome: but + -2- + en + o = but-2-eno. */
export function formatHydrocarbonName(name: HydrocarbonName, vocabulary: NamingVocabulary): string {
  const prefix = vocabulary.prefixes[name.carbonCount - 1] ?? '';
  const position = name.position === undefined ? '' : `-${name.position}-`;
  return `${prefix}${position}${vocabulary.infixes[name.unsaturation]}${vocabulary.suffix}`;
}

export function isSameName(first: HydrocarbonName, second: HydrocarbonName): boolean {
  return (
    first.carbonCount === second.carbonCount &&
    first.unsaturation === second.unsaturation &&
    first.position === second.position
  );
}

export type BondOrder = 1 | 2 | 3;

/** Ligação covalente entre dois átomos: simples (1), dupla (2) ou tripla (3). */
export interface CovalentBond {
  readonly firstAtomIndex: number;
  readonly secondAtomIndex: number;
  readonly order: BondOrder;
}

export type BondRefusal = 'same-atom' | 'atom-is-full' | 'maximum-order';

export type BondChangeResult =
  | { readonly isAccepted: true; readonly bonds: readonly CovalentBond[] }
  | { readonly isAccepted: false; readonly refusal: BondRefusal; readonly atomIndex?: number };

export type MoleculeEvaluation =
  | { readonly kind: 'complete' }
  | { readonly kind: 'free-electrons'; readonly atomIndex: number }
  | { readonly kind: 'disconnected' };

const maximumBondOrder = 3;

function connects(bond: CovalentBond, atomIndex: number, otherAtomIndex: number): boolean {
  return (
    (bond.firstAtomIndex === atomIndex && bond.secondAtomIndex === otherAtomIndex) ||
    (bond.firstAtomIndex === otherAtomIndex && bond.secondAtomIndex === atomIndex)
  );
}

function touches(bond: CovalentBond, atomIndex: number): boolean {
  return bond.firstAtomIndex === atomIndex || bond.secondAtomIndex === atomIndex;
}

export function findBond(
  bonds: readonly CovalentBond[],
  atomIndex: number,
  otherAtomIndex: number,
): CovalentBond | undefined {
  return bonds.find((bond) => connects(bond, atomIndex, otherAtomIndex));
}

/** Elétrons que o átomo ainda pode compartilhar: capacidade menos as ligações já feitas. */
export function countFreeElectrons(
  bondCapacities: readonly number[],
  bonds: readonly CovalentBond[],
  atomIndex: number,
): number {
  const capacity = bondCapacities[atomIndex];
  if (capacity === undefined) {
    throw new RangeError(`Átomo inexistente: ${atomIndex}`);
  }
  const usedElectrons = bonds
    .filter((bond) => touches(bond, atomIndex))
    .reduce((total, bond) => total + bond.order, 0);
  return capacity - usedElectrons;
}

/** Cria a ligação entre os dois átomos ou aumenta a ordem dela (simples → dupla → tripla). */
export function addBond(
  bondCapacities: readonly number[],
  bonds: readonly CovalentBond[],
  atomIndex: number,
  otherAtomIndex: number,
): BondChangeResult {
  if (atomIndex === otherAtomIndex) {
    return { isAccepted: false, refusal: 'same-atom' };
  }
  for (const index of [atomIndex, otherAtomIndex]) {
    if (countFreeElectrons(bondCapacities, bonds, index) <= 0) {
      return { isAccepted: false, refusal: 'atom-is-full', atomIndex: index };
    }
  }
  const existingBond = findBond(bonds, atomIndex, otherAtomIndex);
  if (existingBond === undefined) {
    return {
      isAccepted: true,
      bonds: [...bonds, { firstAtomIndex: atomIndex, secondAtomIndex: otherAtomIndex, order: 1 }],
    };
  }
  if (existingBond.order >= maximumBondOrder) {
    return { isAccepted: false, refusal: 'maximum-order' };
  }
  const strongerBond: CovalentBond = {
    ...existingBond,
    order: (existingBond.order + 1) as BondOrder,
  };
  return {
    isAccepted: true,
    bonds: bonds.map((bond) => (bond === existingBond ? strongerBond : bond)),
  };
}

/** Desfaz um traço da ligação: tripla → dupla → simples → sem ligação. */
export function removeBond(
  bonds: readonly CovalentBond[],
  atomIndex: number,
  otherAtomIndex: number,
): readonly CovalentBond[] {
  const existingBond = findBond(bonds, atomIndex, otherAtomIndex);
  if (existingBond === undefined) {
    return bonds;
  }
  if (existingBond.order === 1) {
    return bonds.filter((bond) => bond !== existingBond);
  }
  const weakerBond: CovalentBond = {
    ...existingBond,
    order: (existingBond.order - 1) as BondOrder,
  };
  return bonds.map((bond) => (bond === existingBond ? weakerBond : bond));
}

function isConnected(atomCount: number, bonds: readonly CovalentBond[]): boolean {
  const reachedAtoms = new Set<number>([0]);
  const atomsToVisit = [0];
  while (atomsToVisit.length > 0) {
    const atomIndex = atomsToVisit.pop() as number;
    for (const bond of bonds.filter((candidate) => touches(candidate, atomIndex))) {
      const neighborIndex =
        bond.firstAtomIndex === atomIndex ? bond.secondAtomIndex : bond.firstAtomIndex;
      if (!reachedAtoms.has(neighborIndex)) {
        reachedAtoms.add(neighborIndex);
        atomsToVisit.push(neighborIndex);
      }
    }
  }
  return reachedAtoms.size === atomCount;
}

/** Molécula pronta: todo átomo com a camada completa e todos ligados numa peça só. */
export function evaluateMolecule(
  bondCapacities: readonly number[],
  bonds: readonly CovalentBond[],
): MoleculeEvaluation {
  const atomWithFreeElectrons = bondCapacities.findIndex(
    (_, atomIndex) => countFreeElectrons(bondCapacities, bonds, atomIndex) > 0,
  );
  if (atomWithFreeElectrons !== -1) {
    return { kind: 'free-electrons', atomIndex: atomWithFreeElectrons };
  }
  if (!isConnected(bondCapacities.length, bonds)) {
    return { kind: 'disconnected' };
  }
  return { kind: 'complete' };
}

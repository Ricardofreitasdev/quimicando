export interface AtomComposition {
  readonly protonCount: number;
  readonly neutronCount: number;
  readonly electronCount: number;
}

function assertIsNonNegativeInteger(value: number, particleName: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${particleName} deve ser um inteiro não negativo. Recebido: ${value}`);
  }
}

export function createAtom(composition: AtomComposition): AtomComposition {
  assertIsNonNegativeInteger(composition.protonCount, 'protonCount');
  assertIsNonNegativeInteger(composition.neutronCount, 'neutronCount');
  assertIsNonNegativeInteger(composition.electronCount, 'electronCount');
  return { ...composition };
}

/** Número atômico (Z): define o elemento químico. */
export function getAtomicNumber(atom: AtomComposition): number {
  return atom.protonCount;
}

/** Número de massa (A): prótons + nêutrons. */
export function getMassNumber(atom: AtomComposition): number {
  return atom.protonCount + atom.neutronCount;
}

/** Carga elétrica: positiva se perdeu elétrons (cátion), negativa se ganhou (ânion). */
export function getElectricCharge(atom: AtomComposition): number {
  return atom.protonCount - atom.electronCount;
}

export function isNeutral(atom: AtomComposition): boolean {
  return getElectricCharge(atom) === 0;
}

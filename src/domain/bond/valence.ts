import type { ElementDefinition } from '../element/ElementDefinition';

/** Papel do átomo numa ligação: metal doa elétrons; ametal recebe ou compartilha. */
export type BondingRole = 'metal' | 'nonmetal';

type BondingElement = Pick<ElementDefinition, 'symbol' | 'group'>;

const firstGroupAfterTransitionMetals = 13;
const octetElectronCount = 8;
const duetElectronCount = 2;

/** Elétrons de valência (última camada) dos elementos representativos: grupos 1, 2 e 13–18. */
export function countValenceElectrons(group: number): number {
  if (group === 1 || group === 2) {
    return group;
  }
  if (group >= firstGroupAfterTransitionMetals && group <= 18) {
    return group - 10;
  }
  throw new RangeError(`Grupo ${group} não é de elemento representativo`);
}

/**
 * Metais dos grupos 1 e 2 e o alumínio doam elétrons; o resto (incluindo o H) é ametal.
 * O boro (semimetal) não aparece nas fases.
 */
export function classifyBondingRole(element: BondingElement): BondingRole {
  if (element.symbol === 'H' || element.symbol === 'B') {
    return 'nonmetal';
  }
  const isMetalGroup = element.group === 1 || element.group === 2 || element.group === 13;
  return isMetalGroup ? 'metal' : 'nonmetal';
}

/**
 * Elétrons que faltam para a última camada ficar completa: 8 (octeto) ou 2 (dueto, no H).
 * Para um ametal, é também o número usual de ligações covalentes: H 1, O 2, N 3, C 4.
 */
export function countElectronsToCompleteShell(element: BondingElement): number {
  const fullShellCount = element.symbol === 'H' ? duetElectronCount : octetElectronCount;
  return fullShellCount - countValenceElectrons(element.group);
}

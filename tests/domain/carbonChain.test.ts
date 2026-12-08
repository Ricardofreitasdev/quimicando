import { describe, expect, it } from 'vitest';
import {
  addCarbon,
  canRemoveCarbon,
  classifyHydrocarbon,
  countHydrogens,
  createSingleCarbonChain,
  cycleBondOrder,
  formatCarbonGroup,
  formatHydrocarbonName,
  formatMolecularFormula,
  isSameHydrocarbon,
  listOpenCells,
  nameLinearHydrocarbon,
  removeCarbon,
  summarizeChain,
  type CarbonBondOrder,
  type CarbonChain,
  type NamingVocabulary,
} from '../../src/domain/carbon/carbonChain';

const gridSize = { columns: 7, rows: 3 };

const portugueseVocabulary: NamingVocabulary = {
  prefixes: ['met', 'et', 'prop', 'but', 'pent', 'hex'],
  infixes: { none: 'an', double: 'en', triple: 'in' },
  suffix: 'o',
};

/** Cadeia em fila na linha 1, com as ordens das ligações da esquerda para a direita. */
function createStraightChain(bondOrders: readonly CarbonBondOrder[]): CarbonChain {
  return {
    carbons: Array.from({ length: bondOrders.length + 1 }, (_, column) => ({ column, row: 1 })),
    bonds: bondOrders.map((order, index) => ({
      firstCarbonIndex: index,
      secondCarbonIndex: index + 1,
      order,
    })),
  };
}

function nameInPortuguese(chain: CarbonChain): string | undefined {
  const name = nameLinearHydrocarbon(chain);
  return name === undefined ? undefined : formatHydrocarbonName(name, portugueseVocabulary);
}

describe('cadeia carbônica', () => {
  it('completa cada carbono com hidrogênios até 4 ligações', () => {
    const propane = createStraightChain([1, 1]);
    expect([0, 1, 2].map((index) => countHydrogens(propane, index))).toEqual([3, 2, 3]);
    expect(formatMolecularFormula(propane)).toBe('C₃H₈');
    expect(formatMolecularFormula(createSingleCarbonChain({ column: 0, row: 0 }))).toBe('CH₄');
    expect(formatMolecularFormula(createStraightChain([3]))).toBe('C₂H₂');
    expect(formatCarbonGroup(3)).toBe('CH₃');
    expect(formatCarbonGroup(0)).toBe('C');
  });

  it('oferece casas vizinhas livres sem fechar anel e sem passar da grade', () => {
    const singleCarbon = createSingleCarbonChain({ column: 0, row: 1 });
    expect(listOpenCells(singleCarbon, gridSize).map((openCell) => openCell.cell)).toEqual([
      { column: 0, row: 0 },
      { column: 1, row: 1 },
      { column: 0, row: 2 },
    ]);
    const bentChain: CarbonChain = {
      carbons: [
        { column: 1, row: 1 },
        { column: 2, row: 1 },
        { column: 2, row: 0 },
      ],
      bonds: [
        { firstCarbonIndex: 0, secondCarbonIndex: 1, order: 1 },
        { firstCarbonIndex: 1, secondCarbonIndex: 2, order: 1 },
      ],
    };
    const openCells = listOpenCells(bentChain, gridSize).map((openCell) => openCell.cell);
    expect(openCells).not.toContainEqual({ column: 1, row: 0 });
  });

  it('não oferece casa vizinha de carbono que já fez 4 ligações', () => {
    const allene = createStraightChain([2, 2]);
    const parents = listOpenCells(allene, gridSize).map((openCell) => openCell.parentCarbonIndex);
    expect(parents).not.toContain(1);
    expect(parents).toContain(0);
  });

  it('adiciona e tira carbonos só pela ponta', () => {
    const singleCarbon = createSingleCarbonChain({ column: 1, row: 1 });
    const ethane = addCarbon(singleCarbon, {
      cell: { column: 2, row: 1 },
      parentCarbonIndex: 0,
    });
    const propane = addCarbon(ethane, { cell: { column: 3, row: 1 }, parentCarbonIndex: 1 });
    expect(formatMolecularFormula(propane)).toBe('C₃H₈');
    expect(canRemoveCarbon(propane, 1)).toBe(false);
    expect(canRemoveCarbon(singleCarbon, 0)).toBe(false);
    const withoutFirst = removeCarbon(propane, 0);
    expect(withoutFirst.carbons).toEqual([
      { column: 2, row: 1 },
      { column: 3, row: 1 },
    ]);
    expect(withoutFirst.bonds).toEqual([{ firstCarbonIndex: 0, secondCarbonIndex: 1, order: 1 }]);
  });

  it('gira a ligação entre simples, dupla e tripla respeitando a tetravalência', () => {
    const ethane = createStraightChain([1]);
    const ethene = cycleBondOrder(ethane, 0).chain;
    const ethyne = cycleBondOrder(ethene, 0).chain;
    expect(ethyne.bonds[0]?.order).toBe(3);
    expect(cycleBondOrder(ethyne, 0)).toMatchObject({ wasLimitedByValence: false });
    expect(cycleBondOrder(ethyne, 0).chain.bonds[0]?.order).toBe(1);

    const allene: CarbonChain = createStraightChain([2, 2]);
    const result = cycleBondOrder(allene, 0);
    expect(result.wasLimitedByValence).toBe(true);
    expect(result.chain.bonds[0]?.order).toBe(1);
  });

  it('reconhece a mesma substância em qualquer desenho', () => {
    const butOneEneLeft = createStraightChain([2, 1, 1]);
    const butOneEneRight = createStraightChain([1, 1, 2]);
    const butTwoEne = createStraightChain([1, 2, 1]);
    expect(isSameHydrocarbon(butOneEneLeft, butOneEneRight)).toBe(true);
    expect(isSameHydrocarbon(butOneEneLeft, butTwoEne)).toBe(false);

    const methylpropaneDown: CarbonChain = {
      carbons: [
        { column: 0, row: 0 },
        { column: 1, row: 0 },
        { column: 2, row: 0 },
        { column: 1, row: 1 },
      ],
      bonds: [
        { firstCarbonIndex: 0, secondCarbonIndex: 1, order: 1 },
        { firstCarbonIndex: 1, secondCarbonIndex: 2, order: 1 },
        { firstCarbonIndex: 1, secondCarbonIndex: 3, order: 1 },
      ],
    };
    const methylpropaneUp: CarbonChain = {
      carbons: [
        { column: 1, row: 1 },
        { column: 1, row: 0 },
        { column: 0, row: 1 },
        { column: 2, row: 1 },
      ],
      bonds: [
        { firstCarbonIndex: 0, secondCarbonIndex: 1, order: 1 },
        { firstCarbonIndex: 0, secondCarbonIndex: 2, order: 1 },
        { firstCarbonIndex: 0, secondCarbonIndex: 3, order: 1 },
      ],
    };
    expect(isSameHydrocarbon(methylpropaneDown, methylpropaneUp)).toBe(true);
    expect(isSameHydrocarbon(methylpropaneDown, createStraightChain([1, 1, 1]))).toBe(false);
    expect(summarizeChain(methylpropaneDown).branchCount).toBe(1);
  });

  it('classifica alcano, alceno e alcino', () => {
    expect(classifyHydrocarbon(createStraightChain([1, 1]))).toBe('alkane');
    expect(classifyHydrocarbon(createStraightChain([2, 1]))).toBe('alkene');
    expect(classifyHydrocarbon(createStraightChain([1, 3]))).toBe('alkyne');
    expect(classifyHydrocarbon(createStraightChain([2, 1, 2]))).toBe('other');
  });

  it('dá o nome IUPAC numerando pela ponta mais perto da insaturação', () => {
    expect(nameInPortuguese(createSingleCarbonChain({ column: 0, row: 0 }))).toBe('metano');
    expect(nameInPortuguese(createStraightChain([1, 1, 1, 1, 1]))).toBe('hexano');
    expect(nameInPortuguese(createStraightChain([2]))).toBe('eteno');
    expect(nameInPortuguese(createStraightChain([1, 2]))).toBe('propeno');
    expect(nameInPortuguese(createStraightChain([3]))).toBe('etino');
    expect(nameInPortuguese(createStraightChain([1, 1, 2]))).toBe('but-1-eno');
    expect(nameInPortuguese(createStraightChain([1, 2, 1]))).toBe('but-2-eno');
    expect(nameInPortuguese(createStraightChain([1, 1, 1, 2, 1]))).toBe('hex-2-eno');
    expect(nameInPortuguese(createStraightChain([1, 3, 1, 1]))).toBe('pent-2-ino');
    expect(nameInPortuguese(createStraightChain([2, 1, 2]))).toBeUndefined();
  });
});

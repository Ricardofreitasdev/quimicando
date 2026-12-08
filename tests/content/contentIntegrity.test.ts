import { describe, expect, it } from 'vitest';
import {
  atomBuilderLevels,
  bondLevels,
  campaignLevels,
  carbonLevels,
  elementDefinitions,
  findElementBySymbol,
  getElementBySymbol,
  ionLevels,
} from '../../src/content/contentRepository';
import {
  addBond,
  evaluateMolecule,
  type CovalentBond,
} from '../../src/domain/bond/covalentBonding';
import {
  classifyBondingRole,
  countElectronsToCompleteShell,
  countValenceElectrons,
} from '../../src/domain/bond/valence';
import {
  countHydrogens,
  formatHydrocarbonName,
  listCarbonNeighbors,
  nameLinearHydrocarbon,
  type NamingVocabulary,
} from '../../src/domain/carbon/carbonChain';
import { lessonIds } from '../../src/domain/level/LevelDefinition';
import portugueseTexts from '../../src/services/i18n/pt-BR.json';
import { getTargetComposition } from '../../src/domain/level/evaluateAttempt';

const validPresentations = ['tile', 'notation'];
const validGuidances = ['step-by-step', 'show-targets', 'formulas', 'none'];

describe('elements.json', () => {
  it('contém os 20 primeiros elementos em ordem de Z', () => {
    expect(elementDefinitions.map((element) => element.atomicNumber)).toEqual(
      Array.from({ length: 20 }, (_, index) => index + 1),
    );
  });

  it('tem textos em todos os idiomas', () => {
    for (const element of elementDefinitions) {
      expect(element.name['pt-BR'] && element.name.en, element.symbol).toBeTruthy();
      expect(element.curiosity['pt-BR'] && element.curiosity.en, element.symbol).toBeTruthy();
    }
  });
});

describe('fases da campanha', () => {
  it('têm ids únicos em todos os mundos', () => {
    const levelIds = campaignLevels.map((level) => level.id);
    expect(new Set(levelIds).size).toBe(levelIds.length);
  });

  it.each([...atomBuilderLevels, ...ionLevels].map((level) => [level.id, level] as const))(
    '%s referencia elemento existente com dados válidos',
    (_, level) => {
      const targetElement = findElementBySymbol(level.targetSymbol);
      expect(targetElement).toBeDefined();
      if (targetElement === undefined) {
        return;
      }
      expect(level.targetMassNumber).toBeGreaterThanOrEqual(targetElement.atomicNumber);
      expect(validPresentations).toContain(level.presentation);
      expect(validGuidances).toContain(level.guidance);
      expect(typeof level.showLiveReadout).toBe('boolean');
      expect(() =>
        getTargetComposition(targetElement, level.targetMassNumber, level.targetCharge ?? 0),
      ).not.toThrow();
      for (const lessonId of level.lessonIds ?? []) {
        expect(lessonIds).toContain(lessonId);
      }
      if (level.askDirection === true) {
        expect(level.targetCharge ?? 0).not.toBe(0);
      }
      if (level.intro !== undefined) {
        expect(level.intro['pt-BR'] && level.intro.en).toBeTruthy();
      }
    },
  );

  it('o Mundo 1 permite descobrir todos os 20 elementos', () => {
    const targetSymbols = new Set(atomBuilderLevels.map((level) => level.targetSymbol));
    expect(targetSymbols.size).toBe(elementDefinitions.length);
  });

  it('o Mundo 1 só tem átomos neutros e o Mundo 2 só íons', () => {
    expect(atomBuilderLevels.every((level) => (level.targetCharge ?? 0) === 0)).toBe(true);
    expect(ionLevels.every((level) => (level.targetCharge ?? 0) !== 0)).toBe(true);
  });
});

/** Ligações esperadas de cada fase covalente: [átomo, átomo, ordem]. */
const expectedCovalentBonds: Readonly<
  Record<string, readonly (readonly [number, number, number])[]>
> = {
  'bond-08': [[0, 1, 1]],
  'bond-09': [[0, 1, 1]],
  'bond-10': [
    [0, 1, 1],
    [1, 2, 1],
  ],
  'bond-11': [
    [0, 1, 1],
    [1, 2, 1],
    [1, 3, 1],
  ],
  'bond-12': [
    [0, 2, 1],
    [1, 2, 1],
    [2, 3, 1],
    [2, 4, 1],
  ],
  'bond-13': [[0, 1, 2]],
  'bond-14': [[0, 1, 3]],
  'bond-15': [
    [0, 1, 2],
    [1, 2, 2],
  ],
  'bond-16': [
    [0, 1, 1],
    [1, 2, 3],
  ],
};

describe('fases de ligação (Mundo 3)', () => {
  it.each(bondLevels.map((level) => [level.id, level] as const))(
    '%s tem átomos válidos, textos e cabe na tela em pé',
    (_, level) => {
      expect(['ionic', 'covalent']).toContain(level.bondType);
      expect(level.name['pt-BR'] && level.name.en).toBeTruthy();
      expect(level.curiosity['pt-BR'] && level.curiosity.en).toBeTruthy();
      for (const lessonId of level.lessonIds ?? []) {
        expect(lessonIds).toContain(lessonId);
      }
      for (const atom of level.atoms) {
        expect(findElementBySymbol(atom.symbol), atom.symbol).toBeDefined();
        expect(Math.abs(atom.offsetX)).toBeLessThanOrEqual(260);
        expect(Math.abs(atom.offsetY)).toBeLessThanOrEqual(200);
      }
    },
  );

  it.each(
    bondLevels
      .filter((level) => level.bondType === 'ionic')
      .map((level) => [level.id, level] as const),
  )('%s: elétrons doados pelos metais = vagas dos ametais', (_, level) => {
    const elements = level.atoms.map((atom) => getElementBySymbol(atom.symbol));
    const metals = elements.filter((element) => classifyBondingRole(element) === 'metal');
    const nonmetals = elements.filter((element) => classifyBondingRole(element) === 'nonmetal');
    expect(metals.length).toBeGreaterThan(0);
    expect(nonmetals.length).toBeGreaterThan(0);
    const donatedElectrons = metals.reduce(
      (total, metal) => total + countValenceElectrons(metal.group),
      0,
    );
    const neededElectrons = nonmetals.reduce(
      (total, nonmetal) => total + countElectronsToCompleteShell(nonmetal),
      0,
    );
    expect(donatedElectrons).toBe(neededElectrons);
  });

  it.each(
    bondLevels
      .filter((level) => level.bondType === 'covalent')
      .map((level) => [level.id, level] as const),
  )('%s: só ametais, e a estrutura esperada fecha todos os octetos', (_, level) => {
    const elements = level.atoms.map((atom) => getElementBySymbol(atom.symbol));
    expect(elements.every((element) => classifyBondingRole(element) === 'nonmetal')).toBe(true);
    const capacities = elements.map(countElectronsToCompleteShell);
    let bonds: readonly CovalentBond[] = [];
    for (const [atomIndex, otherAtomIndex, order] of expectedCovalentBonds[level.id] ?? []) {
      for (let line = 0; line < order; line += 1) {
        const result = addBond(capacities, bonds, atomIndex, otherAtomIndex);
        expect(result.isAccepted).toBe(true);
        bonds = result.isAccepted ? result.bonds : bonds;
      }
    }
    expect(evaluateMolecule(capacities, bonds)).toEqual({ kind: 'complete' });
  });
});

const portugueseVocabulary: NamingVocabulary = {
  prefixes: [
    portugueseTexts['carbon.prefix.one'],
    portugueseTexts['carbon.prefix.two'],
    portugueseTexts['carbon.prefix.three'],
    portugueseTexts['carbon.prefix.four'],
    portugueseTexts['carbon.prefix.five'],
    portugueseTexts['carbon.prefix.six'],
  ],
  infixes: {
    none: portugueseTexts['carbon.infix.none'],
    double: portugueseTexts['carbon.infix.double'],
    triple: portugueseTexts['carbon.infix.triple'],
  },
  suffix: portugueseTexts['carbon.suffix'],
};

/** Mesma grade da cena: 7 colunas e 3 linhas; a montagem começa na coluna 1. */
const maximumChainWidth = 6;
const maximumChainHeight = 3;

describe('fases de química do carbono (Mundo 4)', () => {
  it.each(carbonLevels.map((level) => [level.id, level] as const))(
    '%s tem textos, lições válidas e uma cadeia possível',
    (_, level) => {
      expect(['build', 'name']).toContain(level.task);
      expect(level.name['pt-BR'] && level.name.en).toBeTruthy();
      expect(level.curiosity['pt-BR'] && level.curiosity.en).toBeTruthy();
      for (const lessonId of level.lessonIds ?? []) {
        expect(lessonIds).toContain(lessonId);
      }
      const { carbons, bonds } = level.structure;
      expect(carbons.length).toBeGreaterThanOrEqual(1);
      expect(carbons.length).toBeLessThanOrEqual(6);
      expect(bonds).toHaveLength(carbons.length - 1);
      const cellKeys = carbons.map((carbon) => `${carbon.column},${carbon.row}`);
      expect(new Set(cellKeys).size).toBe(carbons.length);
      const columns = carbons.map((carbon) => carbon.column);
      const rows = carbons.map((carbon) => carbon.row);
      expect(Math.max(...columns) - Math.min(...columns) + 1).toBeLessThanOrEqual(
        maximumChainWidth,
      );
      expect(Math.max(...rows) - Math.min(...rows) + 1).toBeLessThanOrEqual(maximumChainHeight);
      for (const bond of bonds) {
        const first = carbons[bond.firstCarbonIndex];
        const second = carbons[bond.secondCarbonIndex];
        expect(first && second).toBeTruthy();
        const distance =
          Math.abs((first?.column ?? 0) - (second?.column ?? 0)) +
          Math.abs((first?.row ?? 0) - (second?.row ?? 0));
        expect(distance, 'ligação só entre casas vizinhas').toBe(1);
      }
      carbons.forEach((_carbon, carbonIndex) => {
        expect(countHydrogens(level.structure, carbonIndex)).toBeGreaterThanOrEqual(0);
      });
      const reachable = new Set([0]);
      const pending = [0];
      while (pending.length > 0) {
        const carbonIndex = pending.pop() ?? 0;
        for (const neighborIndex of listCarbonNeighbors(level.structure, carbonIndex)) {
          if (!reachable.has(neighborIndex)) {
            reachable.add(neighborIndex);
            pending.push(neighborIndex);
          }
        }
      }
      expect(reachable.size, 'cadeia conectada').toBe(carbons.length);
    },
  );

  it.each(carbonLevels.map((level) => [level.id, level] as const))(
    '%s tem o nome IUPAC que a regra gera',
    (_, level) => {
      const generatedName = nameLinearHydrocarbon(level.structure);
      if (generatedName === undefined) {
        expect(level.task, 'fase de dar nome precisa de cadeia normal').toBe('build');
        expect(level.name['pt-BR']).toMatch(/^metil/);
        return;
      }
      expect(formatHydrocarbonName(generatedName, portugueseVocabulary)).toBe(level.name['pt-BR']);
    },
  );

  it('começa por um tutorial de montar', () => {
    expect(carbonLevels[0]?.task).toBe('build');
    expect(carbonLevels[0]?.isTutorial).toBe(true);
  });
});

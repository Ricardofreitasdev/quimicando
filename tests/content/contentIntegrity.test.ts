import { describe, expect, it } from 'vitest';
import {
  atomBuilderLevels,
  elementDefinitions,
  findElementBySymbol,
} from '../../src/content/contentRepository';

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

describe('atom-builder.json', () => {
  it('tem ids únicos', () => {
    const levelIds = atomBuilderLevels.map((level) => level.id);
    expect(new Set(levelIds).size).toBe(levelIds.length);
  });

  it.each(atomBuilderLevels.map((level) => [level.id, level] as const))(
    '%s referencia elemento existente com dados válidos',
    (_, level) => {
      const targetElement = findElementBySymbol(level.targetSymbol);
      expect(targetElement).toBeDefined();
      expect(level.targetMassNumber).toBeGreaterThanOrEqual(targetElement?.atomicNumber ?? 0);
      expect(validPresentations).toContain(level.presentation);
      expect(validGuidances).toContain(level.guidance);
      expect(typeof level.showLiveReadout).toBe('boolean');
    },
  );

  it('permite descobrir todos os 20 elementos', () => {
    const targetSymbols = new Set(atomBuilderLevels.map((level) => level.targetSymbol));
    expect(targetSymbols.size).toBe(elementDefinitions.length);
  });
});

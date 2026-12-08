import { describe, expect, it } from 'vitest';
import {
  atomBuilderLevels,
  campaignLevels,
  elementDefinitions,
  findElementBySymbol,
  ionLevels,
} from '../../src/content/contentRepository';
import { lessonIds } from '../../src/domain/level/LevelDefinition';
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

  it.each(campaignLevels.map((level) => [level.id, level] as const))(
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

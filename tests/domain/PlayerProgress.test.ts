import { describe, expect, it } from 'vitest';
import {
  countTotalStars,
  createEmptyProgress,
  findNextLevelIndex,
  isPlayerProgress,
  recordElementDiscovery,
  recordLevelCompletion,
} from '../../src/domain/progression/PlayerProgress';

describe('recordLevelCompletion', () => {
  it('descobre o elemento na primeira conclusão', () => {
    const result = recordLevelCompletion(createEmptyProgress(), {
      levelId: 'atom-01',
      stars: 2,
      elementSymbol: 'H',
    });
    expect(result.isNewElementDiscovery).toBe(true);
    expect(result.updatedProgress.discoveredElementSymbols).toEqual(['H']);
    expect(result.updatedProgress.levelStarsById).toEqual({ 'atom-01': 2 });
  });

  it('mantém a melhor nota e não redescobre o elemento', () => {
    const firstRun = recordLevelCompletion(createEmptyProgress(), {
      levelId: 'atom-01',
      stars: 3,
      elementSymbol: 'H',
    }).updatedProgress;
    const secondRun = recordLevelCompletion(firstRun, {
      levelId: 'atom-01',
      stars: 1,
      elementSymbol: 'H',
    });
    expect(secondRun.isNewElementDiscovery).toBe(false);
    expect(secondRun.updatedProgress.levelStarsById['atom-01']).toBe(3);
  });
});

describe('findNextLevelIndex', () => {
  const levelIds = ['atom-01', 'atom-02', 'atom-03'];

  it('aponta a primeira fase não concluída', () => {
    const progress = { levelStarsById: { 'atom-01': 3 as const }, discoveredElementSymbols: [] };
    expect(findNextLevelIndex(levelIds, progress)).toBe(1);
  });

  it('aponta a última fase quando todas foram concluídas', () => {
    const progress = {
      levelStarsById: { 'atom-01': 3 as const, 'atom-02': 1 as const, 'atom-03': 2 as const },
      discoveredElementSymbols: [],
    };
    expect(findNextLevelIndex(levelIds, progress)).toBe(2);
    expect(countTotalStars(progress)).toBe(6);
  });
});

describe('isPlayerProgress', () => {
  it('aceita progresso válido', () => {
    expect(isPlayerProgress({ levelStarsById: { a: 1 }, discoveredElementSymbols: ['H'] })).toBe(
      true,
    );
  });

  it.each([null, 'texto', {}, { levelStarsById: { a: 5 }, discoveredElementSymbols: [] }])(
    'rejeita dado corrompido: %j',
    (corruptedValue) => {
      expect(isPlayerProgress(corruptedValue)).toBe(false);
    },
  );
});

describe('recordElementDiscovery', () => {
  it('descobre o elemento sem registrar estrelas de fase', () => {
    const result = recordElementDiscovery(createEmptyProgress(), 'He');
    expect(result.isNewElementDiscovery).toBe(true);
    expect(result.updatedProgress.discoveredElementSymbols).toEqual(['He']);
    expect(countTotalStars(result.updatedProgress)).toBe(0);
  });

  it('não repete elemento já descoberto', () => {
    const progress = recordElementDiscovery(createEmptyProgress(), 'He').updatedProgress;
    const result = recordElementDiscovery(progress, 'He');
    expect(result.isNewElementDiscovery).toBe(false);
    expect(result.updatedProgress).toBe(progress);
  });
});

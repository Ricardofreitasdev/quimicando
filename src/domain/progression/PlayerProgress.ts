import type { StarRating } from './starRating';

export interface PlayerProgress {
  readonly levelStarsById: Readonly<Record<string, StarRating>>;
  readonly discoveredElementSymbols: readonly string[];
}

export interface LevelCompletion {
  readonly levelId: string;
  readonly stars: StarRating;
  /** Elemento descoberto no álbum; fases de ligação não descobrem elemento. */
  readonly elementSymbol?: string;
}

export interface LevelCompletionResult {
  readonly updatedProgress: PlayerProgress;
  readonly isNewElementDiscovery: boolean;
}

export function createEmptyProgress(): PlayerProgress {
  return { levelStarsById: {}, discoveredElementSymbols: [] };
}

/** Registra a conclusão mantendo sempre a melhor nota de estrelas da fase. */
export function recordLevelCompletion(
  progress: PlayerProgress,
  completion: LevelCompletion,
): LevelCompletionResult {
  const previousStars = progress.levelStarsById[completion.levelId] ?? 0;
  const bestStars = Math.max(previousStars, completion.stars) as StarRating;
  const discoveredSymbol = completion.elementSymbol;
  const isNewElementDiscovery =
    discoveredSymbol !== undefined && !progress.discoveredElementSymbols.includes(discoveredSymbol);

  return {
    isNewElementDiscovery,
    updatedProgress: {
      levelStarsById: { ...progress.levelStarsById, [completion.levelId]: bestStars },
      discoveredElementSymbols:
        isNewElementDiscovery && discoveredSymbol !== undefined
          ? [...progress.discoveredElementSymbols, discoveredSymbol]
          : progress.discoveredElementSymbols,
    },
  };
}

/** Registra um elemento descoberto fora da campanha (ex.: desafio do dia). */
export function recordElementDiscovery(
  progress: PlayerProgress,
  elementSymbol: string,
): LevelCompletionResult {
  const isNewElementDiscovery = !progress.discoveredElementSymbols.includes(elementSymbol);
  return {
    isNewElementDiscovery,
    updatedProgress: isNewElementDiscovery
      ? {
          ...progress,
          discoveredElementSymbols: [...progress.discoveredElementSymbols, elementSymbol],
        }
      : progress,
  };
}

export function isLevelCompleted(progress: PlayerProgress, levelId: string): boolean {
  return progress.levelStarsById[levelId] !== undefined;
}

/** Índice da primeira fase não concluída; se todas foram concluídas, a última. */
export function findNextLevelIndex(levelIds: readonly string[], progress: PlayerProgress): number {
  const firstIncompleteIndex = levelIds.findIndex(
    (levelId) => !isLevelCompleted(progress, levelId),
  );
  return firstIncompleteIndex === -1 ? levelIds.length - 1 : firstIncompleteIndex;
}

export function countTotalStars(progress: PlayerProgress): number {
  return Object.values(progress.levelStarsById).reduce((total, stars) => total + stars, 0);
}

function isStarRating(value: unknown): value is StarRating {
  return value === 1 || value === 2 || value === 3;
}

/** Valida dados vindos do armazenamento local, que podem estar corrompidos. */
export function isPlayerProgress(value: unknown): value is PlayerProgress {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  const levelStars = candidate['levelStarsById'];
  const discoveredSymbols = candidate['discoveredElementSymbols'];

  const hasValidLevelStars =
    typeof levelStars === 'object' &&
    levelStars !== null &&
    Object.values(levelStars).every(isStarRating);
  const hasValidDiscoveredSymbols =
    Array.isArray(discoveredSymbols) &&
    discoveredSymbols.every((symbol) => typeof symbol === 'string');

  return hasValidLevelStars && hasValidDiscoveredSymbols;
}

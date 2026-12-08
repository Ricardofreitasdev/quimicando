export interface LevelLocation {
  /** Posição do mundo na campanha (0 = Mundo 1). */
  readonly worldIndex: number;
  /** Posição da fase dentro do mundo (0 = primeira). */
  readonly levelIndexInWorld: number;
  readonly levelCountInWorld: number;
}

/** Localiza uma fase da campanha (índice global) dentro do seu mundo. */
export function locateLevel(
  levelCountsByWorld: readonly number[],
  campaignIndex: number,
): LevelLocation {
  let firstIndexOfWorld = 0;
  for (const [worldIndex, levelCountInWorld] of levelCountsByWorld.entries()) {
    if (campaignIndex < firstIndexOfWorld + levelCountInWorld) {
      return {
        worldIndex,
        levelIndexInWorld: campaignIndex - firstIndexOfWorld,
        levelCountInWorld,
      };
    }
    firstIndexOfWorld += levelCountInWorld;
  }
  throw new RangeError(`Fase ${campaignIndex} fora da campanha`);
}

/** Índice global da primeira fase de cada mundo. */
export function firstCampaignIndexOfWorld(
  levelCountsByWorld: readonly number[],
  worldIndex: number,
): number {
  return levelCountsByWorld.slice(0, worldIndex).reduce((total, count) => total + count, 0);
}

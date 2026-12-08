export const SceneKeys = {
  Boot: 'BootScene',
  Menu: 'MenuScene',
  ParticleIntro: 'ParticleIntroScene',
  LevelSelect: 'LevelSelectScene',
  AtomBuilder: 'AtomBuilderScene',
  BondBuilder: 'BondBuilderScene',
  CarbonChain: 'CarbonChainScene',
  Album: 'AlbumScene',
} as const;

/** Fase da campanha (pelo índice) ou o desafio do dia. */
export type AtomBuilderSceneData =
  { readonly mode: 'campaign'; readonly levelIndex: number } | { readonly mode: 'daily' };

export interface ParticleIntroSceneData {
  /** Fase aberta ao terminar a apresentação. Sem valor: volta ao menu. */
  readonly levelIndexAfterIntro?: number;
}

export interface BondBuilderSceneData {
  readonly levelIndex: number;
}

export interface CarbonChainSceneData {
  readonly levelIndex: number;
}

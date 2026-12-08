/** Visuais do Bóris, liberados pelo total de estrelas. Cosméticos: não mudam o jogo. */
export const mascotSkinIds = [
  'classic',
  'lime',
  'violet',
  'rose',
  'gold',
  'ruby',
  'silver',
  'emerald',
  'diamond',
] as const;

export type MascotSkinId = (typeof mascotSkinIds)[number];

export const starsRequiredBySkin: Readonly<Record<MascotSkinId, number>> = {
  classic: 0,
  lime: 12,
  violet: 27,
  rose: 42,
  gold: 60,
  ruby: 85,
  silver: 105,
  emerald: 140,
  diamond: 185,
};

export function isMascotSkinId(value: unknown): value is MascotSkinId {
  return typeof value === 'string' && (mascotSkinIds as readonly string[]).includes(value);
}

export function listUnlockedSkins(totalStars: number): MascotSkinId[] {
  return mascotSkinIds.filter((skinId) => totalStars >= starsRequiredBySkin[skinId]);
}

/** Próximo visual a liberar, ou undefined se todos já foram liberados. */
export function findNextLockedSkin(totalStars: number): MascotSkinId | undefined {
  return mascotSkinIds.find((skinId) => totalStars < starsRequiredBySkin[skinId]);
}

/** Próximo visual liberado na ordem, voltando ao primeiro no fim. */
export function cycleUnlockedSkin(currentSkin: MascotSkinId, totalStars: number): MascotSkinId {
  const unlockedSkins = listUnlockedSkins(totalStars);
  const currentPosition = unlockedSkins.indexOf(currentSkin);
  return unlockedSkins[(currentPosition + 1) % unlockedSkins.length] ?? 'classic';
}

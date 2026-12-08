import { isMascotSkinId, type MascotSkinId } from '../../domain/progression/mascotSkins';

export interface GameSettings {
  readonly isMuted: boolean;
  readonly mascotSkinId: MascotSkinId;
}

export function createDefaultSettings(): GameSettings {
  return { isMuted: false, mascotSkinId: 'classic' };
}

/** Lê preferências salvas, completando com o padrão o que faltar ou estiver inválido. */
export function parseSettings(value: unknown): GameSettings {
  const defaults = createDefaultSettings();
  if (typeof value !== 'object' || value === null) {
    return defaults;
  }
  const candidate = value as Record<string, unknown>;
  return {
    isMuted: typeof candidate['isMuted'] === 'boolean' ? candidate['isMuted'] : defaults.isMuted,
    mascotSkinId: isMascotSkinId(candidate['mascotSkinId'])
      ? candidate['mascotSkinId']
      : defaults.mascotSkinId,
  };
}

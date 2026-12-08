import type { MascotSkinId } from '../../domain/progression/mascotSkins';
import { translate } from '../../services/i18n/i18n';

export function translateSkinName(skinId: MascotSkinId): string {
  return translate(`skin.${skinId}`);
}

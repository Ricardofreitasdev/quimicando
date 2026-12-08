import type { SoundService } from './audio/SoundService';
import { SynthesizedSoundService } from './audio/SynthesizedSoundService';
import { LocalStorageSaveService } from './storage/LocalStorageSaveService';
import type { SaveService } from './storage/SaveService';

export const saveService: SaveService = new LocalStorageSaveService();

export const soundService: SoundService = new SynthesizedSoundService(
  saveService.loadSettings().isMuted,
);

/** Liga ou desliga o som e guarda a escolha. */
export function toggleSoundMuted(): boolean {
  const isMuted = !soundService.isMuted();
  soundService.setMuted(isMuted);
  saveService.saveSettings({ ...saveService.loadSettings(), isMuted });
  return isMuted;
}

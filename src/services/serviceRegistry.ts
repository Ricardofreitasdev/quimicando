import type { SoundService } from './audio/SoundService';
import { HapticSoundService } from './audio/HapticSoundService';
import { SynthesizedSoundService } from './audio/SynthesizedSoundService';
import { WebVibrationHapticsService } from './haptics/WebVibrationHapticsService';
import { LocalStorageSaveService } from './storage/LocalStorageSaveService';
import type { SaveService } from './storage/SaveService';

export const saveService: SaveService = new LocalStorageSaveService();

const synthesizedSoundService = new SynthesizedSoundService(saveService.loadSettings().isMuted);

/** Som e vibração (Android) andam juntos: o mudo desliga os dois. */
export const soundService: SoundService = new HapticSoundService(
  synthesizedSoundService,
  new WebVibrationHapticsService(() => !synthesizedSoundService.isMuted()),
);

/** Liga ou desliga o som e guarda a escolha. */
export function toggleSoundMuted(): boolean {
  const isMuted = !soundService.isMuted();
  soundService.setMuted(isMuted);
  saveService.saveSettings({ ...saveService.loadSettings(), isMuted });
  return isMuted;
}

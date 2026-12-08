import { createEmptyStreak, isDailyStreak, type DailyStreak } from '../../domain/daily/dailyStreak';
import {
  createEmptyProgress,
  isPlayerProgress,
  type PlayerProgress,
} from '../../domain/progression/PlayerProgress';
import { parseSettings, type GameSettings } from './GameSettings';
import type { SaveService } from './SaveService';

const storageKeys = {
  progress: 'quimica-game:progress:v1',
  settings: 'quimica-game:settings:v1',
  dailyStreak: 'quimica-game:daily-streak:v1',
} as const;

export class LocalStorageSaveService implements SaveService {
  loadProgress(): PlayerProgress {
    const storedProgress = readStoredValue(storageKeys.progress);
    return isPlayerProgress(storedProgress) ? storedProgress : createEmptyProgress();
  }

  saveProgress(progress: PlayerProgress): void {
    writeStoredValue(storageKeys.progress, progress);
  }

  loadSettings(): GameSettings {
    return parseSettings(readStoredValue(storageKeys.settings));
  }

  saveSettings(settings: GameSettings): void {
    writeStoredValue(storageKeys.settings, settings);
  }

  loadDailyStreak(): DailyStreak {
    const storedStreak = readStoredValue(storageKeys.dailyStreak);
    return isDailyStreak(storedStreak) ? storedStreak : createEmptyStreak();
  }

  saveDailyStreak(streak: DailyStreak): void {
    writeStoredValue(storageKeys.dailyStreak, streak);
  }
}

/** Valor salvo já convertido de JSON; undefined se não existir ou estiver ilegível. */
function readStoredValue(storageKey: string): unknown {
  try {
    const storedText = window.localStorage.getItem(storageKey);
    return storedText === null ? undefined : (JSON.parse(storedText) as unknown);
  } catch {
    return undefined;
  }
}

function writeStoredValue(storageKey: string, value: unknown): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Armazenamento indisponível (ex.: modo privado): o jogo continua sem salvar.
  }
}

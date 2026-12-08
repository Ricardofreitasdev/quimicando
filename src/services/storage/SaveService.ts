import type { DailyStreak } from '../../domain/daily/dailyStreak';
import type { PlayerProgress } from '../../domain/progression/PlayerProgress';
import type { GameSettings } from './GameSettings';

export interface SaveService {
  loadProgress(): PlayerProgress;
  saveProgress(progress: PlayerProgress): void;
  loadSettings(): GameSettings;
  saveSettings(settings: GameSettings): void;
  loadDailyStreak(): DailyStreak;
  saveDailyStreak(streak: DailyStreak): void;
}

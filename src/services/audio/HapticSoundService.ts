import type { HapticsService } from '../haptics/HapticsService';
import type { SoundService } from './SoundService';

/**
 * Som com vibração junto: os momentos que tocam som também vibram.
 * As cenas continuam falando só com SoundService.
 */
export class HapticSoundService implements SoundService {
  constructor(
    private readonly sound: SoundService,
    private readonly haptics: HapticsService,
  ) {}

  playParticleAdded(particleCount: number): void {
    this.sound.playParticleAdded(particleCount);
    this.haptics.pulse('particleAdded');
  }

  playParticleRemoved(): void {
    this.sound.playParticleRemoved();
  }

  playMistake(): void {
    this.sound.playMistake();
    this.haptics.pulse('mistake');
  }

  playVictory(): void {
    this.sound.playVictory();
    this.haptics.pulse('success');
  }

  playStar(starIndex: number): void {
    this.sound.playStar(starIndex);
  }

  playClick(): void {
    this.sound.playClick();
  }

  isMuted(): boolean {
    return this.sound.isMuted();
  }

  setMuted(isMuted: boolean): void {
    this.sound.setMuted(isMuted);
  }
}

import { describe, expect, it } from 'vitest';
import { HapticSoundService } from '../../src/services/audio/HapticSoundService';
import type { SoundService } from '../../src/services/audio/SoundService';
import type { HapticMoment, HapticsService } from '../../src/services/haptics/HapticsService';

function createRecordingServices(): {
  service: HapticSoundService;
  playedSounds: string[];
  pulses: HapticMoment[];
} {
  const playedSounds: string[] = [];
  const pulses: HapticMoment[] = [];
  let isMuted = false;
  const sound: SoundService = {
    playParticleAdded: () => playedSounds.push('particleAdded'),
    playParticleRemoved: () => playedSounds.push('particleRemoved'),
    playMistake: () => playedSounds.push('mistake'),
    playVictory: () => playedSounds.push('victory'),
    playStar: () => playedSounds.push('star'),
    playClick: () => playedSounds.push('click'),
    isMuted: () => isMuted,
    setMuted: (nextMuted) => {
      isMuted = nextMuted;
    },
  };
  const haptics: HapticsService = { pulse: (moment) => pulses.push(moment) };
  return { service: new HapticSoundService(sound, haptics), playedSounds, pulses };
}

describe('HapticSoundService', () => {
  it('vibra junto com partícula, erro e vitória', () => {
    const { service, playedSounds, pulses } = createRecordingServices();
    service.playParticleAdded(1);
    service.playMistake();
    service.playVictory();
    expect(playedSounds).toEqual(['particleAdded', 'mistake', 'victory']);
    expect(pulses).toEqual(['particleAdded', 'mistake', 'success']);
  });

  it('não vibra em cliques, estrelas e remoções', () => {
    const { service, pulses } = createRecordingServices();
    service.playClick();
    service.playStar(0);
    service.playParticleRemoved();
    expect(pulses).toEqual([]);
  });

  it('repassa o mudo para o som', () => {
    const { service } = createRecordingServices();
    service.setMuted(true);
    expect(service.isMuted()).toBe(true);
  });
});

import type { SoundService } from './SoundService';

interface ToneOptions {
  readonly frequency: number;
  readonly durationSeconds: number;
  readonly waveform: OscillatorType;
  readonly volume: number;
  readonly delaySeconds?: number;
  /** Frequência final, para glissando (deslizar o tom). */
  readonly endFrequency?: number;
}

const masterVolume = 0.35;
/** Escala pentatônica de dó: soa bem em qualquer sequência. */
const pentatonicSemitones = [0, 2, 4, 7, 9];
const baseFrequency = 392;

/**
 * Sons retrô sintetizados na hora com Web Audio: nenhum arquivo para baixar.
 * O áudio só começa após o primeiro toque (exigência dos navegadores).
 */
export class SynthesizedSoundService implements SoundService {
  private audioContext?: AudioContext;
  private muted: boolean;

  constructor(initiallyMuted: boolean) {
    this.muted = initiallyMuted;
  }

  playParticleAdded(particleCount: number): void {
    const frequency = pentatonicFrequency(particleCount - 1);
    this.playTone({ frequency, durationSeconds: 0.09, waveform: 'square', volume: 0.18 });
  }

  playParticleRemoved(): void {
    this.playTone({
      frequency: 330,
      endFrequency: 220,
      durationSeconds: 0.08,
      waveform: 'triangle',
      volume: 0.25,
    });
  }

  playMistake(): void {
    this.playTone({
      frequency: 180,
      endFrequency: 120,
      durationSeconds: 0.22,
      waveform: 'triangle',
      volume: 0.35,
    });
  }

  playVictory(): void {
    const arpeggio = [523, 659, 784, 1047];
    arpeggio.forEach((frequency, noteIndex) => {
      this.playTone({
        frequency,
        durationSeconds: noteIndex === arpeggio.length - 1 ? 0.35 : 0.12,
        waveform: 'square',
        volume: 0.2,
        delaySeconds: noteIndex * 0.1,
      });
    });
  }

  playStar(starIndex: number): void {
    this.playTone({
      frequency: 880 * Math.pow(2, (starIndex * 4) / 12),
      durationSeconds: 0.18,
      waveform: 'sine',
      volume: 0.3,
    });
  }

  playClick(): void {
    this.playTone({ frequency: 660, durationSeconds: 0.04, waveform: 'square', volume: 0.12 });
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(isMuted: boolean): void {
    this.muted = isMuted;
  }

  private playTone(options: ToneOptions): void {
    const audioContext = this.getAudioContext();
    if (this.muted || audioContext === undefined) {
      return;
    }
    const startTime = audioContext.currentTime + (options.delaySeconds ?? 0);
    const endTime = startTime + options.durationSeconds;

    const oscillator = audioContext.createOscillator();
    oscillator.type = options.waveform;
    oscillator.frequency.setValueAtTime(options.frequency, startTime);
    if (options.endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(options.endFrequency, endTime);
    }

    const volume = audioContext.createGain();
    volume.gain.setValueAtTime(options.volume * masterVolume, startTime);
    volume.gain.exponentialRampToValueAtTime(0.0001, endTime);

    oscillator.connect(volume).connect(audioContext.destination);
    oscillator.start(startTime);
    oscillator.stop(endTime);
  }

  private getAudioContext(): AudioContext | undefined {
    if (this.audioContext === undefined) {
      if (typeof AudioContext === 'undefined') {
        return undefined;
      }
      this.audioContext = new AudioContext();
    }
    if (this.audioContext.state === 'suspended') {
      void this.audioContext.resume();
    }
    return this.audioContext;
  }
}

function pentatonicFrequency(stepIndex: number): number {
  const octave = Math.floor(stepIndex / pentatonicSemitones.length) % 3;
  const semitone = pentatonicSemitones[stepIndex % pentatonicSemitones.length] ?? 0;
  return baseFrequency * Math.pow(2, (octave * 12 + semitone) / 12);
}

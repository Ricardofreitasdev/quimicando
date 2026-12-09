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
  private silentAudioElement?: HTMLAudioElement;
  private muted: boolean;

  constructor(initiallyMuted: boolean) {
    this.muted = initiallyMuted;
    this.unlockOnFirstTouch();
  }

  /**
   * iPhone: o áudio só destrava dentro do próprio evento de toque do navegador, e o
   * Phaser processa o toque depois, no loop do jogo. Por isso destravamos aqui, no
   * evento nativo, tocando um buffer mudo. Os ouvintes ficam ativos: o Safari pode
   * suspender ou interromper o áudio de novo (ligação, troca de aba, bloqueio de tela)
   * e o próximo toque o retoma.
   */
  private unlockOnFirstTouch(): void {
    if (typeof window === 'undefined') {
      return;
    }
    const unlockEvents = ['touchend', 'pointerup', 'click', 'keydown'] as const;
    const unlock = (): void => {
      requestPlaybackAudioSession();
      this.silentAudioElement ??= createSilentAudioElement();
      void this.silentAudioElement?.play().catch(() => undefined);
      const audioContext = this.getAudioContext();
      if (audioContext === undefined || audioContext.state === 'running') {
        return;
      }
      const silentSource = audioContext.createBufferSource();
      silentSource.buffer = audioContext.createBuffer(1, 1, 22050);
      silentSource.connect(audioContext.destination);
      silentSource.start(0);
    };
    for (const eventName of unlockEvents) {
      window.addEventListener(eventName, unlock, { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.silentAudioElement?.pause();
      }
    });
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
      const AudioContextConstructor =
        window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioContextConstructor === undefined) {
        return undefined;
      }
      this.audioContext = new AudioContextConstructor();
    }
    // O Safari também usa o estado "interrupted", que precisa ser retomado.
    if (this.audioContext.state !== 'running') {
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

/**
 * iOS 17+: o tipo "playback" faz o som tocar mesmo com a chave de silencioso ligada.
 */
function requestPlaybackAudioSession(): void {
  const audioSession = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (audioSession !== undefined && audioSession.type !== 'playback') {
    audioSession.type = 'playback';
  }
}

/**
 * iOS antigo: Web Audio obedece a chave de silencioso, mas um elemento <audio> tocando
 * muda a sessão para "playback" e leva o Web Audio junto. Tocamos um silêncio em laço.
 */
function createSilentAudioElement(): HTMLAudioElement | undefined {
  if (typeof Audio === 'undefined') {
    return undefined;
  }
  const silentAudioElement = new Audio(createSilentWavUrl());
  silentAudioElement.loop = true;
  silentAudioElement.setAttribute('playsinline', '');
  silentAudioElement.setAttribute('x-webkit-airplay', 'deny');
  silentAudioElement.disableRemotePlayback = true;
  return silentAudioElement;
}

/** WAV mono de 8 bits com meio segundo de silêncio, montado na hora. */
function createSilentWavUrl(): string {
  const sampleRate = 8000;
  const sampleCount = sampleRate / 2;
  const headerSize = 44;
  const wavBytes = new DataView(new ArrayBuffer(headerSize + sampleCount));
  const writeText = (offset: number, text: string): void => {
    [...text].forEach((character, index) => {
      wavBytes.setUint8(offset + index, character.charCodeAt(0));
    });
  };
  writeText(0, 'RIFF');
  wavBytes.setUint32(4, headerSize - 8 + sampleCount, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  wavBytes.setUint32(16, 16, true);
  wavBytes.setUint16(20, 1, true);
  wavBytes.setUint16(22, 1, true);
  wavBytes.setUint32(24, sampleRate, true);
  wavBytes.setUint32(28, sampleRate, true);
  wavBytes.setUint16(32, 1, true);
  wavBytes.setUint16(34, 8, true);
  writeText(36, 'data');
  wavBytes.setUint32(40, sampleCount, true);
  const silentSampleValue = 128;
  for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex += 1) {
    wavBytes.setUint8(headerSize + sampleIndex, silentSampleValue);
  }
  return URL.createObjectURL(new Blob([wavBytes.buffer], { type: 'audio/wav' }));
}

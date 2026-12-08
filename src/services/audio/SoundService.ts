/** Efeitos sonoros do jogo. As cenas só falam com esta interface. */
export interface SoundService {
  /** Partícula entrou no átomo; o tom sobe conforme a contagem. */
  playParticleAdded(particleCount: number): void;
  playParticleRemoved(): void;
  playMistake(): void;
  playVictory(): void;
  /** Estrela revelada na tela de resultado (0, 1 ou 2): cada uma mais aguda. */
  playStar(starIndex: number): void;
  playClick(): void;
  isMuted(): boolean;
  setMuted(isMuted: boolean): void;
}

/** Sem som: para testes e navegadores sem Web Audio. */
export class SilentSoundService implements SoundService {
  private muted = false;

  playParticleAdded(): void {}
  playParticleRemoved(): void {}
  playMistake(): void {}
  playVictory(): void {}
  playStar(): void {}
  playClick(): void {}

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(isMuted: boolean): void {
    this.muted = isMuted;
  }
}

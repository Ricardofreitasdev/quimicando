import type { HapticsService } from './HapticsService';

/** Sem vibração (testes, computador). */
export class NoHapticsService implements HapticsService {
  pulse(): void {
    // Nada a fazer.
  }
}

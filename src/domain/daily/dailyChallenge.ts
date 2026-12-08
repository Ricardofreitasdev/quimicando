import type { CalendarDay } from './calendarDay';

export interface AtomTarget {
  readonly targetSymbol: string;
  readonly targetMassNumber: number;
}

/** Alvos possíveis do desafio do dia: os átomos das fases, sem repetição. */
export function listDailyCandidates(levelTargets: readonly AtomTarget[]): AtomTarget[] {
  const candidatesByKey = new Map<string, AtomTarget>();
  for (const levelTarget of levelTargets) {
    const key = `${levelTarget.targetSymbol}-${levelTarget.targetMassNumber}`;
    if (!candidatesByKey.has(key)) {
      candidatesByKey.set(key, {
        targetSymbol: levelTarget.targetSymbol,
        targetMassNumber: levelTarget.targetMassNumber,
      });
    }
  }
  return [...candidatesByKey.values()];
}

/** O mesmo dia sempre sorteia o mesmo átomo, para todos os jogadores. */
export function pickDailyTarget(day: CalendarDay, candidates: readonly AtomTarget[]): AtomTarget {
  const pickedTarget = candidates[hashText(day) % candidates.length];
  if (pickedTarget === undefined) {
    throw new Error('Sem candidatos para o desafio do dia');
  }
  return pickedTarget;
}

/** Hash FNV-1a de 32 bits: espalha bem dias seguidos. */
function hashText(text: string): number {
  let hash = 0x811c9dc5;
  for (const character of text) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

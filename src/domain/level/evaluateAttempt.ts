import type { AtomComposition } from '../atom/Atom';
import type { ElementDefinition } from '../element/ElementDefinition';

export type AttemptMistake = 'wrong-proton-count' | 'wrong-neutron-count' | 'wrong-electron-count';

export interface AttemptEvaluation {
  readonly isCorrect: boolean;
  /** Ordenados por prioridade pedagógica: prótons, nêutrons, elétrons. */
  readonly mistakes: readonly AttemptMistake[];
}

export function getNeutralTargetComposition(
  targetElement: ElementDefinition,
  targetMassNumber: number,
): AtomComposition {
  if (targetMassNumber < targetElement.atomicNumber) {
    throw new RangeError(
      `Número de massa ${targetMassNumber} menor que Z=${targetElement.atomicNumber} de ${targetElement.symbol}.`,
    );
  }
  return {
    protonCount: targetElement.atomicNumber,
    neutronCount: targetMassNumber - targetElement.atomicNumber,
    electronCount: targetElement.atomicNumber,
  };
}

export function evaluateAttempt(
  attempt: AtomComposition,
  target: AtomComposition,
): AttemptEvaluation {
  const mistakes: AttemptMistake[] = [];
  if (attempt.protonCount !== target.protonCount) {
    mistakes.push('wrong-proton-count');
  }
  if (attempt.neutronCount !== target.neutronCount) {
    mistakes.push('wrong-neutron-count');
  }
  if (attempt.electronCount !== target.electronCount) {
    mistakes.push('wrong-electron-count');
  }
  return { isCorrect: mistakes.length === 0, mistakes };
}

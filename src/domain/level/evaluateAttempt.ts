import type { AtomComposition } from '../atom/Atom';
import type { ElementDefinition } from '../element/ElementDefinition';

export type AttemptMistake = 'wrong-proton-count' | 'wrong-neutron-count' | 'wrong-electron-count';

export interface AttemptEvaluation {
  readonly isCorrect: boolean;
  /** Ordenados por prioridade pedagógica: prótons, nêutrons, elétrons. */
  readonly mistakes: readonly AttemptMistake[];
}

/**
 * Partículas do alvo: prótons = Z, nêutrons = A − Z, elétrons = Z − carga.
 * Carga 0 é o átomo neutro; carga positiva é cátion, negativa é ânion.
 */
export function getTargetComposition(
  targetElement: ElementDefinition,
  targetMassNumber: number,
  targetCharge = 0,
): AtomComposition {
  if (targetMassNumber < targetElement.atomicNumber) {
    throw new RangeError(
      `Número de massa ${targetMassNumber} menor que Z=${targetElement.atomicNumber} de ${targetElement.symbol}.`,
    );
  }
  const electronCount = targetElement.atomicNumber - targetCharge;
  if (electronCount < 0) {
    throw new RangeError(
      `Carga ${targetCharge} deixa ${targetElement.symbol} com elétrons negativos.`,
    );
  }
  return {
    protonCount: targetElement.atomicNumber,
    neutronCount: targetMassNumber - targetElement.atomicNumber,
    electronCount,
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

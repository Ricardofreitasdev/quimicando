import { getElectricCharge, type AtomComposition } from '../atom/Atom';

export type IonKind = 'cation' | 'anion' | 'neutral';

/** Cátion: carga positiva (perdeu elétrons). Ânion: negativa (ganhou elétrons). */
export function classifyIon(charge: number): IonKind {
  if (charge > 0) {
    return 'cation';
  }
  return charge < 0 ? 'anion' : 'neutral';
}

/**
 * Por que os elétrons de um íon estão errados (núcleo já certo):
 * kept-neutral: montou o átomo neutro, esqueceu de tirar ou pôr elétrons;
 * wrong-direction: carga com o sinal trocado (o erro clássico "cátion ganha");
 * wrong-amount: sinal certo, quantidade errada.
 */
export type IonElectronMistake = 'kept-neutral' | 'wrong-direction' | 'wrong-amount';

export function classifyIonElectronMistake(
  attempt: AtomComposition,
  target: AtomComposition,
): IonElectronMistake {
  const attemptCharge = getElectricCharge(attempt);
  const targetCharge = getElectricCharge(target);
  if (attemptCharge === 0) {
    return 'kept-neutral';
  }
  if (Math.sign(attemptCharge) !== Math.sign(targetCharge)) {
    return 'wrong-direction';
  }
  return 'wrong-amount';
}

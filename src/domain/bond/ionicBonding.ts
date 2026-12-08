import type { BondingRole } from './valence';

/**
 * Um átomo na ligação iônica. Metal: `electronCapacity` é quanto ele pode doar.
 * Ametal: é quanto ele precisa receber para completar o octeto.
 */
export interface IonicParticipant {
  readonly role: BondingRole;
  readonly electronCapacity: number;
  readonly transferredElectrons: number;
}

export type ElectronTransferRefusal =
  | 'same-atom'
  | 'donor-is-nonmetal'
  | 'receiver-is-metal'
  | 'donor-has-no-electrons'
  | 'receiver-is-full';

export type ElectronTransferResult =
  | { readonly isAccepted: true; readonly participants: readonly IonicParticipant[] }
  | { readonly isAccepted: false; readonly refusal: ElectronTransferRefusal };

export function createIonicParticipant(
  role: BondingRole,
  electronCapacity: number,
): IonicParticipant {
  return { role, electronCapacity, transferredElectrons: 0 };
}

function hasElectronsLeftToTransfer(participant: IonicParticipant): boolean {
  return participant.transferredElectrons < participant.electronCapacity;
}

function getParticipant(
  participants: readonly IonicParticipant[],
  index: number,
): IonicParticipant {
  const participant = participants[index];
  if (participant === undefined) {
    throw new RangeError(`Átomo inexistente: ${index}`);
  }
  return participant;
}

/** Passa um elétron do metal (doador) para o ametal (receptor). */
export function transferElectron(
  participants: readonly IonicParticipant[],
  donorIndex: number,
  receiverIndex: number,
): ElectronTransferResult {
  if (donorIndex === receiverIndex) {
    return { isAccepted: false, refusal: 'same-atom' };
  }
  const donor = getParticipant(participants, donorIndex);
  const receiver = getParticipant(participants, receiverIndex);
  if (donor.role !== 'metal') {
    return { isAccepted: false, refusal: 'donor-is-nonmetal' };
  }
  if (receiver.role !== 'nonmetal') {
    return { isAccepted: false, refusal: 'receiver-is-metal' };
  }
  if (!hasElectronsLeftToTransfer(donor)) {
    return { isAccepted: false, refusal: 'donor-has-no-electrons' };
  }
  if (!hasElectronsLeftToTransfer(receiver)) {
    return { isAccepted: false, refusal: 'receiver-is-full' };
  }
  return {
    isAccepted: true,
    participants: participants.map((participant, index) =>
      index === donorIndex || index === receiverIndex
        ? { ...participant, transferredElectrons: participant.transferredElectrons + 1 }
        : participant,
    ),
  };
}

/** Carga do íon formado: metal fica positivo (perdeu), ametal fica negativo (ganhou). */
export function getIonicCharge(participant: IonicParticipant): number {
  return participant.role === 'metal'
    ? participant.transferredElectrons
    : -participant.transferredElectrons;
}

/** Índice do primeiro átomo que ainda não doou ou não recebeu tudo; undefined se completo. */
export function findIncompleteParticipant(
  participants: readonly IonicParticipant[],
): number | undefined {
  const index = participants.findIndex(hasElectronsLeftToTransfer);
  return index === -1 ? undefined : index;
}

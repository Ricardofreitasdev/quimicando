import { describe, expect, it } from 'vitest';
import {
  addBond,
  countFreeElectrons,
  evaluateMolecule,
  removeBond,
  type CovalentBond,
} from '../../src/domain/bond/covalentBonding';
import {
  createIonicParticipant,
  findIncompleteParticipant,
  getIonicCharge,
  transferElectron,
  type IonicParticipant,
} from '../../src/domain/bond/ionicBonding';
import {
  classifyBondingRole,
  countElectronsToCompleteShell,
  countValenceElectrons,
} from '../../src/domain/bond/valence';

function acceptedParticipants(
  participants: readonly IonicParticipant[],
  donorIndex: number,
  receiverIndex: number,
): readonly IonicParticipant[] {
  const result = transferElectron(participants, donorIndex, receiverIndex);
  if (!result.isAccepted) {
    throw new Error(`Transferência recusada: ${result.refusal}`);
  }
  return result.participants;
}

function acceptedBonds(
  capacities: readonly number[],
  bonds: readonly CovalentBond[],
  atomIndex: number,
  otherAtomIndex: number,
): readonly CovalentBond[] {
  const result = addBond(capacities, bonds, atomIndex, otherAtomIndex);
  if (!result.isAccepted) {
    throw new Error(`Ligação recusada: ${result.refusal}`);
  }
  return result.bonds;
}

describe('valência', () => {
  it('conta os elétrons da última camada pelo grupo', () => {
    expect(countValenceElectrons(1)).toBe(1);
    expect(countValenceElectrons(2)).toBe(2);
    expect(countValenceElectrons(13)).toBe(3);
    expect(countValenceElectrons(17)).toBe(7);
    expect(() => countValenceElectrons(8)).toThrow(RangeError);
  });

  it('dá as valências usuais: H 1, C 4, N 3, O 2, Cl 1', () => {
    expect(countElectronsToCompleteShell({ symbol: 'H', group: 1 })).toBe(1);
    expect(countElectronsToCompleteShell({ symbol: 'C', group: 14 })).toBe(4);
    expect(countElectronsToCompleteShell({ symbol: 'N', group: 15 })).toBe(3);
    expect(countElectronsToCompleteShell({ symbol: 'O', group: 16 })).toBe(2);
    expect(countElectronsToCompleteShell({ symbol: 'Cl', group: 17 })).toBe(1);
  });

  it('separa metais (doam) de ametais', () => {
    expect(classifyBondingRole({ symbol: 'Na', group: 1 })).toBe('metal');
    expect(classifyBondingRole({ symbol: 'Al', group: 13 })).toBe('metal');
    expect(classifyBondingRole({ symbol: 'H', group: 1 })).toBe('nonmetal');
    expect(classifyBondingRole({ symbol: 'O', group: 16 })).toBe('nonmetal');
  });
});

describe('ligação iônica', () => {
  const magnesiumChloride = [
    createIonicParticipant('nonmetal', 1),
    createIonicParticipant('metal', 2),
    createIonicParticipant('nonmetal', 1),
  ];

  it('forma MgCl₂ com Mg²⁺ e dois Cl⁻', () => {
    let participants = acceptedParticipants(magnesiumChloride, 1, 0);
    expect(findIncompleteParticipant(participants)).toBe(1);
    participants = acceptedParticipants(participants, 1, 2);
    expect(findIncompleteParticipant(participants)).toBeUndefined();
    expect(participants.map(getIonicCharge)).toEqual([-1, 2, -1]);
  });

  it('recusa ametal doando, metal recebendo e excessos', () => {
    expect(transferElectron(magnesiumChloride, 0, 1)).toEqual({
      isAccepted: false,
      refusal: 'donor-is-nonmetal',
    });
    const sodiumAndMagnesium = [
      createIonicParticipant('metal', 1),
      createIonicParticipant('metal', 2),
    ];
    expect(transferElectron(sodiumAndMagnesium, 0, 1)).toEqual({
      isAccepted: false,
      refusal: 'receiver-is-metal',
    });
    const afterFirst = acceptedParticipants(magnesiumChloride, 1, 0);
    expect(transferElectron(afterFirst, 1, 0)).toEqual({
      isAccepted: false,
      refusal: 'receiver-is-full',
    });
    const afterBoth = acceptedParticipants(afterFirst, 1, 2);
    expect(transferElectron(afterBoth, 1, 0)).toEqual({
      isAccepted: false,
      refusal: 'donor-has-no-electrons',
    });
  });
});

describe('ligação covalente', () => {
  it('monta H₂O com duas ligações simples', () => {
    const capacities = [1, 2, 1];
    let bonds = acceptedBonds(capacities, [], 0, 1);
    expect(evaluateMolecule(capacities, bonds)).toEqual({ kind: 'free-electrons', atomIndex: 1 });
    bonds = acceptedBonds(capacities, bonds, 1, 2);
    expect(evaluateMolecule(capacities, bonds)).toEqual({ kind: 'complete' });
  });

  it('não deixa o H fazer duas ligações', () => {
    const capacities = [1, 2, 1];
    const bonds = acceptedBonds(capacities, [], 0, 1);
    expect(addBond(capacities, bonds, 0, 2)).toEqual({
      isAccepted: false,
      refusal: 'atom-is-full',
      atomIndex: 0,
    });
  });

  it('sobe de simples para tripla no N₂ e desfaz um traço por vez', () => {
    const capacities = [3, 3];
    let bonds: readonly CovalentBond[] = [];
    for (let step = 0; step < 3; step += 1) {
      bonds = acceptedBonds(capacities, bonds, 0, 1);
    }
    expect(bonds).toEqual([{ firstAtomIndex: 0, secondAtomIndex: 1, order: 3 }]);
    expect(countFreeElectrons(capacities, bonds, 0)).toBe(0);
    expect(evaluateMolecule(capacities, bonds)).toEqual({ kind: 'complete' });
    expect(removeBond(bonds, 1, 0)).toEqual([{ firstAtomIndex: 0, secondAtomIndex: 1, order: 2 }]);
  });

  it('recusa passar da ligação tripla', () => {
    const capacities = [4, 4];
    let bonds: readonly CovalentBond[] = [];
    for (let step = 0; step < 3; step += 1) {
      bonds = acceptedBonds(capacities, bonds, 0, 1);
    }
    expect(addBond(capacities, bonds, 0, 1)).toEqual({
      isAccepted: false,
      refusal: 'maximum-order',
    });
  });

  it('aponta peças soltas mesmo com todas as camadas completas', () => {
    const capacities = [1, 1, 1, 1];
    const bonds = acceptedBonds(capacities, acceptedBonds(capacities, [], 0, 1), 2, 3);
    expect(evaluateMolecule(capacities, bonds)).toEqual({ kind: 'disconnected' });
  });
});

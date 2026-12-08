import { describe, expect, it } from 'vitest';
import {
  findNearestSide,
  layoutCovalentDots,
  layoutIonicDots,
} from '../../src/ui/bond/lewisDotLayout';

describe('pontinhos de Lewis', () => {
  it('desenha o Cl com 3 pares, 1 elétron sozinho e 1 vaga', () => {
    const dots = layoutIonicDots({
      valenceElectrons: 7,
      receivedElectrons: 0,
      donatedElectrons: 0,
      isMetal: false,
    });
    expect(dots.filter((dot) => dot.kind === 'electron')).toHaveLength(7);
    expect(dots.filter((dot) => dot.kind === 'empty')).toEqual([
      { side: 3, slot: 'second', kind: 'empty' },
    ]);
  });

  it('preenche a vaga do Cl com o elétron recebido', () => {
    const dots = layoutIonicDots({
      valenceElectrons: 7,
      receivedElectrons: 1,
      donatedElectrons: 0,
      isMetal: false,
    });
    expect(dots.some((dot) => dot.kind === 'empty')).toBe(false);
    expect(dots.filter((dot) => dot.kind === 'received')).toHaveLength(1);
  });

  it('tira do metal os elétrons doados, sem desenhar vagas', () => {
    const dots = layoutIonicDots({
      valenceElectrons: 2,
      receivedElectrons: 0,
      donatedElectrons: 1,
      isMetal: true,
    });
    expect(dots).toEqual([{ side: 0, slot: 'single', kind: 'electron' }]);
  });

  it('põe os elétrons livres do O virados para o parceiro e os pares atrás', () => {
    const dots = layoutCovalentDots({
      freeElectrons: 2,
      lonePairs: 2,
      bondedSides: [],
      towardMolecule: { x: 1, y: 0 },
    });
    expect(dots[0]).toEqual({ side: 1, slot: 'single', kind: 'electron' });
    expect(dots.filter((dot) => dot.kind === 'lonePair')).toHaveLength(4);
  });

  it('escolhe o lado mais próximo de uma direção', () => {
    expect(findNearestSide({ x: -180, y: 100 })).toBe(3);
    expect(findNearestSide({ x: 0, y: 170 })).toBe(2);
  });
});

/**
 * Onde desenhar os elétrons de valência em volta de um símbolo (notação de Lewis).
 * Sem Phaser: só decide lado e posição; a cena converte em coordenadas.
 */

/** Lados em volta do símbolo: 0 cima, 1 direita, 2 baixo, 3 esquerda. */
export type LewisSide = 0 | 1 | 2 | 3;

/** single: elétron sozinho no meio do lado; first/second: as duas posições de um par. */
export type LewisSlot = 'single' | 'first' | 'second';

/**
 * electron: elétron de valência do próprio átomo.
 * received: elétron que veio de outro átomo (ligação iônica).
 * empty: vaga que falta para o octeto (ligação iônica).
 * lonePair: par que não participa de ligação (ligação covalente).
 */
export type LewisDotKind = 'electron' | 'received' | 'empty' | 'lonePair';

export interface LewisDot {
  readonly side: LewisSide;
  readonly slot: LewisSlot;
  readonly kind: LewisDotKind;
}

export interface ScreenDirection {
  readonly x: number;
  readonly y: number;
}

const allSides: readonly LewisSide[] = [0, 1, 2, 3];
const sideDirections: Readonly<Record<LewisSide, ScreenDirection>> = {
  0: { x: 0, y: -1 },
  1: { x: 1, y: 0 },
  2: { x: 0, y: 1 },
  3: { x: -1, y: 0 },
};

export function getSideDirection(side: LewisSide): ScreenDirection {
  return sideDirections[side];
}

/** Lado mais próximo de uma direção na tela (y cresce para baixo). */
export function findNearestSide(direction: ScreenDirection): LewisSide {
  if (Math.abs(direction.x) >= Math.abs(direction.y)) {
    return direction.x >= 0 ? 1 : 3;
  }
  return direction.y >= 0 ? 2 : 0;
}

interface OctetPlace {
  readonly side: LewisSide;
  readonly isSecond: boolean;
}

/** Ordem de preenchimento de Lewis: um elétron por lado e só depois os pares. */
const octetFillOrder: readonly OctetPlace[] = [
  ...allSides.map((side) => ({ side, isSecond: false })),
  ...allSides.map((side) => ({ side, isSecond: true })),
];

/**
 * Átomo na ligação iônica: os próprios elétrons, os recebidos e as vagas do octeto.
 * Metal: só os elétrons que ainda não doou, sem vagas.
 */
export function layoutIonicDots(options: {
  readonly valenceElectrons: number;
  readonly receivedElectrons: number;
  readonly donatedElectrons: number;
  readonly isMetal: boolean;
}): readonly LewisDot[] {
  const ownElectrons = options.valenceElectrons - options.donatedElectrons;
  const shownPlaces = octetFillOrder.slice(
    0,
    options.isMetal ? ownElectrons : octetFillOrder.length,
  );
  const pairedSides = new Set(
    shownPlaces.filter((place) => place.isSecond).map((place) => place.side),
  );
  return shownPlaces.map((place, position) => {
    let kind: LewisDotKind = 'empty';
    if (position < ownElectrons) {
      kind = 'electron';
    } else if (position < ownElectrons + options.receivedElectrons) {
      kind = 'received';
    }
    let slot: LewisSlot = 'single';
    if (pairedSides.has(place.side)) {
      slot = place.isSecond ? 'second' : 'first';
    }
    return { side: place.side, slot, kind };
  });
}

/**
 * Átomo na ligação covalente: os lados das ligações ficam livres para os traços;
 * os elétrons livres vão nos lados que apontam para dentro da molécula e os pares, no resto.
 */
export function layoutCovalentDots(options: {
  readonly freeElectrons: number;
  readonly lonePairs: number;
  readonly bondedSides: readonly LewisSide[];
  readonly towardMolecule: ScreenDirection;
}): readonly LewisDot[] {
  const preferredSides = [...allSides].sort(
    (firstSide, secondSide) =>
      alignment(secondSide, options.towardMolecule) - alignment(firstSide, options.towardMolecule),
  );
  const openSides = preferredSides.filter((side) => !options.bondedSides.includes(side));
  // Se faltar lado livre, os elétrons dividem um lado já usado.
  const sideQueue = [...openSides, ...preferredSides];
  const takeNextSide = (): LewisSide => sideQueue.shift() ?? 0;
  const dots: LewisDot[] = [];
  for (let electronIndex = 0; electronIndex < options.freeElectrons; electronIndex += 1) {
    dots.push({ side: takeNextSide(), slot: 'single', kind: 'electron' });
  }
  for (let pairIndex = 0; pairIndex < options.lonePairs; pairIndex += 1) {
    const side = takeNextSide();
    dots.push(
      { side, slot: 'first', kind: 'lonePair' },
      { side, slot: 'second', kind: 'lonePair' },
    );
  }
  return dots;
}

function alignment(side: LewisSide, direction: ScreenDirection): number {
  const sideDirection = sideDirections[side];
  return sideDirection.x * direction.x + sideDirection.y * direction.y;
}

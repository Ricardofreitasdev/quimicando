/**
 * Bóris em pixel art: gera a grade de pixels de cada expressão.
 * Só importa tipos, para ser usado também pelo script
 * scripts/generate-brand-images.mjs, que gera favicon e ícones.
 */
import type { MascotSkinId } from '../../domain/progression/mascotSkins';

export type BorisMood = 'idle' | 'curious' | 'happy' | 'sad' | 'celebrating';

export interface BorisFace {
  readonly mood: BorisMood;
  readonly isBlinking: boolean;
  /** 0 = esquerda/cima, 1 = centro, 2 = direita/baixo. */
  readonly lookX: 0 | 1 | 2;
  readonly lookY: 0 | 1 | 2;
}

export interface PixelGrid {
  readonly width: number;
  readonly height: number;
  /** Cor '#rrggbb' de cada pixel, linha a linha; null = transparente. */
  readonly pixels: readonly (string | null)[];
}

export const borisPalette = {
  outline: '#2a1640',
  eyeWhite: '#ffffff',
  ink: '#1f2a44',
  orbit: '#00f0ff',
  electron: '#00f0ff',
  electronShine: '#c8fdff',
} as const;

interface SkinPalette {
  readonly body: string;
  readonly bodyLight: string;
  readonly bodyShade: string;
  readonly shine: string;
  readonly cheek: string;
}

/** Cores do corpo de cada visual; contorno, olhos e órbita são sempre iguais. */
export const borisSkinPalettes: Readonly<Record<MascotSkinId, SkinPalette>> = {
  classic: {
    body: '#ff8a4c',
    bodyLight: '#ffb27f',
    bodyShade: '#e0662e',
    shine: '#ffe2cc',
    cheek: '#ff6b8a',
  },
  lime: {
    body: '#8be04a',
    bodyLight: '#b8f27f',
    bodyShade: '#5aa82a',
    shine: '#e6ffd0',
    cheek: '#ff6b8a',
  },
  violet: {
    body: '#a46bff',
    bodyLight: '#c9a3ff',
    bodyShade: '#7a43d6',
    shine: '#efe2ff',
    cheek: '#ff6b8a',
  },
  rose: {
    body: '#ff6fb5',
    bodyLight: '#ffa6d4',
    bodyShade: '#d6438f',
    shine: '#ffe0f0',
    cheek: '#ff2f6d',
  },
  gold: {
    body: '#ffd23f',
    bodyLight: '#ffe98a',
    bodyShade: '#d9a514',
    shine: '#fff8d6',
    cheek: '#ff8a4c',
  },
  ruby: {
    body: '#ff4d6d',
    bodyLight: '#ff8fa3',
    bodyShade: '#c9184a',
    shine: '#ffe0e6',
    cheek: '#ffd23f',
  },
  silver: {
    body: '#c9d3e6',
    bodyLight: '#eef2fa',
    bodyShade: '#8a97b8',
    shine: '#ffffff',
    cheek: '#ff6b8a',
  },
  emerald: {
    body: '#2ee6a6',
    bodyLight: '#8ff5cf',
    bodyShade: '#16a879',
    shine: '#e0fff3',
    cheek: '#ff6b8a',
  },
  diamond: {
    body: '#7fe9ff',
    bodyLight: '#c8f7ff',
    bodyShade: '#3fb4d9',
    shine: '#ffffff',
    cheek: '#ff2bd6',
  },
};

export const borisGridWidth = 35;
export const borisGridHeight = 23;
export const borisCenterX = 17;
export const borisCenterY = 11;
export const borisOrbit = { horizontalRadius: 15.5, verticalRadius: 4.6, tiltRadians: -0.35 };

const bodyRadius = 9.4;
const eyeColumns = { left: -6, right: 3 } as const;
const eyeTop = -4;
const eyeSize = 4;

type Point = readonly [number, number];

export const neutralBorisFace: BorisFace = {
  mood: 'idle',
  isBlinking: false,
  lookX: 1,
  lookY: 1,
};

export function drawBorisPixels(face: BorisFace, skinId: MascotSkinId = 'classic'): PixelGrid {
  const skin = borisSkinPalettes[skinId];
  const pixels: (string | null)[] = new Array(borisGridWidth * borisGridHeight).fill(null);
  const paint = (offsetX: number, offsetY: number, color: string): void => {
    const gridX = borisCenterX + offsetX;
    const gridY = borisCenterY + offsetY;
    if (gridX >= 0 && gridX < borisGridWidth && gridY >= 0 && gridY < borisGridHeight) {
      pixels[gridY * borisGridWidth + gridX] = color;
    }
  };
  const paintAll = (points: readonly Point[], color: string): void => {
    for (const [offsetX, offsetY] of points) {
      paint(offsetX, offsetY, color);
    }
  };

  paintOrbit(paint);
  paintBodyWithOutline(skin, paint);
  paintAll(
    [
      [-6, -7],
      [-5, -7],
      [-7, -6],
      [-6, -6],
    ],
    skin.shine,
  );
  paintAll(
    [
      [-8, 1],
      [-7, 1],
      [7, 1],
      [8, 1],
    ],
    skin.cheek,
  );
  paintEyes(face, paint);
  paintAll(mouthPixels(face.mood), borisPalette.ink);
  if (face.mood === 'happy' || face.mood === 'celebrating') {
    paintAll(
      [
        [-1, 3],
        [0, 3],
        [1, 3],
      ],
      skin.cheek,
    );
  }

  return { width: borisGridWidth, height: borisGridHeight, pixels };
}

/** Elétron: um "+" de 3×3 pixels com brilho no centro. */
export function drawElectronPixels(): PixelGrid {
  const electron = borisPalette.electron;
  return {
    width: 3,
    height: 3,
    pixels: [
      null,
      electron,
      null,
      electron,
      borisPalette.electronShine,
      electron,
      null,
      electron,
      null,
    ],
  };
}

function isInsideBody(offsetX: number, offsetY: number): boolean {
  return offsetX * offsetX + offsetY * offsetY <= bodyRadius * bodyRadius;
}

function paintBodyWithOutline(
  skin: SkinPalette,
  paint: (x: number, y: number, color: string) => void,
): void {
  const reach = Math.ceil(bodyRadius) + 1;
  for (let offsetY = -reach; offsetY <= reach; offsetY += 1) {
    for (let offsetX = -reach; offsetX <= reach; offsetX += 1) {
      if (isInsideBody(offsetX, offsetY)) {
        paint(offsetX, offsetY, bodyShadeColor(skin, offsetX, offsetY));
        continue;
      }
      const touchesBody =
        isInsideBody(offsetX + 1, offsetY) ||
        isInsideBody(offsetX - 1, offsetY) ||
        isInsideBody(offsetX, offsetY + 1) ||
        isInsideBody(offsetX, offsetY - 1);
      if (touchesBody) {
        paint(offsetX, offsetY, borisPalette.outline);
      }
    }
  }
}

/** Luz vindo de cima à esquerda: borda clara no alto, sombra embaixo à direita. */
function bodyShadeColor(skin: SkinPalette, offsetX: number, offsetY: number): string {
  const diagonal = offsetX + offsetY;
  if (diagonal >= 8) {
    return skin.bodyShade;
  }
  if (diagonal <= -9) {
    return skin.bodyLight;
  }
  return skin.body;
}

/** Órbita desenhada atrás do corpo (o corpo é pintado por cima). */
function paintOrbit(paint: (x: number, y: number, color: string) => void): void {
  const sampleCount = 220;
  for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex += 1) {
    const [offsetX, offsetY] = orbitPoint((sampleIndex / sampleCount) * Math.PI * 2);
    paint(Math.round(offsetX), Math.round(offsetY), borisPalette.orbit);
  }
}

/** Ponto da órbita inclinada para o ângulo dado, relativo ao centro do Bóris. */
export function orbitPoint(angle: number): Point {
  const { horizontalRadius, verticalRadius, tiltRadians } = borisOrbit;
  const ellipseX = Math.cos(angle) * horizontalRadius;
  const ellipseY = Math.sin(angle) * verticalRadius;
  return [
    ellipseX * Math.cos(tiltRadians) - ellipseY * Math.sin(tiltRadians),
    ellipseX * Math.sin(tiltRadians) + ellipseY * Math.cos(tiltRadians),
  ];
}

function paintEyes(face: BorisFace, paint: (x: number, y: number, color: string) => void): void {
  for (const eyeLeft of [eyeColumns.left, eyeColumns.right]) {
    const eyeRight = eyeLeft + eyeSize - 1;

    if (face.mood === 'celebrating') {
      for (const [offsetX, offsetY] of [
        [eyeLeft, -2],
        [eyeLeft + 1, -3],
        [eyeLeft + 2, -3],
        [eyeRight, -2],
      ] as const) {
        paint(offsetX, offsetY, borisPalette.ink);
      }
      continue;
    }

    if (face.isBlinking) {
      for (let offsetX = eyeLeft; offsetX <= eyeRight; offsetX += 1) {
        paint(offsetX, -2, borisPalette.ink);
      }
      continue;
    }

    const eyeBottom = eyeTop + eyeSize - 1;
    for (let offsetY = eyeTop; offsetY <= eyeBottom; offsetY += 1) {
      for (let offsetX = eyeLeft; offsetX <= eyeRight; offsetX += 1) {
        // Sem as quinas, o olho fica redondo.
        const isCorner =
          (offsetY === eyeTop || offsetY === eyeBottom) &&
          (offsetX === eyeLeft || offsetX === eyeRight);
        if (!isCorner) {
          paint(offsetX, offsetY, borisPalette.eyeWhite);
        }
      }
    }
    for (let pupilY = 0; pupilY < 2; pupilY += 1) {
      for (let pupilX = 0; pupilX < 2; pupilX += 1) {
        paint(eyeLeft + face.lookX + pupilX, eyeTop + face.lookY + pupilY, borisPalette.ink);
      }
    }

    if (face.mood === 'sad') {
      const isLeftEye = eyeLeft === eyeColumns.left;
      const innerX = isLeftEye ? eyeRight : eyeLeft;
      const outerX = isLeftEye ? eyeLeft : eyeRight;
      const towardInner = isLeftEye ? 1 : -1;
      paint(outerX, -5, borisPalette.ink);
      paint(outerX + towardInner, -5, borisPalette.ink);
      paint(innerX - towardInner, -6, borisPalette.ink);
      paint(innerX, -6, borisPalette.ink);
    }
  }
}

function mouthPixels(mood: BorisMood): readonly Point[] {
  switch (mood) {
    case 'idle':
      return [
        [-2, 2],
        [2, 2],
        [-1, 3],
        [0, 3],
        [1, 3],
      ];
    case 'curious':
      return [
        [-1, 2],
        [0, 2],
        [1, 2],
        [-1, 3],
        [0, 3],
        [1, 3],
      ];
    case 'happy':
    case 'celebrating':
      return [
        [-3, 2],
        [-2, 2],
        [-1, 2],
        [0, 2],
        [1, 2],
        [2, 2],
        [3, 2],
        [-2, 3],
        [2, 3],
        [-1, 4],
        [0, 4],
        [1, 4],
      ];
    case 'sad':
      return [
        [-1, 3],
        [0, 3],
        [1, 3],
        [-2, 4],
        [2, 4],
      ];
  }
}

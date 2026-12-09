import Phaser from 'phaser';
import { defaultMinimumTouchSize } from './Button';

interface SegmentEnd {
  readonly x: number;
  readonly y: number;
}

/** Comprimento mínimo da área de toque ao longo da ligação. */
const minimumAlongLength = 40;

/**
 * Área de toque de uma ligação: um retângulo girado ao longo da linha, que não invade
 * os átomos das pontas (endTrim) e é largo o bastante para o dedo.
 */
export function createBondTouchZone(
  scene: Phaser.Scene,
  from: SegmentEnd,
  to: SegmentEnd,
  endTrim: number,
): Phaser.GameObjects.Zone {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const alongLength = Math.max(length - endTrim * 2, minimumAlongLength);
  return scene.add
    .zone((from.x + to.x) / 2, (from.y + to.y) / 2, alongLength, defaultMinimumTouchSize)
    .setRotation(Math.atan2(to.y - from.y, to.x - from.x))
    .setInteractive({ useHandCursor: true });
}

import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../config/theme';
import type { ParticleCountKey } from '../domain/level/guideSteps';
import { particleAppearances } from './particleAppearance';

/** Bolinha da partícula com o sinal da carga (o nêutron fica liso: não tem carga). */
export function createParticleIcon(
  scene: Phaser.Scene,
  positionX: number,
  positionY: number,
  radius: number,
  particleKey: ParticleCountKey,
): Phaser.GameObjects.Container {
  const appearance = particleAppearances[particleKey];
  const circle = scene.add
    .circle(0, 0, radius, toColorNumber(appearance.color))
    .setStrokeStyle(Math.max(2, radius * 0.06), 0xffffff, 0.7);
  const chargeSymbol = scene.add
    .text(0, 0, appearance.chargeSymbol, {
      fontFamily,
      fontSize: `${Math.round(radius * 1.1)}px`,
      fontStyle: 'bold',
      color: themeColors.background,
    })
    .setOrigin(0.5);
  return scene.add.container(positionX, positionY, [circle, chargeSymbol]);
}

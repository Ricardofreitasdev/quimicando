import Phaser from 'phaser';
import { themeColors, toColorNumber } from '../config/theme';
import { centerDesignArea, getDesignSize } from './layout';

const gridSpacing = 64;
const starCount = 400;
const backgroundDepth = -100;
/** Margem além da área de design, para cobrir telas ultralargas e celulares em pé. */
const coverageMultiplier = 2;

/**
 * Fundo neon (degradê escuro, grade sutil, estrelas) que cobre a tela toda,
 * e centraliza a área de design na tela expandida.
 */
export function drawSceneBackground(scene: Phaser.Scene): void {
  centerDesignArea(scene);
  const { width: designWidth, height: designHeight } = getDesignSize();
  const left = -designWidth * coverageMultiplier;
  const top = -designHeight * coverageMultiplier;
  const right = designWidth * (coverageMultiplier + 1);
  const bottom = designHeight * (coverageMultiplier + 1);
  const graphics = scene.add.graphics().setDepth(backgroundDepth);

  graphics.fillStyle(toColorNumber(themeColors.background), 1);
  graphics.fillRect(left, top, right - left, bottom - top);
  // Degradê único da área de design para fora, sem emenda visível nas bordas da tela.
  graphics.fillGradientStyle(0x0b0f1f, 0x0b0f1f, 0x16103a, 0x0a1a2f, 1, 1, 1, 1);
  graphics.fillRect(left, 0, right - left, designHeight);
  graphics.fillStyle(0x0a1a2f, 1);
  graphics.fillRect(left, designHeight, right - left, bottom - designHeight);

  graphics.lineStyle(1, toColorNumber(themeColors.primary), 0.05);
  for (let lineX = left; lineX <= right; lineX += gridSpacing) {
    graphics.lineBetween(lineX, top, lineX, bottom);
  }
  for (let lineY = top; lineY <= bottom; lineY += gridSpacing) {
    graphics.lineBetween(left, lineY, right, lineY);
  }

  for (let starIndex = 0; starIndex < starCount; starIndex += 1) {
    graphics.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.1, 0.45));
    graphics.fillCircle(
      Phaser.Math.Between(left, right),
      Phaser.Math.Between(top, bottom),
      Phaser.Math.FloatBetween(0.6, 1.6),
    );
  }
}

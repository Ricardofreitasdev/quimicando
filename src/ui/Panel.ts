import Phaser from 'phaser';
import { themeColors, toColorNumber } from '../config/theme';

export interface PanelOptions {
  readonly borderColor?: string;
  readonly cornerRadius?: number;
  /** Opacidade do fundo; painéis por cima de tudo (resultado) usam 1. */
  readonly surfaceAlpha?: number;
}

const shadowOffset = 4;
const shadowAlpha = 0.35;
const surfaceAlpha = 0.88;

/** Painel escuro translúcido com borda e cantos arredondados, centralizado em (centerX, centerY). */
export function createPanel(
  scene: Phaser.Scene,
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  options: PanelOptions = {},
): Phaser.GameObjects.Graphics {
  const cornerRadius = options.cornerRadius ?? 20;
  const left = centerX - width / 2;
  const top = centerY - height / 2;
  const graphics = scene.add.graphics();

  graphics.fillStyle(toColorNumber(themeColors.shadow), shadowAlpha);
  graphics.fillRoundedRect(left, top + shadowOffset, width, height, cornerRadius);
  graphics.fillStyle(toColorNumber(themeColors.surface), options.surfaceAlpha ?? surfaceAlpha);
  graphics.fillRoundedRect(left, top, width, height, cornerRadius);
  graphics.lineStyle(2, toColorNumber(options.borderColor ?? themeColors.border), 1);
  graphics.strokeRoundedRect(left, top, width, height, cornerRadius);

  return graphics;
}

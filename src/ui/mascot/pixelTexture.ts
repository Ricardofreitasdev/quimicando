import Phaser from 'phaser';
import type { PixelGrid } from './borisPixelArt';

/** Cria (uma vez) uma textura 1:1 a partir da grade, com filtro "nearest" para pixels nítidos. */
export function ensurePixelTexture(scene: Phaser.Scene, textureKey: string, grid: PixelGrid): void {
  if (scene.textures.exists(textureKey)) {
    return;
  }
  const canvasTexture = scene.textures.createCanvas(textureKey, grid.width, grid.height);
  if (canvasTexture === null) {
    throw new Error(`Não foi possível criar a textura ${textureKey}`);
  }
  const context = canvasTexture.getContext();
  grid.pixels.forEach((color, pixelIndex) => {
    if (color === null) {
      return;
    }
    context.fillStyle = color;
    context.fillRect(pixelIndex % grid.width, Math.floor(pixelIndex / grid.width), 1, 1);
  });
  canvasTexture.refresh();
  canvasTexture.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

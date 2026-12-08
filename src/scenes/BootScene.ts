import Phaser from 'phaser';
import { SceneKeys } from '../config/sceneKeys';
import { textureKeys } from '../config/theme';

const sparkTextureSize = 16;

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Boot);
  }

  preload(): void {
    // Todos os assets do jogo serão carregados aqui, nunca no meio de uma fase.
  }

  create(): void {
    this.generateSparkTexture();
    this.scene.start(SceneKeys.Menu);
  }

  /** Textura simples gerada em código para as partículas de comemoração. */
  private generateSparkTexture(): void {
    const sparkRadius = sparkTextureSize / 2;
    const graphics = this.add.graphics();
    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(sparkRadius, sparkRadius, sparkRadius);
    graphics.generateTexture(textureKeys.spark, sparkTextureSize, sparkTextureSize);
    graphics.destroy();
  }
}

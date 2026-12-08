import Phaser from 'phaser';
import { AlbumScene } from '../scenes/AlbumScene';
import { AtomBuilderScene } from '../scenes/AtomBuilderScene';
import { BootScene } from '../scenes/BootScene';
import { LevelSelectScene } from '../scenes/LevelSelectScene';
import { MenuScene } from '../scenes/MenuScene';
import { ParticleIntroScene } from '../scenes/ParticleIntroScene';
import { designHeight, designWidth } from '../ui/layout';
import { themeColors } from './theme';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: themeColors.background,
  scale: {
    mode: Phaser.Scale.EXPAND,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: designWidth,
    height: designHeight,
  },
  scene: [BootScene, MenuScene, ParticleIntroScene, LevelSelectScene, AtomBuilderScene, AlbumScene],
};

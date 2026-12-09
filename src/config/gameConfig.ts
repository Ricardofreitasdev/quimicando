import Phaser from 'phaser';
import { AlbumScene } from '../scenes/AlbumScene';
import { AtomBuilderScene } from '../scenes/AtomBuilderScene';
import { BondBuilderScene } from '../scenes/BondBuilderScene';
import { CarbonChainScene } from '../scenes/CarbonChainScene';
import { BootScene } from '../scenes/BootScene';
import { LevelSelectScene } from '../scenes/LevelSelectScene';
import { MenuScene } from '../scenes/MenuScene';
import { ParticleIntroScene } from '../scenes/ParticleIntroScene';
import { getDesignSize } from '../ui/layout';
import { themeColors } from './theme';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: themeColors.background,
  // O som é todo do SynthesizedSoundService. Sem isto o Phaser cria um segundo
  // AudioContext, que no iPhone disputa a sessão de áudio com o nosso.
  audio: { noAudio: true },
  scale: {
    mode: Phaser.Scale.EXPAND,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: getDesignSize().width,
    height: getDesignSize().height,
  },
  scene: [
    BootScene,
    MenuScene,
    ParticleIntroScene,
    LevelSelectScene,
    AtomBuilderScene,
    BondBuilderScene,
    CarbonChainScene,
    AlbumScene,
  ],
};

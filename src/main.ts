import '@fontsource-variable/nunito';
import Phaser from 'phaser';
import { gameConfig } from './config/gameConfig';

/** O canvas só desenha com a fonte se ela já estiver carregada. */
async function loadGameFonts(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('400 20px "Nunito Variable"'),
      document.fonts.load('800 20px "Nunito Variable"'),
    ]);
  } catch {
    // Sem a fonte, o jogo usa a fonte do sistema.
  }
}

await loadGameFonts();
new Phaser.Game(gameConfig);

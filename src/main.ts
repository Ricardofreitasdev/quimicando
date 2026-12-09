import '@fontsource-variable/nunito';
import Phaser from 'phaser';
import { gameConfig } from './config/gameConfig';
import { renderTextAtResolution } from './ui/crispText';
import { getRenderScale, watchOrientationChanges } from './ui/layout';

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

/** Em portais (Poki, CrazyGames) o jogo roda num iframe: a página mostra só o jogo. */
function markEmbeddedPage(): void {
  if (window.self !== window.top) {
    document.documentElement.classList.add('is-embedded');
  }
}

markEmbeddedPage();
await loadGameFonts();
renderTextAtResolution(getRenderScale());
const game = new Phaser.Game(gameConfig);
watchOrientationChanges(game);

// Só em desenvolvimento: abrir cenas direto pelo console para conferir layouts.
if (import.meta.env.DEV) {
  (window as Window & { quimicandoGame?: Phaser.Game }).quimicandoGame = game;
}

import { Game } from './game';
import { installAPI } from './api';

async function main() {
  const root = document.getElementById('root');
  if (!root) {
    console.error('Root element not found');
    return;
  }

  const game = new Game(root);
  await game.init();
  installAPI(game);
  game.start();
}

main().catch(console.error);

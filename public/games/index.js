import { mountBoardGame } from './board.js';
import { mountWordGame } from './words.js';
import { mountQuickGame } from './quick.js';
import { mountRacingGame } from './racing.js';
import { mountSportsGame } from './sports.js';

const BOARD_GAMES = new Set(['tictactoe', 'connect4', 'checkers', 'chess', 'ludo', 'battleship']);
const WORD_GAMES = new Set(['wordduel', 'wordscramble', 'guesstheword']);
const QUICK_GAMES = new Set(['rps', 'memory', 'reaction']);
const RACING_GAMES = new Set(['carracing', 'bikeracing', 'pong', 'airhockey', 'tron']);
const SPORTS_GAMES = new Set(['football', 'cycling', 'shooting']);

export function mountGame(gameId, container, ctx) {
  container.innerHTML = '';
  if (BOARD_GAMES.has(gameId)) return mountBoardGame(gameId, container, ctx);
  if (WORD_GAMES.has(gameId)) return mountWordGame(gameId, container, ctx);
  if (QUICK_GAMES.has(gameId)) return mountQuickGame(gameId, container, ctx);
  if (RACING_GAMES.has(gameId)) return mountRacingGame(gameId, container, ctx);
  if (SPORTS_GAMES.has(gameId)) return mountSportsGame(gameId, container, ctx);
  return { update() {}, destroy() {} };
}

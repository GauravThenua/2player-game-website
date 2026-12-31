import {
  createTicTacToe, actionTicTacToe,
  createConnect4, actionConnect4,
  createCheckers, actionCheckers,
  createChess, actionChess,
  createLudo, actionLudo,
  createBattleship, actionBattleship,
} from './board.js';

import {
  createWordDuel, actionWordDuel,
  createWordScramble, actionWordScramble, tickWordScramble,
  createGuessTheWord, actionGuessTheWord,
} from './words.js';

import {
  createRps, actionRps, tickRps,
  createMemory, actionMemory, tickMemory,
  createReaction, actionReaction, tickReaction,
} from './quick.js';

import {
  createFootball, inputFootball, tickFootball,
  createCycling, inputCycling, tickCycling,
  createShooting, inputShooting, tickShooting,
} from './sports.js';

import {
  createCarRacing, inputCarRacing, tickCarRacing,
  createBikeRacing, inputBikeRacing, tickBikeRacing,
  createPong, inputPong, tickPong,
  createAirHockey, inputAirHockey, tickAirHockey,
  createTron, inputTron, tickTron,
} from './racing.js';

const CREATORS = {
  tictactoe: createTicTacToe,
  connect4: createConnect4,
  checkers: createCheckers,
  chess: createChess,
  ludo: createLudo,
  battleship: createBattleship,
  wordduel: createWordDuel,
  wordscramble: createWordScramble,
  guesstheword: createGuessTheWord,
  rps: createRps,
  memory: createMemory,
  reaction: createReaction,
  carracing: createCarRacing,
  bikeracing: createBikeRacing,
  pong: createPong,
  airhockey: createAirHockey,
  tron: createTron,
  football: createFootball,
  cycling: createCycling,
  shooting: createShooting,
};

const ACTIONS = {
  tictactoe: actionTicTacToe,
  connect4: actionConnect4,
  checkers: actionCheckers,
  chess: actionChess,
  ludo: actionLudo,
  battleship: actionBattleship,
  wordduel: actionWordDuel,
  wordscramble: actionWordScramble,
  guesstheword: actionGuessTheWord,
  rps: actionRps,
  memory: actionMemory,
  reaction: actionReaction,
};

const INPUTS = {
  carracing: inputCarRacing,
  bikeracing: inputBikeRacing,
  pong: inputPong,
  airhockey: inputAirHockey,
  tron: inputTron,
  football: inputFootball,
  cycling: inputCycling,
  shooting: inputShooting,
};

const TICKS = {
  wordscramble: tickWordScramble,
  rps: tickRps,
  memory: tickMemory,
  reaction: tickReaction,
  carracing: tickCarRacing,
  bikeracing: tickBikeRacing,
  pong: tickPong,
  airhockey: tickAirHockey,
  tron: tickTron,
  football: tickFootball,
  cycling: tickCycling,
  shooting: tickShooting,
};

export function createGameEngine(gameId, room, opts = {}) {
  const fn = CREATORS[gameId] || createTicTacToe;
  return fn(room, opts);
}

export function handleGameAction(room, slot, payload) {
  const fn = ACTIONS[room.gameId];
  if (!fn) return false;
  return Boolean(fn(room.gameState, slot, payload, room));
}

export function handleGameInput(room, slot, payload) {
  const fn = INPUTS[room.gameId];
  if (!fn) return false;
  return Boolean(fn(room.gameState, slot, payload, room));
}

export function tickGame(room, dt, now) {
  const fn = TICKS[room.gameId];
  if (!fn) return false;
  return Boolean(fn(room.gameState, dt, now, room));
}

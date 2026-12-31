import { Chess } from 'chess.js';

// ==================== TIC TAC TOE ====================
const TTT_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function createTicTacToe(_room, opts = {}) {
  const starter = opts.prevState ? (opts.prevState.starter === 0 ? 1 : 0) : 0;
  return {
    type: 'tictactoe',
    status: 'playing',
    starter,
    turn: starter,
    board: Array(9).fill(null),
    winLine: null,
    winner: null,
    lastMove: null,
  };
}

export function actionTicTacToe(state, slot, payload) {
  if (state.status !== 'playing' || state.turn !== slot) return false;
  const idx = Number(payload?.idx);
  if (!Number.isInteger(idx) || idx < 0 || idx > 8) return false;
  if (state.board[idx] !== null) return false;

  state.board[idx] = slot;
  state.lastMove = idx;

  for (const line of TTT_LINES) {
    const [a, b, c] = line;
    if (state.board[a] !== null && state.board[a] === state.board[b] && state.board[a] === state.board[c]) {
      state.status = 'finished';
      state.winner = slot;
      state.winLine = line;
      return true;
    }
  }

  if (state.board.every((cell) => cell !== null)) {
    state.status = 'finished';
    state.winner = 'draw';
    return true;
  }

  state.turn = slot === 0 ? 1 : 0;
  return true;
}

// ==================== CONNECT FOUR ====================
const C4_ROWS = 6;
const C4_COLS = 7;

export function createConnect4(_room, opts = {}) {
  const starter = opts.prevState ? (opts.prevState.starter === 0 ? 1 : 0) : 0;
  return {
    type: 'connect4',
    status: 'playing',
    starter,
    turn: starter,
    board: Array.from({ length: C4_ROWS }, () => Array(C4_COLS).fill(null)),
    winCells: null,
    winner: null,
    lastMove: null,
  };
}

function findC4Win(board, r, c, slot) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    const cells = [[r, c]];
    for (const sign of [1, -1]) {
      let nr = r + dr * sign;
      let nc = c + dc * sign;
      while (nr >= 0 && nr < C4_ROWS && nc >= 0 && nc < C4_COLS && board[nr][nc] === slot) {
        cells.push([nr, nc]);
        nr += dr * sign;
        nc += dc * sign;
      }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

export function actionConnect4(state, slot, payload) {
  if (state.status !== 'playing' || state.turn !== slot) return false;
  const col = Number(payload?.col);
  if (!Number.isInteger(col) || col < 0 || col >= C4_COLS) return false;

  let dropRow = -1;
  for (let r = C4_ROWS - 1; r >= 0; r--) {
    if (state.board[r][col] === null) {
      dropRow = r;
      break;
    }
  }
  if (dropRow === -1) return false;

  state.board[dropRow][col] = slot;
  state.lastMove = { r: dropRow, c: col, slot, seq: (state.lastMove?.seq || 0) + 1 };

  const win = findC4Win(state.board, dropRow, col, slot);
  if (win) {
    state.status = 'finished';
    state.winner = slot;
    state.winCells = win;
    return true;
  }

  if (state.board[0].every((cell) => cell !== null)) {
    state.status = 'finished';
    state.winner = 'draw';
    return true;
  }

  state.turn = slot === 0 ? 1 : 0;
  return true;
}

// ==================== CHECKERS ====================
function initCheckersBoard() {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) board[r][c] = { owner: 1, king: false };
    }
  }
  for (let r = 5; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) board[r][c] = { owner: 0, king: false };
    }
  }
  return board;
}

function getCheckersPieceMoves(board, r, c) {
  const p = board[r][c];
  if (!p) return { moves: [], captures: [] };
  const dirs = p.king ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : p.owner === 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
  const moves = [];
  const captures = [];
  for (const [dr, dc] of dirs) {
    const mr = r + dr;
    const mc = c + dc;
    if (mr >= 0 && mr < 8 && mc >= 0 && mc < 8) {
      if (!board[mr][mc]) {
        moves.push({ from: [r, c], to: [mr, mc], capture: null });
      } else if (board[mr][mc].owner !== p.owner) {
        const jr = r + dr * 2;
        const jc = c + dc * 2;
        if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !board[jr][jc]) {
          captures.push({ from: [r, c], to: [jr, jc], capture: [mr, mc] });
        }
      }
    }
  }
  return { moves, captures };
}

function getAllCheckersLegalMoves(board, slot, mustFrom = null) {
  if (mustFrom) {
    return getCheckersPieceMoves(board, mustFrom[0], mustFrom[1]).captures;
  }
  const allMoves = [];
  const allCaptures = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.owner === slot) {
        const { moves, captures } = getCheckersPieceMoves(board, r, c);
        allMoves.push(...moves);
        allCaptures.push(...captures);
      }
    }
  }
  return allCaptures.length > 0 ? allCaptures : allMoves;
}

export function createCheckers() {
  const board = initCheckersBoard();
  return {
    type: 'checkers',
    status: 'playing',
    turn: 0,
    board,
    mustFrom: null,
    captured: [0, 0],
    lastMove: null,
    winner: null,
    legalMoves: getAllCheckersLegalMoves(board, 0, null),
  };
}

export function actionCheckers(state, slot, payload) {
  if (state.status !== 'playing' || state.turn !== slot) return false;
  const from = payload?.from;
  const to = payload?.to;
  if (!Array.isArray(from) || !Array.isArray(to)) return false;

  const legal = getAllCheckersLegalMoves(state.board, slot, state.mustFrom);
  const chosen = legal.find(
    (m) => m.from[0] === from[0] && m.from[1] === from[1] && m.to[0] === to[0] && m.to[1] === to[1]
  );
  if (!chosen) return false;

  const piece = state.board[from[0]][from[1]];
  state.board[from[0]][from[1]] = null;
  state.board[to[0]][to[1]] = piece;
  state.lastMove = { from, to, capture: chosen.capture };

  let crowned = false;
  if (!piece.king && ((slot === 0 && to[0] === 0) || (slot === 1 && to[0] === 7))) {
    piece.king = true;
    crowned = true;
  }

  if (chosen.capture) {
    state.board[chosen.capture[0]][chosen.capture[1]] = null;
    state.captured[slot] += 1;

    if (!crowned) {
      const followUps = getCheckersPieceMoves(state.board, to[0], to[1]).captures;
      if (followUps.length > 0) {
        state.mustFrom = [to[0], to[1]];
        state.legalMoves = followUps;
        return true;
      }
    }
  }

  state.mustFrom = null;
  const next = slot === 0 ? 1 : 0;
  const nextMoves = getAllCheckersLegalMoves(state.board, next, null);
  if (nextMoves.length === 0) {
    state.status = 'finished';
    state.winner = slot;
    state.legalMoves = [];
    return true;
  }

  state.turn = next;
  state.legalMoves = nextMoves;
  return true;
}

// ==================== CHESS (via chess.js) ====================
export function createChess() {
  const chess = new Chess();
  return {
    type: 'chess',
    status: 'playing',
    turn: 0, // 0 = white, 1 = black
    fen: chess.fen(),
    lastMove: null,
    inCheck: false,
    checkmate: false,
    stalemate: false,
    winner: null,
    moves: chess.moves({ verbose: true }).map((m) => ({ from: m.from, to: m.to, promotion: m.promotion })),
    history: [],
    forSlot() {
      const { _chess, ...pub } = this;
      return pub;
    },
    _chess: chess,
  };
}

export function actionChess(state, slot, payload) {
  if (state.status !== 'playing' || state.turn !== slot) return false;
  const chess = state._chess;
  const from = String(payload?.from || '');
  const to = String(payload?.to || '');
  if (!from || !to) return false;

  let move;
  try {
    move = chess.move({ from, to, promotion: payload?.promotion || 'q' });
  } catch {
    return false;
  }
  if (!move) return false;

  state.fen = chess.fen();
  state.lastMove = { from: move.from, to: move.to, san: move.san, captured: move.captured || null };
  state.history.push(move.san);
  if (state.history.length > 80) state.history.shift();
  state.inCheck = chess.isCheck();
  state.checkmate = chess.isCheckmate();
  state.stalemate = chess.isStalemate() || chess.isDraw();

  if (state.checkmate) {
    state.status = 'finished';
    state.winner = slot;
    state.moves = [];
  } else if (state.stalemate) {
    state.status = 'finished';
    state.winner = 'draw';
    state.moves = [];
  } else {
    state.turn = chess.turn() === 'w' ? 0 : 1;
    state.moves = chess.moves({ verbose: true }).map((m) => ({ from: m.from, to: m.to, promotion: m.promotion }));
  }
  return true;
}

// ==================== LUDO (2-Player Full Rules) ====================
const LUDO_START_OFFSET = [0, 26]; // Opposite corners
const LUDO_SAFE_TILES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const LUDO_FINISH = 56; // -1 = base, 0..50 = outer loop, 51..55 = home stretch, 56 = finished

function getLudoLegalTokens(tokens, dice) {
  const movable = [];
  for (let i = 0; i < 4; i++) {
    const pos = tokens[i];
    if (pos === LUDO_FINISH) continue;
    if (pos === -1) {
      if (dice === 6) movable.push(i);
    } else if (pos + dice <= LUDO_FINISH) {
      movable.push(i);
    }
  }
  return movable;
}

export function createLudo() {
  return {
    type: 'ludo',
    status: 'playing',
    turn: 0,
    phase: 'roll', // roll | move
    dice: null,
    rollSeq: 0,
    consecutiveSixes: 0,
    tokens: [
      [-1, -1, -1, -1],
      [-1, -1, -1, -1],
    ],
    movable: [],
    note: 'Roll the dice to begin!',
    lastEvent: null,
    winner: null,
  };
}

export function actionLudo(state, slot, payload) {
  if (state.status !== 'playing' || state.turn !== slot) return false;
  const action = payload?.action;

  if (action === 'roll') {
    if (state.phase !== 'roll') return false;
    const dice = Math.floor(Math.random() * 6) + 1;
    state.dice = dice;
    state.rollSeq += 1;

    if (dice === 6) {
      state.consecutiveSixes += 1;
      if (state.consecutiveSixes >= 3) {
        state.consecutiveSixes = 0;
        state.movable = [];
        state.phase = 'roll';
        state.turn = slot === 0 ? 1 : 0;
        state.note = 'Three 6s in a row! Turn skipped.';
        state.lastEvent = { kind: 'skip', slot, dice, seq: state.rollSeq };
        return true;
      }
    } else {
      state.consecutiveSixes = 0;
    }

    const movable = getLudoLegalTokens(state.tokens[slot], dice);
    if (movable.length === 0) {
      state.movable = [];
      state.phase = 'roll';
      state.turn = slot === 0 ? 1 : 0;
      state.note = `Rolled ${dice} — no moves available.`;
      state.lastEvent = { kind: 'nomove', slot, dice, seq: state.rollSeq };
      return true;
    }

    state.movable = movable;
    state.phase = 'move';
    state.note = `Rolled ${dice}! Choose a glowing token.`;
    state.lastEvent = { kind: 'roll', slot, dice, seq: state.rollSeq };
    return true;
  }

  if (action === 'move') {
    if (state.phase !== 'move') return false;
    const tokenIdx = Number(payload?.tokenIdx);
    if (!state.movable.includes(tokenIdx)) return false;

    const myTokens = state.tokens[slot];
    const opp = slot === 0 ? 1 : 0;
    const oppTokens = state.tokens[opp];
    const dice = state.dice;

    const prevPos = myTokens[tokenIdx];
    const nextPos = prevPos === -1 ? 0 : prevPos + dice;
    myTokens[tokenIdx] = nextPos;

    let capturedCount = 0;
    let reachedHome = nextPos === LUDO_FINISH;

    if (nextPos >= 0 && nextPos <= 50) {
      const globalTile = (LUDO_START_OFFSET[slot] + nextPos) % 52;
      if (!LUDO_SAFE_TILES.has(globalTile)) {
        for (let j = 0; j < 4; j++) {
          const op = oppTokens[j];
          if (op >= 0 && op <= 50) {
            const oppGlobal = (LUDO_START_OFFSET[opp] + op) % 52;
            if (oppGlobal === globalTile) {
              oppTokens[j] = -1;
              capturedCount += 1;
            }
          }
        }
      }
    }

    state.movable = [];
    state.phase = 'roll';

    // Check win
    if (myTokens.every((p) => p === LUDO_FINISH)) {
      state.status = 'finished';
      state.winner = slot;
      state.note = 'All 4 tokens reached home!';
      state.lastEvent = { kind: 'win', slot, seq: state.rollSeq + 1000 };
      return true;
    }

    const extraTurn = dice === 6 || capturedCount > 0 || reachedHome;
    if (capturedCount > 0) {
      state.note = `Captured ${capturedCount} rival token${capturedCount > 1 ? 's' : ''}! Bonus roll!`;
      state.lastEvent = { kind: 'capture', slot, count: capturedCount, seq: Date.now() };
    } else if (reachedHome) {
      state.note = 'Token reached home! Bonus roll!';
      state.lastEvent = { kind: 'home', slot, seq: Date.now() };
    } else if (dice === 6) {
      state.note = 'Rolled a 6 — take a bonus roll!';
      state.lastEvent = { kind: 'bonus', slot, seq: Date.now() };
    } else {
      state.note = `Moved token #${tokenIdx + 1}.`;
      state.lastEvent = { kind: 'move', slot, seq: Date.now() };
    }

    if (!extraTurn) {
      state.turn = opp;
      state.consecutiveSixes = 0;
    }
    return true;
  }

  return false;
}

// ==================== BATTLESHIP ====================
const BS_SIZE = 10;
const BS_FLEET = [
  { id: 'carrier', name: 'Carrier', size: 5 },
  { id: 'battleship', name: 'Battleship', size: 4 },
  { id: 'cruiser', name: 'Cruiser', size: 3 },
  { id: 'sub', name: 'Submarine', size: 3 },
  { id: 'destroyer', name: 'Destroyer', size: 2 },
];

function validateShipPlacement(ships) {
  if (!Array.isArray(ships) || ships.length !== BS_FLEET.length) return null;
  const grid = Array.from({ length: BS_SIZE }, () => Array(BS_SIZE).fill(null));
  const usedIds = new Set();
  const cleanShips = [];

  for (const s of ships) {
    const spec = BS_FLEET.find((f) => f.id === s.id);
    if (!spec || usedIds.has(spec.id)) return null;
    usedIds.add(spec.id);
    const r = Number(s.r);
    const c = Number(s.c);
    const horiz = Boolean(s.horiz);
    if (!Number.isInteger(r) || !Number.isInteger(c)) return null;

    const cells = [];
    for (let i = 0; i < spec.size; i++) {
      const nr = horiz ? r : r + i;
      const nc = horiz ? c + i : c;
      if (nr < 0 || nr >= BS_SIZE || nc < 0 || nc >= BS_SIZE) return null;
      if (grid[nr][nc] !== null) return null;
      grid[nr][nc] = spec.id;
      cells.push([nr, nc]);
    }
    cleanShips.push({ id: spec.id, name: spec.name, size: spec.size, r, c, horiz, cells, hits: [] });
  }
  return { ships: cleanShips, grid };
}

function randomFleet() {
  for (let attempt = 0; attempt < 50; attempt++) {
    const grid = Array.from({ length: BS_SIZE }, () => Array(BS_SIZE).fill(null));
    const ships = [];
    let ok = true;
    for (const spec of BS_FLEET) {
      let placed = false;
      for (let tries = 0; tries < 100; tries++) {
        const horiz = Math.random() < 0.5;
        const r = Math.floor(Math.random() * (horiz ? BS_SIZE : BS_SIZE - spec.size + 1));
        const c = Math.floor(Math.random() * (horiz ? BS_SIZE - spec.size + 1 : BS_SIZE));
        const cells = [];
        let clear = true;
        for (let i = 0; i < spec.size; i++) {
          const nr = horiz ? r : r + i;
          const nc = horiz ? c + i : c;
          if (grid[nr][nc] !== null) {
            clear = false;
            break;
          }
          cells.push([nr, nc]);
        }
        if (clear) {
          for (const [nr, nc] of cells) grid[nr][nc] = spec.id;
          ships.push({ id: spec.id, name: spec.name, size: spec.size, r, c, horiz, cells, hits: [] });
          placed = true;
          break;
        }
      }
      if (!placed) {
        ok = false;
        break;
      }
    }
    if (ok) return { ships, grid };
  }
  return null;
}

export function createBattleship() {
  return {
    type: 'battleship',
    status: 'playing',
    phase: 'setup', // setup | battle
    turn: 0,
    ready: [false, false],
    boards: [randomFleet(), randomFleet()],
    shots: [
      Array.from({ length: BS_SIZE }, () => Array(BS_SIZE).fill(null)), // shots fired BY player 0 at player 1
      Array.from({ length: BS_SIZE }, () => Array(BS_SIZE).fill(null)), // shots fired BY player 1 at player 0
    ],
    lastShot: null,
    winner: null,
    forSlot(slot) {
      const opp = slot === 0 ? 1 : 0;
      const myFleet = this.boards[slot];
      const oppFleet = this.boards[opp];
      return {
        type: 'battleship',
        status: this.status,
        phase: this.phase,
        turn: this.turn,
        ready: this.ready,
        myShips: myFleet.ships,
        myIncomingShots: this.shots[opp],
        enemyShots: this.shots[slot],
        enemySunk: oppFleet.ships.filter((s) => s.hits.length === s.size).map((s) => ({ id: s.id, name: s.name, size: s.size, cells: s.cells })),
        enemyRemaining: oppFleet.ships.filter((s) => s.hits.length < s.size).length,
        myRemaining: myFleet.ships.filter((s) => s.hits.length < s.size).length,
        lastShot: this.lastShot,
        winner: this.winner,
      };
    },
  };
}

export function actionBattleship(state, slot, payload) {
  if (state.status !== 'playing') return false;

  if (state.phase === 'setup') {
    if (payload?.action === 'randomize') {
      if (state.ready[slot]) return false;
      state.boards[slot] = randomFleet();
      return true;
    }
    if (payload?.action === 'ready') {
      if (payload.ships) {
        const validated = validateShipPlacement(payload.ships);
        if (!validated) return false;
        state.boards[slot] = validated;
      }
      state.ready[slot] = true;
      if (state.ready[0] && state.ready[1]) {
        state.phase = 'battle';
        state.turn = 0;
      }
      return true;
    }
    if (payload?.action === 'unready') {
      state.ready[slot] = false;
      return true;
    }
    return false;
  }

  if (state.phase === 'battle' && payload?.action === 'fire') {
    if (state.turn !== slot) return false;
    const r = Number(payload.r);
    const c = Number(payload.c);
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= BS_SIZE || c < 0 || c >= BS_SIZE) return false;
    if (state.shots[slot][r][c] !== null) return false;

    const opp = slot === 0 ? 1 : 0;
    const oppBoard = state.boards[opp];
    const shipId = oppBoard.grid[r][c];
    let result = 'miss';
    let sunkName = null;

    if (shipId) {
      result = 'hit';
      state.shots[slot][r][c] = 'hit';
      const ship = oppBoard.ships.find((s) => s.id === shipId);
      ship.hits.push(`${r},${c}`);
      if (ship.hits.length === ship.size) {
        result = 'sunk';
        sunkName = ship.name;
        for (const [sr, sc] of ship.cells) {
          state.shots[slot][sr][sc] = 'sunk';
        }
      }
    } else {
      state.shots[slot][r][c] = 'miss';
      state.turn = opp;
    }

    state.lastShot = { by: slot, r, c, result, sunkName, seq: Date.now() };

    if (oppBoard.ships.every((s) => s.hits.length === s.size)) {
      state.status = 'finished';
      state.winner = slot;
    }
    return true;
  }

  return false;
}

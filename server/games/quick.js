// Quick duel games: Rock Paper Scissors, Memory Match, Reaction Duel

// ==================== ROCK PAPER SCISSORS ====================
export function createRps() {
  return {
    type: 'rps',
    status: 'playing',
    phase: 'pick', // pick | reveal
    round: 1,
    target: 5,
    scores: [0, 0],
    choices: [null, null], // hidden during pick
    lastReveal: null,
    revealUntil: 0,
    winner: null,
    forSlot(slot) {
      return {
        type: 'rps',
        status: this.status,
        phase: this.phase,
        round: this.round,
        target: this.target,
        scores: this.scores,
        picked: [this.choices[0] !== null, this.choices[1] !== null],
        myChoice: this.choices[slot],
        revealedChoices: this.phase === 'reveal' ? this.choices : null,
        lastReveal: this.lastReveal,
        winner: this.winner,
      };
    },
  };
}

export function actionRps(state, slot, payload) {
  if (state.status !== 'playing' || state.phase !== 'pick') return false;
  const move = payload?.move;
  if (!['rock', 'paper', 'scissors'].includes(move)) return false;
  if (state.choices[slot] === move) return false;

  state.choices[slot] = move;

  if (state.choices[0] && state.choices[1]) {
    const [a, b] = state.choices;
    let roundWinner = 'draw';
    if (a !== b) {
      const wins =
        (a === 'rock' && b === 'scissors') ||
        (a === 'paper' && b === 'rock') ||
        (a === 'scissors' && b === 'paper');
      roundWinner = wins ? 0 : 1;
      state.scores[roundWinner] += 1;
    }
    state.lastReveal = { round: state.round, choices: [a, b], winner: roundWinner };
    state.phase = 'reveal';
    state.revealUntil = Date.now() + 2100;

    if (state.scores[0] >= state.target || state.scores[1] >= state.target) {
      state.status = 'finished';
      state.winner = state.scores[0] >= state.target ? 0 : 1;
    }
  }
  return true;
}

export function tickRps(state, _dt, now) {
  if (state.status === 'playing' && state.phase === 'reveal' && now >= state.revealUntil) {
    state.phase = 'pick';
    state.choices = [null, null];
    state.round += 1;
    return true;
  }
  return false;
}

// ==================== MEMORY MATCH ====================
const MEMORY_ICONS = ['🚀', '🎮', '⚡', '💎', '🔥', '🌈', '🛸', '🎯', '🐉', '🪐', '🎸', '👑'];

export function createMemory(_room, opts = {}) {
  const deck = [...MEMORY_ICONS, ...MEMORY_ICONS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const starter = opts.prevState ? (opts.prevState.starter === 0 ? 1 : 0) : 0;
  return {
    type: 'memory',
    status: 'playing',
    starter,
    turn: starter,
    scores: [0, 0],
    cards: deck.map((icon, idx) => ({ idx, icon, matchedBy: null })),
    flipped: [], // indices currently revealed (0..2)
    lockUntil: 0,
    lastMatch: null,
    winner: null,
    forSlot() {
      const flippedSet = new Set(this.flipped);
      return {
        type: 'memory',
        status: this.status,
        turn: this.turn,
        scores: this.scores,
        cards: this.cards.map((c) => ({
          idx: c.idx,
          icon: c.matchedBy !== null || flippedSet.has(c.idx) ? c.icon : null,
          matchedBy: c.matchedBy,
          flipped: flippedSet.has(c.idx),
        })),
        locked: Date.now() < this.lockUntil,
        lastMatch: this.lastMatch,
        winner: this.winner,
      };
    },
  };
}

export function actionMemory(state, slot, payload) {
  if (state.status !== 'playing') return false;
  if (state.turn !== slot) return false;
  if (Date.now() < state.lockUntil) return false;

  const idx = Number(payload?.idx);
  if (!Number.isInteger(idx) || idx < 0 || idx >= state.cards.length) return false;
  const card = state.cards[idx];
  if (card.matchedBy !== null || state.flipped.includes(idx)) return false;

  state.flipped.push(idx);
  state.lastMatch = null;

  if (state.flipped.length === 2) {
    const [a, b] = state.flipped;
    if (state.cards[a].icon === state.cards[b].icon) {
      state.cards[a].matchedBy = slot;
      state.cards[b].matchedBy = slot;
      state.scores[slot] += 1;
      state.flipped = [];
      state.lastMatch = { pair: [a, b], by: slot, hit: true };

      if (state.cards.every((c) => c.matchedBy !== null)) {
        state.status = 'finished';
        if (state.scores[0] > state.scores[1]) state.winner = 0;
        else if (state.scores[1] > state.scores[0]) state.winner = 1;
        else state.winner = 'draw';
      }
    } else {
      state.lastMatch = { pair: [a, b], by: slot, hit: false };
      state.lockUntil = Date.now() + 950;
    }
  }
  return true;
}

export function tickMemory(state, _dt, now) {
  if (state.status === 'playing' && state.flipped.length === 2 && now >= state.lockUntil) {
    state.flipped = [];
    state.turn = state.turn === 0 ? 1 : 0;
    return true;
  }
  return false;
}

// ==================== REACTION DUEL ====================
export function createReaction() {
  return {
    type: 'reaction',
    status: 'playing',
    phase: 'waiting', // waiting | go | roundResult
    round: 1,
    target: 5,
    scores: [0, 0],
    goAt: Date.now() + 1800 + Math.random() * 2800,
    goStartedAt: 0,
    roundResetAt: 0,
    lastRound: null,
    winner: null,
    forSlot() {
      return {
        type: 'reaction',
        status: this.status,
        phase: this.phase,
        round: this.round,
        target: this.target,
        scores: this.scores,
        lastRound: this.lastRound,
        winner: this.winner,
      };
    },
  };
}

export function actionReaction(state, slot, payload) {
  if (state.status !== 'playing') return false;
  if (payload?.type !== 'tap') return false;
  const now = Date.now();

  if (state.phase === 'waiting') {
    // False start! Opponent gets the point
    const pointTo = slot === 0 ? 1 : 0;
    state.scores[pointTo] += 1;
    state.lastRound = { round: state.round, winner: pointTo, falseStartBy: slot, reactionMs: null };
    state.phase = 'roundResult';
    state.roundResetAt = now + 1900;
    if (state.scores[pointTo] >= state.target) {
      state.status = 'finished';
      state.winner = pointTo;
    }
    return true;
  }

  if (state.phase === 'go') {
    const ms = Math.max(1, now - state.goStartedAt);
    state.scores[slot] += 1;
    state.lastRound = { round: state.round, winner: slot, falseStartBy: null, reactionMs: ms };
    state.phase = 'roundResult';
    state.roundResetAt = now + 1900;
    if (state.scores[slot] >= state.target) {
      state.status = 'finished';
      state.winner = slot;
    }
    return true;
  }

  return false;
}

export function tickReaction(state, _dt, now) {
  if (state.status !== 'playing') return false;
  if (state.phase === 'waiting' && now >= state.goAt) {
    state.phase = 'go';
    state.goStartedAt = now;
    return true;
  }
  if (state.phase === 'roundResult' && now >= state.roundResetAt) {
    state.phase = 'waiting';
    state.round += 1;
    state.goAt = now + 1700 + Math.random() * 3200;
    return true;
  }
  return false;
}

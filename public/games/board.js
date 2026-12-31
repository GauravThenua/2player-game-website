// Board & Strategy game clients: Tic Tac Toe, Connect Four, Checkers, Chess, Ludo, Battleship

export function mountBoardGame(gameId, container, ctx) {
  switch (gameId) {
    case 'tictactoe': return mountTicTacToe(container, ctx);
    case 'connect4': return mountConnect4(container, ctx);
    case 'checkers': return mountCheckers(container, ctx);
    case 'chess': return mountChess(container, ctx);
    case 'ludo': return mountLudo(container, ctx);
    case 'battleship': return mountBattleship(container, ctx);
    default: return { update() {}, destroy() {} };
  }
}

// ==================== TIC TAC TOE ====================
function mountTicTacToe(container, ctx) {
  let lastCount = 0;
  const board = document.createElement('div');
  board.className = 'ttt-board';
  const cells = [];

  for (let i = 0; i < 9; i++) {
    const btn = document.createElement('button');
    btn.className = 'ttt-cell';
    btn.addEventListener('click', () => {
      ctx.sendAction({ idx: i });
    });
    board.appendChild(btn);
    cells.push(btn);
  }
  container.appendChild(board);

  return {
    update(state, meta) {
      const mySlot = ctx.getSlot();
      const myTurn = state.status === 'playing' && state.turn === mySlot;
      const winSet = new Set(state.winLine || []);
      const count = state.board.filter((v) => v !== null).length;
      if (count > lastCount) ctx.sound.pop();
      lastCount = count;

      state.board.forEach((val, i) => {
        const el = cells[i];
        el.className = 'ttt-cell';
        if (val === 0) {
          el.textContent = 'X';
          el.classList.add('x');
          el.disabled = true;
        } else if (val === 1) {
          el.textContent = 'O';
          el.classList.add('o');
          el.disabled = true;
        } else {
          el.textContent = '';
          el.disabled = !myTurn;
        }
        if (winSet.has(i)) el.classList.add('win');
      });

      if (state.status === 'playing') {
        const sym = mySlot === 0 ? 'X' : 'O';
        ctx.setStatus(
          myTurn ? `Your turn (${sym})` : `${meta.players[state.turn]?.name || 'Friend'}'s turn...`,
          myTurn
        );
      }
    },
    destroy() {},
  };
}

// ==================== CONNECT FOUR ====================
function mountConnect4(container, ctx) {
  let lastSeq = 0;
  let hoverCol = -1;

  const wrap = document.createElement('div');
  wrap.className = 'c4-wrap';
  const board = document.createElement('div');
  board.className = 'c4-board';
  const cells = [];

  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      const btn = document.createElement('button');
      btn.className = 'c4-cell';
      btn.dataset.r = r;
      btn.dataset.c = c;
      btn.addEventListener('mouseenter', () => {
        hoverCol = c;
        cells.forEach((el) => el.classList.toggle('col-hover', Number(el.dataset.c) === hoverCol));
      });
      btn.addEventListener('click', () => {
        ctx.sendAction({ col: c });
      });
      board.appendChild(btn);
      cells.push(btn);
    }
  }
  board.addEventListener('mouseleave', () => {
    hoverCol = -1;
    cells.forEach((el) => el.classList.remove('col-hover'));
  });
  wrap.appendChild(board);
  container.appendChild(wrap);

  return {
    update(state, meta) {
      const mySlot = ctx.getSlot();
      const myTurn = state.status === 'playing' && state.turn === mySlot;
      const winKeys = new Set((state.winCells || []).map(([r, c]) => `${r},${c}`));

      if (state.lastMove?.seq && state.lastMove.seq !== lastSeq) {
        lastSeq = state.lastMove.seq;
        ctx.sound.pop();
      }

      cells.forEach((el) => {
        const r = Number(el.dataset.r);
        const c = Number(el.dataset.c);
        const val = state.board[r][c];
        el.classList.remove('p0', 'p1', 'win');
        if (val === 0) el.classList.add('p0');
        else if (val === 1) el.classList.add('p1');
        if (winKeys.has(`${r},${c}`)) el.classList.add('win');
        el.disabled = !myTurn;
      });

      if (state.status === 'playing') {
        ctx.setStatus(
          myTurn ? 'Your turn — drop a disc in any column!' : `${meta.players[state.turn]?.name || 'Friend'} is thinking...`,
          myTurn
        );
      }
    },
    destroy() {},
  };
}

// ==================== CHECKERS ====================
function mountCheckers(container, ctx) {
  let selected = null;
  let lastState = null;

  const board = document.createElement('div');
  board.className = 'board-8';
  const info = document.createElement('div');
  info.className = 'board-side-info';
  container.appendChild(board);
  container.appendChild(info);

  function render() {
    if (!lastState) return;
    const state = lastState;
    const mySlot = ctx.getSlot();
    const myTurn = state.status === 'playing' && state.turn === mySlot;
    const flip = mySlot === 1;

    if (state.mustFrom && myTurn) {
      selected = state.mustFrom;
    }

    const targets = new Map();
    if (selected && myTurn) {
      for (const m of state.legalMoves) {
        if (m.from[0] === selected[0] && m.from[1] === selected[1]) {
          targets.set(`${m.to[0]},${m.to[1]}`, Boolean(m.capture));
        }
      }
    }

    board.innerHTML = '';
    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = flip ? 7 - vr : vr;
        const c = flip ? 7 - vc : vc;
        const sq = document.createElement('div');
        sq.className = `sq ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
        if (selected && selected[0] === r && selected[1] === c) sq.classList.add('selected');
        if (state.lastMove && ((state.lastMove.from[0] === r && state.lastMove.from[1] === c) || (state.lastMove.to[0] === r && state.lastMove.to[1] === c))) {
          sq.classList.add('last-move');
        }
        const key = `${r},${c}`;
        if (targets.has(key)) {
          sq.classList.add(targets.get(key) ? 'hint-cap' : 'hint');
        }

        const p = state.board[r][c];
        if (p) {
          const piece = document.createElement('div');
          piece.className = `chk-piece p${p.owner}` + (p.king ? ' king' : '');
          if (p.king) piece.textContent = '♛';
          sq.appendChild(piece);
        }

        sq.addEventListener('click', () => {
          if (!myTurn) return;
          if (targets.has(key) && selected) {
            ctx.sound.capture();
            ctx.sendAction({ from: selected, to: [r, c] });
            selected = null;
          } else if (p && p.owner === mySlot && !state.mustFrom) {
            const hasLegal = state.legalMoves.some((m) => m.from[0] === r && m.from[1] === c);
            if (hasLegal) {
              selected = [r, c];
              ctx.sound.click();
              render();
            }
          } else if (!state.mustFrom) {
            selected = null;
            render();
          }
        });

        board.appendChild(sq);
      }
    }

    const meta = ctx.getMeta();
    info.innerHTML = `
      <span style="color:var(--p1)">${meta?.players[0]?.name || 'P1'} captures: <strong>${state.captured[0]}</strong></span>
      <span style="color:var(--p2)">${meta?.players[1]?.name || 'P2'} captures: <strong>${state.captured[1]}</strong></span>
    `;
  }

  return {
    update(state, meta) {
      lastState = state;
      const mySlot = ctx.getSlot();
      const myTurn = state.status === 'playing' && state.turn === mySlot;
      if (!myTurn) selected = null;
      render();
      if (state.status === 'playing') {
        const mustCap = myTurn && state.legalMoves.some((m) => m.capture);
        ctx.setStatus(
          myTurn
            ? state.mustFrom
              ? 'Multi-jump! Capture again!'
              : mustCap
              ? 'Your turn — forced capture available!'
              : 'Your turn — move a piece'
            : `${meta.players[state.turn]?.name || 'Friend'}'s turn...`,
          myTurn
        );
      }
    },
    destroy() {},
  };
}

// ==================== CHESS ====================
const CHESS_GLYPHS = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
};
const FILES = 'abcdefgh';

function parseFenBoard(fen) {
  const rows = fen.split(' ')[0].split('/');
  const board = [];
  for (let r = 0; r < 8; r++) {
    const row = [];
    for (const ch of rows[r]) {
      if (/\d/.test(ch)) {
        for (let i = 0; i < Number(ch); i++) row.push(null);
      } else {
        const color = ch === ch.toUpperCase() ? 'w' : 'b';
        row.push({ color, type: ch.toLowerCase() });
      }
    }
    board.push(row);
  }
  return board;
}

function mountChess(container, ctx) {
  let selected = null;
  let lastState = null;
  let lastHistLen = 0;

  const boardEl = document.createElement('div');
  boardEl.className = 'board-8 chess-board';
  const infoEl = document.createElement('div');
  infoEl.className = 'board-side-info';
  container.appendChild(boardEl);
  container.appendChild(infoEl);

  function render() {
    if (!lastState) return;
    const state = lastState;
    const mySlot = ctx.getSlot();
    const myTurn = state.status === 'playing' && state.turn === mySlot;
    const flip = mySlot === 1;
    const board = parseFenBoard(state.fen);

    const targets = new Map();
    if (selected && myTurn) {
      for (const m of state.moves) {
        if (m.from === selected) targets.set(m.to, true);
      }
    }

    boardEl.innerHTML = '';
    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = flip ? 7 - vr : vr;
        const c = flip ? 7 - vc : vc;
        const sqName = FILES[c] + (8 - r);
        const piece = board[r][c];
        const sq = document.createElement('div');
        sq.className = `sq ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
        if (selected === sqName) sq.classList.add('selected');
        if (state.lastMove && (state.lastMove.from === sqName || state.lastMove.to === sqName)) {
          sq.classList.add('last-move');
        }
        if (state.inCheck && piece && piece.type === 'k' && ((state.turn === 0 && piece.color === 'w') || (state.turn === 1 && piece.color === 'b'))) {
          sq.classList.add('in-check');
        }
        if (targets.has(sqName)) {
          sq.classList.add(piece ? 'hint-cap' : 'hint');
        }

        if (piece) {
          const span = document.createElement('span');
          span.className = `chess-piece ${piece.color}`;
          span.textContent = CHESS_GLYPHS[piece.color + piece.type];
          sq.appendChild(span);
        }

        sq.addEventListener('click', () => {
          if (!myTurn) return;
          if (selected && targets.has(sqName)) {
            ctx.sendAction({ from: selected, to: sqName, promotion: 'q' });
            selected = null;
          } else if (piece && ((mySlot === 0 && piece.color === 'w') || (mySlot === 1 && piece.color === 'b'))) {
            selected = sqName;
            ctx.sound.click();
            render();
          } else {
            selected = null;
            render();
          }
        });
        boardEl.appendChild(sq);
      }
    }

    const recent = state.history.slice(-6).join('  ');
    infoEl.innerHTML = `<span>You play <strong>${mySlot === 0 ? 'White ♔' : 'Black ♚'}</strong></span>${recent ? `<span>Recent: ${recent}</span>` : ''}`;
  }

  return {
    update(state, meta) {
      lastState = state;
      if (state.history.length > lastHistLen) {
        if (state.lastMove?.captured) ctx.sound.capture();
        else ctx.sound.pop();
        lastHistLen = state.history.length;
      }
      const mySlot = ctx.getSlot();
      const myTurn = state.status === 'playing' && state.turn === mySlot;
      if (!myTurn) selected = null;
      render();
      if (state.status === 'playing') {
        const chk = state.inCheck ? ' — CHECK!' : '';
        ctx.setStatus(
          myTurn ? `Your turn (${mySlot === 0 ? 'White' : 'Black'})${chk}` : `${meta.players[state.turn]?.name || 'Friend'}'s turn${chk}`,
          myTurn
        );
      }
    },
    destroy() {},
  };
}

// ==================== LUDO (Full 2-Player SVG Board) ====================
// Exact 52-cell clockwise outer path on 15x15 grid
const LUDO_OUTER = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];
const LUDO_START_OFFSET = [0, 26];
const LUDO_SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const LUDO_HOME_PATH = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]], // Player 0 (Cyan)
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]], // Player 1 (Coral)
];
const LUDO_BASE_SPOTS = [
  [[1.7, 1.7], [1.7, 4.3], [4.3, 1.7], [4.3, 4.3]],
  [[10.7, 10.7], [10.7, 13.3], [13.3, 10.7], [13.3, 13.3]],
];
const LUDO_FINISH_SPOTS = [
  [[6.6, 6.4], [7.4, 6.4], [7.0, 5.95], [7.0, 6.85]],
  [[6.6, 8.6], [7.4, 8.6], [7.0, 9.05], [7.0, 8.15]],
];
const DICE_FACES = ['🎲', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

function ludoCoord(slot, tokenIdx, pos) {
  if (pos === -1) return LUDO_BASE_SPOTS[slot][tokenIdx];
  if (pos >= 0 && pos <= 50) return LUDO_OUTER[(LUDO_START_OFFSET[slot] + pos) % 52];
  if (pos >= 51 && pos <= 55) return LUDO_HOME_PATH[slot][pos - 51];
  return LUDO_FINISH_SPOTS[slot][tokenIdx];
}

function mountLudo(container, ctx) {
  let prevRollSeq = 0;
  let prevEventSeq = 0;

  container.innerHTML = `
    <div class="ludo-layout">
      <div class="ludo-board-wrap">
        <svg id="ludoSvg" viewBox="0 0 450 450" xmlns="http://www.w3.org/2000/svg"></svg>
      </div>
      <div class="ludo-panel">
        <div id="ludoTurnTag" style="font-weight:700;font-size:0.9rem">Turn</div>
        <button id="ludoDiceBtn" class="dice-btn">🎲</button>
        <div class="ludo-note" id="ludoNote">Roll the dice!</div>
        <div class="ludo-progress" id="ludoProg"></div>
      </div>
    </div>
  `;

  const svg = container.querySelector('#ludoSvg');
  const diceBtn = container.querySelector('#ludoDiceBtn');
  const noteEl = container.querySelector('#ludoNote');
  const turnTag = container.querySelector('#ludoTurnTag');
  const progEl = container.querySelector('#ludoProg');
  const CELL = 30;

  diceBtn.addEventListener('click', () => {
    diceBtn.classList.remove('rolling');
    void diceBtn.offsetWidth;
    diceBtn.classList.add('rolling');
    ctx.sound.dice();
    ctx.sendAction({ action: 'roll' });
  });

  function buildBoardBackground() {
    let html = `<rect width="450" height="450" fill="#fdf8ec"/>`;
    // 15x15 cream track tiles
    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        const inCorner = (r < 6 && c < 6) || (r < 6 && c > 8) || (r > 8 && c < 6) || (r > 8 && c > 8);
        const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
        if (!inCorner && !inCenter) {
          let fill = '#fffdf7';
          if (r === 7 && c >= 1 && c <= 5) fill = '#1e88e5';
          else if (r === 7 && c >= 9 && c <= 13) fill = '#e53935';
          else if (r === 6 && c === 1) fill = '#1e88e5';
          else if (r === 8 && c === 13) fill = '#e53935';
          html += `<rect x="${c * CELL}" y="${r * CELL}" width="${CELL}" height="${CELL}" fill="${fill}" stroke="#cbd5e1" stroke-width="1"/>`;
        }
      }
    }
    // Star markers on safe tiles
    LUDO_SAFE.forEach((idx) => {
      const [r, c] = LUDO_OUTER[idx];
      html += `<text x="${c * CELL + CELL / 2}" y="${r * CELL + CELL / 2 + 5}" text-anchor="middle" font-size="14" fill="#334155" opacity="0.85">★</text>`;
    });

    // Classic vibrant 4 corner yards
    html += `<rect x="0" y="0" width="180" height="180" fill="#1e88e5"/>`;
    html += `<rect x="24" y="24" width="132" height="132" rx="14" fill="#fdf8ec"/>`;
    LUDO_BASE_SPOTS[0].forEach(([r, c]) => {
      html += `<circle cx="${c * CELL}" cy="${r * CELL}" r="16" fill="#bbdefb" stroke="#1e88e5" stroke-width="2"/>`;
    });

    html += `<rect x="270" y="0" width="180" height="180" fill="#43a047"/>`;
    html += `<rect x="294" y="24" width="132" height="132" rx="14" fill="#fdf8ec"/>`;
    html += `<text x="360" y="96" text-anchor="middle" fill="#2e7d32" font-size="14" font-weight="800" font-family="sans-serif">2-PLAYER</text>`;

    html += `<rect x="0" y="270" width="180" height="180" fill="#fdd835"/>`;
    html += `<rect x="24" y="294" width="132" height="132" rx="14" fill="#fdf8ec"/>`;
    html += `<text x="90" y="366" text-anchor="middle" fill="#b45309" font-size="14" font-weight="800" font-family="sans-serif">CLASSIC</text>`;

    html += `<rect x="270" y="270" width="180" height="180" fill="#e53935"/>`;
    html += `<rect x="294" y="294" width="132" height="132" rx="14" fill="#fdf8ec"/>`;
    LUDO_BASE_SPOTS[1].forEach(([r, c]) => {
      html += `<circle cx="${c * CELL}" cy="${r * CELL}" r="16" fill="#ffcdd2" stroke="#e53935" stroke-width="2"/>`;
    });

    // Center Home Triangle
    html += `<polygon points="180,180 270,180 225,225" fill="#43a047"/>`;
    html += `<polygon points="180,270 270,270 225,225" fill="#fdd835"/>`;
    html += `<polygon points="180,180 180,270 225,225" fill="#1e88e5"/>`;
    html += `<polygon points="270,180 270,270 225,225" fill="#e53935"/>`;
    html += `<circle cx="225" cy="225" r="10" fill="#fffdf7" stroke="#475569" stroke-width="2"/>`;
    return html;
  }

  const staticBg = buildBoardBackground();

  return {
    update(state, meta) {
      const mySlot = ctx.getSlot();
      const myTurn = state.status === 'playing' && state.turn === mySlot;

      if (state.rollSeq !== prevRollSeq) {
        prevRollSeq = state.rollSeq;
        if (state.lastEvent?.kind === 'roll') ctx.sound.dice();
      }
      if (state.lastEvent?.seq && state.lastEvent.seq !== prevEventSeq) {
        prevEventSeq = state.lastEvent.seq;
        if (state.lastEvent.kind === 'capture' || state.lastEvent.kind === 'home') ctx.sound.capture();
      }

      diceBtn.textContent = state.dice ? DICE_FACES[state.dice] : '🎲';
      diceBtn.disabled = !(myTurn && state.phase === 'roll');
      noteEl.textContent = state.note || '';
      turnTag.textContent = myTurn ? (state.phase === 'roll' ? 'YOUR ROLL' : 'PICK TOKEN') : `${meta.players[state.turn]?.name || 'Friend'}'s turn`;
      turnTag.style.color = state.turn === 0 ? 'var(--p1)' : 'var(--p2)';

      const home0 = state.tokens[0].filter((p) => p === 56).length;
      const home1 = state.tokens[1].filter((p) => p === 56).length;
      progEl.innerHTML = `
        <div class="ludo-prog-row" style="color:var(--p1)"><span>${meta.players[0]?.name || 'P1'}</span><span>${home0}/4 home</span></div>
        <div class="ludo-prog-row" style="color:var(--p2)"><span>${meta.players[1]?.name || 'P2'}</span><span>${home1}/4 home</span></div>
      `;

      // Group stacked tokens so none hide under each other
      const buckets = new Map();
      for (let s = 0; s < 2; s++) {
        for (let i = 0; i < 4; i++) {
          const pos = state.tokens[s][i];
          const [r, c] = ludoCoord(s, i, pos);
          const isBase = pos === -1;
          const x = isBase ? c * CELL : c * CELL + CELL / 2;
          const y = isBase ? r * CELL : r * CELL + CELL / 2;
          const key = `${Math.round(x)},${Math.round(y)}`;
          if (!buckets.has(key)) buckets.set(key, []);
          buckets.get(key).push({ s, i, x, y, pos });
        }
      }

      let tokensSvg = '';
      for (const group of buckets.values()) {
        group.forEach((t, gi) => {
          const spread = group.length > 1 ? 6 : 0;
          const ang = (gi / group.length) * Math.PI * 2;
          const tx = t.x + Math.cos(ang) * spread;
          const ty = t.y + Math.sin(ang) * spread;
          const movable = myTurn && state.phase === 'move' && t.s === mySlot && state.movable.includes(t.i);
          const fill = t.s === 0 ? '#1d4ed8' : '#dc2626';
          const stroke = movable ? '#f59e0b' : '#ffffff';
          const sw = movable ? 4 : 2.5;
          tokensSvg += `<g class="ludo-token" data-slot="${t.s}" data-idx="${t.i}" style="cursor:${movable ? 'pointer' : 'default'}">
            ${movable ? `<circle cx="${tx}" cy="${ty}" r="16" fill="none" stroke="#fbbf24" stroke-width="2.5" opacity="0.9"><animate attributeName="r" values="12;19;12" dur="0.9s" repeatCount="indefinite"/></circle>` : ''}
            <circle cx="${tx}" cy="${ty}" r="${group.length > 1 ? 9 : 11}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
            <circle cx="${tx - 2.5}" cy="${ty - 2.5}" r="3" fill="#fff" opacity="0.7"/>
          </g>`;
        });
      }

      svg.innerHTML = staticBg + tokensSvg;
      svg.querySelectorAll('.ludo-token').forEach((g) => {
        const s = Number(g.dataset.slot);
        const i = Number(g.dataset.idx);
        if (myTurn && state.phase === 'move' && s === mySlot && state.movable.includes(i)) {
          g.addEventListener('click', () => {
            ctx.sound.pop();
            ctx.sendAction({ action: 'move', tokenIdx: i });
          });
        }
      });

      if (state.status === 'playing') {
        ctx.setStatus(
          myTurn
            ? state.phase === 'roll'
              ? 'Your turn — click the dice to roll!'
              : `Rolled ${state.dice}! Click a glowing token to move.`
            : `${meta.players[state.turn]?.name || 'Friend'} is playing...`,
          myTurn
        );
      }
    },
    destroy() {},
  };
}

// ==================== BATTLESHIP ====================
function mountBattleship(container, ctx) {
  let lastShotSeq = 0;
  container.innerHTML = `
    <div class="bs-layout">
      <div class="bs-grids">
        <div class="bs-grid-wrap">
          <h4 id="bsMyTitle">Your Fleet</h4>
          <div class="bs-grid" id="bsMyGrid"></div>
        </div>
        <div class="bs-grid-wrap">
          <h4 id="bsEnemyTitle">Enemy Waters</h4>
          <div class="bs-grid" id="bsEnemyGrid"></div>
        </div>
      </div>
      <div class="bs-actions" id="bsActions"></div>
    </div>
  `;

  const myGrid = container.querySelector('#bsMyGrid');
  const enemyGrid = container.querySelector('#bsEnemyGrid');
  const actionsEl = container.querySelector('#bsActions');

  return {
    update(state, meta) {
      const mySlot = ctx.getSlot();
      const myTurn = state.status === 'playing' && state.phase === 'battle' && state.turn === mySlot;

      if (state.lastShot?.seq && state.lastShot.seq !== lastShotSeq) {
        lastShotSeq = state.lastShot.seq;
        if (state.lastShot.result === 'miss') ctx.sound.miss();
        else if (state.lastShot.result === 'sunk') ctx.sound.capture();
        else ctx.sound.hit();
      }

      container.querySelector('#bsMyTitle').textContent = `Your Fleet (${state.myRemaining} alive)`;
      container.querySelector('#bsEnemyTitle').textContent = `Enemy Waters (${state.enemyRemaining} alive)`;

      // Build ship lookup
      const myShipSet = new Set();
      for (const s of state.myShips) {
        for (const [r, c] of s.cells) myShipSet.add(`${r},${c}`);
      }

      myGrid.innerHTML = '';
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          const cell = document.createElement('div');
          cell.className = 'bs-cell';
          if (myShipSet.has(`${r},${c}`)) cell.classList.add('ship');
          const shot = state.myIncomingShots[r][c];
          if (shot) cell.classList.add(shot);
          myGrid.appendChild(cell);
        }
      }

      enemyGrid.innerHTML = '';
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          const cell = document.createElement('button');
          cell.className = 'bs-cell enemy';
          const shot = state.enemyShots[r][c];
          if (shot) {
            cell.classList.add(shot);
            cell.disabled = true;
          } else {
            cell.disabled = !myTurn;
          }
          cell.addEventListener('click', () => {
            ctx.sendAction({ action: 'fire', r, c });
          });
          enemyGrid.appendChild(cell);
        }
      }

      actionsEl.innerHTML = '';
      if (state.phase === 'setup') {
        const iReady = state.ready[mySlot];
        const randBtn = document.createElement('button');
        randBtn.className = 'btn btn-ghost';
        randBtn.textContent = '🔀 Randomize Fleet';
        randBtn.disabled = iReady;
        randBtn.addEventListener('click', () => {
          ctx.sound.click();
          ctx.sendAction({ action: 'randomize' });
        });

        const readyBtn = document.createElement('button');
        readyBtn.className = 'btn btn-primary';
        readyBtn.textContent = iReady ? 'Waiting for Friend...' : '✅ Ready for Battle!';
        readyBtn.addEventListener('click', () => {
          ctx.sound.pop();
          ctx.sendAction({ action: iReady ? 'unready' : 'ready' });
        });

        actionsEl.appendChild(randBtn);
        actionsEl.appendChild(readyBtn);
        ctx.setStatus(iReady ? 'Fleet locked! Waiting for your friend to click Ready...' : 'Arrange or randomize your fleet, then click Ready!', !iReady);
      } else if (state.status === 'playing') {
        const ls = state.lastShot;
        const shotNote = ls ? ` • Last: ${ls.result.toUpperCase()}${ls.sunkName ? ` (${ls.sunkName})` : ''}` : '';
        ctx.setStatus(
          myTurn ? `Your turn — fire at Enemy Waters!${shotNote}` : `${meta.players[state.turn]?.name || 'Friend'} is aiming...${shotNote}`,
          myTurn
        );
      }
    },
    destroy() {},
  };
}

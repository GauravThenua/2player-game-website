// Word Puzzle game clients: Word Duel (Wordle 1v1 race) & Word Scramble (anagram speed race)

export function mountWordGame(gameId, container, ctx) {
  if (gameId === 'wordduel') return mountWordDuel(container, ctx);
  if (gameId === 'wordscramble') return mountWordScramble(container, ctx);
  if (gameId === 'guesstheword') return mountGuessTheWord(container, ctx);
  return { update() {}, destroy() {} };
}

// ==================== WORD DUEL ====================
const KB_ROWS = [
  ['Q','W','E','R','T','Y','U','I','O','P'],
  ['A','S','D','F','G','H','J','K','L'],
  ['ENTER','Z','X','C','V','B','N','M','⌫'],
];

function mountWordDuel(container, ctx) {
  let draft = '';
  let lastState = null;
  let prevGuessCount = 0;

  container.innerHTML = `
    <div class="wd-layout">
      <div class="wd-main">
        <div class="wd-grid" id="wdGrid"></div>
        <div id="wdReveal" style="min-height:22px;font-weight:700;color:#fbbf24"></div>
        <div class="wd-kb" id="wdKb"></div>
      </div>
      <div class="wd-opp-card">
        <h4 id="wdOppTitle">Opponent Progress</h4>
        <div class="wd-opp-grid" id="wdOppGrid"></div>
        <div style="font-size:0.74rem;color:var(--muted);margin-top:8px">Letters stay hidden</div>
      </div>
    </div>
  `;

  const gridEl = container.querySelector('#wdGrid');
  const oppGridEl = container.querySelector('#wdOppGrid');
  const kbEl = container.querySelector('#wdKb');
  const revealEl = container.querySelector('#wdReveal');
  const oppTitle = container.querySelector('#wdOppTitle');

  function handleKey(key) {
    if (!lastState || lastState.status !== 'playing' || lastState.mySolved || lastState.myExhausted) return;
    if (key === 'ENTER') {
      if (draft.length === 5) {
        ctx.sound.pop();
        ctx.sendAction({ word: draft });
        draft = '';
        render();
      }
    } else if (key === '⌫' || key === 'BACKSPACE') {
      draft = draft.slice(0, -1);
      ctx.sound.click();
      render();
    } else if (/^[A-Z]$/.test(key) && draft.length < 5) {
      draft += key;
      ctx.sound.click();
      render();
    }
  }

  const onKeyDown = (e) => {
    if (document.activeElement?.tagName === 'INPUT') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter') { e.preventDefault(); handleKey('ENTER'); }
    else if (e.key === 'Backspace') { e.preventDefault(); handleKey('BACKSPACE'); }
    else if (/^[a-zA-Z]$/.test(e.key)) handleKey(e.key.toUpperCase());
  };
  window.addEventListener('keydown', onKeyDown);

  function buildKeyboard(keyColors) {
    kbEl.innerHTML = '';
    for (const row of KB_ROWS) {
      const r = document.createElement('div');
      r.className = 'wd-kb-row';
      for (const k of row) {
        const btn = document.createElement('button');
        btn.className = 'wd-key' + (k.length > 1 ? ' wide' : '') + (keyColors[k] ? ` ${keyColors[k]}` : '');
        btn.textContent = k;
        btn.addEventListener('click', () => handleKey(k));
        r.appendChild(btn);
      }
      kbEl.appendChild(r);
    }
  }

  function render() {
    if (!lastState) return;
    const state = lastState;
    const guesses = state.myGuesses || [];
    const keyColors = {};
    const rank = { correct: 3, present: 2, absent: 1 };

    gridEl.innerHTML = '';
    for (let r = 0; r < state.maxGuesses; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'wd-row';
      const g = guesses[r];
      const isCurrent = !g && r === guesses.length && state.status === 'playing' && !state.myExhausted;

      for (let c = 0; c < 5; c++) {
        const tile = document.createElement('div');
        tile.className = 'wd-tile';
        if (g) {
          tile.textContent = g.word[c];
          tile.classList.add(g.marks[c]);
          const prev = keyColors[g.word[c]];
          if (!prev || rank[g.marks[c]] > rank[prev]) keyColors[g.word[c]] = g.marks[c];
        } else if (isCurrent && draft[c]) {
          tile.textContent = draft[c];
          tile.classList.add('filled');
        }
        rowEl.appendChild(tile);
      }
      gridEl.appendChild(rowEl);
    }

    oppGridEl.innerHTML = '';
    const oppRows = state.oppProgress || [];
    for (let r = 0; r < state.maxGuesses; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'wd-opp-row';
      const marks = oppRows[r];
      for (let c = 0; c < 5; c++) {
        const dot = document.createElement('div');
        dot.className = 'wd-opp-dot' + (marks ? ` ${marks[c]}` : '');
        rowEl.appendChild(dot);
      }
      oppGridEl.appendChild(rowEl);
    }

    buildKeyboard(keyColors);
    revealEl.textContent = state.revealWord ? `Secret word: ${state.revealWord}` : '';
  }

  return {
    update(state, meta) {
      lastState = state;
      const oppSlot = ctx.getSlot() === 0 ? 1 : 0;
      oppTitle.textContent = `${meta.players[oppSlot]?.name || 'Opponent'} (${state.oppProgress.length}/6)`;
      if (state.myGuesses.length > prevGuessCount) {
        prevGuessCount = state.myGuesses.length;
        if (state.mySolved) ctx.sound.win();
      }
      render();
      if (state.status === 'playing') {
        if (state.myExhausted) ctx.setStatus('Out of tries! Waiting for your friend to finish...', false);
        else ctx.setStatus(`Guess the 5-letter word (${state.myGuesses.length}/6 tries)`, true);
      }
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}

// ==================== WORD SCRAMBLE ====================
function mountWordScramble(container, ctx) {
  let lastRound = 0;

  container.innerHTML = `
    <div class="ws-arena">
      <div style="display:flex;justify-content:space-between;width:100%;font-size:0.86rem;color:#cbd5e1;font-weight:700">
        <span id="wsRound">Round 1</span>
        <span id="wsScore">0 — 0 (First to 5)</span>
      </div>
      <div class="ws-clue" id="wsClue">Clue: ...</div>
      <div class="ws-tiles" id="wsTiles"></div>
      <div class="ws-hint-line" id="wsHint"></div>
      <form class="ws-form" id="wsForm" autocomplete="off">
        <input id="wsInput" type="text" placeholder="Type unscrambled word..." />
        <button type="submit" class="btn btn-primary">Submit</button>
      </form>
      <div style="display:flex;gap:10px">
        <button id="wsHintBtn" class="btn btn-ghost btn-sm">Reveal First Letter</button>
      </div>
    </div>
  `;

  const roundEl = container.querySelector('#wsRound');
  const scoreEl = container.querySelector('#wsScore');
  const clueEl = container.querySelector('#wsClue');
  const tilesEl = container.querySelector('#wsTiles');
  const hintEl = container.querySelector('#wsHint');
  const inputEl = container.querySelector('#wsInput');
  const hintBtn = container.querySelector('#wsHintBtn');
  const form = container.querySelector('#wsForm');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = inputEl.value.trim();
    if (!val) return;
    ctx.sendAction({ word: val });
    inputEl.value = '';
  });

  hintBtn.addEventListener('click', () => {
    ctx.sound.click();
    ctx.sendAction({ action: 'hint' });
  });

  return {
    update(state, meta) {
      roundEl.textContent = `Round ${state.round} • ${state.length} letters`;
      scoreEl.textContent = `${meta.players[0]?.name || 'P1'} ${state.scores[0]} — ${state.scores[1]} ${meta.players[1]?.name || 'P2'} (First to ${state.target})`;
      clueEl.textContent = `Clue: ${state.clue}`;

      tilesEl.innerHTML = '';
      for (const ch of (state.revealWord || state.scrambled)) {
        const t = document.createElement('div');
        t.className = 'ws-tile';
        t.textContent = ch;
        if (state.revealWord) {
          t.style.background = '#22c55e';
          t.style.color = '#ffffff';
          t.style.boxShadow = '0 4px 0 #15803d';
        }
        tilesEl.appendChild(t);
      }

      if (state.phase === 'reveal' && state.lastResult) {
        const wName = meta.players[state.lastResult.winner]?.name || 'Someone';
        hintEl.textContent = `${wName} solved "${state.lastResult.word}"! Next word coming...`;
        if (lastRound !== state.round) {
          lastRound = state.round;
          if (state.lastResult.winner === ctx.getSlot()) ctx.sound.score();
          else ctx.sound.miss();
        }
        inputEl.disabled = true;
        hintBtn.disabled = true;
        ctx.setStatus(`${wName} got Round ${state.lastResult.round}!`, false);
      } else {
        hintEl.textContent = state.hint ? `Hint: starts with "${state.hint}"` : `Elapsed: ${state.elapsedSec}s`;
        inputEl.disabled = state.status !== 'playing';
        hintBtn.disabled = Boolean(state.hint) || state.status !== 'playing';
        if (state.status === 'playing') {
          ctx.setStatus('Unscramble the tiles first to score!', true);
        }
      }
    },
    destroy() {},
  };
}

// ==================== GUESS THE WORD (Secret Word A–Z Duel) ====================
const ALPHA_ROWS = [
  ['Q','W','E','R','T','Y','U','I','O','P'],
  ['A','S','D','F','G','H','J','K','L'],
  ['Z','X','C','V','B','N','M'],
];

function mountGuessTheWord(container, ctx) {
  let prevSeq = 0;
  let lastState = null;

  container.innerHTML = `
    <div class="gtw-wrap">
      <!-- Setup Phase -->
      <div class="gtw-setup" id="gtwSetup">
        <div class="ws-clue">Step 1 • Hide Your Secret Word</div>
        <h3 style="margin:0;font-family:var(--display);font-size:1.35rem">Pick a word for your friend to guess</h3>
        <p style="margin:0;color:var(--muted);font-size:0.88rem;text-align:center">Your word stays completely hidden until the match ends. Only letters A–Z (3 to 12 letters).</p>
        <form id="gtwForm" class="gtw-form" autocomplete="off">
          <input id="gtwWordInput" type="password" maxlength="12" placeholder="Type secret word (hidden)..." />
          <label class="gtw-show-toggle"><input id="gtwShowChk" type="checkbox" /> Show my word</label>
          <input id="gtwClueInput" type="text" maxlength="48" placeholder="Optional hint / clue (e.g. Animal, Fruit)..." />
          <div id="gtwErr" class="gtw-err"></div>
          <div class="gtw-setup-btns">
            <button type="submit" class="btn btn-primary" id="gtwLockBtn">🔒 Lock In Secret Word</button>
            <button type="button" class="btn btn-ghost" id="gtwRandBtn">🎲 Random Word</button>
          </div>
        </form>
        <div class="gtw-ready-bar" id="gtwReadyBar"></div>
      </div>

      <!-- Guessing Phase -->
      <div class="gtw-play hidden" id="gtwPlay">
        <div class="gtw-main-panel">
          <div class="gtw-panel-head">
            <span id="gtwTargetTitle">Opponent's Secret Word</span>
            <span id="gtwLives" class="gtw-lives"></span>
          </div>
          <div class="gtw-clue-pill hidden" id="gtwCluePill"></div>
          <div class="gtw-slots" id="gtwTargetSlots"></div>
          <div class="gtw-last" id="gtwLast"></div>
          <div class="gtw-kb" id="gtwKb"></div>
        </div>

        <aside class="gtw-side-panel">
          <h4>Your Secret Word</h4>
          <div class="gtw-mini-slots" id="gtwMySlots"></div>
          <div class="gtw-side-meta" id="gtwOppStats"></div>
          <div id="gtwOppWrong" class="gtw-wrong-list"></div>
        </aside>
      </div>
    </div>
  `;

  const setupEl = container.querySelector('#gtwSetup');
  const playEl = container.querySelector('#gtwPlay');
  const wordInp = container.querySelector('#gtwWordInput');
  const showChk = container.querySelector('#gtwShowChk');
  const clueInp = container.querySelector('#gtwClueInput');
  const errEl = container.querySelector('#gtwErr');
  const lockBtn = container.querySelector('#gtwLockBtn');
  const randBtn = container.querySelector('#gtwRandBtn');
  const readyBar = container.querySelector('#gtwReadyBar');
  const form = container.querySelector('#gtwForm');

  showChk.addEventListener('change', () => {
    wordInp.type = showChk.checked ? 'text' : 'password';
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const cleaned = wordInp.value.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (cleaned.length < 3 || cleaned.length > 12) {
      errEl.textContent = 'Please enter 3 to 12 letters (A–Z only).';
      return;
    }
    errEl.textContent = '';
    ctx.sound.pop();
    ctx.sendAction({ action: 'setWord', word: cleaned, clue: clueInp.value.trim() });
  });

  randBtn.addEventListener('click', () => {
    errEl.textContent = '';
    ctx.sound.dice();
    ctx.sendAction({ action: 'randomWord' });
  });

  function sendLetter(ch) {
    if (!lastState || lastState.status !== 'playing' || lastState.phase !== 'guessing') return;
    if (lastState.turn !== ctx.getSlot()) return;
    if (lastState.myGuessed.some((g) => g.ch === ch)) return;
    ctx.sendAction({ action: 'guessLetter', letter: ch });
  }

  const onKeyDown = (e) => {
    if (document.activeElement?.tagName === 'INPUT') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[a-zA-Z]$/.test(e.key) && lastState?.phase === 'guessing') {
      sendLetter(e.key.toUpperCase());
    }
  };
  window.addEventListener('keydown', onKeyDown);

  return {
    update(state, meta) {
      lastState = state;
      const mySlot = ctx.getSlot();
      const oppSlot = mySlot === 0 ? 1 : 0;
      const myTurn = state.status === 'playing' && state.phase === 'guessing' && state.turn === mySlot;
      const oppName = meta.players[oppSlot]?.name || 'Friend';

      if (state.phase === 'setup') {
        setupEl.classList.remove('hidden');
        playEl.classList.add('hidden');
        wordInp.disabled = state.iReady;
        clueInp.disabled = state.iReady;
        randBtn.disabled = state.iReady;
        lockBtn.disabled = state.iReady;
        lockBtn.textContent = state.iReady ? '✅ Word Locked!' : '🔒 Lock In Secret Word';
        readyBar.innerHTML = `
          <span class="gtw-badge ${state.iReady ? 'ok' : ''}">You: ${state.iReady ? 'Ready' : 'Choosing...'}</span>
          <span class="gtw-badge ${state.oppReady ? 'ok' : ''}">${oppName}: ${state.oppReady ? 'Ready' : 'Choosing...'}</span>
        `;
        ctx.setStatus(
          state.iReady ? `Secret word locked! Waiting for ${oppName}...` : 'Enter your hidden word (3–12 letters) or pick Random!',
          !state.iReady
        );
        return;
      }

      // Guessing / Finished Phase
      setupEl.classList.add('hidden');
      playEl.classList.remove('hidden');

      if (state.lastGuess?.seq && state.lastGuess.seq !== prevSeq) {
        prevSeq = state.lastGuess.seq;
        if (state.lastGuess.hit) ctx.sound.score();
        else ctx.sound.miss();
      }

      const myWrong = state.wrongCount[mySlot];
      const livesLeft = Math.max(0, state.maxWrong - myWrong);
      container.querySelector('#gtwTargetTitle').textContent = `${oppName}'s Word (${state.targetLength} letters)`;
      container.querySelector('#gtwLives').textContent = '❤'.repeat(livesLeft) + '🖤'.repeat(myWrong);

      const cluePill = container.querySelector('#gtwCluePill');
      if (state.targetClue) {
        cluePill.textContent = `Clue: ${state.targetClue}`;
        cluePill.classList.remove('hidden');
      } else {
        cluePill.classList.add('hidden');
      }

      // Main revealed word slots
      const slotsEl = container.querySelector('#gtwTargetSlots');
      slotsEl.innerHTML = '';
      state.targetSlots.forEach((ch) => {
        const tile = document.createElement('div');
        tile.className = 'gtw-slot' + (ch ? ' revealed' : '');
        tile.textContent = ch || '';
        slotsEl.appendChild(tile);
      });

      // Last guess feedback banner
      const lastEl = container.querySelector('#gtwLast');
      if (state.lastGuess) {
        const byName = state.lastGuess.by === mySlot ? 'You' : oppName;
        lastEl.textContent = state.lastGuess.hit
          ? `${byName} found "${state.lastGuess.letter}" ×${state.lastGuess.count}! Bonus turn!`
          : `${byName} missed "${state.lastGuess.letter}".`;
        lastEl.style.color = state.lastGuess.hit ? '#4ade80' : '#f87171';
      } else {
        lastEl.textContent = myTurn ? 'Pick any letter A–Z to start!' : `${oppName} guesses first!`;
        lastEl.style.color = '#cbd5e1';
      }

      // Alphabet keyboard
      const guessedMap = new Map(state.myGuessed.map((g) => [g.ch, g.hit]));
      const kbEl = container.querySelector('#gtwKb');
      kbEl.innerHTML = '';
      ALPHA_ROWS.forEach((row) => {
        const r = document.createElement('div');
        r.className = 'gtw-kb-row';
        row.forEach((ch) => {
          const b = document.createElement('button');
          b.className = 'gtw-key';
          b.textContent = ch;
          if (guessedMap.has(ch)) {
            b.classList.add(guessedMap.get(ch) ? 'hit' : 'miss');
            b.disabled = true;
          } else {
            b.disabled = !myTurn;
          }
          b.addEventListener('click', () => sendLetter(ch));
          r.appendChild(b);
        });
        kbEl.appendChild(r);
      });

      // Side card: my own word with opponent's hits highlighted live
      const mySlotsEl = container.querySelector('#gtwMySlots');
      mySlotsEl.innerHTML = '';
      state.mySlots.forEach(({ ch, found }) => {
        const m = document.createElement('span');
        m.className = 'gtw-mini-tile' + (found ? ' found' : '');
        m.textContent = ch;
        mySlotsEl.appendChild(m);
      });

      const oppWrong = state.wrongCount[oppSlot];
      container.querySelector('#gtwOppStats').textContent = `${oppName} wrong tries: ${oppWrong}/${state.maxWrong}`;
      container.querySelector('#gtwOppWrong').textContent = state.oppWrongLetters.length
        ? `Missed: ${state.oppWrongLetters.join(', ')}`
        : 'No wrong letters yet';

      if (state.status === 'playing') {
        ctx.setStatus(
          myTurn ? 'Your turn — guess a letter (A–Z)!' : `${oppName} is guessing your word...`,
          myTurn
        );
      }
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}

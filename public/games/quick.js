// Quick Duel clients: Rock Paper Scissors, Memory Match, Reaction Duel

export function mountQuickGame(gameId, container, ctx) {
  if (gameId === 'rps') return mountRps(container, ctx);
  if (gameId === 'memory') return mountMemory(container, ctx);
  if (gameId === 'reaction') return mountReaction(container, ctx);
  return { update() {}, destroy() {} };
}

// ==================== ROCK PAPER SCISSORS ====================
const RPS_ICON = { rock: '✊', paper: '✋', scissors: '✌️' };

function mountRps(container, ctx) {
  let lastRevealRound = -1;
  container.innerHTML = `
    <div class="rps-arena">
      <div class="rps-stage">
        <div class="rps-slot">
          <div class="rps-hand p0" id="rpsH0">❔</div>
          <small id="rpsN0">Player 1</small>
          <strong id="rpsS0" style="color:var(--p1)">0</strong>
        </div>
        <div style="text-align:center">
          <div id="rpsRound" style="font-size:0.8rem;color:var(--muted);font-weight:700">ROUND 1</div>
          <div style="font-family:var(--display);font-size:1.4rem;font-weight:800;margin:4px 0" id="rpsCenter">VS</div>
          <div id="rpsTarget" style="font-size:0.75rem;color:var(--gold)">First to 5</div>
        </div>
        <div class="rps-slot">
          <div class="rps-hand p1" id="rpsH1">❔</div>
          <small id="rpsN1">Player 2</small>
          <strong id="rpsS1" style="color:var(--p2)">0</strong>
        </div>
      </div>
      <div class="rps-choices" id="rpsChoices">
        <button class="rps-btn" data-move="rock"><span class="emoji">✊</span>Rock</button>
        <button class="rps-btn" data-move="paper"><span class="emoji">✋</span>Paper</button>
        <button class="rps-btn" data-move="scissors"><span class="emoji">✌️</span>Scissors</button>
      </div>
    </div>
  `;

  container.querySelectorAll('.rps-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.sound.click();
      ctx.sendAction({ move: btn.dataset.move });
    });
  });

  return {
    update(state, meta) {
      const mySlot = ctx.getSlot();
      const opp = mySlot === 0 ? 1 : 0;
      container.querySelector('#rpsN0').textContent = meta.players[0]?.name || 'P1';
      container.querySelector('#rpsN1').textContent = meta.players[1]?.name || 'P2';
      container.querySelector('#rpsS0').textContent = `${state.scores[0]} / ${state.target}`;
      container.querySelector('#rpsS1').textContent = `${state.scores[1]} / ${state.target}`;
      container.querySelector('#rpsRound').textContent = `ROUND ${state.round}`;

      const h0 = container.querySelector('#rpsH0');
      const h1 = container.querySelector('#rpsH1');
      const center = container.querySelector('#rpsCenter');

      if (state.phase === 'reveal' && state.revealedChoices) {
        h0.textContent = RPS_ICON[state.revealedChoices[0]];
        h1.textContent = RPS_ICON[state.revealedChoices[1]];
        h0.classList.remove('ready');
        h1.classList.remove('ready');
        const rw = state.lastReveal?.winner;
        if (rw === 'draw') {
          center.textContent = 'DRAW!';
          ctx.setStatus('Tie round! Pick again shortly...', false);
        } else {
          const name = meta.players[rw]?.name || `P${rw + 1}`;
          center.textContent = rw === mySlot ? 'YOU WIN!' : `${name}!`;
          ctx.setStatus(`${name} won Round ${state.lastReveal.round}!`, rw === mySlot);
        }
        if (lastRevealRound !== state.round) {
          lastRevealRound = state.round;
          if (rw === mySlot) ctx.sound.score();
          else if (rw === 'draw') ctx.sound.draw();
          else ctx.sound.miss();
        }
      } else {
        [0, 1].forEach((i) => {
          const el = i === 0 ? h0 : h1;
          if (i === mySlot) {
            el.textContent = state.myChoice ? RPS_ICON[state.myChoice] : '❔';
            el.classList.toggle('ready', !state.myChoice);
          } else {
            el.textContent = state.picked[i] ? '✅' : '⏳';
            el.classList.toggle('ready', !state.picked[i]);
          }
        });
        center.textContent = 'VS';
        if (!state.myChoice) ctx.setStatus('Lock in Rock, Paper, or Scissors!', true);
        else if (!state.picked[opp]) ctx.setStatus('Locked! Waiting for your friend to pick...', false);
      }

      container.querySelectorAll('.rps-btn').forEach((btn) => {
        btn.classList.toggle('picked', state.myChoice === btn.dataset.move && state.phase === 'pick');
        btn.disabled = state.phase !== 'pick' || state.status !== 'playing';
      });
    },
    destroy() {},
  };
}

// ==================== MEMORY MATCH ====================
function mountMemory(container, ctx) {
  let prevHitSeq = null;
  const grid = document.createElement('div');
  grid.className = 'mem-grid';
  container.appendChild(grid);

  const info = document.createElement('div');
  info.className = 'board-side-info';
  container.appendChild(info);

  const cards = [];
  for (let i = 0; i < 24; i++) {
    const b = document.createElement('button');
    b.className = 'mem-card back';
    b.addEventListener('click', () => {
      ctx.sound.pop();
      ctx.sendAction({ idx: i });
    });
    grid.appendChild(b);
    cards.push(b);
  }

  return {
    update(state, meta) {
      const mySlot = ctx.getSlot();
      const myTurn = state.turn === mySlot && state.status === 'playing' && !state.locked;

      state.cards.forEach((c, i) => {
        const el = cards[i];
        el.className = 'mem-card';
        if (c.matchedBy !== null) {
          el.classList.add(`matched-${c.matchedBy}`);
          el.textContent = c.icon;
          el.disabled = true;
        } else if (c.flipped) {
          el.classList.add('open');
          el.textContent = c.icon;
          el.disabled = true;
        } else {
          el.classList.add('back');
          el.textContent = '';
          el.disabled = !myTurn;
        }
      });

      info.innerHTML = `
        <span style="color:var(--p1);font-weight:700">${meta.players[0]?.name || 'P1'}: ${state.scores[0]} pairs</span>
        <span style="color:var(--p2);font-weight:700">${meta.players[1]?.name || 'P2'}: ${state.scores[1]} pairs</span>
      `;

      if (state.lastMatch) {
        const key = `${state.lastMatch.pair.join('-')}-${state.lastMatch.hit}`;
        if (key !== prevHitSeq) {
          prevHitSeq = key;
          if (state.lastMatch.hit) ctx.sound.score();
          else ctx.sound.miss();
        }
      }

      if (state.status === 'playing') {
        if (state.turn === mySlot) ctx.setStatus('Your turn — flip two matching cards!', true);
        else ctx.setStatus(`${meta.players[state.turn]?.name || 'Friend'} is flipping...`, false);
      }
    },
    destroy() {},
  };
}

// ==================== REACTION DUEL ====================
function mountReaction(container, ctx) {
  let prevPhase = null;
  let lastRoundNum = 0;

  const pad = document.createElement('button');
  pad.className = 'reaction-pad waiting';
  pad.innerHTML = `<div class="big" id="rxBig">WAIT...</div><div class="small" id="rxSub">Tap the instant it turns GREEN!</div>`;
  container.appendChild(pad);

  const hint = document.createElement('div');
  hint.className = 'controls-hint';
  hint.innerHTML = `Click / Tap anywhere on the pad or press <kbd>Space</kbd> • First to 5`;
  container.appendChild(hint);

  const tap = () => {
    ctx.sendAction({ type: 'tap' });
  };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    tap();
  });

  const onKey = (e) => {
    if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT') {
      e.preventDefault();
      tap();
    }
  };
  window.addEventListener('keydown', onKey);

  return {
    update(state, meta) {
      const mySlot = ctx.getSlot();
      pad.className = `reaction-pad ${state.phase}`;
      const big = pad.querySelector('#rxBig');
      const sub = pad.querySelector('#rxSub');

      if (state.phase === 'waiting') {
        big.textContent = 'HOLD...';
        sub.textContent = `Round ${state.round} • Don't tap early!`;
        ctx.setStatus(`Score: ${state.scores[0]} — ${state.scores[1]} (First to ${state.target})`, false);
      } else if (state.phase === 'go') {
        big.textContent = 'GO! TAP NOW!';
        sub.textContent = 'FIRST CLICK WINS THE POINT!';
        ctx.setStatus('⚡ GO! GO! GO!', true);
        if (prevPhase !== 'go') ctx.sound.go();
      } else if (state.phase === 'roundResult' && state.lastRound) {
        const lr = state.lastRound;
        const winName = meta.players[lr.winner]?.name || `Player ${lr.winner + 1}`;
        if (lr.falseStartBy !== null) {
          const fsName = meta.players[lr.falseStartBy]?.name || 'Someone';
          big.textContent = 'FALSE START!';
          sub.textContent = `${fsName} jumped early — point to ${winName}!`;
        } else {
          big.textContent = lr.winner === mySlot ? `${lr.reactionMs} ms!` : `${winName} wins!`;
          sub.textContent = `${winName} reacted in ${lr.reactionMs} ms!`;
        }
        if (lastRoundNum !== lr.round) {
          lastRoundNum = lr.round;
          if (lr.winner === mySlot) ctx.sound.score();
          else ctx.sound.hit();
        }
        ctx.setStatus(`Score: ${state.scores[0]} — ${state.scores[1]} • Next round soon...`, false);
      }
      prevPhase = state.phase;
    },
    destroy() {
      window.removeEventListener('keydown', onKey);
    },
  };
}

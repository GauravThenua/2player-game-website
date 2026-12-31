import { getGameArt } from './artwork.js';
import { sound } from './audio.js';
import { mountGame } from '../games/index.js';

const $ = (id) => document.getElementById(id);

// Per-tab player ID (so two tabs on same browser work seamlessly as P1 & P2!)
let playerId = sessionStorage.getItem('duoplay_pid');
if (!playerId) {
  playerId = 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  sessionStorage.setItem('duoplay_pid', playerId);
}

let playerName = localStorage.getItem('duoplay_name') || '';
if (!playerName) {
  playerName = 'Player ' + (Math.floor(Math.random() * 89) + 10);
}

const state = {
  games: [],
  categories: [],
  category: 'all',
  search: '',
  roomCode: null,
  slot: 0,
  meta: null,
  gameState: null,
  activeGameId: null,
  mountedGame: null,
  finishSoundPlayed: false,
  chatOpen: window.innerWidth > 900,
  pendingJoinCode: null,
  unreadChat: false,
};

const socket = io();

// ========== SOUND BUTTONS ==========
const ICON_SOUND_ON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
const ICON_SOUND_OFF = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;

function syncSoundIcons() {
  const html = sound.muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
  $('lobbySoundBtn').innerHTML = html;
  $('roomSoundBtn').innerHTML = html;
}
syncSoundIcons();
$('lobbySoundBtn').addEventListener('click', () => { sound.toggleMute(); syncSoundIcons(); });
$('roomSoundBtn').addEventListener('click', () => { sound.toggleMute(); syncSoundIcons(); });

// ========== TOAST ==========
let toastTimer = null;
function showToast(msg, ms = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
}

// ========== NICKNAME ==========
function syncPlayerNameUI() {
  $('headerPlayerName').textContent = playerName;
}
syncPlayerNameUI();

let nameModalCallback = null;
function openNameModal({ title = 'Choose Your Nickname', sub = 'Your friend will see this name in the room.', cancelable = true, onSave = null } = {}) {
  $('nameModalTitle').textContent = title;
  $('nameModalSub').textContent = sub;
  $('nameModalInput').value = playerName;
  $('nameModalCancel').classList.toggle('hidden', !cancelable);
  nameModalCallback = onSave;
  $('nameModal').classList.remove('hidden');
  setTimeout(() => $('nameModalInput').focus(), 40);
}

$('nameChipBtn').addEventListener('click', () => {
  openNameModal({
    title: 'Edit Nickname',
    onSave(val) {
      playerName = val;
      localStorage.setItem('duoplay_name', val);
      syncPlayerNameUI();
      if (state.roomCode) socket.emit('player:name', val);
    },
  });
});
$('nameModalCancel').addEventListener('click', () => $('nameModal').classList.add('hidden'));
$('nameForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const val = $('nameModalInput').value.trim().slice(0, 18);
  if (!val) return;
  $('nameModal').classList.add('hidden');
  playerName = val;
  localStorage.setItem('duoplay_name', val);
  syncPlayerNameUI();
  if (nameModalCallback) {
    const cb = nameModalCallback;
    nameModalCallback = null;
    cb(val);
  }
});

// ========== THEME TOGGLE (CrazyGames Dark ↔ Poki Mint Playground) ==========
const themeMeta = document.getElementById('themeColorMeta');
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('duoplay_theme', theme);
  const btn = $('themeIcon');
  if (btn) btn.textContent = theme === 'poki' ? '🌙' : '☀️';
  if (themeMeta) themeMeta.setAttribute('content', theme === 'poki' ? '#7ee8fa' : '#0c0d14');
}
applyTheme(localStorage.getItem('duoplay_theme') || 'crazy');
$('themeToggleBtn')?.addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme') || 'crazy';
  applyTheme(cur === 'crazy' ? 'poki' : 'crazy');
  sound.pop();
});

$('fullscreenBtn')?.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

// ========== CONFETTI BURST ON VICTORY ==========
function spawnConfetti() {
  const layer = $('reactionLayer');
  if (!layer) return;
  const colors = ['#6842ff', '#83ffe7', '#ff4d7d', '#fbbf24', '#22c55e', '#38bdf8'];
  for (let i = 0; i < 42; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = colors[i % colors.length];
    p.style.animationDuration = `${1.8 + Math.random() * 1.6}s`;
    p.style.animationDelay = `${Math.random() * 0.4}s`;
    layer.appendChild(p);
    setTimeout(() => p.remove(), 4000);
  }
}

// ========== LOBBY RENDERING ==========
const CAT_ICONS = {
  all: '🔥',
  racing: '🏎️',
  sports: '⚽',
  board: '♟️',
  word: '🔤',
  quick: '⚡',
};
const FEATURED_IDS = new Set(['carracing', 'bikeracing', 'football']);

function renderCategories() {
  const wrap = $('categoryTabs');
  wrap.innerHTML = '';
  for (const cat of state.categories) {
    const btn = document.createElement('button');
    btn.className = 'cat-tab' + (state.category === cat.id ? ' active' : '');
    btn.innerHTML = `<span class="cat-ico">${CAT_ICONS[cat.id] || '🎮'}</span><span>${cat.label}</span>`;
    btn.addEventListener('click', () => {
      sound.click();
      state.category = cat.id;
      const t = $('gridTitle');
      if (t) t.textContent = cat.id === 'all' ? '🔥 Featured & Popular 2-Player Games' : `${CAT_ICONS[cat.id] || '🎮'} ${cat.label}`;
      renderCategories();
      renderGames();
    });
    wrap.appendChild(btn);
  }
}

function renderGames() {
  const grid = $('gameGrid');
  const q = state.search.trim().toLowerCase();
  const list = state.games.filter((g) => {
    const matchCat = state.category === 'all' || g.category === state.category;
    const matchQ = !q || g.name.toLowerCase().includes(q) || g.tagline.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const cntEl = $('gridCount');
  if (cntEl) cntEl.textContent = `${list.length} game${list.length === 1 ? '' : 's'}`;

  if (list.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--muted)">No games match "${q}".</div>`;
    return;
  }

  grid.innerHTML = '';
  list.forEach((g, idx) => {
    const isFeatured = state.category === 'all' && !q && FEATURED_IDS.has(g.id);
    const card = document.createElement('article');
    card.className = 'game-card' + (isFeatured ? ' featured' : '');
    card.style.animationDelay = `${Math.min(idx * 28, 360)}ms`;
    const badgeClass = g.badge === 'New' ? 'new' : (g.badge === 'Popular' || g.badge === 'Featured' ? 'pop' : 'cls');
    card.innerHTML = `
      <div class="game-art">
        ${getGameArt(g.id)}
      </div>
      <span class="card-badge ${badgeClass}">${g.badge}</span>
      <span class="card-mode">${g.mode === 'realtime' ? '⚡ Live' : '2P'}</span>
      <div class="card-overlay">
        <div>
          <h3>${g.name}</h3>
          <div class="card-sub">${g.tagline}</div>
        </div>
        <span class="play-pill">PLAY ▶</span>
      </div>
    `;
    card.addEventListener('click', () => {
      sound.pop();
      createRoomForGame(g.id);
    });
    grid.appendChild(card);
  });
}

$('searchInput').addEventListener('input', (e) => {
  state.search = e.target.value;
  renderGames();
});

$('quickJoinForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('quickJoinInput').value.trim().toUpperCase();
  if (code.length < 4) return showToast('Enter a valid 6-character room code.');
  $('quickJoinInput').value = '';
  joinRoomByCode(code);
});

$('logoLink').addEventListener('click', (e) => {
  e.preventDefault();
  leaveRoom();
});

// ========== ROOM LIFECYCLE ==========
function getGameMeta(gameId) {
  return state.games.find((g) => g.id === gameId) || state.games[0];
}

function getInviteUrl(code) {
  return `${window.location.origin}/room/${code}`;
}

function showView(name) {
  $('lobbyView').classList.toggle('hidden', name !== 'lobby');
  $('roomView').classList.toggle('hidden', name !== 'room');
}

function createRoomForGame(gameId) {
  socket.emit('room:create', { gameId, playerId, playerName }, (res) => {
    if (res?.error) return showToast(res.error);
    enterRoom(res.code, res.slot, res.meta, res.state);
    history.pushState({}, '', `/room/${res.code}`);
  });
}

function joinRoomByCode(code) {
  socket.emit('room:join', { code, playerId, playerName }, (res) => {
    if (res?.error) {
      showToast(res.error, 4000);
      history.replaceState({}, '', '/');
      showView('lobby');
      return;
    }
    enterRoom(res.code, res.slot, res.meta, res.state);
    history.replaceState({}, '', `/room/${res.code}`);
    if (res.reconnected) showToast('Reconnected to your match!');
  });
}

function enterRoom(code, slot, meta, gameState) {
  state.roomCode = code;
  state.slot = slot;
  state.meta = meta;
  state.gameState = gameState;
  state.finishSoundPlayed = false;

  showView('room');
  if (window.innerWidth <= 900) state.chatOpen = false;
  $('chatPanel').classList.toggle('collapsed', !state.chatOpen);
  renderChatMessages(meta.messages || []);
  applyRoomUpdate(meta, gameState, true);
}

function leaveRoom() {
  if (state.roomCode) {
    socket.emit('room:leave');
  }
  destroyMountedGame();
  state.roomCode = null;
  state.meta = null;
  state.gameState = null;
  state.activeGameId = null;
  showView('lobby');
  history.pushState({}, '', '/');
}

$('leaveRoomBtn').addEventListener('click', () => {
  sound.click();
  leaveRoom();
});

function destroyMountedGame() {
  if (state.mountedGame) {
    try { state.mountedGame.destroy?.(); } catch {}
    state.mountedGame = null;
  }
  $('gameStage').innerHTML = '';
}

function applyRoomUpdate(meta, gameState, forceRemount = false) {
  if (!meta) return;
  state.meta = meta;
  if (gameState) state.gameState = gameState;

  const gm = getGameMeta(meta.gameId);
  $('roomGameName').textContent = gm?.name || meta.gameId;
  $('roomCodeBadge').textContent = meta.code;
  $('waitRoomCode').textContent = meta.code;
  $('waitGameName').textContent = gm?.name || meta.gameId;

  const inviteUrl = getInviteUrl(meta.code);
  $('inviteLinkInput').value = inviteUrl;
  const shareText = `Join me for ${gm?.name || 'a game'} on DuoPlay! Click to play live: ${inviteUrl}`;
  $('whatsappShareBtn').href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  $('nativeShareBtn').classList.toggle('hidden', !navigator.share);

  const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  $('localHint').classList.toggle('hidden', !isLocal);

  // Scoreboard
  const p0 = meta.players[0];
  const p1 = meta.players[1];
  $('p1Name').textContent = p0 ? p0.name + (state.slot === 0 ? ' (You)' : '') : 'Waiting...';
  $('p2Name').textContent = p1 ? p1.name + (state.slot === 1 ? ' (You)' : '') : 'Waiting...';
  $('p1Score').textContent = p0?.wins ?? 0;
  $('p2Score').textContent = p1?.wins ?? 0;

  $('p1Card').classList.toggle('is-me', state.slot === 0);
  $('p2Card').classList.toggle('is-me', state.slot === 1);
  $('p1Card').querySelector('.conn-dot').className = 'conn-dot ' + (p0 ? (p0.connected ? 'online' : 'offline') : '');
  $('p2Card').querySelector('.conn-dot').className = 'conn-dot ' + (p1 ? (p1.connected ? 'online' : 'offline') : '');

  // Waiting overlay when fewer than 2 players
  $('waitingOverlay').classList.toggle('hidden', meta.isFull);

  // Mount or update active game client
  if (forceRemount || state.activeGameId !== meta.gameId) {
    destroyMountedGame();
    state.activeGameId = meta.gameId;
    state.finishSoundPlayed = false;
    state.mountedGame = mountGame(meta.gameId, $('gameStage'), {
      sendAction: (payload) => socket.emit('game:action', payload),
      sendInput: (payload) => socket.emit('game:input', payload),
      getSlot: () => state.slot,
      getMeta: () => state.meta,
      setStatus: (text, isYourTurn) => {
        const el = $('arenaStatus');
        el.textContent = text;
        el.classList.toggle('your-turn', Boolean(isYourTurn));
      },
      sound,
    });
  }

  if (!meta.isFull) {
    $('arenaStatus').textContent = 'Waiting for your friend to open the invite link...';
    $('arenaStatus').classList.remove('your-turn');
    $('finishOverlay').classList.add('hidden');
    return;
  }

  if (state.gameState) {
    // Highlight active turn in scoreboard
    const t = state.gameState.turn;
    $('p1Card').classList.toggle('active-turn', state.gameState.status === 'playing' && t === 0);
    $('p2Card').classList.toggle('active-turn', state.gameState.status === 'playing' && t === 1);

    state.mountedGame?.update(state.gameState, meta);
    updateFinishOverlay(state.gameState, meta);
  }
}

function updateFinishOverlay(gs, meta) {
  const finished = gs.status === 'finished';
  $('finishOverlay').classList.toggle('hidden', !finished);
  if (!finished) {
    state.finishSoundPlayed = false;
    return;
  }

  if (gs.winner === 'draw') {
    $('finishEmoji').textContent = '🤝';
    $('finishTitle').textContent = "It's a Draw!";
    $('finishSub').textContent = 'Dead even! Run a rematch to settle the score.';
    if (!state.finishSoundPlayed) sound.draw();
  } else if (gs.winner === state.slot) {
    $('finishEmoji').textContent = '🏆';
    $('finishTitle').textContent = 'Victory!';
    $('finishSub').textContent = `You beat ${meta.players[state.slot === 0 ? 1 : 0]?.name || 'your friend'}!`;
    if (!state.finishSoundPlayed) { sound.win(); spawnConfetti(); }
  } else {
    $('finishEmoji').textContent = '🔥';
    $('finishTitle').textContent = `${meta.players[gs.winner]?.name || 'Friend'} Won!`;
    $('finishSub').textContent = 'So close — hit Rematch to get revenge!';
    if (!state.finishSoundPlayed) sound.lose();
  }
  state.finishSoundPlayed = true;

  const votes = meta.rematchVotes || [];
  const iVoted = votes.includes(state.slot);
  const oppVoted = votes.includes(state.slot === 0 ? 1 : 0);
  $('rematchBtn').disabled = iVoted;
  $('rematchBtn').textContent = iVoted ? 'Waiting...' : oppVoted ? 'Accept Rematch!' : 'Rematch';
  $('rematchStatus').textContent = iVoted
    ? 'Waiting for your friend to accept rematch...'
    : oppVoted
    ? 'Your friend wants a rematch!'
    : '';
}

// ========== INVITE & SHARING ==========
async function copyInviteLink() {
  if (!state.roomCode) return;
  const url = getInviteUrl(state.roomCode);
  try {
    await navigator.clipboard.writeText(url);
    showToast('Invite link copied! Send it to your friend.');
    sound.pop();
  } catch {
    $('inviteLinkInput').select();
    document.execCommand('copy');
    showToast('Invite link copied!');
  }
}
$('copyInviteBtn').addEventListener('click', copyInviteLink);
$('headerCopyLinkBtn').addEventListener('click', copyInviteLink);
$('roomCodeBadge').addEventListener('click', () => {
  if (!state.roomCode) return;
  navigator.clipboard?.writeText(state.roomCode).catch(() => {});
  showToast(`Room code ${state.roomCode} copied!`);
});
$('nativeShareBtn').addEventListener('click', async () => {
  const gm = getGameMeta(state.meta?.gameId);
  const url = getInviteUrl(state.roomCode);
  try {
    await navigator.share({
      title: `Play ${gm?.name || 'DuoPlay'} with me!`,
      text: `Join my ${gm?.name || 'game'} room on DuoPlay:`,
      url,
    });
  } catch {}
});
$('openSecondTabBtn').addEventListener('click', () => {
  if (state.roomCode) window.open(getInviteUrl(state.roomCode), '_blank');
});

// ========== REMATCH / SWITCH GAME / RULES ==========
$('rematchBtn').addEventListener('click', () => {
  sound.click();
  socket.emit('game:rematch');
});

function openSwitchModal() {
  const grid = $('switchGrid');
  grid.innerHTML = '';
  for (const g of state.games) {
    const btn = document.createElement('button');
    btn.className = 'switch-item' + (g.id === state.meta?.gameId ? ' current' : '');
    btn.innerHTML = `<div class="mini-art">${getGameArt(g.id)}</div><span>${g.name}</span>`;
    btn.addEventListener('click', () => {
      sound.pop();
      socket.emit('game:switch', g.id);
      $('switchModal').classList.add('hidden');
    });
    grid.appendChild(btn);
  }
  $('switchModal').classList.remove('hidden');
}
$('switchGameBtn').addEventListener('click', openSwitchModal);
$('finishSwitchBtn').addEventListener('click', openSwitchModal);
$('switchModalClose').addEventListener('click', () => $('switchModal').classList.add('hidden'));

$('roomRulesBtn').addEventListener('click', () => {
  const gm = getGameMeta(state.meta?.gameId);
  if (!gm) return;
  $('rulesTitle').textContent = `How to Play ${gm.name}`;
  $('rulesBody').textContent = gm.howToPlay;
  $('rulesControls').textContent = gm.controls;
  $('rulesDuration').textContent = gm.duration;
  $('rulesModal').classList.remove('hidden');
});
$('rulesClose').addEventListener('click', () => $('rulesModal').classList.add('hidden'));

// Close modals on backdrop click
document.querySelectorAll('.modal-backdrop').forEach((bd) => {
  bd.addEventListener('click', () => {
    const modal = bd.closest('.modal');
    if (modal.id === 'nameModal' && $('nameModalCancel').classList.contains('hidden')) return;
    modal.classList.add('hidden');
  });
});

// ========== CHAT & REACTIONS ==========
function appendChatMessage(msg) {
  const box = $('chatMessages');
  const div = document.createElement('div');
  if (msg.type === 'system') {
    div.className = 'chat-msg system';
    div.textContent = msg.text;
  } else {
    div.className = `chat-msg slot-${msg.slot}`;
    const s = document.createElement('span');
    s.className = 'sender';
    s.textContent = msg.sender + ':';
    const t = document.createElement('span');
    t.textContent = msg.text;
    div.appendChild(s);
    div.appendChild(t);
  }
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function renderChatMessages(msgs) {
  $('chatMessages').innerHTML = '';
  msgs.forEach(appendChatMessage);
}

$('chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('chatInput').value.trim();
  if (!text) return;
  socket.emit('chat:send', text);
  $('chatInput').value = '';
});

$('chatToggleBtn').addEventListener('click', () => {
  state.chatOpen = !state.chatOpen;
  $('chatPanel').classList.toggle('collapsed', !state.chatOpen);
  if (state.chatOpen) {
    state.unreadChat = false;
    $('chatUnreadDot').classList.add('hidden');
  }
});
$('chatCloseBtn').addEventListener('click', () => {
  state.chatOpen = false;
  $('chatPanel').classList.add('collapsed', true);
});

$('quickReactBar').querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', () => {
    socket.emit('room:react', btn.dataset.emoji);
  });
});

function spawnReaction({ emoji, sender, slot }) {
  const layer = $('reactionLayer');
  const el = document.createElement('div');
  el.className = 'floating-reaction';
  el.style.left = `${18 + Math.random() * 64}%`;
  el.innerHTML = `<span>${emoji}</span><small style="color:${slot === 0 ? 'var(--p1)' : 'var(--p2)'}">${sender}</small>`;
  layer.appendChild(el);
  sound.pop();
  setTimeout(() => el.remove(), 2000);
}

// ========== SOCKET EVENTS ==========
socket.on('lobby:stats', (stats) => {
  $('onlineCount').textContent = stats.onlinePlayers;
});

socket.on('room:state', ({ meta, state: gs, slot }) => {
  if (typeof slot === 'number') state.slot = slot;
  const gameChanged = state.activeGameId !== meta.gameId;
  applyRoomUpdate(meta, gs, gameChanged);
});

socket.on('room:meta', (meta) => {
  applyRoomUpdate(meta, null, false);
});

socket.on('game:state', (gs) => {
  state.gameState = gs;
  if (!state.meta?.isFull) return;
  const t = gs.turn;
  $('p1Card').classList.toggle('active-turn', gs.status === 'playing' && t === 0);
  $('p2Card').classList.toggle('active-turn', gs.status === 'playing' && t === 1);
  state.mountedGame?.update(gs, state.meta);
  updateFinishOverlay(gs, state.meta);
});

socket.on('chat:message', (msg) => {
  appendChatMessage(msg);
  if (msg.type === 'chat' && !state.chatOpen) {
    state.unreadChat = true;
    $('chatUnreadDot').classList.remove('hidden');
  }
});

socket.on('room:reaction', spawnReaction);

socket.on('connect', () => {
  if (state.roomCode) {
    joinRoomByCode(state.roomCode);
  }
});

// ========== BOOT ==========
async function boot() {
  const res = await fetch('/api/games');
  const data = await res.json();
  state.categories = data.categories;
  state.games = data.games;
  renderCategories();
  renderGames();

  // Check if landed via invite link /room/XXXXXX
  const match = window.location.pathname.match(/^\/room\/([A-Za-z0-9]{4,8})\/?$/);
  if (match) {
    const code = match[1].toUpperCase();
    // Fetch preview info so friend sees which game they're entering!
    try {
      const infoRes = await fetch(`/api/room/${code}`);
      if (infoRes.ok) {
        const info = await infoRes.json();
        const gm = getGameMeta(info.gameId);
        if (!localStorage.getItem('duoplay_name')) {
          openNameModal({
            title: `Join ${gm?.name || 'Game'}!`,
            sub: `${info.players[0]?.name || 'Your friend'} invited you to room ${code}. Enter your name to jump in!`,
            cancelable: false,
            onSave() { joinRoomByCode(code); },
          });
          return;
        }
      }
    } catch {}
    joinRoomByCode(code);
  }
}

window.addEventListener('popstate', () => {
  const match = window.location.pathname.match(/^\/room\/([A-Za-z0-9]{4,8})\/?$/);
  if (match) {
    joinRoomByCode(match[1].toUpperCase());
  } else if (state.roomCode) {
    leaveRoom();
  }
});

boot();

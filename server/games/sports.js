// New Poki/CrazyGames-inspired 2-player online game engines:
// 1. Pro Football (Top-down stadium momentum physics soccer, HaxBall style)
// 2. Tour de Duo Cycling (Side-scrolling mountain road stage with elevation, cadence, sprint & drafting)
// 3. Arena Duel Shooter (Tactical cover-based top-down 1v1 shooter with mouse aim, crates, dash & pickups)

// ==================== 1. PRO FOOTBALL (Stadium Soccer) ====================
const FB_W = 1000;
const FB_H = 600;
const FB_PITCH = { x: 64, y: 48, w: 872, h: 504 };
const FB_GOAL_H = 156;
const FB_GOAL_DEPTH = 40;
const FB_PLAYER_R = 21;
const FB_BALL_R = 13;
const FB_DURATION = 90; // seconds
const FB_WIN_GOALS = 5;

function resetFootballPositions(state, kickoffTo = null) {
  state.players[0].x = FB_PITCH.x + 220;
  state.players[0].y = FB_H / 2;
  state.players[0].vx = 0; state.players[0].vy = 0;
  state.players[0].stamina = 100;
  state.players[0].kickCooldown = 0;
  state.players[0].kickFlash = 0;

  state.players[1].x = FB_PITCH.x + FB_PITCH.w - 220;
  state.players[1].y = FB_H / 2;
  state.players[1].vx = 0; state.players[1].vy = 0;
  state.players[1].stamina = 100;
  state.players[1].kickCooldown = 0;
  state.players[1].kickFlash = 0;

  state.ball.x = FB_W / 2;
  state.ball.y = FB_H / 2;
  state.ball.vx = kickoffTo === 0 ? -90 : kickoffTo === 1 ? 90 : 0;
  state.ball.vy = 0;
  state.ball.spin = 0;
  state.kickoffPause = 1.1;
}

export function createFootball() {
  const s = {
    type: 'football',
    status: 'playing',
    phase: 'kickoff', // kickoff | playing | goal | finished
    width: FB_W,
    height: FB_H,
    pitch: FB_PITCH,
    goalH: FB_GOAL_H,
    goalDepth: FB_GOAL_DEPTH,
    timeLeft: FB_DURATION,
    overtime: false,
    scores: [0, 0],
    lastScorer: null,
    goalTimer: 0,
    kickoffPause: 1.2,
    players: [
      { slot: 0, x: 0, y: 0, vx: 0, vy: 0, r: FB_PLAYER_R, stamina: 100, sprinting: false, kickCooldown: 0, kickFlash: 0, facing: 0 },
      { slot: 1, x: 0, y: 0, vx: 0, vy: 0, r: FB_PLAYER_R, stamina: 100, sprinting: false, kickCooldown: 0, kickFlash: 0, facing: Math.PI },
    ],
    ball: { x: FB_W / 2, y: FB_H / 2, vx: 0, vy: 0, r: FB_BALL_R, spin: 0 },
    inputs: [
      { up: false, down: false, left: false, right: false, kick: false, sprint: false },
      { up: false, down: false, left: false, right: false, kick: false, sprint: false },
    ],
    winner: null,
    forSlot() {
      const { inputs, ...pub } = this;
      return pub;
    },
  };
  resetFootballPositions(s, null);
  return s;
}

export function inputFootball(state, slot, payload) {
  if (!state.inputs[slot] || !payload) return false;
  for (const k of ['up', 'down', 'left', 'right', 'kick', 'sprint']) {
    if (typeof payload[k] === 'boolean') state.inputs[slot][k] = payload[k];
  }
  return true;
}

export function tickFootball(state, dt) {
  if (state.status !== 'playing') return false;

  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    if (state.goalTimer <= 0) {
      resetFootballPositions(state, state.lastScorer === 0 ? 1 : 0);
      state.phase = 'kickoff';
    }
    return true;
  }

  if (state.phase === 'kickoff') {
    state.kickoffPause -= dt;
    if (state.kickoffPause <= 0) state.phase = 'playing';
  } else {
    // Match clock
    if (!state.overtime) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        if (state.scores[0] !== state.scores[1]) {
          state.status = 'finished';
          state.phase = 'finished';
          state.winner = state.scores[0] > state.scores[1] ? 0 : 1;
          return true;
        }
        state.overtime = true; // Next goal wins!
      }
    }
  }

  const pTop = FB_PITCH.y, pBot = FB_PITCH.y + FB_PITCH.h;
  const pLeft = FB_PITCH.x, pRight = FB_PITCH.x + FB_PITCH.w;
  const gTop = (FB_H - FB_GOAL_H) / 2, gBot = (FB_H + FB_GOAL_H) / 2;

  // Player movement
  for (const pl of state.players) {
    const inp = state.inputs[pl.slot];
    if (pl.kickCooldown > 0) pl.kickCooldown = Math.max(0, pl.kickCooldown - dt);
    if (pl.kickFlash > 0) pl.kickFlash = Math.max(0, pl.kickFlash - dt);

    let ax = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    let ay = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
    const alen = Math.hypot(ax, ay);
    if (alen > 0) { ax /= alen; ay /= alen; pl.facing = Math.atan2(ay, ax); }

    pl.sprinting = inp.sprint && alen > 0 && pl.stamina > 8;
    if (pl.sprinting) pl.stamina = Math.max(0, pl.stamina - 36 * dt);
    else pl.stamina = Math.min(100, pl.stamina + 22 * dt);

    const accel = pl.sprinting ? 1480 : 1040;
    const maxSpd = pl.sprinting ? 370 : 275;
    pl.vx += ax * accel * dt;
    pl.vy += ay * accel * dt;

    // Ground friction
    const damp = alen > 0 ? 0.08 : 0.02;
    pl.vx *= Math.pow(damp, dt * 0.55);
    pl.vy *= Math.pow(damp, dt * 0.55);

    const spd = Math.hypot(pl.vx, pl.vy);
    if (spd > maxSpd) { pl.vx = (pl.vx / spd) * maxSpd; pl.vy = (pl.vy / spd) * maxSpd; }

    pl.x += pl.vx * dt;
    pl.y += pl.vy * dt;

    // Keep player inside stadium bounds (slightly wider than pitch lines)
    pl.x = Math.max(pLeft - 14 + pl.r, Math.min(pRight + 14 - pl.r, pl.x));
    pl.y = Math.max(pTop - 10 + pl.r, Math.min(pBot + 10 - pl.r, pl.y));
  }

  // Player-to-player bounce
  const [p0, p1] = state.players;
  const pdx = p1.x - p0.x, pdy = p1.y - p0.y;
  const pdist = Math.hypot(pdx, pdy);
  if (pdist > 0 && pdist < p0.r + p1.r) {
    const nx = pdx / pdist, ny = pdy / pdist;
    const overlap = (p0.r + p1.r - pdist) * 0.5;
    p0.x -= nx * overlap; p0.y -= ny * overlap;
    p1.x += nx * overlap; p1.y += ny * overlap;
  }

  // Ball physics
  const b = state.ball;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.vx *= Math.pow(0.45, dt);
  b.vy *= Math.pow(0.45, dt);
  b.spin += Math.hypot(b.vx, b.vy) * dt * 0.03;

  // Player-to-ball collision & power kick!
  for (const pl of state.players) {
    const inp = state.inputs[pl.slot];
    const dx = b.x - pl.x, dy = b.y - pl.y;
    const dist = Math.hypot(dx, dy);
    const minDist = pl.r + b.r;
    const nx = dist > 0 ? dx / dist : 1;
    const ny = dist > 0 ? dy / dist : 0;

    if (inp.kick && pl.kickCooldown <= 0 && dist < minDist + 18) {
      pl.kickCooldown = 0.28;
      pl.kickFlash = 0.22;
      const kickPower = pl.sprinting ? 740 : 620;
      b.vx = nx * kickPower + pl.vx * 0.25;
      b.vy = ny * kickPower + pl.vy * 0.25;
    } else if (dist > 0 && dist < minDist) {
      b.x = pl.x + nx * (minDist + 0.5);
      b.y = pl.y + ny * (minDist + 0.5);
      const rvx = b.vx - pl.vx, rvy = b.vy - pl.vy;
      const sep = rvx * nx + rvy * ny;
      if (sep < 0) {
        b.vx -= 1.65 * sep * nx;
        b.vy -= 1.65 * sep * ny;
      }
    }
  }

  // Top & bottom touchlines
  if (b.y - b.r < pTop) { b.y = pTop + b.r; b.vy = Math.abs(b.vy) * 0.85; }
  if (b.y + b.r > pBot) { b.y = pBot - b.r; b.vy = -Math.abs(b.vy) * 0.85; }

  const inGoalY = b.y > gTop + 6 && b.y < gBot - 6;

  // Left goal / wall
  if (!inGoalY) {
    if (b.x - b.r < pLeft) { b.x = pLeft + b.r; b.vx = Math.abs(b.vx) * 0.85; }
    if (b.x + b.r > pRight) { b.x = pRight - b.r; b.vx = -Math.abs(b.vx) * 0.85; }
  } else {
    // Score detection when ball crosses goal line
    if (b.x < pLeft - b.r * 0.4) {
      state.scores[1] += 1;
      state.lastScorer = 1;
      if (state.overtime || state.scores[1] >= FB_WIN_GOALS) {
        state.status = 'finished'; state.phase = 'finished'; state.winner = 1;
      } else {
        state.phase = 'goal'; state.goalTimer = 1.8;
      }
      return true;
    }
    if (b.x > pRight + b.r * 0.4) {
      state.scores[0] += 1;
      state.lastScorer = 0;
      if (state.overtime || state.scores[0] >= FB_WIN_GOALS) {
        state.status = 'finished'; state.phase = 'finished'; state.winner = 0;
      } else {
        state.phase = 'goal'; state.goalTimer = 1.8;
      }
      return true;
    }
  }

  // Goal posts (bounce off rounded edges)
  for (const [px, py] of [[pLeft, gTop], [pLeft, gBot], [pRight, gTop], [pRight, gBot]]) {
    const dx = b.x - px, dy = b.y - py;
    const d = Math.hypot(dx, dy);
    if (d > 0 && d < b.r + 7) {
      const nx = dx / d, ny = dy / d;
      b.x = px + nx * (b.r + 7); b.y = py + ny * (b.r + 7);
      const dot = b.vx * nx + b.vy * ny;
      if (dot < 0) { b.vx -= 1.8 * dot * nx; b.vy -= 1.8 * dot * ny; }
    }
  }

  // Cap ball speed
  const bSpd = Math.hypot(b.vx, b.vy);
  if (bSpd > 820) { b.vx = (b.vx / bSpd) * 820; b.vy = (b.vy / bSpd) * 820; }

  return true;
}

// ==================== 2. TOUR DE DUO CYCLING (Mountain Stage) ====================
const CYC_FINISH = 2400; // meters

// Elevation slope function (positive = uphill climb, negative = downhill descent)
function getSlopeAt(dist) {
  return Math.sin(dist * 0.0085) * 0.6 + Math.sin(dist * 0.021) * 0.25;
}

export function createCycling() {
  return {
    type: 'cycling',
    status: 'playing',
    phase: 'countdown',
    countdown: 3.1,
    finishDist: CYC_FINISH,
    elapsed: 0,
    riders: [
      { slot: 0, dist: 0, speed: 0, kmh: 0, stamina: 100, sprinting: false, drafting: false, slope: 0, pedalPhase: 0, finishedTime: null },
      { slot: 1, dist: 0, speed: 0, kmh: 0, stamina: 100, sprinting: false, drafting: false, slope: 0, pedalPhase: 0, finishedTime: null },
    ],
    inputs: [
      { pedal: true, sprint: false, brake: false },
      { pedal: true, sprint: false, brake: false },
    ],
    winner: null,
    forSlot() {
      const { inputs, ...pub } = this;
      return pub;
    },
  };
}

export function inputCycling(state, slot, payload) {
  if (!state.inputs[slot] || !payload) return false;
  for (const k of ['pedal', 'sprint', 'brake']) {
    if (typeof payload[k] === 'boolean') state.inputs[slot][k] = payload[k];
  }
  return true;
}

export function tickCycling(state, dt) {
  if (state.status === 'finished') return false;
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    if (state.countdown <= 0) { state.countdown = 0; state.phase = 'racing'; }
    return true;
  }

  state.elapsed += dt;

  for (const r of state.riders) {
    const inp = state.inputs[r.slot];
    const opp = state.riders[r.slot === 0 ? 1 : 0];
    const slope = getSlopeAt(r.dist);
    r.slope = slope;

    // Drafting behind rival when 4m..36m behind them!
    const gap = opp.dist - r.dist;
    r.drafting = gap > 3 && gap < 38 && r.speed > 12;

    // Sprint burst drains stamina (cannot sprint when completely exhausted)
    r.sprinting = inp.sprint && !inp.brake && r.stamina > 6;
    if (r.sprinting) {
      r.stamina = Math.max(0, r.stamina - (slope > 0.2 ? 32 : 24) * dt);
    } else {
      const regen = r.drafting ? 18 : slope < -0.15 ? 16 : inp.brake ? 22 : 9;
      r.stamina = Math.min(100, r.stamina + regen * dt);
    }

    // Target speed in m/s (realistic road cycling speeds: ~25–68 KM/H scaled nicely for gameplay!)
    let targetSpd = inp.brake ? 14 : inp.pedal ? 32 : 20;
    targetSpd -= slope * 14; // Uphill slower, downhill faster!
    if (r.drafting) targetSpd += 9.5;
    if (r.sprinting) targetSpd += 18;
    targetSpd = Math.max(12, Math.min(68, targetSpd));

    const accelRate = r.sprinting ? 22 : 12;
    r.speed += Math.sign(targetSpd - r.speed) * Math.min(Math.abs(targetSpd - r.speed), accelRate * dt);
    r.kmh = Math.round(r.speed * 1.18);
    r.dist += r.speed * dt;
    r.pedalPhase += r.speed * dt * 0.48;

    if (r.dist >= CYC_FINISH) {
      r.dist = CYC_FINISH;
      r.finishedTime = state.elapsed;
      state.status = 'finished';
      state.phase = 'finished';
      state.winner = r.slot;
      break;
    }
  }

  return true;
}

// ==================== 3. TACTICAL ARENA SHOOTER (1v1 Cover Gunfight) ====================
const SH_W = 1000;
const SH_H = 600;
const SH_TARGET = 5;
const SH_PR = 18;
const SH_MAX_AMMO = 8;

const SH_OBSTACLES = [
  // Center bunker crates
  { x: 460, y: 245, w: 80, h: 110, kind: 'concrete' },
  // Top-left & bottom-right symmetrical crates
  { x: 230, y: 110, w: 96, h: 48, kind: 'crate' },
  { x: 674, y: 442, w: 96, h: 48, kind: 'crate' },
  // Bottom-left & top-right crates
  { x: 230, y: 442, w: 96, h: 48, kind: 'crate' },
  { x: 674, y: 110, w: 96, h: 48, kind: 'crate' },
  // Sandbag midfield walls
  { x: 350, y: 185, w: 30, h: 78, kind: 'sandbag' },
  { x: 620, y: 337, w: 30, h: 78, kind: 'sandbag' },
  { x: 350, y: 337, w: 30, h: 78, kind: 'sandbag' },
  { x: 620, y: 185, w: 30, h: 78, kind: 'sandbag' },
];

function circleRectResolve(cx, cy, r, rect) {
  const nearX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const nearY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nearX, dy = cy - nearY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= r * r) return { x: cx, y: cy, hit: false };
  const d = Math.sqrt(distSq) || 0.001;
  return { x: nearX + (dx / d) * r, y: nearY + (dy / d) * r, hit: true };
}

function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

function initShooterRound(state) {
  state.players = [
    { slot: 0, x: 96, y: 300, angle: 0, hp: 100, ammo: SH_MAX_AMMO, reloadTimer: 0, fireCooldown: 0, dashTimer: 0, dashCooldown: 0, hitFlash: 0, rapidTimer: 0, alive: true },
    { slot: 1, x: SH_W - 96, y: 300, angle: Math.PI, hp: 100, ammo: SH_MAX_AMMO, reloadTimer: 0, fireCooldown: 0, dashTimer: 0, dashCooldown: 0, hitFlash: 0, rapidTimer: 0, alive: true },
  ];
  state.bullets = [];
  state.sparks = [];
  state.pickup = { x: SH_W / 2, y: 110, kind: Math.random() < 0.5 ? 'medkit' : 'rapid', active: true };
  state.pickupTimer = 10;
  state.roundPause = 1.1;
  state.phase = 'countdown';
}

export function createShooting() {
  const s = {
    type: 'shooting',
    status: 'playing',
    phase: 'countdown',
    width: SH_W,
    height: SH_H,
    target: SH_TARGET,
    round: 1,
    scores: [0, 0],
    lastRoundWinner: null,
    obstacles: SH_OBSTACLES,
    players: [],
    bullets: [],
    sparks: [],
    pickup: null,
    pickupTimer: 10,
    roundPause: 1.1,
    inputs: [
      { up: false, down: false, left: false, right: false, fire: false, dash: false, reload: false, aimX: 500, aimY: 300 },
      { up: false, down: false, left: false, right: false, fire: false, dash: false, reload: false, aimX: 500, aimY: 300 },
    ],
    winner: null,
    forSlot() {
      const { inputs, ...pub } = this;
      return pub;
    },
  };
  initShooterRound(s);
  return s;
}

export function inputShooting(state, slot, payload) {
  const inp = state.inputs[slot];
  if (!inp || !payload) return false;
  for (const k of ['up', 'down', 'left', 'right', 'fire', 'dash', 'reload']) {
    if (typeof payload[k] === 'boolean') inp[k] = payload[k];
  }
  if (typeof payload.aimX === 'number' && Number.isFinite(payload.aimX)) inp.aimX = payload.aimX;
  if (typeof payload.aimY === 'number' && Number.isFinite(payload.aimY)) inp.aimY = payload.aimY;
  return true;
}

export function tickShooting(state, dt) {
  if (state.status !== 'playing') return false;

  if (state.phase === 'countdown' || state.phase === 'roundOver') {
    state.roundPause -= dt;
    if (state.roundPause <= 0) {
      if (state.phase === 'roundOver') {
        state.round += 1;
        initShooterRound(state);
      }
      state.phase = 'fighting';
    }
    return true;
  }

  // Decay sparks
  state.sparks = state.sparks.filter((sp) => { sp.life -= dt; return sp.life > 0; });

  // Pickup respawn
  if (!state.pickup?.active) {
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      const spots = [{ x: 500, y: 100 }, { x: 500, y: 500 }, { x: 160, y: 100 }, { x: 840, y: 500 }];
      const sp = spots[Math.floor(Math.random() * spots.length)];
      state.pickup = { x: sp.x, y: sp.y, kind: Math.random() < 0.55 ? 'medkit' : 'rapid', active: true };
    }
  }

  // Update players
  for (const pl of state.players) {
    const inp = state.inputs[pl.slot];
    if (!pl.alive) continue;

    if (pl.fireCooldown > 0) pl.fireCooldown = Math.max(0, pl.fireCooldown - dt);
    if (pl.dashCooldown > 0) pl.dashCooldown = Math.max(0, pl.dashCooldown - dt);
    if (pl.dashTimer > 0) pl.dashTimer = Math.max(0, pl.dashTimer - dt);
    if (pl.hitFlash > 0) pl.hitFlash = Math.max(0, pl.hitFlash - dt);
    if (pl.rapidTimer > 0) pl.rapidTimer = Math.max(0, pl.rapidTimer - dt);

    // Reload timer
    if (inp.reload && pl.ammo < SH_MAX_AMMO && pl.reloadTimer <= 0) {
      pl.reloadTimer = 1.15;
    }
    if (pl.reloadTimer > 0) {
      pl.reloadTimer -= dt;
      if (pl.reloadTimer <= 0) { pl.reloadTimer = 0; pl.ammo = SH_MAX_AMMO; }
    }

    // Aim angle
    pl.angle = Math.atan2(inp.aimY - pl.y, inp.aimX - pl.x);

    // Movement + Dash
    let mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    let my = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
    const mlen = Math.hypot(mx, my);
    if (mlen > 0) { mx /= mlen; my /= mlen; }

    if (inp.dash && pl.dashCooldown <= 0 && mlen > 0) {
      pl.dashTimer = 0.16;
      pl.dashCooldown = 1.8;
    }
    const moveSpd = pl.dashTimer > 0 ? 590 : 255;
    pl.x += mx * moveSpd * dt;
    pl.y += my * moveSpd * dt;

    pl.x = Math.max(SH_PR + 16, Math.min(SH_W - SH_PR - 16, pl.x));
    pl.y = Math.max(SH_PR + 16, Math.min(SH_H - SH_PR - 16, pl.y));
    for (const obs of SH_OBSTACLES) {
      const res = circleRectResolve(pl.x, pl.y, SH_PR, obs);
      pl.x = res.x; pl.y = res.y;
    }

    // Pickup check
    if (state.pickup?.active && Math.hypot(pl.x - state.pickup.x, pl.y - state.pickup.y) < SH_PR + 20) {
      if (state.pickup.kind === 'medkit') pl.hp = Math.min(100, pl.hp + 45);
      else { pl.rapidTimer = 5.5; pl.ammo = SH_MAX_AMMO; }
      state.pickup.active = false;
      state.pickupTimer = 9;
    }

    // Firing
    if (inp.fire && pl.fireCooldown <= 0 && pl.reloadTimer <= 0 && pl.ammo > 0) {
      const spd = 820;
      const spread = (Math.random() - 0.5) * 0.04;
      const ang = pl.angle + spread;
      state.bullets.push({
        owner: pl.slot,
        x: pl.x + Math.cos(ang) * 26,
        y: pl.y + Math.sin(ang) * 26,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1.4,
      });
      pl.ammo -= 1;
      pl.fireCooldown = pl.rapidTimer > 0 ? 0.14 : 0.28;
      if (pl.ammo === 0) pl.reloadTimer = 1.15;
    }
  }

  // Update bullets
  const aliveBullets = [];
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < 10 || b.x > SH_W - 10 || b.y < 10 || b.y > SH_H - 10) {
      state.sparks.push({ x: b.x, y: b.y, kind: 'wall', life: 0.2 });
      continue;
    }
    let stopped = false;
    for (const obs of SH_OBSTACLES) {
      if (pointInRect(b.x, b.y, obs)) {
        state.sparks.push({ x: b.x, y: b.y, kind: 'wall', life: 0.22 });
        stopped = true;
        break;
      }
    }
    if (stopped) continue;

    for (const pl of state.players) {
      if (pl.slot === b.owner || !pl.alive) continue;
      if (Math.hypot(b.x - pl.x, b.y - pl.y) < SH_PR + 5) {
        pl.hp = Math.max(0, pl.hp - 22);
        pl.hitFlash = 0.18;
        state.sparks.push({ x: b.x, y: b.y, kind: 'hit', life: 0.26 });
        stopped = true;

        if (pl.hp <= 0) {
          pl.alive = false;
          const rw = b.owner;
          state.scores[rw] += 1;
          state.lastRoundWinner = rw;
          if (state.scores[rw] >= SH_TARGET) {
            state.status = 'finished';
            state.phase = 'finished';
            state.winner = rw;
          } else {
            state.phase = 'roundOver';
            state.roundPause = 1.6;
          }
          return true;
        }
        break;
      }
    }
    if (!stopped) aliveBullets.push(b);
  }
  state.bullets = aliveBullets;

  return true;
}

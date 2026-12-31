// Real-time authoritative engines:
// 1. Grand Prix Car Racing (Long winding Catmull-Rom circuit, 3200x2100 world)
// 2. Highway Moto Race (Realistic 3500m 4-lane highway with throttle, brake, steering, traffic & nitro)
// 3. Table Pong, Air Hockey, Light Cycles (Tron)

// ==================== SHARED SPLINE TRACK FOR GRAND PRIX ====================
// Control points forming a LONG winding Grand Prix track (main straight, Turn 1 sweep,
// Esses, hairpin, fast back straight, technical chicane, final parabolica)
const GP_CTRL = [
  { x: 900, y: 1720 },   // Start / finish straight
  { x: 1480, y: 1720 },
  { x: 2050, y: 1720 },
  { x: 2560, y: 1690 },  // Heavy braking into Turn 1
  { x: 2820, y: 1440 },  // Turn 1-2 sweeping right-left
  { x: 2660, y: 1120 },
  { x: 2240, y: 1090 },  // Fast Esses
  { x: 2010, y: 840 },
  { x: 2360, y: 540 },   // Sweeping climb to hairpin
  { x: 2740, y: 420 },
  { x: 2610, y: 230 },   // Tight north hairpin
  { x: 2080, y: 230 },   // Long fast back straight
  { x: 1420, y: 250 },
  { x: 760, y: 290 },
  { x: 350, y: 520 },    // West downhill sweeper
  { x: 420, y: 920 },
  { x: 860, y: 990 },    // Infield chicane
  { x: 1140, y: 1180 },
  { x: 920, y: 1400 },
  { x: 470, y: 1360 },   // Final loop corner
  { x: 360, y: 1580 },
  { x: 560, y: 1720 },   // Exit onto main straight
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function buildGpTrack() {
  const pts = [];
  const n = GP_CTRL.length;
  const sub = 10;
  for (let i = 0; i < n; i++) {
    const p0 = GP_CTRL[(i - 1 + n) % n];
    const p1 = GP_CTRL[i];
    const p2 = GP_CTRL[(i + 1) % n];
    const p3 = GP_CTRL[(i + 2) % n];
    for (let s = 0; s < sub; s++) {
      const p = catmullRom(p0, p1, p2, p3, s / sub);
      pts.push({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 });
    }
  }
  return pts;
}

const GP_POINTS = buildGpTrack();
const GP_N = GP_POINTS.length;
const GP_ROAD_HALF = 76;     // Asphalt half-width (total width = 152px — plenty of room for side-by-side overtakes!)
const GP_GRAVEL_HALF = 132;  // Gravel runoff zone before barrier
const GP_WALL_HALF = 156;    // Outer tire wall boundary
const GP_LAPS = 3;
const GP_WORLD_W = 3200;
const GP_WORLD_H = 2000;

// Speed-boost DRS zones placed on straightaways (point indices)
const GP_DRS_ZONES = [14, 118, 128];

function findNearestTrackIdx(x, y, hintIdx = -1) {
  let bestIdx = 0;
  let bestDistSq = Infinity;
  if (hintIdx >= 0) {
    // Fast local window search first
    for (let d = -22; d <= 22; d++) {
      const idx = (hintIdx + d + GP_N) % GP_N;
      const dx = x - GP_POINTS[idx].x;
      const dy = y - GP_POINTS[idx].y;
      const dsq = dx * dx + dy * dy;
      if (dsq < bestDistSq) { bestDistSq = dsq; bestIdx = idx; }
    }
    if (bestDistSq < 180 * 180) return { idx: bestIdx, dist: Math.sqrt(bestDistSq) };
  }
  for (let i = 0; i < GP_N; i++) {
    const dx = x - GP_POINTS[i].x;
    const dy = y - GP_POINTS[i].y;
    const dsq = dx * dx + dy * dy;
    if (dsq < bestDistSq) { bestDistSq = dsq; bestIdx = i; }
  }
  return { idx: bestIdx, dist: Math.sqrt(bestDistSq) };
}

export function createCarRacing() {
  const pStart = GP_POINTS[0];
  const pNext = GP_POINTS[2];
  const startAngle = Math.atan2(pNext.y - pStart.y, pNext.x - pStart.x);

  return {
    type: 'carracing',
    status: 'playing',
    phase: 'countdown',
    countdown: 3.1,
    lapsToWin: GP_LAPS,
    elapsed: 0,
    worldW: GP_WORLD_W,
    worldH: GP_WORLD_H,
    roadHalf: GP_ROAD_HALF,
    gravelHalf: GP_GRAVEL_HALF,
    drsIndices: GP_DRS_ZONES,
    cars: [
      {
        slot: 0, x: pStart.x - 10, y: pStart.y - 26, angle: startAngle, speed: 0, vx: 0, vy: 0,
        steer: 0, lap: 1, trackIdx: 0, maxIdx: 0, progress: 0,
        turbo: 100, turboOn: false, surface: 'asphalt', braking: false, drifting: false, finishedTime: null,
      },
      {
        slot: 1, x: pStart.x - 42, y: pStart.y + 26, angle: startAngle, speed: 0, vx: 0, vy: 0,
        steer: 0, lap: 1, trackIdx: 0, maxIdx: 0, progress: 0,
        turbo: 100, turboOn: false, surface: 'asphalt', braking: false, drifting: false, finishedTime: null,
      },
    ],
    inputs: [
      { up: false, down: false, left: false, right: false, boost: false },
      { up: false, down: false, left: false, right: false, boost: false },
    ],
    winner: null,
    _sentTrack: false,
    forSlot() {
      const { inputs, _sentTrack, ...pub } = this;
      // Always include compact track points on first frame / reconnect
      return { ...pub, track: GP_POINTS };
    },
  };
}

export function inputCarRacing(state, slot, payload) {
  if (!state.inputs[slot] || !payload) return false;
  state.inputs[slot] = {
    up: Boolean(payload.up),
    down: Boolean(payload.down),
    left: Boolean(payload.left),
    right: Boolean(payload.right),
    boost: Boolean(payload.boost),
  };
  return true;
}

export function tickCarRacing(state, dt) {
  if (state.status === 'finished') return false;

  if (state.phase === 'countdown') {
    state.countdown -= dt;
    if (state.countdown <= 0) {
      state.countdown = 0;
      state.phase = 'racing';
    }
    return true;
  }

  state.elapsed += dt;

  for (const car of state.cars) {
    const inp = state.inputs[car.slot];

    // Check current road surface
    const nearest = findNearestTrackIdx(car.x, car.y, car.trackIdx);
    const prevIdx = car.trackIdx;
    car.trackIdx = nearest.idx;

    if (nearest.dist <= GP_ROAD_HALF) car.surface = 'asphalt';
    else if (nearest.dist <= GP_ROAD_HALF + 14) car.surface = 'curb';
    else car.surface = 'gravel';

    // DRS boost pads automatically refill turbo and surge speed
    let onDrs = false;
    for (const di of GP_DRS_ZONES) {
      const dp = GP_POINTS[di];
      if ((car.x - dp.x) ** 2 + (car.y - dp.y) ** 2 < 78 * 78) {
        onDrs = true;
        car.turbo = Math.min(100, car.turbo + 50 * dt);
      }
    }

    // Turbo boost
    if ((inp.boost && car.turbo > 3 && inp.up) || onDrs) {
      car.turboOn = true;
      if (!onDrs) car.turbo = Math.max(0, car.turbo - 36 * dt);
    } else {
      car.turboOn = false;
      car.turbo = Math.min(100, car.turbo + 8.5 * dt);
    }

    const onGravel = car.surface === 'gravel';
    const maxSpeed = onGravel
      ? (car.turboOn ? 235 : 175)
      : car.turboOn
      ? 535
      : 390;
    const accel = onGravel ? 240 : car.turboOn ? 580 : 350;
    const brakeForce = 510;

    car.braking = inp.down && car.speed > 20;

    if (inp.up) car.speed += accel * dt;
    else if (inp.down) car.speed -= brakeForce * dt;
    else car.speed *= Math.pow(onGravel ? 0.14 : 0.42, dt);

    if (onGravel && car.speed > maxSpeed) {
      car.speed += (maxSpeed - car.speed) * Math.min(1, 5.5 * dt);
    }
    car.speed = Math.max(-130, Math.min(maxSpeed, car.speed));

    // Visual wheel steering
    const targetSteer = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    car.steer += (targetSteer - car.steer) * Math.min(1, 14 * dt);

    // Steering response scaled realistically by speed
    const speedFactor = Math.min(1, Math.abs(car.speed) / 95);
    const highSpeedStability = 1 - Math.min(0.28, Math.abs(car.speed) / 1450);
    const revSign = car.speed >= -5 ? 1 : -1;
    const turnRate = (onGravel ? 2.1 : 2.95) * speedFactor * highSpeedStability;
    car.angle += targetSteer * turnRate * revSign * dt;

    // Velocity vector with subtle drift slip
    const tx = Math.cos(car.angle) * car.speed;
    const ty = Math.sin(car.angle) * car.speed;
    const grip = onGravel ? 0.09 : Math.abs(targetSteer) > 0 && Math.abs(car.speed) > 250 ? 0.19 : 0.3;
    car.vx += (tx - car.vx) * Math.min(1, grip * 55 * dt);
    car.vy += (ty - car.vy) * Math.min(1, grip * 55 * dt);

    const lateralSlip = Math.abs(-Math.sin(car.angle) * car.vx + Math.cos(car.angle) * car.vy);
    car.drifting = (lateralSlip > 55 && car.speed > 140) || car.braking;

    car.x += car.vx * dt;
    car.y += car.vy * dt;

    // Outer safety tire barrier clamp (push gently back toward centerline!)
    const post = findNearestTrackIdx(car.x, car.y, car.trackIdx);
    if (post.dist > GP_WALL_HALF) {
      const cp = GP_POINTS[post.idx];
      const dx = car.x - cp.x;
      const dy = car.y - cp.y;
      const len = Math.hypot(dx, dy) || 1;
      car.x = cp.x + (dx / len) * GP_WALL_HALF;
      car.y = cp.y + (dy / len) * GP_WALL_HALF;
      car.speed *= 0.62;
      car.vx *= 0.5;
      car.vy *= 0.5;
    }

    // Track lap progression cleanly using wrap-around detection
    if (car.trackIdx > car.maxIdx && car.trackIdx - car.maxIdx < 45) {
      car.maxIdx = car.trackIdx;
    }
    // Crossed finish line forward (from last 25 points to first 25 points)
    if (prevIdx > GP_N - 28 && car.trackIdx < 28 && car.maxIdx > GP_N * 0.65) {
      car.maxIdx = car.trackIdx;
      if (car.lap >= GP_LAPS) {
        car.finishedTime = state.elapsed;
        state.status = 'finished';
        state.phase = 'finished';
        state.winner = car.slot;
      } else {
        car.lap += 1;
      }
    }

    // Continuous smooth progress value for leaderboard gap
    const normIdx = car.maxIdx > GP_N * 0.75 && car.trackIdx < 25
      ? car.trackIdx
      : (car.trackIdx > GP_N * 0.85 && car.maxIdx < 20 ? 0 : car.trackIdx);
    car.progress = (car.lap - 1) + normIdx / GP_N;
  }

  // Smooth car-to-car bump
  const [a, b] = state.cars;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 0 && dist < 34) {
    const push = (34 - dist) * 0.5;
    const nx = dx / dist;
    const ny = dy / dist;
    a.x -= nx * push; a.y -= ny * push;
    b.x += nx * push; b.y += ny * push;
  }

  return true;
}

// ==================== HIGHWAY MOTO RACE (Realistic 2.5D Superbike) ====================
// Road coordinates: lanePos in [-1.8, +1.8] where 4 lanes are centered at -1.35, -0.45, +0.45, +1.35
const BR_FINISH = 3500;
const BR_LANE_CENTERS = [-1.35, -0.45, 0.45, 1.35];

function spawnTraffic() {
  const traffic = [];
  const kinds = ['sedan', 'suv', 'truck', 'sedan', 'coupe', 'suv'];
  const colors = ['#dc2626', '#2563eb', '#e5e7eb', '#374151', '#d97706', '#0f766e', '#7c3aed', '#f8fafc'];
  let id = 0;
  for (let d = 190; d < BR_FINISH - 120; d += 78 + Math.floor(Math.random() * 68)) {
    const count = d > 900 ? (Math.random() < 0.5 ? 2 : 1) : 1;
    const used = new Set();
    for (let i = 0; i < count; i++) {
      let li = Math.floor(Math.random() * 4);
      while (used.has(li)) li = (li + 1) % 4;
      used.add(li);
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      traffic.push({
        id: id++,
        dist: d,
        lanePos: BR_LANE_CENTERS[li],
        laneIdx: li,
        speed: kind === 'truck' ? 22 : kind === 'suv' ? 30 : 36, // Moving traffic (m/s)
        kind,
        color: kind === 'truck' ? '#cbd5e1' : colors[Math.floor(Math.random() * colors.length)],
        w: kind === 'truck' ? 0.62 : kind === 'suv' ? 0.54 : 0.5,
      });
    }
  }
  return traffic;
}

function spawnCanisters() {
  const items = [];
  for (let d = 220; d < BR_FINISH - 200; d += 195 + Math.floor(Math.random() * 95)) {
    const li = Math.floor(Math.random() * 4);
    items.push({ id: items.length, dist: d, lanePos: BR_LANE_CENTERS[li], takenBy: [] });
  }
  return items;
}

export function createBikeRacing() {
  return {
    type: 'bikeracing',
    status: 'playing',
    phase: 'countdown',
    countdown: 3.1,
    finishDist: BR_FINISH,
    elapsed: 0,
    traffic: spawnTraffic(),
    canisters: spawnCanisters(),
    bikes: [
      {
        slot: 0, lanePos: -0.45, lean: 0, dist: 0, speed: 0, kmh: 0,
        nitro: 65, boosting: false, braking: false, stunTimer: 0, nearMiss: 0, draft: false,
      },
      {
        slot: 1, lanePos: 0.45, lean: 0, dist: 0, speed: 0, kmh: 0,
        nitro: 65, boosting: false, braking: false, stunTimer: 0, nearMiss: 0, draft: false,
      },
    ],
    inputs: [
      { up: true, down: false, left: false, right: false, boost: false },
      { up: true, down: false, left: false, right: false, boost: false },
    ],
    winner: null,
    forSlot(slot) {
      const { inputs, traffic, canisters, ...pub } = this;
      const myD = this.bikes[slot].dist;
      const minD = Math.min(myD, this.bikes[slot === 0 ? 1 : 0].dist) - 35;
      const maxD = myD + 290;
      return {
        ...pub,
        traffic: traffic.filter((t) => t.dist >= minD && t.dist <= maxD),
        canisters: canisters.filter((c) => c.dist >= minD && c.dist <= maxD),
      };
    },
  };
}

export function inputBikeRacing(state, slot, payload) {
  if (!state.inputs[slot] || !payload) return false;
  const cur = state.inputs[slot];
  for (const k of ['up', 'down', 'left', 'right', 'boost']) {
    if (typeof payload[k] === 'boolean') cur[k] = payload[k];
  }
  return true;
}

export function tickBikeRacing(state, dt) {
  if (state.status === 'finished') return false;
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    if (state.countdown <= 0) {
      state.countdown = 0;
      state.phase = 'racing';
    }
    return true;
  }

  state.elapsed += dt;

  // Move highway traffic forward slowly so road feels alive
  for (const t of state.traffic) {
    t.dist += t.speed * dt * 0.45;
    if (t.dist > BR_FINISH + 100) t.dist = BR_FINISH + 100;
  }

  for (const bike of state.bikes) {
    const inp = state.inputs[bike.slot];
    if (bike.stunTimer > 0) bike.stunTimer = Math.max(0, bike.stunTimer - dt);
    if (bike.nearMiss > 0) bike.nearMiss = Math.max(0, bike.nearMiss - dt);

    // Smooth steering with realistic motorcycle lean angle
    const steer = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    const steerSpeed = 2.65 * (0.65 + 0.35 * Math.min(1, bike.speed / 55));
    bike.lanePos += steer * steerSpeed * dt;
    bike.lanePos = Math.max(-1.72, Math.min(1.72, bike.lanePos));
    const targetLean = steer * 0.52;
    bike.lean += (targetLean - bike.lean) * Math.min(1, 11 * dt);

    // Check slipstream drafting behind traffic or opponent
    bike.draft = false;
    for (const t of state.traffic) {
      const dd = t.dist - bike.dist;
      if (dd > 10 && dd < 38 && Math.abs(t.lanePos - bike.lanePos) < 0.45 && bike.speed > 45) {
        bike.draft = true;
        break;
      }
    }

    // Nitro boost
    if (inp.boost && bike.nitro > 3 && bike.stunTimer <= 0) {
      bike.boosting = true;
      bike.nitro = Math.max(0, bike.nitro - 28 * dt);
    } else {
      bike.boosting = false;
      bike.nitro = Math.min(100, bike.nitro + (bike.draft ? 14 : 6.5) * dt);
    }

    bike.braking = Boolean(inp.down);

    // Realistic superbike speed model (m/s scaled cleanly to KM/H for display)
    // Display KM/H = speed * 3.1 (e.g., cruising = 235 KM/H, boost = 345 KM/H)
    const maxSpeed = bike.stunTimer > 0
      ? 24
      : bike.boosting
      ? 112
      : bike.draft
      ? 88
      : 78;
    const accel = bike.boosting ? 56 : bike.draft ? 34 : 26;

    if (inp.down) {
      bike.speed -= 68 * dt;
    } else if (inp.up || bike.boosting) {
      bike.speed += accel * dt;
    } else {
      // Gentle coasting deceleration
      bike.speed -= 14 * dt;
    }

    bike.speed = Math.max(18, Math.min(maxSpeed, bike.speed));
    bike.kmh = Math.round(bike.speed * 3.08);
    bike.dist += bike.speed * dt;

    // Traffic collisions & near-miss bonus
    if (bike.stunTimer <= 0) {
      for (const t of state.traffic) {
        const dd = Math.abs(t.dist - bike.dist);
        const dl = Math.abs(t.lanePos - bike.lanePos);
        if (dd < 7.5 && dl < (t.w * 0.56 + 0.14)) {
          bike.stunTimer = 0.72;
          bike.speed = 22;
          bike.boosting = false;
          bike.dist = t.dist - 9.5;
          break;
        }
        // Close overtake near-miss rewards nitro!
        if (dd < 4.5 && dl >= (t.w * 0.56 + 0.14) && dl < (t.w * 0.56 + 0.45) && bike.speed > 55 && bike.nearMiss <= 0) {
          bike.nitro = Math.min(100, bike.nitro + 12);
          bike.nearMiss = 0.9;
        }
      }
    }

    // Fuel / Turbo canister pickup
    for (const c of state.canisters) {
      if (!c.takenBy.includes(bike.slot) && Math.abs(c.dist - bike.dist) < 9.5 && Math.abs(c.lanePos - bike.lanePos) < 0.46) {
        c.takenBy.push(bike.slot);
        bike.nitro = Math.min(100, bike.nitro + 38);
      }
    }

    if (bike.dist >= BR_FINISH) {
      bike.dist = BR_FINISH;
      state.status = 'finished';
      state.phase = 'finished';
      state.winner = bike.slot;
      break;
    }
  }

  return true;
}

// ==================== TABLE PONG ====================
const PONG_W = 900;
const PONG_H = 540;
const PONG_TARGET = 7;

function resetPongBall(state, towardSlot) {
  const angle = Math.random() * 0.65 - 0.325;
  const speed = 400;
  state.ball = {
    x: PONG_W / 2, y: PONG_H / 2,
    vx: Math.cos(angle) * speed * (towardSlot === 0 ? -1 : 1),
    vy: Math.sin(angle) * speed,
    r: 10,
  };
  state.servePause = 0.85;
}

export function createPong() {
  const s = {
    type: 'pong', status: 'playing', width: PONG_W, height: PONG_H, target: PONG_TARGET,
    scores: [0, 0],
    paddles: [{ y: PONG_H / 2, h: 106, targetY: null }, { y: PONG_H / 2, h: 106, targetY: null }],
    ball: { x: PONG_W / 2, y: PONG_H / 2, vx: 400, vy: 110, r: 10 },
    powerup: null, powerupTimer: 6, servePause: 0.9, lastScorer: null,
    inputs: [{ up: false, down: false }, { up: false, down: false }], winner: null,
    forSlot() { const { inputs, ...pub } = this; return pub; },
  };
  resetPongBall(s, Math.random() < 0.5 ? 0 : 1);
  return s;
}

export function inputPong(state, slot, payload) {
  if (!state.inputs[slot] || !payload) return false;
  if (typeof payload.up === 'boolean') state.inputs[slot].up = payload.up;
  if (typeof payload.down === 'boolean') state.inputs[slot].down = payload.down;
  if (typeof payload.targetY === 'number' && Number.isFinite(payload.targetY)) {
    state.paddles[slot].targetY = Math.max(0, Math.min(PONG_H, payload.targetY));
  }
  return true;
}

export function tickPong(state, dt) {
  if (state.status !== 'playing') return false;
  for (let i = 0; i < 2; i++) {
    const p = state.paddles[i];
    const inp = state.inputs[i];
    if (inp.up || inp.down) {
      p.targetY = null;
      if (inp.up) p.y -= 520 * dt;
      if (inp.down) p.y += 520 * dt;
    } else if (p.targetY !== null) {
      const diff = p.targetY - p.y;
      p.y += Math.sign(diff) * Math.min(Math.abs(diff), 720 * dt);
    }
    p.y = Math.max(p.h / 2 + 8, Math.min(PONG_H - p.h / 2 - 8, p.y));
    if (p.h > 106) p.h = Math.max(106, p.h - 4 * dt);
  }
  state.powerupTimer -= dt;
  if (!state.powerup && state.powerupTimer <= 0) {
    state.powerup = { x: 260 + Math.random() * (PONG_W - 520), y: 90 + Math.random() * (PONG_H - 180), r: 16 };
  }
  if (state.servePause > 0) { state.servePause -= dt; return true; }
  const b = state.ball;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy); }
  if (b.y + b.r > PONG_H) { b.y = PONG_H - b.r; b.vy = -Math.abs(b.vy); }
  if (state.powerup && Math.hypot(b.x - state.powerup.x, b.y - state.powerup.y) < b.r + state.powerup.r) {
    state.paddles[b.vx > 0 ? 0 : 1].h = 152;
    state.powerup = null; state.powerupTimer = 9;
  }
  const p0 = state.paddles[0];
  if (b.vx < 0 && b.x - b.r <= 40 && b.x >= 20 && Math.abs(b.y - p0.y) <= p0.h / 2 + b.r) {
    const rel = (b.y - p0.y) / (p0.h / 2);
    const speed = Math.min(780, Math.hypot(b.vx, b.vy) * 1.07);
    b.x = 40 + b.r; b.vx = Math.cos(rel) * speed; b.vy = Math.sin(rel) * speed;
  }
  const p1 = state.paddles[1];
  if (b.vx > 0 && b.x + b.r >= PONG_W - 40 && b.x <= PONG_W - 20 && Math.abs(b.y - p1.y) <= p1.h / 2 + b.r) {
    const rel = (b.y - p1.y) / (p1.h / 2);
    const speed = Math.min(780, Math.hypot(b.vx, b.vy) * 1.07);
    b.x = PONG_W - 40 - b.r; b.vx = -Math.cos(rel) * speed; b.vy = Math.sin(rel) * speed;
  }
  if (b.x < -15) {
    state.scores[1] += 1; state.lastScorer = 1;
    if (state.scores[1] >= PONG_TARGET) { state.status = 'finished'; state.winner = 1; } else resetPongBall(state, 0);
  } else if (b.x > PONG_W + 15) {
    state.scores[0] += 1; state.lastScorer = 0;
    if (state.scores[0] >= PONG_TARGET) { state.status = 'finished'; state.winner = 0; } else resetPongBall(state, 1);
  }
  return true;
}

// ==================== AIR HOCKEY ====================
const AH_W = 900;
const AH_H = 540;
const AH_GOAL_H = 190;
const AH_TARGET = 7;

export function createAirHockey() {
  return {
    type: 'airhockey', status: 'playing', width: AH_W, height: AH_H, goalH: AH_GOAL_H, target: AH_TARGET,
    scores: [0, 0],
    mallets: [
      { x: 150, y: AH_H / 2, vx: 0, vy: 0, r: 28, tx: null, ty: null },
      { x: AH_W - 150, y: AH_H / 2, vx: 0, vy: 0, r: 28, tx: null, ty: null },
    ],
    puck: { x: AH_W / 2, y: AH_H / 2, vx: 0, vy: 0, r: 19 },
    servePause: 0.7, goalFlash: 0, lastScorer: null,
    inputs: [{ up: false, down: false, left: false, right: false }, { up: false, down: false, left: false, right: false }],
    winner: null,
    forSlot() { const { inputs, ...pub } = this; return pub; },
  };
}

export function inputAirHockey(state, slot, payload) {
  if (!state.inputs[slot] || !payload) return false;
  if (typeof payload.tx === 'number' && typeof payload.ty === 'number') {
    state.mallets[slot].tx = payload.tx; state.mallets[slot].ty = payload.ty;
  }
  for (const k of ['up', 'down', 'left', 'right']) {
    if (typeof payload[k] === 'boolean') {
      state.inputs[slot][k] = payload[k];
      if (payload[k]) { state.mallets[slot].tx = null; state.mallets[slot].ty = null; }
    }
  }
  return true;
}

export function tickAirHockey(state, dt) {
  if (state.status !== 'playing') return false;
  if (state.goalFlash > 0) state.goalFlash = Math.max(0, state.goalFlash - dt);
  for (let i = 0; i < 2; i++) {
    const m = state.mallets[i];
    const inp = state.inputs[i];
    const minX = i === 0 ? m.r + 16 : AH_W / 2 + m.r + 4;
    const maxX = i === 0 ? AH_W / 2 - m.r - 4 : AH_W - m.r - 16;
    const prevX = m.x, prevY = m.y;
    if (m.tx !== null && m.ty !== null) {
      m.x += (m.tx - m.x) * Math.min(1, 24 * dt);
      m.y += (m.ty - m.y) * Math.min(1, 24 * dt);
    } else {
      if (inp.left) m.x -= 500 * dt;
      if (inp.right) m.x += 500 * dt;
      if (inp.up) m.y -= 500 * dt;
      if (inp.down) m.y += 500 * dt;
    }
    m.x = Math.max(minX, Math.min(maxX, m.x));
    m.y = Math.max(m.r + 16, Math.min(AH_H - m.r - 16, m.y));
    m.vx = (m.x - prevX) / dt;
    m.vy = (m.y - prevY) / dt;
  }
  if (state.servePause > 0) { state.servePause -= dt; return true; }
  const p = state.puck;
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.vx *= Math.pow(0.78, dt); p.vy *= Math.pow(0.78, dt);
  if (p.y - p.r < 14) { p.y = 14 + p.r; p.vy = Math.abs(p.vy) * 0.94; }
  if (p.y + p.r > AH_H - 14) { p.y = AH_H - 14 - p.r; p.vy = -Math.abs(p.vy) * 0.94; }
  const goalTop = (AH_H - AH_GOAL_H) / 2, goalBot = (AH_H + AH_GOAL_H) / 2;
  const inGoalY = p.y > goalTop && p.y < goalBot;
  if (!inGoalY) {
    if (p.x - p.r < 14) { p.x = 14 + p.r; p.vx = Math.abs(p.vx) * 0.94; }
    if (p.x + p.r > AH_W - 14) { p.x = AH_W - 14 - p.r; p.vx = -Math.abs(p.vx) * 0.94; }
  } else {
    if (p.x < -8) {
      state.scores[1] += 1; state.lastScorer = 1; state.goalFlash = 0.75;
      if (state.scores[1] >= AH_TARGET) { state.status = 'finished'; state.winner = 1; }
      else { p.x = AH_W / 2 - 90; p.y = AH_H / 2; p.vx = 0; p.vy = 0; state.servePause = 0.85; }
      return true;
    }
    if (p.x > AH_W + 8) {
      state.scores[0] += 1; state.lastScorer = 0; state.goalFlash = 0.75;
      if (state.scores[0] >= AH_TARGET) { state.status = 'finished'; state.winner = 0; }
      else { p.x = AH_W / 2 + 90; p.y = AH_H / 2; p.vx = 0; p.vy = 0; state.servePause = 0.85; }
      return true;
    }
  }
  for (const m of state.mallets) {
    const dx = p.x - m.x, dy = p.y - m.y;
    const dist = Math.hypot(dx, dy);
    const minDist = p.r + m.r;
    if (dist > 0 && dist < minDist) {
      const nx = dx / dist, ny = dy / dist;
      p.x = m.x + nx * (minDist + 1); p.y = m.y + ny * (minDist + 1);
      const sepVel = (p.vx - m.vx) * nx + (p.vy - m.vy) * ny;
      if (sepVel < 0) { p.vx -= 1.85 * sepVel * nx; p.vy -= 1.85 * sepVel * ny; }
      const spd = Math.hypot(p.vx, p.vy);
      if (spd > 950) { p.vx = (p.vx / spd) * 950; p.vy = (p.vy / spd) * 950; }
    }
  }
  return true;
}

// ==================== LIGHT CYCLES (TRON) ====================
const TRON_W = 64, TRON_H = 44, TRON_TARGET = 5;
const OPP_DIR = { U: 'D', D: 'U', L: 'R', R: 'L' };
const DIR_VEC = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

function initTronRound(state) {
  state.trails = [[{ x: 10, y: 22 }], [{ x: TRON_W - 11, y: 22 }]];
  state.bikes = [{ x: 10, y: 22, dir: 'R', nextDir: 'R', alive: true }, { x: TRON_W - 11, y: 22, dir: 'L', nextDir: 'L', alive: true }];
  state.occupied = new Set(['10,22', `${TRON_W - 11},22`]);
  state.stepAcc = 0; state.roundPause = 1.4; state.phase = 'countdown';
}

export function createTron() {
  const s = {
    type: 'tron', status: 'playing', phase: 'countdown', gridW: TRON_W, gridH: TRON_H, target: TRON_TARGET,
    scores: [0, 0], round: 1, lastRoundWinner: null, roundPause: 1.4, stepAcc: 0,
    bikes: [], trails: [], occupied: new Set(), winner: null,
    forSlot() { const { occupied, ...pub } = this; return pub; },
  };
  initTronRound(s);
  return s;
}

export function inputTron(state, slot, payload) {
  const d = payload?.dir;
  if (!['U', 'D', 'L', 'R'].includes(d) || !state.bikes[slot]) return false;
  if (OPP_DIR[state.bikes[slot].dir] === d) return false;
  state.bikes[slot].nextDir = d;
  return true;
}

export function tickTron(state, dt) {
  if (state.status !== 'playing') return false;
  if (state.phase === 'countdown' || state.phase === 'roundOver') {
    state.roundPause -= dt;
    if (state.roundPause <= 0) {
      if (state.phase === 'roundOver') { state.round += 1; initTronRound(state); }
      state.phase = 'racing';
    }
    return true;
  }
  state.stepAcc += dt;
  if (state.stepAcc < 0.068) return false;
  state.stepAcc -= 0.068;
  const nextPos = state.bikes.map((b) => {
    b.dir = b.nextDir;
    const [dx, dy] = DIR_VEC[b.dir];
    return { x: b.x + dx, y: b.y + dy };
  });
  const crashed = [false, false];
  for (let i = 0; i < 2; i++) {
    const p = nextPos[i];
    if (p.x < 0 || p.x >= TRON_W || p.y < 0 || p.y >= TRON_H || state.occupied.has(`${p.x},${p.y}`)) crashed[i] = true;
  }
  if (nextPos[0].x === nextPos[1].x && nextPos[0].y === nextPos[1].y) { crashed[0] = true; crashed[1] = true; }
  for (let i = 0; i < 2; i++) {
    if (!crashed[i]) {
      state.bikes[i].x = nextPos[i].x; state.bikes[i].y = nextPos[i].y;
      state.occupied.add(`${nextPos[i].x},${nextPos[i].y}`); state.trails[i].push(nextPos[i]);
    } else state.bikes[i].alive = false;
  }
  if (crashed[0] || crashed[1]) {
    if (crashed[0] && crashed[1]) state.lastRoundWinner = 'draw';
    else {
      const rw = crashed[0] ? 1 : 0;
      state.scores[rw] += 1; state.lastRoundWinner = rw;
      if (state.scores[rw] >= TRON_TARGET) { state.status = 'finished'; state.winner = rw; state.phase = 'finished'; return true; }
    }
    state.phase = 'roundOver'; state.roundPause = 1.6;
  }
  return true;
}

// High-craft 60 FPS interpolated Canvas clients:
// 1. Grand Prix Car Racing (long winding circuit, offscreen cached track, skid marks, minimap, camera follow)
// 2. Highway Moto Race (2.5D perspective sunset highway, realistic superbike & leaning rider, traffic, nitro)
// 3. Air Hockey (authentic brushed ice arcade table)
// 4. Table Pong (classic green stadium table)
// 5. Light Cycles (Tron)

export function mountRacingGame(gameId, container, ctx) {
  switch (gameId) {
    case 'carracing': return mountCarRacing(container, ctx);
    case 'bikeracing': return mountBikeRacing(container, ctx);
    case 'pong': return mountPong(container, ctx);
    case 'airhockey': return mountAirHockey(container, ctx);
    case 'tron': return mountTron(container, ctx);
    default: return { update() {}, destroy() {} };
  }
}

function lerp(a, b, t) { return a + (b - a) * t; }
function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

// ==================== 1. GRAND PRIX CAR RACING ====================
function buildGpStaticLayer(track, worldW, worldH, roadHalf, gravelHalf, drsIndices) {
  const off = document.createElement('canvas');
  off.width = worldW;
  off.height = worldH;
  const g = off.getContext('2d');

  // 1. Lush mowed grass base
  g.fillStyle = '#2d6a36';
  g.fillRect(0, 0, worldW, worldH);
  g.fillStyle = 'rgba(255,255,255,0.03)';
  for (let x = 0; x < worldW; x += 120) {
    if ((x / 120) % 2 === 0) g.fillRect(x, 0, 60, worldH);
  }
  // Subtle organic grass patches
  for (let i = 0; i < 65; i++) {
    const gx = (i * 493) % worldW;
    const gy = (i * 317) % worldH;
    g.fillStyle = i % 2 === 0 ? 'rgba(22,78,32,0.22)' : 'rgba(134,239,172,0.06)';
    g.beginPath(); g.ellipse(gx, gy, 110 + (i % 60), 65 + (i % 40), (i % 7) * 0.4, 0, Math.PI * 2); g.fill();
  }

  const traceTrack = () => {
    g.beginPath();
    track.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
    g.closePath();
  };

  g.lineJoin = 'round';
  g.lineCap = 'round';

  // 2. Outer tire barrier wall shadow & concrete base
  traceTrack();
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = (gravelHalf + 26) * 2;
  g.stroke();

  traceTrack();
  g.strokeStyle = '#d1d5db';
  g.lineWidth = (gravelHalf + 18) * 2;
  g.stroke();

  // 3. Gravel runoff traps (warm terracotta-sand)
  traceTrack();
  g.strokeStyle = '#bfa074';
  g.lineWidth = gravelHalf * 2;
  g.stroke();

  // Subtle gravel pebble texture dots
  g.save();
  traceTrack();
  g.lineWidth = gravelHalf * 2;
  g.strokeStyle = 'rgba(110,78,42,0.18)';
  g.setLineDash([4, 18]);
  g.stroke();
  g.restore();

  // 4. Alternating Red & White Apex Rumble Curbs
  traceTrack();
  g.strokeStyle = '#dc2626';
  g.lineWidth = (roadHalf + 12) * 2;
  g.stroke();
  g.save();
  traceTrack();
  g.strokeStyle = '#f8fafc';
  g.lineWidth = (roadHalf + 12) * 2;
  g.setLineDash([28, 28]);
  g.stroke();
  g.restore();

  // 5. Realistic Dark Charcoal Asphalt
  traceTrack();
  g.strokeStyle = '#2c313a';
  g.lineWidth = roadHalf * 2;
  g.stroke();

  // Slightly worn darker rubber racing groove in middle
  traceTrack();
  g.strokeStyle = 'rgba(15,17,22,0.28)';
  g.lineWidth = roadHalf * 1.15;
  g.stroke();

  // Subtle dashed centerline & white road edge guides
  g.save();
  traceTrack();
  g.strokeStyle = 'rgba(255,255,255,0.22)';
  g.lineWidth = 3;
  g.setLineDash([24, 30]);
  g.stroke();
  g.restore();

  // 6. DRS / Speed Boost Chevron Pads on straights
  for (const di of drsIndices) {
    const p = track[di];
    const pn = track[(di + 2) % track.length];
    const ang = Math.atan2(pn.y - p.y, pn.x - p.x);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(ang);
    g.fillStyle = 'rgba(34,197,94,0.22)';
    rrect(g, -46, -42, 92, 84, 10); g.fill();
    g.strokeStyle = '#4ade80';
    g.lineWidth = 6;
    for (let k = -24; k <= 24; k += 24) {
      g.beginPath(); g.moveTo(k - 10, -24); g.lineTo(k + 10, 0); g.lineTo(k - 10, 24); g.stroke();
    }
    g.fillStyle = '#dcfce7';
    g.font = 'bold 13px sans-serif';
    g.textAlign = 'center';
    g.fillText('DRS', 0, -30);
    g.restore();
  }

  // 7. Start / Finish Checkered Line & Overhead Gantry
  const ps = track[0];
  const pn = track[2];
  const sAng = Math.atan2(pn.y - ps.y, pn.x - ps.x);
  g.save();
  g.translate(ps.x, ps.y);
  g.rotate(sAng);
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 2; col++) {
      g.fillStyle = (row + col) % 2 === 0 ? '#f8fafc' : '#111827';
      g.fillRect(-14 + col * 14, -roadHalf + row * (roadHalf * 2 / 12), 14, roadHalf * 2 / 12);
    }
  }
  // Starting grid boxes
  g.strokeStyle = 'rgba(255,255,255,0.65)';
  g.lineWidth = 3;
  g.strokeRect(-42, -44, 34, 28);
  g.strokeRect(-72, 16, 34, 28);
  // Pit wall & grandstands alongside main straight
  g.fillStyle = '#334155';
  g.fillRect(-190, roadHalf + 42, 420, 44);
  g.fillStyle = '#ef4444';
  g.fillRect(-190, roadHalf + 42, 420, 8);
  g.fillStyle = '#e5e7eb';
  for (let sx = -175; sx < 210; sx += 26) {
    g.fillRect(sx, roadHalf + 56, 18, 20);
  }
  g.fillStyle = '#1f2937';
  g.fillRect(-150, -roadHalf - 62, 320, 26);
  g.fillStyle = '#fbbf24';
  g.font = 'bold 13px sans-serif';
  g.textAlign = 'center';
  g.fillText('SILVERLINE GRAND PRIX • PIT LANE', 10, -roadHalf - 44);
  g.restore();

  // 8. Scenery Trees placed safely OUTSIDE the track barrier
  const treeRng = (n) => Math.sin(n * 127.1 + 311.7) * 43758.5453 % 1;
  for (let i = 0; i < 140; i++) {
    const tx = Math.abs(treeRng(i * 2 + 1)) * (worldW - 120) + 60;
    const ty = Math.abs(treeRng(i * 2 + 2)) * (worldH - 120) + 60;
    let clear = true;
    for (let j = 0; j < track.length; j += 4) {
      if ((tx - track[j].x) ** 2 + (ty - track[j].y) ** 2 < (gravelHalf + 52) ** 2) {
        clear = false; break;
      }
    }
    if (!clear) continue;
    const rad = 20 + Math.abs(treeRng(i * 3)) * 18;
    // Ground shadow
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.beginPath(); g.arc(tx + 8, ty + 10, rad, 0, Math.PI * 2); g.fill();
    // Outer foliage
    g.fillStyle = i % 3 === 0 ? '#1b5e20' : i % 3 === 1 ? '#2e7d32' : '#1f4e27';
    g.beginPath(); g.arc(tx, ty, rad, 0, Math.PI * 2); g.fill();
    // Sunlit crown highlight
    g.fillStyle = 'rgba(134,239,172,0.22)';
    g.beginPath(); g.arc(tx - rad * 0.25, ty - rad * 0.25, rad * 0.58, 0, Math.PI * 2); g.fill();
  }

  return off;
}

function mountCarRacing(container, ctx) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = 1040;
  canvas.height = 600;
  container.appendChild(canvas);

  const hint = document.createElement('div');
  hint.className = 'controls-hint';
  hint.innerHTML = `<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or <kbd>Arrows</kbd> drive • Hold <kbd>Shift</kbd>/<kbd>Space</kbd> for TURBO • Stay off gravel!`;
  container.appendChild(hint);

  const touch = document.createElement('div');
  touch.className = 'touch-controls';
  touch.innerHTML = `
    <button class="touch-btn" data-k="left">◀</button>
    <button class="touch-btn" data-k="right">▶</button>
    <button class="touch-btn" data-k="down">BRK</button>
    <button class="touch-btn gas" data-k="up">GAS</button>
    <button class="touch-btn wide" data-k="boost">TURBO</button>
  `;
  container.appendChild(touch);

  const c2 = canvas.getContext('2d');
  const inp = { up: false, down: false, left: false, right: false, boost: false };
  const emit = () => ctx.sendInput({ ...inp });

  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'boost', ShiftRight: 'boost', Space: 'boost',
  };
  const onDown = (e) => {
    if (document.activeElement?.tagName === 'INPUT') return;
    const k = keyMap[e.code];
    if (k && !inp[k]) { e.preventDefault(); inp[k] = true; emit(); }
  };
  const onUp = (e) => {
    const k = keyMap[e.code];
    if (k && inp[k]) { inp[k] = false; emit(); }
  };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);

  touch.querySelectorAll('.touch-btn').forEach((btn) => {
    const k = btn.dataset.k;
    const start = (e) => { e.preventDefault(); btn.classList.add('pressed'); inp[k] = true; emit(); };
    const end = (e) => { e.preventDefault(); btn.classList.remove('pressed'); inp[k] = false; emit(); };
    btn.addEventListener('pointerdown', start);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => btn.addEventListener(ev, end));
  });

  let staticTrack = null;
  let targetState = null;
  let metaRef = null;
  let cam = { x: 900, y: 1720 };
  let smoothCars = [
    { x: 890, y: 1694, angle: 0, steer: 0 },
    { x: 858, y: 1746, angle: 0, steer: 0 },
  ];
  const skids = [];
  let prevCountdown = 4;
  let rafId = null;

  function drawDetailedCar(sc, raw, color, stripe, label) {
    c2.save();
    c2.translate(sc.x, sc.y);
    c2.rotate(sc.angle);

    // Contact shadow
    c2.fillStyle = 'rgba(0,0,0,0.42)';
    rrect(c2, -23, -10, 48, 25, 7); c2.fill();

    // Wheels (front wheels visually pivot with steer!)
    c2.fillStyle = '#111827';
    rrect(c2, -17, -15, 11, 5, 2); c2.fill();
    rrect(c2, -17, 10, 11, 5, 2); c2.fill();
    for (const wy of [-13, 13]) {
      c2.save();
      c2.translate(12, wy);
      c2.rotate(sc.steer * 0.35);
      rrect(c2, -5.5, -2.5, 11, 5, 2); c2.fill();
      c2.restore();
    }

    // Turbo exhaust flame
    if (raw.turboOn && raw.speed > 40) {
      c2.fillStyle = Math.random() > 0.4 ? '#38bdf8' : '#fbbf24';
      c2.beginPath();
      c2.moveTo(-24, -4); c2.lineTo(-42 - Math.random() * 14, 0); c2.lineTo(-24, 4);
      c2.closePath(); c2.fill();
    }

    // Main GT/F1 Body
    c2.fillStyle = color;
    rrect(c2, -22, -11, 45, 22, 6); c2.fill();

    // Center racing stripe
    c2.fillStyle = stripe;
    c2.fillRect(-19, -2.5, 40, 5);

    // Rear spoiler wing
    c2.fillStyle = '#0f172a';
    rrect(c2, -24, -13, 6, 26, 2); c2.fill();
    c2.fillStyle = color;
    c2.fillRect(-23, -13, 4, 26);

    // Front splitter
    c2.fillStyle = '#1e293b';
    rrect(c2, 20, -10, 4, 20, 2); c2.fill();

    // Cockpit windshield & driver helmet
    c2.fillStyle = '#0f172a';
    rrect(c2, -5, -7.5, 16, 15, 4); c2.fill();
    c2.fillStyle = 'rgba(255,255,255,0.22)';
    c2.fillRect(4, -5.5, 4, 11);
    c2.fillStyle = '#f8fafc';
    c2.beginPath(); c2.arc(-2, 0, 4.2, 0, Math.PI * 2); c2.fill();

    // Headlights & brake lights
    c2.fillStyle = '#fef08a';
    c2.fillRect(21, -8, 2.5, 4); c2.fillRect(21, 4, 2.5, 4);
    if (raw.braking) {
      c2.fillStyle = '#ff2222';
      c2.shadowColor = '#ff0000';
      c2.shadowBlur = 10;
      c2.fillRect(-23, -9, 3, 5); c2.fillRect(-23, 4, 3, 5);
      c2.shadowBlur = 0;
    }

    c2.restore();

    // Clean floating name pill
    c2.fillStyle = 'rgba(15,23,42,0.82)';
    rrect(c2, sc.x - 42, sc.y - 34, 84, 16, 5); c2.fill();
    c2.fillStyle = '#fff';
    c2.font = 'bold 10px Outfit, sans-serif';
    c2.textAlign = 'center';
    c2.fillText(`${label} • L${raw.lap}`, sc.x, sc.y - 22.5);
  }

  function renderFrame() {
    if (targetState && staticTrack) {
      const s = targetState;
      const mySlot = ctx.getSlot();

      // Smooth interpolation for buttery 60+ FPS
      for (let i = 0; i < 2; i++) {
        const raw = s.cars[i];
        const sc = smoothCars[i];
        const distJump = Math.hypot(raw.x - sc.x, raw.y - sc.y);
        if (distJump > 180) {
          sc.x = raw.x; sc.y = raw.y; sc.angle = raw.angle;
        } else {
          sc.x = lerp(sc.x, raw.x, 0.34);
          sc.y = lerp(sc.y, raw.y, 0.34);
          sc.angle = lerpAngle(sc.angle, raw.angle, 0.32);
        }
        sc.steer = lerp(sc.steer, raw.steer || 0, 0.3);

        if (raw.drifting && s.phase === 'racing') {
          skids.push({ x: sc.x - Math.cos(sc.angle) * 14, y: sc.y - Math.sin(sc.angle) * 14, a: 0.38 });
          if (skids.length > 260) skids.shift();
        }
      }

      const mySc = smoothCars[mySlot];
      const myRaw = s.cars[mySlot];
      const lookAhead = myRaw.speed * 0.26;
      const tCamX = mySc.x + Math.cos(mySc.angle) * lookAhead;
      const tCamY = mySc.y + Math.sin(mySc.angle) * lookAhead;
      cam.x = lerp(cam.x, tCamX, 0.14);
      cam.y = lerp(cam.y, tCamY, 0.14);

      c2.fillStyle = '#1f4e27';
      c2.fillRect(0, 0, canvas.width, canvas.height);

      // World camera transform
      c2.save();
      c2.translate(canvas.width / 2 - cam.x, canvas.height / 2 - cam.y);
      c2.drawImage(staticTrack, 0, 0);

      // Skid marks
      c2.fillStyle = 'rgba(15,17,22,0.32)';
      for (const sk of skids) {
        c2.fillRect(sk.x - 3, sk.y - 3, 6, 6);
      }

      // Cars
      drawDetailedCar(smoothCars[0], s.cars[0], '#2563eb', '#dbeafe', metaRef?.players[0]?.name || 'P1');
      drawDetailedCar(smoothCars[1], s.cars[1], '#dc2626', '#fef2f2', metaRef?.players[1]?.name || 'P2');
      c2.restore();

      // Corner Minimap (full winding Grand Prix track!)
      const mmW = 192, mmH = 122, mmX = canvas.width - mmW - 14, mmY = 14;
      c2.fillStyle = 'rgba(15,23,42,0.82)';
      rrect(c2, mmX, mmY, mmW, mmH, 10); c2.fill();
      c2.strokeStyle = 'rgba(255,255,255,0.18)'; c2.lineWidth = 1.5; c2.stroke();
      const sx = (mmW - 20) / s.worldW;
      const sy = (mmH - 20) / s.worldH;
      c2.beginPath();
      s.track.forEach((p, idx) => {
        const mx = mmX + 10 + p.x * sx;
        const my = mmY + 10 + p.y * sy;
        if (idx === 0) c2.moveTo(mx, my); else c2.lineTo(mx, my);
      });
      c2.closePath();
      c2.strokeStyle = 'rgba(255,255,255,0.45)'; c2.lineWidth = 4; c2.stroke();
      [0, 1].forEach((i) => {
        c2.fillStyle = i === 0 ? '#3b82f6' : '#ef4444';
        c2.beginPath();
        c2.arc(mmX + 10 + smoothCars[i].x * sx, mmY + 10 + smoothCars[i].y * sy, i === mySlot ? 5 : 4, 0, Math.PI * 2);
        c2.fill();
        c2.strokeStyle = '#fff'; c2.lineWidth = 1.5; c2.stroke();
      });

      // Speedometer & Turbo HUD (bottom-right)
      const hudX = 16, hudY = canvas.height - 86;
      c2.fillStyle = 'rgba(15,23,42,0.85)';
      rrect(c2, hudX, hudY, 210, 70, 12); c2.fill();
      c2.strokeStyle = 'rgba(255,255,255,0.16)'; c2.lineWidth = 1.5; c2.stroke();
      const kmh = Math.round(Math.abs(myRaw.speed) * 0.62);
      c2.fillStyle = '#fff';
      c2.font = 'bold 30px Space Grotesk, sans-serif';
      c2.textAlign = 'left';
      c2.fillText(`${kmh}`, hudX + 16, hudY + 38);
      c2.font = '600 12px Outfit, sans-serif';
      c2.fillStyle = '#9ca3af';
      c2.fillText('KM/H', hudX + 78, hudY + 36);
      // Turbo bar
      c2.fillStyle = 'rgba(255,255,255,0.14)';
      rrect(c2, hudX + 16, hudY + 48, 178, 11, 5); c2.fill();
      c2.fillStyle = myRaw.turboOn ? '#38bdf8' : '#22c55e';
      rrect(c2, hudX + 16, hudY + 48, Math.max(4, (myRaw.turbo / 100) * 178), 11, 5); c2.fill();
      c2.fillStyle = '#e5e7eb';
      c2.font = 'bold 10px sans-serif';
      c2.fillText(myRaw.turboOn ? 'TURBO!' : 'TURBO', hudX + 148, hudY + 35);

      // Lap & Position Badge (top-left)
      const oppRaw = s.cars[mySlot === 0 ? 1 : 0];
      const pos = myRaw.progress >= oppRaw.progress ? '1ST' : '2ND';
      c2.fillStyle = 'rgba(15,23,42,0.85)';
      rrect(c2, 16, 14, 175, 50, 10); c2.fill();
      c2.fillStyle = pos === '1ST' ? '#fbbf24' : '#e5e7eb';
      c2.font = 'bold 24px Space Grotesk, sans-serif';
      c2.fillText(pos, 30, 47);
      c2.fillStyle = '#fff';
      c2.font = 'bold 16px Outfit, sans-serif';
      c2.fillText(`LAP ${myRaw.lap}/${s.lapsToWin}`, 92, 40);
      c2.font = '600 11px Outfit, sans-serif';
      c2.fillStyle = myRaw.surface === 'gravel' ? '#fb923c' : '#9ca3af';
      c2.fillText(myRaw.surface === 'gravel' ? 'GRAVEL!' : `${s.elapsed.toFixed(1)}s`, 92, 56);

      // Countdown Overlay
      if (s.phase === 'countdown') {
        const num = Math.ceil(s.countdown);
        if (num < prevCountdown && num >= 1) ctx.sound.click();
        prevCountdown = num;
        c2.fillStyle = 'rgba(15,23,42,0.45)';
        c2.fillRect(0, 0, canvas.width, canvas.height);
        // F1-style starting light gantry
        c2.fillStyle = '#111827';
        rrect(c2, canvas.width / 2 - 120, 180, 240, 68, 14); c2.fill();
        for (let l = 0; l < 3; l++) {
          const lit = num <= 3 - l;
          c2.fillStyle = lit ? '#ef4444' : '#374151';
          c2.beginPath(); c2.arc(canvas.width / 2 - 70 + l * 70, 214, 20, 0, Math.PI * 2); c2.fill();
        }
        c2.fillStyle = '#ffffff';
        c2.font = 'bold 90px Space Grotesk, sans-serif';
        c2.textAlign = 'center';
        c2.fillText(num > 0 ? String(num) : 'GO!', canvas.width / 2, 355);
      }
    }
    rafId = requestAnimationFrame(renderFrame);
  }
  rafId = requestAnimationFrame(renderFrame);

  return {
    update(state, meta) {
      targetState = state;
      metaRef = meta;
      if (!staticTrack && state.track) {
        staticTrack = buildGpStaticLayer(state.track, state.worldW, state.worldH, state.roadHalf, state.gravelHalf, state.drsIndices || []);
        cam.x = state.cars[ctx.getSlot()].x;
        cam.y = state.cars[ctx.getSlot()].y;
      }
      const myCar = state.cars[ctx.getSlot()];
      const oppCar = state.cars[ctx.getSlot() === 0 ? 1 : 0];
      if (state.phase === 'countdown') {
        ctx.setStatus(`Silverline Grand Prix — lights out in ${Math.max(1, Math.ceil(state.countdown))}...`, false);
      } else {
        if (prevCountdown !== 0) { prevCountdown = 0; ctx.sound.go(); }
        const pos = myCar.progress >= oppCar.progress ? '1st' : '2nd';
        ctx.setStatus(`Lap ${myCar.lap}/${state.lapsToWin} • ${pos} Place • ${Math.round(Math.abs(myCar.speed) * 0.62)} KM/H`, true);
      }
    },
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    },
  };
}

// ==================== 2. HIGHWAY MOTO RACE (Realistic 2.5D Superbike) ====================
function mountBikeRacing(container, ctx) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = 1000;
  canvas.height = 580;
  container.appendChild(canvas);

  const hint = document.createElement('div');
  hint.className = 'controls-hint';
  hint.innerHTML = `<kbd>W</kbd>/<kbd>↑</kbd> Gas • <kbd>S</kbd>/<kbd>↓</kbd> Brake • <kbd>A</kbd>/<kbd>D</kbd> or <kbd>←</kbd>/<kbd>→</kbd> Steer • Hold <kbd>Space</kbd>/<kbd>Shift</kbd> NITRO BOOST!`;
  container.appendChild(hint);

  const touch = document.createElement('div');
  touch.className = 'touch-controls';
  touch.innerHTML = `
    <button class="touch-btn" data-k="left">◀</button>
    <button class="touch-btn" data-k="right">▶</button>
    <button class="touch-btn" data-k="down">BRK</button>
    <button class="touch-btn gas" data-k="up">GAS</button>
    <button class="touch-btn wide" data-k="boost">⚡ BOOST</button>
  `;
  container.appendChild(touch);

  const c2 = canvas.getContext('2d');
  // Default auto-gas ON for effortless riding unless player explicitly presses brake
  const inp = { up: true, down: false, left: false, right: false, boost: false };
  const emit = () => ctx.sendInput({ ...inp });

  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'boost', ShiftLeft: 'boost', ShiftRight: 'boost',
  };
  const onDown = (e) => {
    if (document.activeElement?.tagName === 'INPUT') return;
    const k = keyMap[e.code];
    if (k && !inp[k]) { e.preventDefault(); inp[k] = true; emit(); }
  };
  const onUp = (e) => {
    const k = keyMap[e.code];
    if (k === 'up') return; // Keep cruising throttle comfortable, brake with S/Down
    if (k && inp[k]) { inp[k] = false; emit(); }
  };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  touch.querySelectorAll('.touch-btn').forEach((btn) => {
    const k = btn.dataset.k;
    const start = (e) => { e.preventDefault(); btn.classList.add('pressed'); inp[k] = true; emit(); };
    const end = (e) => { e.preventDefault(); btn.classList.remove('pressed'); if (k !== 'up') inp[k] = false; emit(); };
    btn.addEventListener('pointerdown', start);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => btn.addEventListener(ev, end));
  });

  // 2.5D projection helper: maps world (lanePos, relDistAhead) -> screen (x, y, scale)
  const W = canvas.width;
  const H = canvas.height;
  const HORIZON = 212;
  const MAX_VIS = 240;

  function project(lanePos, relDist, camLane) {
    // Camera depth perspective
    const z = Math.max(0.5, relDist);
    const fov = 26;
    const scale = fov / (fov + z);
    const roadBottomHalf = W * 0.56;
    const sx = W / 2 + (lanePos - camLane) * (roadBottomHalf * 0.54) * scale * 1.15;
    const sy = HORIZON + (H - HORIZON) * Math.pow(scale, 0.92);
    return { x: sx, y: sy, s: scale };
  }

  function drawTrafficVehicle(t, px, py, s) {
    const vw = (t.kind === 'truck' ? 118 : t.kind === 'suv' ? 98 : 88) * s * 1.7;
    const vh = (t.kind === 'truck' ? 112 : t.kind === 'suv' ? 76 : 62) * s * 1.7;
    if (vw < 4) return;

    // Ground contact shadow
    c2.fillStyle = 'rgba(0,0,0,0.42)';
    c2.beginPath(); c2.ellipse(px, py + vh * 0.05, vw * 0.58, vh * 0.12, 0, 0, Math.PI * 2); c2.fill();

    // Tires
    c2.fillStyle = '#0f172a';
    c2.fillRect(px - vw * 0.46, py - vh * 0.16, vw * 0.18, vh * 0.22);
    c2.fillRect(px + vw * 0.28, py - vh * 0.16, vw * 0.18, vh * 0.22);

    // Chassis body
    c2.fillStyle = t.color;
    rrect(c2, px - vw / 2, py - vh, vw, vh * 0.92, Math.max(3, 10 * s)); c2.fill();

    if (t.kind === 'truck') {
      c2.fillStyle = '#94a3b8';
      c2.fillRect(px - vw * 0.46, py - vh * 0.95, vw * 0.92, vh * 0.72);
      c2.strokeStyle = 'rgba(0,0,0,0.25)'; c2.lineWidth = Math.max(1, 2 * s);
      c2.beginPath(); c2.moveTo(px, py - vh * 0.95); c2.lineTo(px, py - vh * 0.23); c2.stroke();
    } else {
      // Rear window
      c2.fillStyle = '#1e293b';
      rrect(c2, px - vw * 0.38, py - vh * 0.88, vw * 0.76, vh * 0.32, Math.max(2, 6 * s)); c2.fill();
      // Roof highlight
      c2.fillStyle = 'rgba(255,255,255,0.24)';
      c2.fillRect(px - vw * 0.36, py - vh * 0.96, vw * 0.72, vh * 0.08);
    }

    // Glowing red taillights
    c2.fillStyle = '#ef4444';
    rrect(c2, px - vw * 0.43, py - vh * 0.34, vw * 0.18, vh * 0.1, 2); c2.fill();
    rrect(c2, px + vw * 0.25, py - vh * 0.34, vw * 0.18, vh * 0.1, 2); c2.fill();

    // License plate
    c2.fillStyle = '#fef3c7';
    c2.fillRect(px - vw * 0.13, py - vh * 0.28, vw * 0.26, vh * 0.09);
  }

  function drawRealisticSuperbike(px, py, s, lean, bikeColor, suitColor, boosting, braking, stun, label) {
    c2.save();
    c2.translate(px, py);
    c2.scale(s, s);
    if (stun > 0) c2.globalAlpha = 0.55 + Math.sin(Date.now() * 0.04) * 0.35;

    // Ground shadow beneath rear tire
    c2.fillStyle = 'rgba(0,0,0,0.5)';
    c2.beginPath(); c2.ellipse(0, 6, 36, 12, 0, 0, Math.PI * 2); c2.fill();

    // Realistic lean tilt
    c2.rotate(lean * 0.58);

    // Exhaust afterburner flame during Nitro Boost
    if (boosting) {
      const fLen = 36 + Math.random() * 24;
      for (const ex of [-22, 22]) {
        c2.fillStyle = '#38bdf8';
        c2.beginPath(); c2.moveTo(ex - 6, -12); c2.lineTo(ex, fLen * 0.7); c2.lineTo(ex + 6, -12); c2.closePath(); c2.fill();
        c2.fillStyle = '#fde047';
        c2.beginPath(); c2.moveTo(ex - 3, -12); c2.lineTo(ex, fLen * 0.42); c2.lineTo(ex + 3, -12); c2.closePath(); c2.fill();
      }
    }

    // Rear tire (wide rubber sport tire with tread sheen)
    c2.fillStyle = '#111317';
    rrect(c2, -16, -42, 32, 48, 14); c2.fill();
    c2.fillStyle = 'rgba(255,255,255,0.12)';
    c2.fillRect(-5, -36, 4, 34);

    // Dual metallic chrome exhaust pipes
    c2.fillStyle = '#94a3b8';
    rrect(c2, -28, -38, 11, 28, 5); c2.fill();
    rrect(c2, 17, -38, 11, 28, 5); c2.fill();
    c2.fillStyle = '#0f172a';
    c2.beginPath(); c2.arc(-22.5, -13, 3.8, 0, Math.PI * 2); c2.fill();
    c2.beginPath(); c2.arc(22.5, -13, 3.8, 0, Math.PI * 2); c2.fill();

    // Sculpted rear cowl / fairing
    c2.fillStyle = bikeColor;
    c2.beginPath();
    c2.moveTo(-26, -34); c2.quadraticCurveTo(-28, -74, -14, -84);
    c2.lineTo(14, -84); c2.quadraticCurveTo(28, -74, 26, -34);
    c2.lineTo(16, -24); c2.lineTo(-16, -24);
    c2.closePath(); c2.fill();
    // Specular highlight stripe
    c2.fillStyle = 'rgba(255,255,255,0.28)';
    c2.fillRect(-6, -80, 12, 44);

    // LED tail / brake light
    c2.fillStyle = braking ? '#ff1f1f' : '#dc2626';
    if (braking) { c2.shadowColor = '#ff0000'; c2.shadowBlur = 18; }
    rrect(c2, -16, -54, 32, 7, 3); c2.fill();
    c2.shadowBlur = 0;

    // Rider crouch tuck offset when boosting
    const tuckY = boosting ? 12 : 0;

    // Rider boots & racing legs gripping tank
    c2.fillStyle = '#18181b';
    c2.beginPath(); c2.ellipse(-26, -42 + tuckY * 0.3, 10, 20, -0.22, 0, Math.PI * 2); c2.fill();
    c2.beginPath(); c2.ellipse(26, -42 + tuckY * 0.3, 10, 20, 0.22, 0, Math.PI * 2); c2.fill();
    // Knee sliders
    c2.fillStyle = '#e5e7eb';
    c2.beginPath(); c2.arc(-32, -52, 4, 0, Math.PI * 2); c2.fill();
    c2.beginPath(); c2.arc(32, -52, 4, 0, Math.PI * 2); c2.fill();

    // Rider leather racing jacket torso
    c2.fillStyle = suitColor;
    c2.beginPath();
    c2.moveTo(-24, -64 + tuckY); c2.quadraticCurveTo(-28, -108 + tuckY, -16, -118 + tuckY);
    c2.lineTo(16, -118 + tuckY); c2.quadraticCurveTo(28, -108 + tuckY, 24, -64 + tuckY);
    c2.closePath(); c2.fill();
    // Spine hump aero pad
    c2.fillStyle = 'rgba(255,255,255,0.22)';
    rrect(c2, -8, -112 + tuckY, 16, 36, 7); c2.fill();

    // Arms reaching handlebars
    c2.strokeStyle = suitColor;
    c2.lineWidth = 11;
    c2.lineCap = 'round';
    c2.beginPath(); c2.moveTo(-22, -104 + tuckY); c2.lineTo(-34, -84 + tuckY); c2.stroke();
    c2.beginPath(); c2.moveTo(22, -104 + tuckY); c2.lineTo(34, -84 + tuckY); c2.stroke();

    // Full-face aerodynamic helmet
    c2.fillStyle = '#f8fafc';
    c2.beginPath(); c2.ellipse(0, -132 + tuckY, 17, 19, 0, 0, Math.PI * 2); c2.fill();
    c2.fillStyle = bikeColor;
    c2.beginPath(); c2.arc(0, -136 + tuckY, 15, Math.PI * 1.1, Math.PI * 1.9); c2.fill();
    // Dark tinted visor band wrapping sides
    c2.fillStyle = '#0f172a';
    rrect(c2, -15, -138 + tuckY, 30, 8, 4); c2.fill();
    c2.restore();

    if (label && s > 0.35) {
      c2.fillStyle = 'rgba(15,23,42,0.82)';
      rrect(c2, px - 36, py - 178 * s, 72, 16, 5); c2.fill();
      c2.fillStyle = '#fff';
      c2.font = 'bold 10px Outfit, sans-serif';
      c2.textAlign = 'center';
      c2.fillText(label, px, py - 166 * s);
    }
  }

  let targetState = null;
  let metaRef = null;
  let smoothMyDist = 0;
  let smoothMyLane = 0;
  let smoothMyLean = 0;
  let smoothOppDist = 0;
  let smoothOppLane = 0;
  let prevCountdown = 4;
  let rafId = null;

  function renderFrame() {
    if (targetState) {
      const s = targetState;
      const mySlot = ctx.getSlot();
      const oppSlot = mySlot === 0 ? 1 : 0;
      const me = s.bikes[mySlot];
      const opp = s.bikes[oppSlot];

      smoothMyDist = lerp(smoothMyDist, me.dist, 0.35);
      smoothMyLane = lerp(smoothMyLane, me.lanePos, 0.32);
      smoothMyLean = lerp(smoothMyLean, me.lean, 0.28);
      smoothOppDist = lerp(smoothOppDist, opp.dist, 0.32);
      smoothOppLane = lerp(smoothOppLane, opp.lanePos, 0.3);

      // 1. Golden-hour sunset sky
      const sky = c2.createLinearGradient(0, 0, 0, HORIZON);
      sky.addColorStop(0, '#1e3a8a');
      sky.addColorStop(0.55, '#b45309');
      sky.addColorStop(1, '#fdba74');
      c2.fillStyle = sky;
      c2.fillRect(0, 0, W, HORIZON);

      // Glowing setting sun
      c2.fillStyle = '#fef3c7';
      c2.beginPath(); c2.arc(W * 0.5, HORIZON - 18, 48, 0, Math.PI * 2); c2.fill();

      // Distant mountain range silhouette
      c2.fillStyle = '#3b2c35';
      c2.beginPath();
      c2.moveTo(0, HORIZON);
      [0, 120, 230, 360, 490, 620, 740, 880, 1000].forEach((mx, i) => {
        const my = HORIZON - (i % 2 === 0 ? 22 : 64 + (i * 11) % 30);
        c2.lineTo(mx, my);
      });
      c2.lineTo(W, HORIZON); c2.closePath(); c2.fill();

      // Ground terrain beside highway
      const grd = c2.createLinearGradient(0, HORIZON, 0, H);
      grd.addColorStop(0, '#444f38');
      grd.addColorStop(1, '#293221');
      c2.fillStyle = grd;
      c2.fillRect(0, HORIZON, W, H - HORIZON);

      // 2. Perspective asphalt highway strips (for realistic motion sensation)
      const bands = 32;
      for (let i = 0; i < bands; i++) {
        const z0 = (i / bands) * MAX_VIS;
        const z1 = ((i + 1) / bands) * MAX_VIS;
        const pL0 = project(-2.05, z0, smoothMyLane);
        const pR0 = project(2.05, z0, smoothMyLane);
        const pL1 = project(-2.05, z1, smoothMyLane);
        const pR1 = project(2.05, z1, smoothMyLane);

        const stripeIdx = Math.floor((smoothMyDist + z0) / 10);
        c2.fillStyle = stripeIdx % 2 === 0 ? '#2b3038' : '#323842';
        c2.beginPath();
        c2.moveTo(pL0.x, pL0.y); c2.lineTo(pR0.x, pR0.y);
        c2.lineTo(pR1.x, pR1.y); c2.lineTo(pL1.x, pL1.y);
        c2.closePath(); c2.fill();

        // Guardrail shoulders
        c2.fillStyle = stripeIdx % 2 === 0 ? '#dc2626' : '#f8fafc';
        const shW0 = 14 * pL0.s, shW1 = 14 * pL1.s;
        c2.beginPath(); c2.moveTo(pL0.x - shW0, pL0.y); c2.lineTo(pL0.x, pL0.y); c2.lineTo(pL1.x, pL1.y); c2.lineTo(pL1.x - shW1, pL1.y); c2.closePath(); c2.fill();
        c2.beginPath(); c2.moveTo(pR0.x, pR0.y); c2.lineTo(pR0.x + shW0, pR0.y); c2.lineTo(pR1.x + shW1, pR1.y); c2.lineTo(pR1.x, pR1.y); c2.closePath(); c2.fill();

        // Dashed white lane markers (3 dividers for 4 lanes)
        if (stripeIdx % 2 === 0) {
          c2.strokeStyle = 'rgba(255,255,255,0.72)';
          c2.lineWidth = Math.max(1.5, 4.5 * pL0.s);
          for (const div of [-0.9, 0, 0.9]) {
            const d0 = project(div, z0, smoothMyLane);
            const d1 = project(div, z1, smoothMyLane);
            c2.beginPath(); c2.moveTo(d0.x, d0.y); c2.lineTo(d1.x, d1.y); c2.stroke();
          }
        }
      }

      // Roadside street lamps & trees rushing past
      const firstProp = Math.floor(smoothMyDist / 38) * 38;
      for (let pd = firstProp; pd < smoothMyDist + MAX_VIS; pd += 38) {
        const rel = pd - smoothMyDist;
        if (rel < 2) continue;
        for (const side of [-2.65, 2.65]) {
          const pp = project(side, rel, smoothMyLane);
          // Lamp pole
          const poleH = 95 * pp.s;
          c2.fillStyle = '#475569';
          c2.fillRect(pp.x - 2 * pp.s, pp.y - poleH, Math.max(1.5, 4 * pp.s), poleH);
          c2.fillStyle = '#fde68a';
          c2.beginPath(); c2.arc(pp.x, pp.y - poleH, Math.max(2, 5 * pp.s), 0, Math.PI * 2); c2.fill();
          // Highway tree slightly further out
          const tp = project(side * 1.28, rel + 16, smoothMyLane);
          const tr = 44 * tp.s;
          if (tr > 3) {
            c2.fillStyle = '#5c3a21';
            c2.fillRect(tp.x - tr * 0.14, tp.y - tr * 0.9, tr * 0.28, tr * 0.9);
            c2.fillStyle = '#1b4d23';
            c2.beginPath(); c2.arc(tp.x, tp.y - tr * 1.15, tr * 0.78, 0, Math.PI * 2); c2.fill();
          }
        }
      }

      // Finish Banner Arch when approaching 3500m
      const finRel = s.finishDist - smoothMyDist;
      if (finRel > 1 && finRel < MAX_VIS) {
        const fL = project(-2.1, finRel, smoothMyLane);
        const fR = project(2.1, finRel, smoothMyLane);
        const banH = 42 * fL.s;
        c2.fillStyle = '#111827';
        c2.fillRect(fL.x, fL.y - 160 * fL.s, fR.x - fL.x, banH);
        c2.fillStyle = '#fbbf24';
        c2.font = `bold ${Math.max(9, Math.round(28 * fL.s))}px Space Grotesk, sans-serif`;
        c2.textAlign = 'center';
        c2.fillText('FINISH', (fL.x + fR.x) / 2, fL.y - 130 * fL.s);
      }

      // 3. Draw depth-sorted dynamic entities (traffic, canisters, opponent bike)
      const drawList = [];
      for (const t of s.traffic) {
        const rel = t.dist - smoothMyDist;
        if (rel > 2 && rel < MAX_VIS) drawList.push({ rel, kind: 'traffic', obj: t });
      }
      for (const c of s.canisters) {
        if (c.takenBy.includes(mySlot)) continue;
        const rel = c.dist - smoothMyDist;
        if (rel > 2 && rel < MAX_VIS) drawList.push({ rel, kind: 'canister', obj: c });
      }
      const oppRel = smoothOppDist - smoothMyDist;
      if (oppRel > 2 && oppRel < MAX_VIS) {
        drawList.push({ rel: oppRel, kind: 'opp', obj: opp });
      }
      drawList.sort((a, b) => b.rel - a.rel);

      for (const item of drawList) {
        if (item.kind === 'traffic') {
          const p = project(item.obj.lanePos, item.rel, smoothMyLane);
          drawTrafficVehicle(item.obj, p.x, p.y, p.s);
        } else if (item.kind === 'canister') {
          const p = project(item.obj.lanePos, item.rel, smoothMyLane);
          const sz = Math.max(4, 24 * p.s);
          c2.fillStyle = '#f59e0b';
          c2.shadowColor = '#fbbf24'; c2.shadowBlur = 12;
          rrect(c2, p.x - sz * 0.7, p.y - sz * 1.4, sz * 1.4, sz * 1.4, 5 * p.s); c2.fill();
          c2.shadowBlur = 0;
          c2.fillStyle = '#fff';
          c2.font = `bold ${Math.max(8, Math.round(sz * 0.9))}px sans-serif`;
          c2.textAlign = 'center';
          c2.fillText('⚡', p.x, p.y - sz * 0.35);
        } else if (item.kind === 'opp') {
          const p = project(smoothOppLane, item.rel, smoothMyLane);
          drawRealisticSuperbike(p.x, p.y, p.s * 1.9, item.obj.lean, oppSlot === 0 ? '#2563eb' : '#dc2626', oppSlot === 0 ? '#1e3a8a' : '#7f1d1d', item.obj.boosting, item.obj.braking, item.obj.stunTimer, metaRef?.players[oppSlot]?.name || 'Rival');
        }
      }

      // 4. Radial wind speed lines when flying above 250 KM/H or boosting!
      if (me.boosting || me.kmh > 250) {
        c2.strokeStyle = me.boosting ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)';
        c2.lineWidth = 2;
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2 + Date.now() * 0.002;
          const r1 = 230 + (Math.random() * 60);
          const r2 = r1 + (me.boosting ? 110 : 55);
          c2.beginPath();
          c2.moveTo(W / 2 + Math.cos(ang) * r1, H * 0.52 + Math.sin(ang) * r1);
          c2.lineTo(W / 2 + Math.cos(ang) * r2, H * 0.52 + Math.sin(ang) * r2);
          c2.stroke();
        }
      }

      // 5. Player's realistic Superbike (foreground anchor)
      drawRealisticSuperbike(W / 2, H - 30, 1.15, smoothMyLean, mySlot === 0 ? '#2563eb' : '#dc2626', mySlot === 0 ? '#1e40af' : '#991b1b', me.boosting, me.braking, me.stunTimer, null);

      // 6. Real Dashboard HUD (Speedometer, Nitro, Race Distance Bar)
      // Left Speedometer card
      c2.fillStyle = 'rgba(15,23,42,0.85)';
      rrect(c2, 16, H - 92, 195, 76, 12); c2.fill();
      c2.fillStyle = me.boosting ? '#fbbf24' : '#ffffff';
      c2.font = 'bold 40px Space Grotesk, sans-serif';
      c2.textAlign = 'left';
      c2.fillText(`${me.kmh}`, 30, H - 46);
      c2.font = '700 12px Outfit, sans-serif';
      c2.fillStyle = '#9ca3af';
      c2.fillText('KM/H', 112, H - 48);
      if (me.draft) {
        c2.fillStyle = '#4ade80';
        c2.fillText('SLIPSTREAM', 112, H - 64);
      }
      // Nitro bar
      c2.fillStyle = 'rgba(255,255,255,0.14)';
      rrect(c2, 30, H - 34, 165, 10, 5); c2.fill();
      c2.fillStyle = me.boosting ? '#f97316' : '#f59e0b';
      rrect(c2, 30, H - 34, Math.max(4, (me.nitro / 100) * 165), 10, 5); c2.fill();

      // Top Progress Bar (0m -> 3500m)
      c2.fillStyle = 'rgba(15,23,42,0.78)';
      rrect(c2, W / 2 - 220, 14, 440, 26, 13); c2.fill();
      c2.fillStyle = 'rgba(255,255,255,0.15)';
      rrect(c2, W / 2 - 196, 24, 392, 6, 3); c2.fill();
      [0, 1].forEach((i) => {
        const bx = W / 2 - 196 + Math.min(1, s.bikes[i].dist / s.finishDist) * 392;
        c2.fillStyle = i === 0 ? '#3b82f6' : '#ef4444';
        c2.beginPath(); c2.arc(bx, 27, 8, 0, Math.PI * 2); c2.fill();
        c2.strokeStyle = '#fff'; c2.lineWidth = 2; c2.stroke();
      });

      if (s.phase === 'countdown') {
        const num = Math.ceil(s.countdown);
        if (num < prevCountdown && num >= 1) ctx.sound.click();
        prevCountdown = num;
        c2.fillStyle = 'rgba(0,0,0,0.4)';
        c2.fillRect(0, 0, W, H);
        c2.fillStyle = '#fbbf24';
        c2.font = 'bold 110px Space Grotesk, sans-serif';
        c2.textAlign = 'center';
        c2.fillText(num > 0 ? String(num) : 'GO!', W / 2, H / 2 + 20);
      }
    }
    rafId = requestAnimationFrame(renderFrame);
  }
  rafId = requestAnimationFrame(renderFrame);

  return {
    update(state, meta) {
      targetState = state;
      metaRef = meta;
      const me = state.bikes[ctx.getSlot()];
      if (state.phase === 'countdown') {
        ctx.setStatus(`Highway Moto Race starts in ${Math.max(1, Math.ceil(state.countdown))}...`, false);
      } else {
        if (prevCountdown !== 0) { prevCountdown = 0; ctx.sound.go(); }
        const left = Math.max(0, Math.round(state.finishDist - me.dist));
        ctx.setStatus(`${me.kmh} KM/H • ${left}m to Finish • Nitro ${Math.round(me.nitro)}%`, true);
      }
    },
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    },
  };
}

// ==================== 3. TABLE PONG (Classic Green Court) ====================
function mountPong(container, ctx) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = 900; canvas.height = 540;
  container.appendChild(canvas);

  const hint = document.createElement('div');
  hint.className = 'controls-hint';
  hint.innerHTML = `<kbd>W</kbd>/<kbd>S</kbd>, <kbd>Arrows</kbd>, or drag Mouse / Touch • First to 7!`;
  container.appendChild(hint);

  const c2 = canvas.getContext('2d');
  const inp = { up: false, down: false };
  const onDown = (e) => {
    if (document.activeElement?.tagName === 'INPUT') return;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); inp.up = true; ctx.sendInput({ ...inp }); }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); inp.down = true; ctx.sendInput({ ...inp }); }
  };
  const onUp = (e) => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { inp.up = false; ctx.sendInput({ ...inp }); }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { inp.down = false; ctx.sendInput({ ...inp }); }
  };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  const onPtr = (e) => {
    if (e.pointerType === 'touch') e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    ctx.sendInput({ targetY: ((e.clientY - rect.top) / rect.height) * canvas.height });
  };
  canvas.addEventListener('pointermove', onPtr);
  canvas.addEventListener('pointerdown', onPtr);

  let target = null, metaRef = null, prevSum = 0;
  let smooth = { p0: 270, p1: 270, bx: 450, by: 270 };
  let rafId = null;

  function draw() {
    if (target) {
      const s = target;
      smooth.p0 = lerp(smooth.p0, s.paddles[0].y, 0.42);
      smooth.p1 = lerp(smooth.p1, s.paddles[1].y, 0.42);
      smooth.bx = lerp(smooth.bx, s.ball.x, 0.5);
      smooth.by = lerp(smooth.by, s.ball.y, 0.5);

      // Authentic green tennis/ping-pong table
      c2.fillStyle = '#15803d'; c2.fillRect(0, 0, 900, 540);
      c2.strokeStyle = 'rgba(255,255,255,0.85)'; c2.lineWidth = 6; c2.strokeRect(10, 10, 880, 520);
      c2.setLineDash([16, 14]); c2.lineWidth = 4;
      c2.beginPath(); c2.moveTo(450, 12); c2.lineTo(450, 528); c2.stroke();
      c2.setLineDash([]);

      c2.font = 'bold 68px Space Grotesk, sans-serif'; c2.textAlign = 'center';
      c2.fillStyle = 'rgba(255,255,255,0.28)';
      c2.fillText(String(s.scores[0]), 330, 90);
      c2.fillText(String(s.scores[1]), 570, 90);

      if (s.powerup) {
        c2.fillStyle = '#facc15';
        c2.beginPath(); c2.arc(s.powerup.x, s.powerup.y, s.powerup.r, 0, Math.PI * 2); c2.fill();
        c2.fillStyle = '#111'; c2.font = 'bold 16px sans-serif'; c2.fillText('↕', s.powerup.x, s.powerup.y + 6);
      }

      c2.fillStyle = '#2563eb'; rrect(c2, 24, smooth.p0 - s.paddles[0].h / 2, 16, s.paddles[0].h, 8); c2.fill();
      c2.strokeStyle = '#fff'; c2.lineWidth = 2; c2.stroke();
      c2.fillStyle = '#dc2626'; rrect(c2, 860, smooth.p1 - s.paddles[1].h / 2, 16, s.paddles[1].h, 8); c2.fill();
      c2.stroke();

      c2.fillStyle = 'rgba(0,0,0,0.28)';
      c2.beginPath(); c2.arc(smooth.bx + 4, smooth.by + 5, s.ball.r, 0, Math.PI * 2); c2.fill();
      c2.fillStyle = '#ffffff';
      c2.beginPath(); c2.arc(smooth.bx, smooth.by, s.ball.r, 0, Math.PI * 2); c2.fill();
    }
    rafId = requestAnimationFrame(draw);
  }
  rafId = requestAnimationFrame(draw);

  return {
    update(state, meta) {
      target = state; metaRef = meta;
      const sum = state.scores[0] + state.scores[1];
      if (sum > prevSum) { ctx.sound.score(); prevSum = sum; }
      ctx.setStatus(`You play ${ctx.getSlot() === 0 ? 'LEFT (Blue)' : 'RIGHT (Red)'} • ${meta.players[0]?.name || 'P1'} ${state.scores[0]} — ${state.scores[1]} ${meta.players[1]?.name || 'P2'}`, true);
    },
    destroy() { cancelAnimationFrame(rafId); window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); },
  };
}

// ==================== 4. AIR HOCKEY (Authentic Brushed Ice Table) ====================
function mountAirHockey(container, ctx) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = 900; canvas.height = 540;
  container.appendChild(canvas);

  const hint = document.createElement('div');
  hint.className = 'controls-hint';
  hint.innerHTML = `Drag Mouse / Touch or <kbd>WASD</kbd>/<kbd>Arrows</kbd> • First to 7 goals!`;
  container.appendChild(hint);

  const c2 = canvas.getContext('2d');
  const inp = { up: false, down: false, left: false, right: false };
  const map = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  const onDown = (e) => { if (document.activeElement?.tagName === 'INPUT') return; const k = map[e.code]; if (k && !inp[k]) { e.preventDefault(); inp[k] = true; ctx.sendInput({ ...inp }); } };
  const onUp = (e) => { const k = map[e.code]; if (k && inp[k]) { inp[k] = false; ctx.sendInput({ ...inp }); } };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  const sendPos = (e) => {
    if (e.pointerType === 'touch') e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    ctx.sendInput({ tx: ((e.clientX - rect.left) / rect.width) * 900, ty: ((e.clientY - rect.top) / rect.height) * 540 });
  };
  canvas.addEventListener('pointermove', sendPos);
  canvas.addEventListener('pointerdown', sendPos);

  let target = null, prevSum = 0;
  let sm = { m0x: 150, m0y: 270, m1x: 750, m1y: 270, px: 450, py: 270 };
  let rafId = null;

  function draw() {
    if (target) {
      const s = target;
      sm.m0x = lerp(sm.m0x, s.mallets[0].x, 0.45); sm.m0y = lerp(sm.m0y, s.mallets[0].y, 0.45);
      sm.m1x = lerp(sm.m1x, s.mallets[1].x, 0.45); sm.m1y = lerp(sm.m1y, s.mallets[1].y, 0.45);
      sm.px = lerp(sm.px, s.puck.x, 0.5); sm.py = lerp(sm.py, s.puck.y, 0.5);

      // Authentic bright ice-white arcade table with brushed steel/wood rails
      c2.fillStyle = s.goalFlash > 0 ? '#fecaca' : '#e0f2fe';
      c2.fillRect(0, 0, 900, 540);
      c2.strokeStyle = '#334155'; c2.lineWidth = 22; c2.strokeRect(0, 0, 900, 540);

      const gy = (540 - s.goalH) / 2;
      c2.fillStyle = '#0f172a'; c2.fillRect(0, gy, 18, s.goalH); c2.fillRect(882, gy, 18, s.goalH);

      c2.strokeStyle = '#dc2626'; c2.lineWidth = 5;
      c2.beginPath(); c2.moveTo(450, 12); c2.lineTo(450, 528); c2.stroke();
      c2.strokeStyle = '#2563eb'; c2.lineWidth = 4;
      c2.beginPath(); c2.arc(450, 270, 72, 0, Math.PI * 2); c2.stroke();

      c2.font = 'bold 64px Space Grotesk, sans-serif'; c2.textAlign = 'center';
      c2.fillStyle = 'rgba(37,99,235,0.22)'; c2.fillText(String(s.scores[0]), 225, 292);
      c2.fillStyle = 'rgba(220,38,38,0.22)'; c2.fillText(String(s.scores[1]), 675, 292);

      // Sculpted striker mallets
      [[sm.m0x, sm.m0y, '#2563eb'], [sm.m1x, sm.m1y, '#dc2626']].forEach(([x, y, col]) => {
        c2.fillStyle = 'rgba(0,0,0,0.25)'; c2.beginPath(); c2.arc(x + 3, y + 4, 28, 0, Math.PI * 2); c2.fill();
        c2.fillStyle = col; c2.beginPath(); c2.arc(x, y, 28, 0, Math.PI * 2); c2.fill();
        c2.strokeStyle = '#fff'; c2.lineWidth = 4; c2.stroke();
        c2.fillStyle = '#1e293b'; c2.beginPath(); c2.arc(x, y, 11, 0, Math.PI * 2); c2.fill();
      });

      // Red glossy puck
      c2.fillStyle = 'rgba(0,0,0,0.28)'; c2.beginPath(); c2.arc(sm.px + 3, sm.py + 4, s.puck.r, 0, Math.PI * 2); c2.fill();
      c2.fillStyle = '#dc2626'; c2.beginPath(); c2.arc(sm.px, sm.py, s.puck.r, 0, Math.PI * 2); c2.fill();
      c2.strokeStyle = '#7f1d1d'; c2.lineWidth = 3; c2.stroke();
    }
    rafId = requestAnimationFrame(draw);
  }
  rafId = requestAnimationFrame(draw);

  return {
    update(state, meta) {
      target = state;
      const sum = state.scores[0] + state.scores[1];
      if (sum > prevSum) { ctx.sound.capture(); prevSum = sum; }
      ctx.setStatus(`You control ${ctx.getSlot() === 0 ? 'LEFT (Blue)' : 'RIGHT (Red)'} • ${meta.players[0]?.name || 'P1'} ${state.scores[0]} — ${state.scores[1]} ${meta.players[1]?.name || 'P2'}`, true);
    },
    destroy() { cancelAnimationFrame(rafId); window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); },
  };
}

// ==================== 5. LIGHT CYCLES (TRON) ====================
function mountTron(container, ctx) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = 768; canvas.height = 528;
  container.appendChild(canvas);

  const hint = document.createElement('div');
  hint.className = 'controls-hint';
  hint.innerHTML = `<kbd>WASD</kbd> or <kbd>Arrow Keys</kbd> to turn • First to 5 rounds`;
  container.appendChild(hint);

  const touch = document.createElement('div');
  touch.className = 'touch-controls';
  touch.innerHTML = `
    <button class="touch-btn" data-d="L">◀</button>
    <button class="touch-btn" data-d="U">▲</button>
    <button class="touch-btn" data-d="D">▼</button>
    <button class="touch-btn" data-d="R">▶</button>
  `;
  container.appendChild(touch);

  const c2 = canvas.getContext('2d');
  const map = { ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R' };
  const onDown = (e) => { if (document.activeElement?.tagName === 'INPUT') return; const d = map[e.code]; if (d) { e.preventDefault(); ctx.sendInput({ dir: d }); } };
  window.addEventListener('keydown', onDown);
  touch.querySelectorAll('.touch-btn').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); ctx.sendInput({ dir: b.dataset.d }); }));

  let prevPhase = null;
  return {
    update(state, meta) {
      const cw = canvas.width / state.gridW, ch = canvas.height / state.gridH;
      c2.fillStyle = '#0f172a'; c2.fillRect(0, 0, canvas.width, canvas.height);
      c2.strokeStyle = 'rgba(255,255,255,0.06)'; c2.lineWidth = 1;
      for (let x = 0; x <= state.gridW; x += 2) { c2.beginPath(); c2.moveTo(x * cw, 0); c2.lineTo(x * cw, canvas.height); c2.stroke(); }
      for (let y = 0; y <= state.gridH; y += 2) { c2.beginPath(); c2.moveTo(0, y * ch); c2.lineTo(canvas.width, y * ch); c2.stroke(); }

      [0, 1].forEach((i) => {
        const col = i === 0 ? '#38bdf8' : '#f43f5e';
        const trail = state.trails[i];
        if (!trail?.length) return;
        c2.strokeStyle = col; c2.lineWidth = cw * 0.72; c2.lineJoin = 'round'; c2.lineCap = 'round';
        c2.beginPath();
        trail.forEach((pt, idx) => { const px = (pt.x + 0.5) * cw, py = (pt.y + 0.5) * ch; idx === 0 ? c2.moveTo(px, py) : c2.lineTo(px, py); });
        c2.stroke();
        const head = state.bikes[i];
        c2.fillStyle = head.alive ? '#fff' : '#fbbf24';
        c2.beginPath(); c2.arc((head.x + 0.5) * cw, (head.y + 0.5) * ch, head.alive ? 6 : 13, 0, Math.PI * 2); c2.fill();
      });

      if (state.phase === 'countdown') {
        c2.fillStyle = '#fbbf24'; c2.font = 'bold 42px Space Grotesk, sans-serif'; c2.textAlign = 'center';
        c2.fillText(`ROUND ${state.round} — GET READY`, canvas.width / 2, canvas.height / 2);
      } else if (state.phase === 'roundOver') {
        if (prevPhase !== 'roundOver') ctx.sound.hit();
        const rw = state.lastRoundWinner;
        c2.fillStyle = '#fff'; c2.font = 'bold 38px Space Grotesk, sans-serif'; c2.textAlign = 'center';
        c2.fillText(rw === 'draw' ? 'DOUBLE CRASH!' : `${meta.players[rw]?.name || `P${rw + 1}`} SURVIVED!`, canvas.width / 2, canvas.height / 2);
      } else if (prevPhase === 'countdown') ctx.sound.go();
      prevPhase = state.phase;
      ctx.setStatus(`Round ${state.round} • ${meta.players[0]?.name || 'P1'} ${state.scores[0]} — ${state.scores[1]} ${meta.players[1]?.name || 'P2'}`, true);
    },
    destroy() { window.removeEventListener('keydown', onDown); },
  };
}

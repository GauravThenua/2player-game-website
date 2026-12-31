// Realistic 60 FPS interpolated clients for:
// 1. Pro Football (Stadium soccer pitch, HaxBall-style smooth momentum & power kicks)
// 2. Tour de Duo Cycling (Scenic mountain road stage, animated spoked bikes & pedaling riders)
// 3. Arena Duel Shooter (Tactical cover-based 1v1 courtyard shooter with mouse aim & dash)

export function mountSportsGame(gameId, container, ctx) {
  switch (gameId) {
    case 'football': return mountFootball(container, ctx);
    case 'cycling': return mountCycling(container, ctx);
    case 'shooting': return mountShooting(container, ctx);
    default: return { update() {}, destroy() {} };
  }
}

function lerp(a, b, t) { return a + (b - a) * t; }
function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

// ==================== 1. PRO FOOTBALL ====================
function mountFootball(container, ctx) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = 1000;
  canvas.height = 600;
  container.appendChild(canvas);

  const hint = document.createElement('div');
  hint.className = 'controls-hint';
  hint.innerHTML = `<kbd>WASD</kbd>/<kbd>Arrows</kbd> Move • <kbd>Space</kbd> or Click Kick • <kbd>Shift</kbd> Sprint • First to 5 / 90s`;
  container.appendChild(hint);

  const touch = document.createElement('div');
  touch.className = 'touch-controls';
  touch.innerHTML = `
    <button class="touch-btn" data-k="left">◀</button>
    <button class="touch-btn" data-k="up">▲</button>
    <button class="touch-btn" data-k="down">▼</button>
    <button class="touch-btn" data-k="right">▶</button>
    <button class="touch-btn wide" data-k="kick">⚽ KICK</button>
  `;
  container.appendChild(touch);

  const c2 = canvas.getContext('2d');
  const inp = { up: false, down: false, left: false, right: false, kick: false, sprint: false };
  const emit = () => ctx.sendInput({ ...inp });
  const map = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    Space: 'kick', ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };
  const onDown = (e) => {
    if (document.activeElement?.tagName === 'INPUT') return;
    const k = map[e.code];
    if (k && !inp[k]) { e.preventDefault(); inp[k] = true; emit(); }
  };
  const onUp = (e) => {
    const k = map[e.code];
    if (k && inp[k]) { inp[k] = false; emit(); }
  };
  const onPtrDown = () => { inp.kick = true; emit(); };
  const onPtrUp = () => { inp.kick = false; emit(); };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  canvas.addEventListener('pointerdown', onPtrDown);
  window.addEventListener('pointerup', onPtrUp);

  touch.querySelectorAll('.touch-btn').forEach((btn) => {
    const k = btn.dataset.k;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.classList.add('pressed'); inp[k] = true; emit(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
      btn.addEventListener(ev, () => { btn.classList.remove('pressed'); inp[k] = false; emit(); })
    );
  });

  let target = null, metaRef = null, prevSum = 0, rafId = null;
  const sm = { p0x: 280, p0y: 300, p1x: 720, p1y: 300, bx: 500, by: 300 };

  function draw() {
    if (target) {
      const s = target;
      const p = s.pitch;
      sm.p0x = lerp(sm.p0x, s.players[0].x, 0.42); sm.p0y = lerp(sm.p0y, s.players[0].y, 0.42);
      sm.p1x = lerp(sm.p1x, s.players[1].x, 0.42); sm.p1y = lerp(sm.p1y, s.players[1].y, 0.42);
      sm.bx = lerp(sm.bx, s.ball.x, 0.48); sm.by = lerp(sm.by, s.ball.y, 0.48);

      // Stadium outer apron
      c2.fillStyle = '#1b4332';
      c2.fillRect(0, 0, canvas.width, canvas.height);

      // Ad boards border
      c2.fillStyle = '#1e293b';
      rrect(c2, p.x - 16, p.y - 16, p.w + 32, p.h + 32, 8); c2.fill();

      // Mowed grass stripes
      const stripeCount = 12;
      const sw = p.w / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        c2.fillStyle = i % 2 === 0 ? '#2f8544' : '#28753b';
        c2.fillRect(p.x + i * sw, p.y, sw + 0.5, p.h);
      }

      // White pitch markings
      c2.strokeStyle = 'rgba(255,255,255,0.88)';
      c2.lineWidth = 3.5;
      c2.strokeRect(p.x, p.y, p.w, p.h);
      // Halfway line & center circle
      c2.beginPath(); c2.moveTo(500, p.y); c2.lineTo(500, p.y + p.h); c2.stroke();
      c2.beginPath(); c2.arc(500, 300, 74, 0, Math.PI * 2); c2.stroke();
      c2.fillStyle = '#fff'; c2.beginPath(); c2.arc(500, 300, 5, 0, Math.PI * 2); c2.fill();
      // Penalty boxes
      c2.strokeRect(p.x, 168, 128, 264);
      c2.strokeRect(p.x + p.w - 128, 168, 128, 264);
      c2.strokeRect(p.x, 224, 46, 152);
      c2.strokeRect(p.x + p.w - 46, 224, 46, 152);

      // Goal nets (left & right)
      const gy = (600 - s.goalH) / 2;
      for (const [gx, gw] of [[p.x - s.goalDepth, s.goalDepth], [p.x + p.w, s.goalDepth]]) {
        c2.fillStyle = 'rgba(255,255,255,0.16)';
        c2.fillRect(gx, gy, gw, s.goalH);
        c2.strokeStyle = 'rgba(255,255,255,0.35)';
        c2.lineWidth = 1;
        for (let nx = gx; nx <= gx + gw; nx += 10) { c2.beginPath(); c2.moveTo(nx, gy); c2.lineTo(nx, gy + s.goalH); c2.stroke(); }
        for (let ny = gy; ny <= gy + s.goalH; ny += 10) { c2.beginPath(); c2.moveTo(gx, ny); c2.lineTo(gx + gw, ny); c2.stroke(); }
        c2.strokeStyle = '#ffffff'; c2.lineWidth = 4;
        c2.strokeRect(gx, gy, gw, s.goalH);
      }

      // Players
      [[sm.p0x, sm.p0y, s.players[0], '#2563eb', '#93c5fd', '1'], [sm.p1x, sm.p1y, s.players[1], '#dc2626', '#fca5a5', '2']].forEach(([px, py, raw, col, ring, num]) => {
        // Kick pulse ring
        if (raw.kickFlash > 0) {
          c2.strokeStyle = '#facc15'; c2.lineWidth = 5;
          c2.beginPath(); c2.arc(px, py, raw.r + 12, 0, Math.PI * 2); c2.stroke();
        }
        // Contact shadow
        c2.fillStyle = 'rgba(0,0,0,0.35)';
        c2.beginPath(); c2.arc(px + 3, py + 5, raw.r, 0, Math.PI * 2); c2.fill();
        // Jersey disc
        c2.fillStyle = col;
        c2.beginPath(); c2.arc(px, py, raw.r, 0, Math.PI * 2); c2.fill();
        c2.strokeStyle = raw.sprinting ? '#facc15' : '#ffffff'; c2.lineWidth = 3.5; c2.stroke();
        // Number
        c2.fillStyle = '#fff'; c2.font = 'bold 16px Space Grotesk, sans-serif'; c2.textAlign = 'center';
        c2.fillText(num, px, py + 6);
        // Tiny stamina arc below player
        c2.fillStyle = 'rgba(0,0,0,0.5)';
        c2.fillRect(px - 16, py + raw.r + 5, 32, 4);
        c2.fillStyle = ring;
        c2.fillRect(px - 16, py + raw.r + 5, 32 * (raw.stamina / 100), 4);
      });

      // Realistic soccer ball with rotating panels
      c2.fillStyle = 'rgba(0,0,0,0.38)';
      c2.beginPath(); c2.arc(sm.bx + 4, sm.by + 6, s.ball.r, 0, Math.PI * 2); c2.fill();
      c2.save();
      c2.translate(sm.bx, sm.by);
      c2.rotate(s.ball.spin);
      c2.fillStyle = '#ffffff';
      c2.beginPath(); c2.arc(0, 0, s.ball.r, 0, Math.PI * 2); c2.fill();
      c2.strokeStyle = '#111827'; c2.lineWidth = 1.5; c2.stroke();
      c2.fillStyle = '#111827';
      c2.beginPath(); c2.arc(0, 0, 4.5, 0, Math.PI * 2); c2.fill();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        c2.beginPath(); c2.arc(Math.cos(a) * 9.5, Math.sin(a) * 9.5, 3.2, 0, Math.PI * 2); c2.fill();
      }
      c2.restore();

      // Top TV Scoreboard bug
      const mins = Math.floor(s.timeLeft / 60);
      const secs = String(Math.floor(s.timeLeft % 60)).padStart(2, '0');
      c2.fillStyle = 'rgba(15,23,42,0.88)';
      rrect(c2, 360, 8, 280, 34, 8); c2.fill();
      c2.fillStyle = '#2563eb'; c2.fillRect(368, 13, 36, 24);
      c2.fillStyle = '#dc2626'; c2.fillRect(596, 13, 36, 24);
      c2.fillStyle = '#fff'; c2.font = 'bold 18px Space Grotesk, sans-serif'; c2.textAlign = 'center';
      c2.fillText(String(s.scores[0]), 386, 31);
      c2.fillText(String(s.scores[1]), 614, 31);
      c2.fillStyle = s.overtime ? '#fbbf24' : '#e5e7eb';
      c2.font = 'bold 15px ui-monospace, monospace';
      c2.fillText(s.overtime ? 'GOLDEN GOAL' : `${mins}:${secs}`, 500, 30);

      if (s.phase === 'goal') {
        const wName = metaRef?.players[s.lastScorer]?.name || 'PLAYER';
        c2.fillStyle = 'rgba(0,0,0,0.45)'; c2.fillRect(0, 0, 1000, 600);
        c2.fillStyle = '#facc15'; c2.font = 'bold 84px Space Grotesk, sans-serif'; c2.textAlign = 'center';
        c2.fillText('GOAL!!', 500, 295);
        c2.fillStyle = '#fff'; c2.font = 'bold 28px Outfit, sans-serif';
        c2.fillText(`${wName.toUpperCase()} SCORES!`, 500, 342);
      }
    }
    rafId = requestAnimationFrame(draw);
  }
  rafId = requestAnimationFrame(draw);

  return {
    update(state, meta) {
      target = state; metaRef = meta;
      const sum = state.scores[0] + state.scores[1];
      if (sum > prevSum) { ctx.sound.win(); prevSum = sum; }
      ctx.setStatus(`You play ${ctx.getSlot() === 0 ? 'BLUE (Left)' : 'RED (Right)'} • ${state.scores[0]} — ${state.scores[1]}${state.overtime ? ' • GOLDEN GOAL!' : ''}`, true);
    },
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      canvas.removeEventListener('pointerdown', onPtrDown);
      window.removeEventListener('pointerup', onPtrUp);
    },
  };
}

// ==================== 2. TOUR DE DUO CYCLING ====================
function mountCycling(container, ctx) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = 1000;
  canvas.height = 540;
  container.appendChild(canvas);

  const hint = document.createElement('div');
  hint.className = 'controls-hint';
  hint.innerHTML = `<kbd>W</kbd>/<kbd>D</kbd> Pedal • Hold <kbd>Space</kbd>/<kbd>Shift</kbd> SPRINT • <kbd>S</kbd> Recover &amp; Draft behind rival!`;
  container.appendChild(hint);

  const touch = document.createElement('div');
  touch.className = 'touch-controls';
  touch.innerHTML = `
    <button class="touch-btn" data-k="brake">DRAFT</button>
    <button class="touch-btn gas" data-k="pedal">PEDAL</button>
    <button class="touch-btn wide" data-k="sprint">⚡ SPRINT</button>
  `;
  container.appendChild(touch);

  const c2 = canvas.getContext('2d');
  const inp = { pedal: true, sprint: false, brake: false };
  const emit = () => ctx.sendInput({ ...inp });
  const onDown = (e) => {
    if (document.activeElement?.tagName === 'INPUT') return;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') { e.preventDefault(); inp.sprint = true; emit(); }
    if (e.code === 'KeyS' || e.code === 'ArrowLeft') { e.preventDefault(); inp.brake = true; emit(); }
    if (e.code === 'KeyW' || e.code === 'KeyD' || e.code === 'ArrowRight' || e.code === 'ArrowUp') { inp.pedal = true; inp.brake = false; emit(); }
  };
  const onUp = (e) => {
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') { inp.sprint = false; emit(); }
    if (e.code === 'KeyS' || e.code === 'ArrowLeft') { inp.brake = false; emit(); }
  };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  touch.querySelectorAll('.touch-btn').forEach((btn) => {
    const k = btn.dataset.k;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.classList.add('pressed'); inp[k] = true; emit(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
      btn.addEventListener(ev, () => { btn.classList.remove('pressed'); if (k !== 'pedal') inp[k] = false; emit(); })
    );
  });

  function roadYAt(screenX, camDist) {
    const wd = camDist + (screenX - 280) * 0.45;
    return 378 - Math.sin(wd * 0.0085) * 42 - Math.sin(wd * 0.021) * 14;
  }

  function drawCyclist(x, y, slope, phase, jersey, helmet, sprinting, label) {
    c2.save();
    c2.translate(x, y);
    c2.rotate(-slope * 0.34);

    // Ground shadow
    c2.fillStyle = 'rgba(0,0,0,0.28)';
    c2.beginPath(); c2.ellipse(0, 2, 46, 7, 0, 0, Math.PI * 2); c2.fill();

    // Two spoked road wheels
    for (const wx of [-30, 30]) {
      c2.strokeStyle = '#18181b'; c2.lineWidth = 5;
      c2.beginPath(); c2.arc(wx, -20, 20, 0, Math.PI * 2); c2.stroke();
      c2.strokeStyle = 'rgba(255,255,255,0.45)'; c2.lineWidth = 1.4;
      for (let sp = 0; sp < 6; sp++) {
        const a = phase * 2.2 + (sp / 6) * Math.PI * 2;
        c2.beginPath(); c2.moveTo(wx, -20); c2.lineTo(wx + Math.cos(a) * 18, -20 + Math.sin(a) * 18); c2.stroke();
      }
    }

    // Diamond racing bike frame
    c2.strokeStyle = jersey; c2.lineWidth = 4.5; c2.lineCap = 'round';
    c2.beginPath();
    c2.moveTo(-30, -20); c2.lineTo(-4, -20); c2.lineTo(18, -42); c2.lineTo(-14, -44); c2.closePath();
    c2.moveTo(30, -20); c2.lineTo(18, -42); c2.lineTo(22, -52); c2.lineTo(30, -48);
    c2.stroke();

    // Pumping rider legs
    const px = -4 + Math.cos(phase) * 9;
    const py = -20 + Math.sin(phase) * 9;
    c2.strokeStyle = '#18181b'; c2.lineWidth = 7;
    c2.beginPath(); c2.moveTo(-14, -52); c2.lineTo(px + 4, -36); c2.lineTo(px, py); c2.stroke();

    // Rider leaning torso
    const leanX = sprinting ? 14 : 6;
    const leanY = sprinting ? 8 : 0;
    c2.strokeStyle = jersey; c2.lineWidth = 15;
    c2.beginPath(); c2.moveTo(-14, -52); c2.lineTo(10 + leanX, -76 + leanY); c2.stroke();
    // Arm reaching drop bars
    c2.strokeStyle = '#fed7aa'; c2.lineWidth = 5;
    c2.beginPath(); c2.moveTo(8 + leanX, -74 + leanY); c2.lineTo(26, -50); c2.stroke();
    // Aero Helmet
    c2.fillStyle = helmet;
    c2.beginPath(); c2.ellipse(18 + leanX, -86 + leanY, 13, 9, -0.2, 0, Math.PI * 2); c2.fill();
    c2.fillStyle = '#0f172a';
    c2.fillRect(24 + leanX, -88 + leanY, 6, 4);

    if (sprinting) {
      c2.strokeStyle = 'rgba(255,255,255,0.6)'; c2.lineWidth = 2;
      c2.beginPath(); c2.moveTo(-48, -62); c2.lineTo(-74, -62); c2.moveTo(-44, -46); c2.lineTo(-68, -46); c2.stroke();
    }
    c2.restore();

    if (label) {
      const ly = label === 'YOU' ? y - 116 : y - 138;
      c2.fillStyle = 'rgba(15,23,42,0.82)';
      rrect(c2, x - 34, ly - 12, 68, 17, 5); c2.fill();
      c2.fillStyle = '#fff'; c2.font = 'bold 10px Outfit, sans-serif'; c2.textAlign = 'center';
      c2.fillText(label, x, ly);
    }
  }

  let target = null, metaRef = null, smDist = [0, 0], rafId = null, prevCd = 4;

  function draw() {
    if (target) {
      const s = target;
      const mySlot = ctx.getSlot(), oppSlot = mySlot === 0 ? 1 : 0;
      smDist[0] = lerp(smDist[0], s.riders[0].dist, 0.34);
      smDist[1] = lerp(smDist[1], s.riders[1].dist, 0.34);
      const camD = smDist[mySlot];

      // Sky gradient
      const sky = c2.createLinearGradient(0, 0, 0, 320);
      sky.addColorStop(0, '#0284c7'); sky.addColorStop(1, '#bae6fd');
      c2.fillStyle = sky; c2.fillRect(0, 0, 1000, 540);

      // Soft drifting clouds
      c2.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 220 - camD * 0.18) % 1200 + 1200) % 1200 - 100;
        const cy = 62 + (i % 3) * 34;
        c2.beginPath(); c2.arc(cx, cy, 24, 0, Math.PI * 2); c2.arc(cx + 22, cy - 8, 28, 0, Math.PI * 2); c2.arc(cx + 48, cy, 22, 0, Math.PI * 2); c2.fill();
      }

      // Distant snow-capped Alpine peaks
      c2.fillStyle = '#64748b';
      c2.beginPath(); c2.moveTo(-20, 360);
      const mShift = (camD * 0.1) % 260;
      for (let x = -260; x <= 1300; x += 130) {
        c2.lineTo(x - mShift, 180 + (Math.abs(x / 130) % 2) * 58);
      }
      c2.lineTo(1020, 540); c2.lineTo(-20, 540); c2.closePath(); c2.fill();

      // Sunlit green rolling hills
      c2.fillStyle = '#4d7c0f';
      c2.beginPath(); c2.moveTo(0, 540);
      for (let x = 0; x <= 1020; x += 20) c2.lineTo(x, roadYAt(x, camD) - 34);
      c2.lineTo(1020, 540); c2.closePath(); c2.fill();

      // Asphalt road ribbon with real elevation slope
      c2.fillStyle = '#334155';
      c2.beginPath(); c2.moveTo(0, 540);
      for (let x = 0; x <= 1020; x += 16) c2.lineTo(x, roadYAt(x, camD) - 10);
      c2.lineTo(1020, 540); c2.closePath(); c2.fill();
      c2.fillStyle = '#272c35';
      c2.beginPath(); c2.moveTo(0, 540);
      for (let x = 0; x <= 1020; x += 16) c2.lineTo(x, roadYAt(x, camD) + 12);
      c2.lineTo(1020, 540); c2.closePath(); c2.fill();

      // Distance markers (500m, 1000m, 1500m, 2000m, FINISH)
      for (let dm = 500; dm <= s.finishDist; dm += 500) {
        const sx = 280 + (dm - camD) / 0.45;
        if (sx < -60 || sx > 1060) continue;
        const ry = roadYAt(sx, camD);
        c2.fillStyle = dm === s.finishDist ? '#ef4444' : '#1e293b';
        c2.fillRect(sx - 4, ry - 140, 8, 140);
        c2.fillStyle = dm === s.finishDist ? '#facc15' : '#fff';
        rrect(c2, sx - 38, ry - 156, 76, 26, 6); c2.fill();
        c2.fillStyle = '#111'; c2.font = 'bold 12px Space Grotesk, sans-serif'; c2.textAlign = 'center';
        c2.fillText(dm === s.finishDist ? 'FINISH' : `${dm}m`, sx, ry - 139);
      }

      // Draw riders
      const oppX = 280 + (smDist[oppSlot] - camD) / 0.45;
      const me = s.riders[mySlot], opp = s.riders[oppSlot];
      if (oppX > -80 && oppX < 1080) {
        drawCyclist(oppX, roadYAt(oppX, camD) + 6, opp.slope, opp.pedalPhase, oppSlot === 0 ? '#2563eb' : '#dc2626', oppSlot === 0 ? '#60a5fa' : '#f87171', opp.sprinting, metaRef?.players[oppSlot]?.name || 'Rival');
      }
      drawCyclist(280, roadYAt(280, camD) + 18, me.slope, me.pedalPhase, mySlot === 0 ? '#2563eb' : '#dc2626', '#facc15', me.sprinting, 'YOU');

      // HUD (Speed, Stamina, Slope, Progress bar)
      c2.fillStyle = 'rgba(15,23,42,0.85)'; rrect(c2, 16, 444, 210, 78, 12); c2.fill();
      c2.fillStyle = '#fff'; c2.font = 'bold 38px Space Grotesk, sans-serif'; c2.textAlign = 'left';
      c2.fillText(`${me.kmh}`, 30, 488);
      c2.font = '700 12px Outfit, sans-serif'; c2.fillStyle = '#9ca3af'; c2.fillText('KM/H', 100, 486);
      c2.fillStyle = me.drafting ? '#4ade80' : me.slope > 0.15 ? '#fb923c' : '#38bdf8';
      c2.fillText(me.drafting ? 'DRAFTING!' : me.slope > 0.15 ? 'UPHILL' : me.slope < -0.15 ? 'DOWNHILL' : 'FLAT', 138, 466);
      c2.fillStyle = 'rgba(255,255,255,0.16)'; rrect(c2, 30, 500, 180, 11, 5); c2.fill();
      c2.fillStyle = me.sprinting ? '#f97316' : '#22c55e';
      rrect(c2, 30, 500, Math.max(4, (me.stamina / 100) * 180), 11, 5); c2.fill();

      // Top race bar
      c2.fillStyle = 'rgba(15,23,42,0.78)'; rrect(c2, 280, 14, 440, 26, 13); c2.fill();
      c2.fillStyle = 'rgba(255,255,255,0.16)'; rrect(c2, 304, 24, 392, 6, 3); c2.fill();
      [0, 1].forEach((i) => {
        const bx = 304 + Math.min(1, s.riders[i].dist / s.finishDist) * 392;
        c2.fillStyle = i === 0 ? '#3b82f6' : '#ef4444';
        c2.beginPath(); c2.arc(bx, 27, 8, 0, Math.PI * 2); c2.fill();
        c2.strokeStyle = '#fff'; c2.lineWidth = 2; c2.stroke();
      });

      if (s.phase === 'countdown') {
        const num = Math.ceil(s.countdown);
        if (num < prevCd && num >= 1) ctx.sound.click();
        prevCd = num;
        c2.fillStyle = 'rgba(0,0,0,0.35)'; c2.fillRect(0, 0, 1000, 540);
        c2.fillStyle = '#facc15'; c2.font = 'bold 104px Space Grotesk, sans-serif'; c2.textAlign = 'center';
        c2.fillText(num > 0 ? String(num) : 'GO!', 500, 290);
      }
    }
    rafId = requestAnimationFrame(draw);
  }
  rafId = requestAnimationFrame(draw);

  return {
    update(state, meta) {
      target = state; metaRef = meta;
      const me = state.riders[ctx.getSlot()];
      if (state.phase === 'countdown') ctx.setStatus(`Tour de Duo starts in ${Math.max(1, Math.ceil(state.countdown))}...`, false);
      else {
        if (prevCd !== 0) { prevCd = 0; ctx.sound.go(); }
        ctx.setStatus(`${me.kmh} KM/H • ${Math.max(0, Math.round(state.finishDist - me.dist))}m left • Energy ${Math.round(me.stamina)}%`, true);
      }
    },
    destroy() { cancelAnimationFrame(rafId); window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); },
  };
}

// ==================== 3. ARENA DUEL SHOOTER ====================
function mountShooting(container, ctx) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.style.cursor = 'crosshair';
  canvas.width = 1000;
  canvas.height = 600;
  container.appendChild(canvas);

  const hint = document.createElement('div');
  hint.className = 'controls-hint';
  hint.innerHTML = `<kbd>WASD</kbd> Move • Aim &amp; tap/click Shoot • <kbd>R</kbd> Reload • <kbd>Space</kbd> Dash`;
  container.appendChild(hint);

  const touch = document.createElement('div');
  touch.className = 'touch-controls';
  touch.innerHTML = `
    <button class="touch-btn" data-k="left">◀</button>
    <button class="touch-btn" data-k="up">▲</button>
    <button class="touch-btn" data-k="down">▼</button>
    <button class="touch-btn" data-k="right">▶</button>
    <button class="touch-btn wide" data-k="dash">DASH</button>
    <button class="touch-btn" data-k="reload">↻</button>
  `;
  container.appendChild(touch);

  const c2 = canvas.getContext('2d');
  const inp = { up: false, down: false, left: false, right: false, fire: false, dash: false, reload: false, aimX: 500, aimY: 300 };
  const emit = () => ctx.sendInput({ ...inp });

  const map = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash', KeyR: 'reload' };
  const onDown = (e) => { if (document.activeElement?.tagName === 'INPUT') return; const k = map[e.code]; if (k && !inp[k]) { e.preventDefault(); inp[k] = true; emit(); } };
  const onUp = (e) => { const k = map[e.code]; if (k && inp[k]) { inp[k] = false; emit(); } };
  const updateAim = (e) => {
    const rect = canvas.getBoundingClientRect();
    inp.aimX = ((e.clientX - rect.left) / rect.width) * 1000;
    inp.aimY = ((e.clientY - rect.top) / rect.height) * 600;
  };
  const onMove = (e) => {
    if (e.pointerType === 'touch') e.preventDefault();
    updateAim(e);
    emit();
  };
  const onFireDown = (e) => { e.preventDefault(); updateAim(e); inp.fire = true; emit(); };
  const onFireUp = () => { inp.fire = false; emit(); };

  touch.querySelectorAll('.touch-btn').forEach((btn) => {
    const k = btn.dataset.k;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.classList.add('pressed'); inp[k] = true; emit(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
      btn.addEventListener(ev, () => { btn.classList.remove('pressed'); inp[k] = false; emit(); })
    );
  });

  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onFireDown);
  window.addEventListener('pointerup', onFireUp);

  let target = null, metaRef = null, prevPhase = null, rafId = null;
  const sm = [{ x: 96, y: 300 }, { x: 904, y: 300 }];

  function draw() {
    if (target) {
      const s = target;
      const mySlot = ctx.getSlot();
      for (let i = 0; i < 2; i++) {
        sm[i].x = lerp(sm[i].x, s.players[i].x, 0.42);
        sm[i].y = lerp(sm[i].y, s.players[i].y, 0.42);
      }

      // Industrial concrete courtyard floor
      c2.fillStyle = '#475569'; c2.fillRect(0, 0, 1000, 600);
      c2.strokeStyle = 'rgba(0,0,0,0.16)'; c2.lineWidth = 2;
      for (let x = 0; x < 1000; x += 64) { c2.beginPath(); c2.moveTo(x, 0); c2.lineTo(x, 600); c2.stroke(); }
      for (let y = 0; y < 600; y += 64) { c2.beginPath(); c2.moveTo(0, y); c2.lineTo(1000, y); c2.stroke(); }
      // Border wall
      c2.strokeStyle = '#1e293b'; c2.lineWidth = 20; c2.strokeRect(5, 5, 990, 590);

      // Cover obstacles
      for (const o of s.obstacles) {
        c2.fillStyle = 'rgba(0,0,0,0.34)'; c2.fillRect(o.x + 6, o.y + 8, o.w, o.h);
        if (o.kind === 'concrete') {
          c2.fillStyle = '#94a3b8'; c2.fillRect(o.x, o.y, o.w, o.h);
          c2.strokeStyle = '#334155'; c2.lineWidth = 3; c2.strokeRect(o.x, o.y, o.w, o.h);
        } else if (o.kind === 'crate') {
          c2.fillStyle = '#92400e'; c2.fillRect(o.x, o.y, o.w, o.h);
          c2.strokeStyle = '#451a03'; c2.lineWidth = 3; c2.strokeRect(o.x, o.y, o.w, o.h);
          c2.beginPath(); c2.moveTo(o.x, o.y); c2.lineTo(o.x + o.w, o.y + o.h); c2.moveTo(o.x + o.w, o.y); c2.lineTo(o.x, o.y + o.h); c2.stroke();
        } else {
          c2.fillStyle = '#d6c198'; rrect(c2, o.x, o.y, o.w, o.h, 8); c2.fill();
          c2.strokeStyle = '#78623d'; c2.lineWidth = 2; c2.stroke();
        }
      }

      // Pickup (Medkit / Rapid Fire)
      if (s.pickup?.active) {
        const pk = s.pickup;
        c2.fillStyle = pk.kind === 'medkit' ? '#ffffff' : '#f59e0b';
        rrect(c2, pk.x - 14, pk.y - 14, 28, 28, 6); c2.fill();
        c2.fillStyle = pk.kind === 'medkit' ? '#dc2626' : '#111';
        c2.font = 'bold 16px sans-serif'; c2.textAlign = 'center';
        c2.fillText(pk.kind === 'medkit' ? '+' : '⚡', pk.x, pk.y + 6);
      }

      // Bullet tracers
      for (const b of s.bullets) {
        c2.strokeStyle = b.owner === 0 ? '#60a5fa' : '#fca5a5';
        c2.lineWidth = 4; c2.lineCap = 'round';
        c2.beginPath(); c2.moveTo(b.x, b.y); c2.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025); c2.stroke();
        c2.fillStyle = '#fef08a'; c2.beginPath(); c2.arc(b.x, b.y, 4, 0, Math.PI * 2); c2.fill();
      }

      // Impact sparks
      for (const sp of s.sparks) {
        c2.fillStyle = sp.kind === 'hit' ? '#ef4444' : '#fde047';
        c2.beginPath(); c2.arc(sp.x, sp.y, 10 * sp.life * 3, 0, Math.PI * 2); c2.fill();
      }

      // Soldiers
      [0, 1].forEach((i) => {
        const pl = s.players[i];
        if (!pl.alive) return;
        const px = sm[i].x, py = sm[i].y;
        c2.save();
        c2.translate(px, py);
        c2.rotate(pl.angle);
        // Subtle laser aim line for self
        if (i === mySlot) {
          c2.strokeStyle = 'rgba(255,255,255,0.16)'; c2.lineWidth = 1.5; c2.setLineDash([6, 6]);
          c2.beginPath(); c2.moveTo(26, 0); c2.lineTo(180, 0); c2.stroke(); c2.setLineDash([]);
        }
        // Contact shadow
        c2.fillStyle = 'rgba(0,0,0,0.38)'; c2.beginPath(); c2.arc(3, 4, 18, 0, Math.PI * 2); c2.fill();
        // Tactical rifle
        c2.fillStyle = '#0f172a'; c2.fillRect(6, -3.5, 24, 7);
        // Soldier shoulders & helmet
        c2.fillStyle = pl.hitFlash > 0 ? '#ffffff' : (i === 0 ? '#2563eb' : '#dc2626');
        c2.beginPath(); c2.ellipse(0, 0, 14, 18, 0, 0, Math.PI * 2); c2.fill();
        c2.strokeStyle = '#0f172a'; c2.lineWidth = 2; c2.stroke();
        c2.fillStyle = '#1e293b'; c2.beginPath(); c2.arc(0, 0, 10, 0, Math.PI * 2); c2.fill();
        c2.restore();

        // HP bar overhead
        c2.fillStyle = 'rgba(0,0,0,0.65)'; c2.fillRect(px - 24, py - 30, 48, 7);
        c2.fillStyle = pl.hp > 50 ? '#22c55e' : pl.hp > 25 ? '#f59e0b' : '#ef4444';
        c2.fillRect(px - 23, py - 29, 46 * (pl.hp / 100), 5);
      });

      // Bottom-left ammo HUD
      const me = s.players[mySlot];
      c2.fillStyle = 'rgba(15,23,42,0.85)'; rrect(c2, 16, 536, 200, 48, 10); c2.fill();
      c2.fillStyle = '#fff'; c2.font = 'bold 16px Space Grotesk, sans-serif'; c2.textAlign = 'left';
      c2.fillText(me.reloadTimer > 0 ? 'RELOADING...' : `AMMO: ${me.ammo}/8`, 30, 566);
      c2.fillStyle = me.rapidTimer > 0 ? '#fbbf24' : '#9ca3af'; c2.font = 'bold 11px Outfit, sans-serif';
      c2.fillText(me.rapidTimer > 0 ? 'RAPID!' : `HP ${me.hp}`, 148, 565);

      if (s.phase === 'countdown') {
        c2.fillStyle = 'rgba(0,0,0,0.35)'; c2.fillRect(0, 0, 1000, 600);
        c2.fillStyle = '#fbbf24'; c2.font = 'bold 64px Space Grotesk, sans-serif'; c2.textAlign = 'center';
        c2.fillText(`ROUND ${s.round} — READY!`, 500, 315);
      } else if (s.phase === 'roundOver') {
        if (prevPhase !== 'roundOver') ctx.sound.hit();
        const wn = metaRef?.players[s.lastRoundWinner]?.name || 'PLAYER';
        c2.fillStyle = 'rgba(0,0,0,0.45)'; c2.fillRect(0, 0, 1000, 600);
        c2.fillStyle = '#fff'; c2.font = 'bold 54px Space Grotesk, sans-serif'; c2.textAlign = 'center';
        c2.fillText(`${wn.toUpperCase()} WINS ROUND ${s.round}!`, 500, 315);
      }
      prevPhase = s.phase;
    }
    rafId = requestAnimationFrame(draw);
  }
  rafId = requestAnimationFrame(draw);

  return {
    update(state, meta) {
      target = state; metaRef = meta;
      const me = state.players[ctx.getSlot()];
      ctx.setStatus(`Round ${state.round} • ${meta.players[0]?.name || 'P1'} ${state.scores[0]} — ${state.scores[1]} ${meta.players[1]?.name || 'P2'} • HP ${me.hp}`, true);
    },
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onFireDown);
      window.removeEventListener('pointerup', onFireUp);
    },
  };
}

'use strict';
/* Leaf to Wings renderer: a sunny top-down garden with hedges, flower beds,
   a caterpillar and garden critters. Reads the simulation state and draws it;
   it never changes the rules. */
const RENDER = (() => {
  const VW = 960, VH = 640;            // canvas size game.js starts with
  const T = DATA.tile;
  const MX = 60, MY = 112;             // map origin on the stage
  const TW = 1280, TH = 760;           // title and end stage
  const { TAU, rnd } = FX;
  const INK = '#1c2414';
  const FONT = "'Trebuchet MS','Segoe UI',sans-serif";
  const look = { level: -1, got: 0, lives: 3, phase: '', flutter: [] };

  function stageOf(g) { return { w: g.W * T + MX * 2, h: g.H * T + MY + 58 }; }

  // ---------- garden layer (cached per level and window size) ----------
  function isWall(g, x, y) { return x < 0 || y < 0 || x >= g.W || y >= g.H || g.grid[y][x] === '#'; }
  function border(g, x, y) { return x === 0 || y === 0 || x === g.W - 1 || y === g.H - 1; }
  function paintGarden(c, g, v, lv) {
    const L = v.x, Tp = v.y, Wd = v.w, Ht = v.h;
    // soil and lawn around the bed
    c.fillStyle = FX.fade(c, 0, Tp, 0, Tp + Ht, ['#4f7a35', '#3d6a2b', '#2d5220']); c.fillRect(L, Tp, Wd, Ht);
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = rnd(i) < 0.5 ? 'rgba(20,50,10,.35)' : 'rgba(190,240,140,.13)';
      c.fillRect(L + rnd(i + 1) * Wd, Tp + rnd(i + 2) * Ht, 2, 5);
    }
    for (let i = 0; i < 46; i++) {
      const x = L + rnd(i + 400) * Wd, y = Tp + rnd(i + 500) * Ht;
      if (x > MX - 30 && x < MX + g.W * T + 30 && y > MY - 30 && y < MY + g.H * T + 30) continue;
      flower(c, x, y, 7 + rnd(i + 600) * 5, ['#ffeb3b', '#f8bbd0', '#ffffff', '#ce93d8'][i % 4]);
    }
    // wooden frame
    const fx = MX - 14, fy = MY - 14, fw = g.W * T + 28, fh = g.H * T + 28;
    c.fillStyle = 'rgba(0,0,0,.35)'; FX.box(c, fx + 8, fy + 12, fw, fh, 16); c.fill();
    FX.box(c, fx, fy, fw, fh, 16); FX.ink(c, FX.fade(c, 0, fy, 0, fy + fh, ['#a1693d', '#7a4a26']), 3, '#3e2412');
    c.strokeStyle = 'rgba(255,220,170,.25)'; c.lineWidth = 2;
    for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(fx + 20 + i * fw / 8, fy + 4); c.lineTo(fx + 40 + i * fw / 8, fy + 10); c.stroke(); }
    // lawn cells
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
      const px = MX + x * T, py = MY + y * T, n = x * 31 + y * 17 + lv * 101;
      const light = (x + y) % 2 ? 0 : 1;
      c.fillStyle = light ? '#7cc356' : '#72b94d'; c.fillRect(px, py, T, T);
      c.fillStyle = `rgba(255,255,200,${0.05 + rnd(n) * 0.05})`; c.fillRect(px, py, T, T);
      for (let k = 0; k < 5; k++) {
        const bx = px + 4 + rnd(n + k) * (T - 8), by = py + 6 + rnd(n + k + 9) * (T - 10);
        c.strokeStyle = rnd(n + k + 3) < 0.5 ? 'rgba(40,100,30,.55)' : 'rgba(200,250,160,.45)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + (rnd(n + k + 5) - 0.5) * 4, by - 6); c.stroke();
      }
      if (rnd(n + 40) < 0.06) clover(c, px + T / 2, py + T / 2);
    }
    // soft shadows cast by walls onto the lawn
    c.fillStyle = 'rgba(20,50,10,.28)';
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) if (isWall(g, x, y)) c.fillRect(MX + x * T + 7, MY + y * T + 9, T, T);
    // hedges and flower beds
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
      if (!isWall(g, x, y)) continue;
      const px = MX + x * T, py = MY + y * T, n = x * 13 + y * 7 + lv * 59;
      if (border(g, x, y)) hedge(c, px, py, n);
      else bed(c, g, x, y, px, py, n);
    }
  }
  function flower(c, x, y, r, color) {
    c.fillStyle = color;
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; FX.disc(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.48); c.fill(); }
    c.fillStyle = '#ffb300'; FX.disc(c, x, y, r * 0.34); c.fill();
  }
  function clover(c, x, y) {
    c.fillStyle = '#4e9a3a';
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3; FX.disc(c, x + Math.cos(a) * 4, y + Math.sin(a) * 4, 4); c.fill(); }
  }
  function hedge(c, px, py, n) {
    c.fillStyle = '#2f6b2a'; c.fillRect(px, py, T, T);
    for (let i = 0; i < 6; i++) {
      const bx = px + 6 + rnd(n + i) * (T - 12), by = py + 6 + rnd(n + i + 20) * (T - 12), r = 9 + rnd(n + i + 40) * 6;
      FX.disc(c, bx, by, r); c.fillStyle = FX.fade(c, bx - r, by - r, bx + r, by + r, ['#5fae45', '#2f7d2c', '#1f5520']); c.fill();
      c.fillStyle = 'rgba(220,255,180,.22)'; FX.disc(c, bx - r * 0.35, by - r * 0.4, r * 0.4); c.fill();
    }
    if (rnd(n + 77) < 0.25) { c.fillStyle = '#e53950'; FX.disc(c, px + 10 + rnd(n) * 20, py + 12 + rnd(n + 1) * 16, 2.6); c.fill(); }
  }
  function bed(c, g, x, y, px, py, n) {
    c.fillStyle = '#6d4425'; c.fillRect(px, py, T, T);
    c.fillStyle = 'rgba(0,0,0,.18)';
    for (let i = 0; i < 6; i++) { FX.disc(c, px + rnd(n + i) * T, py + rnd(n + i + 9) * T, 2); c.fill(); }
    // wooden edging only on sides that face the lawn
    c.fillStyle = '#b98352'; const e = 5;
    if (!isWall(g, x, y - 1)) c.fillRect(px, py, T, e);
    if (!isWall(g, x, y + 1)) c.fillRect(px, py + T - e, T, e);
    if (!isWall(g, x - 1, y)) c.fillRect(px, py, e, T);
    if (!isWall(g, x + 1, y)) c.fillRect(px + T - e, py, e, T);
    const colors = ['#ff5252', '#ffd740', '#e040fb', '#ff8a65', '#ffffff'];
    for (let i = 0; i < 4; i++) {
      const fx = px + 10 + (i % 2) * 20 + rnd(n + i) * 4, fy = py + 10 + Math.floor(i / 2) * 20 + rnd(n + i + 5) * 4;
      c.fillStyle = '#2e7d32'; FX.disc(c, fx + 2, fy + 4, 6); c.fill();
      flower(c, fx, fy, 6.5, colors[(n + i) % colors.length]);
    }
  }
  function garden(ctx, g, lv) {
    const v = FX.view;
    const c = FX.layer('garden' + lv, v.w, v.h, cc => { cc.translate(-v.x, -v.y); paintGarden(cc, g, v, lv); });
    ctx.drawImage(c, v.x, v.y, v.w, v.h);
  }

  // ---------- creatures ----------
  function leafShape(ctx, x, y, s, a, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-2, -11, 13, 0); ctx.quadraticCurveTo(-2, 11, -12, 0); ctx.closePath();
    FX.ink(ctx, FX.fade(ctx, 0, -10, 0, 10, ['#b9f26b', '#59b33a', '#2e8b2a']), 2, '#1d4d14');
    ctx.strokeStyle = 'rgba(30,80,20,.75)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(11, 0); ctx.stroke();
    for (const k of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + 4, -5); ctx.moveTo(k, 0); ctx.lineTo(k + 4, 5); ctx.stroke(); }
    ctx.restore();
  }
  function drawLeaf(ctx, lf, i, t) {
    const x = MX + lf.x, y = MY + lf.y, bob = Math.sin(t * 2 + i) * 2;
    FX.glow(ctx, x, y, 30, 'rgba(210,255,120,.8)', 0.35 + Math.sin(t * 3 + i) * 0.1);
    FX.shadow(ctx, x + 4, y + 8, 11, 4, 0.25);
    leafShape(ctx, x, y + bob, 1.15, -0.5 + Math.sin(t * 1.5 + i) * 0.15, t);
  }
  function caterpillar(ctx, g, t, blink) {
    const segs = g.segs, d = g.dir;
    if (blink) ctx.globalAlpha = 0.45;
    for (let i = segs.length - 1; i >= 1; i--) {
      const sg = segs[i], x = MX + sg.x, y = MY + sg.y, r = 11 - Math.max(0, i - segs.length + 3) * 0.8;
      FX.shadow(ctx, x + 3, y + 6, r, r * 0.55, 0.3);
      const wig = Math.sin(t * 12 - i * 1.3) * 2;
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 5, y + r - 2); ctx.lineTo(x - 6, y + r + 3 + wig); ctx.moveTo(x + 5, y + r - 2); ctx.lineTo(x + 6, y + r + 3 - wig); ctx.stroke();
      FX.disc(ctx, x, y, r); FX.ink(ctx, FX.fade(ctx, x - r, y - r, x + r, y + r, ['#d4f56a', '#7cc72f', '#3f8f23']), 2.2, INK);
      ctx.fillStyle = '#ffe14d'; FX.disc(ctx, x - r * 0.25, y - r * 0.2, r * 0.26); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; FX.disc(ctx, x - r * 0.4, y - r * 0.45, r * 0.25); ctx.fill();
    }
    const h = segs[0], x = MX + h.x, y = MY + h.y, a = Math.atan2(d.y, d.x);
    FX.shadow(ctx, x + 3, y + 7, 13, 7, 0.3);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(4, s * 6); ctx.quadraticCurveTo(14, s * 12, 18 + Math.sin(t * 6) * 1.5, s * 15); ctx.stroke();
      ctx.fillStyle = '#ff7043'; FX.disc(ctx, 18 + Math.sin(t * 6) * 1.5, s * 15, 3); ctx.fill(); ctx.stroke();
    }
    FX.disc(ctx, 0, 0, 13.5); FX.ink(ctx, FX.fade(ctx, -12, -12, 12, 12, ['#ffcf73', '#ff9f43', '#e5702a']), 2.4, INK);
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fff'; FX.disc(ctx, 5, s * 5.5, 4.6); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = INK; FX.disc(ctx, 6.5, s * 5.5, 2.3); ctx.fill();
      ctx.fillStyle = 'rgba(255,120,120,.6)'; FX.disc(ctx, 1, s * 9.5, 2.6); ctx.fill();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(8, 0, 4, -0.9, 0.9); ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  function bug(ctx, h, t, i) {
    const x = MX + h.x, y = MY + h.y, a = h.dir, k = h.r / 10;
    const walk = Math.sin(t * 16 + i) * 0.35;
    if (h.type === 'bird') {
      const flap = Math.sin(t * 14 + i);
      FX.shadow(ctx, x + 10, y + 16, 12 * k, 6 * k, 0.25);
      ctx.save(); ctx.translate(x, y - 6); ctx.rotate(a); ctx.scale(k, k);
      ctx.fillStyle = '#1565c0';
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(-2, s * 3); ctx.quadraticCurveTo(-4, s * (14 + flap * 6), -14, s * (18 + flap * 7)); ctx.quadraticCurveTo(-8, s * 6, -6, s * 2); ctx.closePath();
        FX.ink(ctx, s < 0 ? '#1e88e5' : '#1976d2', 1.6, INK);
      }
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 7, 0, 0, TAU); FX.ink(ctx, FX.fade(ctx, -10, 0, 10, 0, ['#0d47a1', '#42a5f5']), 1.8, INK);
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-18, -5); ctx.lineTo(-18, 5); ctx.closePath(); FX.ink(ctx, '#0d47a1', 1.6, INK);
      FX.disc(ctx, 9, 0, 6); FX.ink(ctx, '#64b5f6', 1.6, INK);
      ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(19, 0); ctx.lineTo(14, 2); ctx.closePath(); FX.ink(ctx, '#ffb300', 1.2, INK);
      ctx.fillStyle = INK; FX.disc(ctx, 11, -2.5, 1.4); ctx.fill(); FX.disc(ctx, 11, 2.5, 1.4); ctx.fill();
      ctx.restore();
      return;
    }
    FX.shadow(ctx, x + 3, y + 5, h.r * 1.1, h.r * 0.6, 0.3);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(k, k);
    if (h.type === 'ladybug') {
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      for (let j = -1; j <= 1; j++) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(j * 4, s * 5); ctx.lineTo(j * 4 + (j + walk * s) * 3, s * 11); ctx.stroke(); }
      FX.disc(ctx, 8, 0, 5); FX.ink(ctx, '#222', 1.5, INK);
      ctx.fillStyle = '#fff'; FX.disc(ctx, 10, -2.5, 1.3); ctx.fill(); FX.disc(ctx, 10, 2.5, 1.3); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-1, 0, 10, 9, 0, 0, TAU); FX.ink(ctx, FX.fade(ctx, -10, -9, 6, 9, ['#ff6f61', '#e53935', '#a31515']), 2, INK);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.fillStyle = INK; for (const [sx, sy] of [[-5, -4.5], [1, -5], [-5, 4.5], [1, 5], [-8, 0.1]]) { FX.disc(ctx, sx, sy, 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.45)'; FX.disc(ctx, -3, -5, 2.6); ctx.fill();
    } else if (h.type === 'spider') {
      ctx.strokeStyle = '#2b1a12'; ctx.lineWidth = 1.8;
      for (let j = 0; j < 4; j++) for (const s of [-1, 1]) {
        const ph = Math.sin(t * 14 + j * 1.7 + i + (s > 0 ? Math.PI : 0)) * 0.3, ang = (-0.9 + j * 0.6 + ph) * s;
        ctx.beginPath(); ctx.moveTo(2, s * 3); ctx.quadraticCurveTo(4 + Math.cos(ang) * 6, s * 10, 2 + Math.cos(ang) * 12 - j * 2, s * (12 + Math.abs(Math.sin(ang)) * 2)); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(-6, 0, 8, 7, 0, 0, TAU); FX.ink(ctx, FX.fade(ctx, -14, 0, 2, 0, ['#4e342e', '#6d4c41']), 1.8, INK);
      ctx.fillStyle = '#ffcc80'; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-5, -3); ctx.lineTo(-1, 0); ctx.lineTo(-5, 3); ctx.fill();
      FX.disc(ctx, 4, 0, 5); FX.ink(ctx, '#5d4037', 1.6, INK);
      ctx.fillStyle = '#ff5252'; for (const s of [-1, 1]) { FX.disc(ctx, 7, s * 1.8, 1.3); ctx.fill(); }
    } else {
      const hop = Math.abs(Math.sin(t * 5 + i));
      ctx.scale(1 + hop * 0.1, 1 - hop * 0.08);
      ctx.fillStyle = '#2e7d32';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-8, s * 9, 7, 4, s * 0.5, 0, TAU); FX.ink(ctx, '#388e3c', 1.6, INK); }
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 10, 0, 0, TAU); FX.ink(ctx, FX.fade(ctx, -12, -10, 12, 10, ['#9ccc65', '#43a047', '#2e7d32']), 2, INK);
      ctx.fillStyle = 'rgba(30,80,30,.5)'; for (const [sx, sy] of [[-4, -3], [-6, 4], [0, 5]]) { FX.disc(ctx, sx, sy, 1.8); ctx.fill(); }
      for (const s of [-1, 1]) { FX.disc(ctx, 7, s * 6, 4); FX.ink(ctx, '#fffde7', 1.5, INK); ctx.fillStyle = INK; FX.disc(ctx, 8, s * 6, 2); ctx.fill(); }
    }
    ctx.restore();
  }

  // ---------- events and HUD ----------
  function watch(s, g) {
    if (look.phase !== s.phase) { if (s.phase === 'play' && look.phase === 'title') FX.clear(); look.phase = s.phase; }
    if (s.level !== look.level) { look.level = s.level; look.got = g.gotLeaves; look.lives = s.lives; look.banner = 2.2; }
    if (g.gotLeaves > look.got) {
      const h = g.segs[0];
      FX.burst(14, 160, { x: MX + h.x, y: MY + h.y, life: 0.6, size: 3, color: '#d6ff7a', kind: 'spark' });
      FX.burst(6, 90, { x: MX + h.x, y: MY + h.y, life: 0.9, size: 4, color: '#66bb6a', kind: 'chunk', drag: 2 });
      FX.emit({ x: MX + h.x, y: MY + h.y - 18, vy: -50, life: 0.9, size: 22, color: '#ffffff', kind: 'text', str: `+${DATA.leafScore}` });
    }
    if (s.lives < look.lives) {
      const h = g.segs[0];
      FX.emit({ x: MX + h.x, y: MY + h.y, life: 0.5, size: 10, grow: 160, color: '#ff5252', kind: 'ring', width: 6 });
      look.hurt = 0.4;
    }
    look.got = g.gotLeaves; look.lives = s.lives;
    look.banner = Math.max(0, (look.banner || 0) - FX.view.dt);
    look.hurt = Math.max(0, (look.hurt || 0) - FX.view.dt);
  }
  function heart(ctx, x, y, r, on) {
    ctx.beginPath(); ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.1, x, y - r * 0.4);
    ctx.bezierCurveTo(x + r * 0.7, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
    FX.ink(ctx, on ? '#ff5a6e' : 'rgba(255,255,255,.15)', 2, INK);
  }
  function hud(ctx, s, g, st) {
    const v = FX.view, top = Math.max(v.y + 12, 14), lv = DATA.levels[s.level];
    FX.box(ctx, MX - 14, top, st.w - (MX - 14) * 2, 74, 18); FX.ink(ctx, 'rgba(26,48,18,.88)', 2, 'rgba(255,255,255,.18)');
    FX.text(ctx, lv.name, MX + 8, top + 28, { size: 26, align: 'left', color: '#f1ffd6', fit: 360 });
    FX.text(ctx, `Garden ${s.level + 1} of ${DATA.levels.length}`, MX + 8, top + 56, { size: 17, align: 'left', color: '#a5d68a', weight: 600 });
    const n = g.leafTotal, cx = st.w / 2 - 20, step = Math.min(34, 360 / n);
    for (let i = 0; i < n; i++) {
      const got = i < g.gotLeaves, x = cx - (n - 1) * step / 2 + i * step;
      ctx.globalAlpha = got ? 1 : 0.3; leafShape(ctx, x, top + 37, got ? 0.95 : 0.8, -0.5, 0); ctx.globalAlpha = 1;
    }
    const rx = st.w - MX + 4;
    FX.text(ctx, `${s.score}`, rx, top + 30, { size: 30, align: 'right', weight: 900, color: '#ffe082', line: INK, width: 5 });
    for (let i = 0; i < 3; i++) heart(ctx, rx - 12 - i * 30, top + 57, 10, i < s.lives);
  }
  function toast(ctx, g, st) {
    if (g.msgT > 0) {
      const a = Math.min(1, g.msgT * 3);
      ctx.globalAlpha = a;
      FX.box(ctx, st.w / 2 - 170, st.h - 50, 340, 40, 20); FX.ink(ctx, '#c62828', 2, '#ffcdd2');
      FX.text(ctx, g.msg, st.w / 2, st.h - 30, { size: 22, weight: 900, color: '#ffffff' });
      ctx.globalAlpha = 1;
    }
    if (look.banner > 0) {
      const a = Math.min(1, look.banner * 2), lv = DATA.levels[look.level];
      ctx.globalAlpha = a;
      FX.box(ctx, st.w / 2 - 260, MY + g.H * T / 2 - 50, 520, 100, 24); FX.ink(ctx, 'rgba(26,48,18,.9)', 3, '#c5e1a5');
      FX.text(ctx, `Garden ${look.level + 1}`, st.w / 2, MY + g.H * T / 2 - 18, { size: 22, color: '#a5d68a' });
      FX.text(ctx, lv.name, st.w / 2, MY + g.H * T / 2 + 16, { size: 38, weight: 900, color: '#ffffff', fit: 480 });
      ctx.globalAlpha = 1;
    }
  }
  function keycap(ctx, x, y, label) {
    ctx.font = `700 20px ${FONT}`;
    const w = Math.max(38, ctx.measureText(label).width + 20);
    FX.box(ctx, x, y - 19, w, 38, 8); FX.ink(ctx, '#f6ffe8', 2, '#22361a');
    FX.text(ctx, label, x + w / 2, y, { size: 20, color: '#22361a' });
    return w;
  }

  // ---------- butterflies for title and end screens ----------
  function butterfly(ctx, x, y, s, t, hue) {
    const f = Math.abs(Math.sin(t * 10));
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(side * (0.25 + f * 0.75), 1);
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.bezierCurveTo(14, -24, 34, -18, 26, 0); ctx.bezierCurveTo(32, 10, 16, 22, 0, 6); ctx.closePath();
      FX.ink(ctx, FX.fade(ctx, 0, -20, 30, 20, [`hsl(${hue},95%,70%)`, `hsl(${hue + 30},90%,55%)`]), 2, INK);
      ctx.fillStyle = 'rgba(255,255,255,.65)'; FX.disc(ctx, 18, -8, 4); ctx.fill();
      ctx.restore();
    }
    ctx.beginPath(); ctx.ellipse(0, 2, 3, 11, 0, 0, TAU); FX.ink(ctx, '#3e2723', 1.5, INK);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-1, -8); ctx.quadraticCurveTo(-6, -16, -8, -18); ctx.moveTo(1, -8); ctx.quadraticCurveTo(6, -16, 8, -18); ctx.stroke();
    ctx.restore();
  }
  function meadow(ctx, v) {
    const c = FX.layer('meadow', v.w, v.h, g => {
      g.translate(-v.x, -v.y);
      g.fillStyle = FX.fade(g, 0, v.y, 0, v.y + v.h, ['#a8e3ff', '#d9f5ff', '#bfe89a', '#5fa83f', '#2f6b26']); g.fillRect(v.x, v.y, v.w, v.h);
      g.fillStyle = 'rgba(255,255,240,.8)';
      for (let i = 0; i < 5; i++) { const cx = v.x + rnd(i + 3) * v.w, cy = v.y + 60 + rnd(i + 8) * 140; for (let k = 0; k < 4; k++) { FX.disc(g, cx + k * 28, cy - (k % 2) * 12, 26); g.fill(); } }
      for (let row = 0; row < 3; row++) {
        g.fillStyle = ['#7cc356', '#5ea842', '#3f8a2f'][row];
        g.beginPath(); g.moveTo(v.x, v.y + v.h);
        for (let x = v.x; x <= v.x + v.w + 40; x += 40) g.lineTo(x, TH * (0.58 + row * 0.12) + Math.sin(x * 0.006 + row * 2) * 26);
        g.lineTo(v.x + v.w, v.y + v.h); g.fill();
      }
      for (let i = 0; i < 70; i++) flower(g, v.x + rnd(i + 30) * v.w, TH * 0.72 + rnd(i + 60) * (v.y + v.h - TH * 0.72), 6 + rnd(i + 90) * 6, ['#ffeb3b', '#f8bbd0', '#ffffff', '#ce93d8', '#ff8a65'][i % 5]);
    });
    ctx.drawImage(c, v.x, v.y, v.w, v.h);
  }
  function drawTitle(ctx, s) {
    const v = FX.begin(ctx, TW, TH), t = v.t;
    meadow(ctx, v);
    for (let i = 0; i < 5; i++) {
      const x = TW * (0.1 + i * 0.2) + Math.sin(t * 0.7 + i * 2) * 60, y = 150 + i % 2 * 260 + Math.cos(t * 0.9 + i) * 40;
      butterfly(ctx, x, y, 0.9, v.calm ? 0.05 : t + i, i * 60);
    }
    // a big caterpillar crossing a leaf
    leafShape(ctx, 230, 600, 7, -0.35, t);
    const demo = { segs: [], dir: { x: 1, y: -0.2 } };
    for (let i = 0; i < 6; i++) demo.segs.push({ x: 300 - MX - i * 22, y: 560 - MY + Math.sin(t * 3 - i * 0.8) * 6 + i * 4 });
    ctx.save(); ctx.translate(-40, 0); ctx.scale(1, 1); caterpillar(ctx, demo, t, false); ctx.restore();
    const cx = TW / 2 + 90;
    FX.text(ctx, 'LEAF TO WINGS', cx + 5, 146, { size: 100, weight: 900, color: 'rgba(20,60,10,.35)' });
    FX.text(ctx, 'LEAF TO WINGS', cx, 140, { size: 100, weight: 900, color: FX.fade(ctx, 0, 90, 0, 190, ['#f4ffb0', '#8ee04a', '#3f9a2a']), line: INK, width: 12 });
    FX.text(ctx, 'Eat, grow, take wing', cx, 214, { size: 32, weight: 800, color: '#ffffff', line: '#2f5d1e', width: 6 });
    const py = 262;
    FX.box(ctx, cx - 330, py, 660, 386, 26); FX.ink(ctx, 'rgba(26,48,18,.86)', 3, '#c5e1a5');
    FX.text(ctx, 'Guide the caterpillar through 3 gardens.', cx, py + 40, { size: 24, color: '#ffffff' });
    FX.text(ctx, 'Eat every leaf to clear a garden.', cx, py + 72, { size: 24, color: '#ffffff' });
    FX.text(ctx, 'Watch out for:', cx, py + 114, { size: 20, color: '#a5d68a' });
    const kinds = ['ladybug', 'spider', 'bird', 'frog'];
    kinds.forEach((k, i) => {
      const x = cx - 225 + i * 150, y = py + 160, d = DATA.hazards[k];
      bug(ctx, { type: k, x: x - MX, y: y - MY, dir: -Math.PI / 2, r: d.r * 1.5 }, t, i);
      FX.text(ctx, d.name, x, y + 42, { size: 19, color: '#f1ffd6' });
    });
    let x = cx - 250;
    for (const k of ['W', 'A', 'S', 'D']) x += keycap(ctx, x, py + 270, k) + 5;
    FX.text(ctx, 'or arrow keys to steer', x + 8, py + 271, { size: 21, align: 'left', color: '#f1ffd6' });
    const pulse = v.calm ? 1 : 0.75 + Math.sin(t * 4) * 0.25;
    ctx.globalAlpha = pulse;
    FX.text(ctx, 'Press Enter to start', cx, py + 336, { size: 40, weight: 900, color: '#fff59d', line: INK, width: 7 });
    ctx.globalAlpha = 1;
    FX.particles(ctx);
  }
  function drawEnd(ctx, s) {
    const v = FX.view, cx = v.x + v.w / 2, cy = v.y + v.h / 2, win = s.phase === 'win', t = v.t;
    ctx.fillStyle = win ? 'rgba(20,40,10,.55)' : 'rgba(10,8,12,.7)'; ctx.fillRect(v.x, v.y, v.w, v.h);
    FX.box(ctx, cx - 340, cy - 170, 680, 340, 28); FX.ink(ctx, 'rgba(26,48,18,.95)', 3, win ? '#fff59d' : '#ef9a9a');
    if (win) for (let i = 0; i < 3; i++) butterfly(ctx, cx - 200 + i * 200, cy - 220 + Math.sin(t * 2 + i) * 14, 1.3, v.calm ? 0.05 : t + i, 40 + i * 90);
    FX.text(ctx, win ? 'FLUTTERBY!' : 'THE CATERPILLAR FALLS', cx, cy - 92, { size: win ? 76 : 52, weight: 900, color: win ? '#fff59d' : '#ff8a80', line: INK, width: 9, fit: 620 });
    FX.text(ctx, `Score ${s.score}`, cx, cy - 10, { size: 40, weight: 900, color: '#ffffff' });
    FX.text(ctx, `Reached garden ${s.level + 1} of ${DATA.levels.length}`, cx, cy + 36, { size: 24, color: '#c5e1a5' });
    FX.text(ctx, win ? 'The garden is safe… for now.' : 'The garden grows on without you.', cx, cy + 72, { size: 22, color: '#e6f5d6' });
    FX.text(ctx, 'Press Enter for the title screen', cx, cy + 128, { size: 26, weight: 800, color: '#fff59d' });
  }

  function draw(ctx, s) {
    if (s.phase === 'title' || !s.s) { look.phase = s.phase; drawTitle(ctx, s); FX.vignette(ctx, 0.25, '#1d3a10'); return; }
    const g = s.s, st = stageOf(g);
    const v = FX.begin(ctx, st.w, st.h), t = v.t;
    watch(s, g);
    ctx.save();
    if (look.hurt > 0 && !v.calm) ctx.translate((Math.random() - 0.5) * 10 * look.hurt, (Math.random() - 0.5) * 10 * look.hurt);
    garden(ctx, g, s.level);
    // drifting sun dapples
    if (!v.calm) for (let i = 0; i < 6; i++) {
      FX.glow(ctx, MX + ((rnd(i) * g.W * T + t * 12 * (i % 2 ? 1 : -1)) % (g.W * T) + g.W * T) % (g.W * T), MY + rnd(i + 4) * g.H * T, 90, 'rgba(255,250,200,.7)', 0.12);
    }
    g.leaves.forEach((lf, i) => { if (!lf.got) drawLeaf(ctx, lf, i, t); });
    g.hz.forEach((h, i) => { if (h.type !== 'bird') bug(ctx, h, t, i); });
    caterpillar(ctx, g, t, g.inv > 0 && Math.floor(t * 10) % 2 === 0);
    g.hz.forEach((h, i) => { if (h.type === 'bird') bug(ctx, h, t, i); });
    for (const pt of g.parts) {
      ctx.globalAlpha = Math.min(1, pt.t * 2.5); ctx.fillStyle = pt.color;
      FX.disc(ctx, MX + pt.x, MY + pt.y, pt.r); ctx.fill();
    }
    ctx.globalAlpha = 1;
    FX.particles(ctx);
    ctx.restore();
    FX.vignette(ctx, 0.35, '#0f2408');
    hud(ctx, s, g, st);
    toast(ctx, g, st);
    if (s.phase === 'win' || s.phase === 'over') drawEnd(ctx, s);
  }
  return { draw, VW, VH };
})();

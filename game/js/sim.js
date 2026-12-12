'use strict';
// Snake-style chain movement: head steers, body segments trail at fixed gap.
// Collect every leaf to finish a level; hazards cost a life on head contact.
const SIM = (() => {
  const T = DATA.tile;
  function create() { return { phase: 'title', level: 0, score: 0, lives: 3, time: 0, s: null }; }
  function parse(s) {
    const lv = DATA.levels[s.level];
    const rows = lv.map.map(r => r.split(''));
    const W = rows[0].length, H = rows.length;
    let head = null; const leaves = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (rows[y][x] === 'P') head = { x: (x + 0.5) * T, y: (y + 0.5) * T };
      if (rows[y][x] === 'L') leaves.push({ x: (x + 0.5) * T, y: (y + 0.5) * T, got: false });
      if (rows[y][x] !== '#') rows[y][x] = '.';
    }
    const segGap = 14;
    const segs = [{ x: head.x, y: head.y }];
    for (let i = 1; i < DATA.caterpillar.startLen; i++) segs.push({ x: head.x - i * segGap, y: head.y });
    const hz = [];
    for (const [type, n] of lv.hazards) {
      const d = DATA.hazards[type];
      for (let i = 0; i < n; i++) {
        for (let t = 0; t < 60; t++) {
          const tx = 1 + (Math.random() * (W - 2)) | 0, ty = 1 + (Math.random() * (H - 2)) | 0;
          if (rows[ty][tx] !== '.') continue;
          const x = (tx + 0.5) * T, y = (ty + 0.5) * T;
          if (Math.hypot(x - head.x, y - head.y) < 160) continue;
          hz.push({ type, x, y, r: d.r, speed: d.speed * (0.8 + Math.random() * 0.4),
            dir: Math.random() * Math.PI * 2, turn: 0, color: d.color, score: d.score, name: d.name, hitT: 0 });
          break;
        }
      }
    }
    s.s = { W, H, grid: rows, head, segs, segGap, dir: { x: 1, y: 0 }, wantDir: { x: 1, y: 0 },
      leaves, leafTotal: lv.leafTotal || leaves.length, gotLeaves: 0, scoreLeaf: 0,
      inv: 1.5, hz, parts: [], dead: false, won: false, msg: '', msgT: 0 };
  }
  function start(s) { s.level = 0; s.score = 0; s.lives = 3; parse(s); s.phase = 'play'; }
  function tileAt(s, x, y) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (tx < 0 || ty < 0 || tx >= s.s.W || ty >= s.s.H) return '#';
    return s.s.grid[ty][tx];
  }
  function burst(s, x, y, color, n) {
    for (let i = 0; i < n; i++) s.s.parts.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160, t: 0.5, color, r: 2 + Math.random() * 3 });
  }
  function setDir(s, dx, dy) {
    // no 180° turns
    const d = s.s.dir;
    if (dx === -d.x && dy === -d.y && (d.x !== 0 || d.y !== 0)) return;
    s.s.wantDir = { x: dx, y: dy };
  }
  function grow(s) {
    const g = s.s.segs;
    if (g.length < DATA.caterpillar.maxLen) {
      const last = g[g.length - 1];
      g.push({ x: last.x, y: last.y });
    }
  }
  function loseLife(s) {
    s.lives--;
    s.s.inv = 2.0;
    burst(s, s.s.head.x, s.s.head.y, '#ef5350', 14);
    if (s.lives <= 0) { s.phase = 'over'; s.s.dead = true; }
    else s.s.msg = 'OUCH! -1 life', s.s.msgT = 1.5;
  }
  function step(s, inp, dt) {
    s.time += dt;
    if (s.phase === 'title') return;
    const g = s.s;
    if (g.msgT > 0) g.msgT -= dt;
    for (const pt of g.parts) { pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
    g.parts = g.parts.filter(p => p.t > 0);
    if (s.phase === 'over' || s.phase === 'win') { s.s.won = s.phase === 'win'; return; }
    if (s.phase === 'levelclear') {
      s.s.scoreLeaf += DATA.leafScore; s.score += DATA.leafScore;
      if (s.level + 1 >= DATA.levels.length) { s.phase = 'win'; return; }
      s.level++; parse(s); s.phase = 'play'; return;
    }
    if (s.phase !== 'play' || g.dead) return;
    if (g.inv > 0) g.inv -= dt;
    // steering: 4-dir input, smooth turn
    let dx = 0, dy = 0;
    if (inp.u) dy = -1; else if (inp.d) dy = 1;
    if (inp.l) dx = -1; else if (inp.r) dx = 1;
    if (dx || dy) setDir(s, dx, dy);
    // ease current dir toward wantDir
    const target = g.wantDir;
    const cur = g.dir;
    const turnSp = 10 * dt;
    cur.x += Math.sign(target.x - cur.x) * Math.min(Math.abs(target.x - cur.x), turnSp);
    cur.y += Math.sign(target.y - cur.y) * Math.min(Math.abs(target.y - cur.y), turnSp);
    const cl = Math.hypot(cur.x, cur.y) || 1; cur.x /= cl; cur.y /= cl;
    // move head, wall-slide: try full move, else axis-separated
    const sp = DATA.caterpillar.speed * dt;
    const nx = g.head.x + cur.x * sp, ny = g.head.y + cur.y * sp;
    const r = 9;
    const free = (x, y) => tileAt(s, x - r, y) !== '#' && tileAt(s, x + r, y) !== '#' && tileAt(s, x, y - r) !== '#' && tileAt(s, x, y + r) !== '#' && tileAt(s, x - r * 0.7, y - r * 0.7) !== '#' && tileAt(s, x + r * 0.7, y + r * 0.7) !== '#' && tileAt(s, x - r * 0.7, y + r * 0.7) !== '#' && tileAt(s, x + r * 0.7, y - r * 0.7) !== '#';
    if (free(nx, ny)) { g.head.x = nx; g.head.y = ny; }
    else if (free(nx, g.head.y)) { g.head.x = nx; cur.y = 0; const l = Math.hypot(cur.x) || 1; cur.x /= l; }
    else if (free(g.head.x, ny)) { g.head.y = ny; cur.x = 0; const l = Math.hypot(cur.y) || 1; cur.y /= l; }
    // body follow: each segment moves toward the one ahead keeping gap
    for (let i = 1; i < g.segs.length; i++) {
      const a = g.segs[i - 1], b = g.segs[i];
      const dxs = a.x - b.x, dys = a.y - b.y, d = Math.hypot(dxs, dys);
      if (d > g.segGap) { const mv = Math.min(d - g.segGap, sp * 1.6); b.x += dxs / d * mv; b.y += dys / d * mv; }
    }
    // leaves
    for (const lf of g.leaves) {
      if (lf.got) continue;
      if (Math.hypot(lf.x - g.head.x, lf.y - g.head.y) < 16) {
        lf.got = true; g.gotLeaves++; s.score += DATA.leafScore;
        burst(s, lf.x, lf.y, '#66bb6a', 8); grow(s);
        if (g.gotLeaves >= g.leafTotal) { s.phase = 'levelclear'; }
      }
    }
    // hazards wander + collide with head
    for (const h of g.hz) {
      h.turn -= dt;
      if (h.turn <= 0) { h.turn = 0.8 + Math.random() * 1.6; h.dir = Math.random() * Math.PI * 2; }
      const hx = Math.cos(h.dir) * h.speed * dt, hy = Math.sin(h.dir) * h.speed * dt;
      const nxh = h.x + hx, nyh = h.y + hy;
      if (tileAt(s, nxh, nyh) !== '#') { h.x = nxh; h.y = nyh; } else h.dir += Math.PI * (0.5 + Math.random() * 0.5);
      if (g.inv <= 0 && Math.hypot(h.x - g.head.x, h.y - g.head.y) < h.r + 8) {
        s.score += h.score; burst(s, h.x, h.y, h.color, 10);
        g.hz.splice(g.hz.indexOf(h), 1); loseLife(s);
        if (s.phase === 'over') return;
      }
    }
  }
  return { create, start, step, setDir };
})();
if (typeof module !== 'undefined') module.exports = SIM;

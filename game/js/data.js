'use strict';
// The archive contained only audit documentation; every gameplay fact is
const DATA = {
  tile: 40,
  caterpillar: { startLen: 3, maxLen: 8, speed: 110, growScore: 100 },
  // Levels are generated deterministically: bordered garden with scattered
  // wall blocks (flowers/beds). Open layout guarantees leaf reachability.
  hazards: {
    ladybug: { name: 'Ladybug', speed: 70, r: 10, color: '#e53935', score: 50 },
    spider:  { name: 'Spider',  speed: 55, r: 9,  color: '#5d4037', score: 80 },
    bird:    { name: 'Bird',    speed: 90, r: 11, color: '#1e88e5', score: 120 },
    frog:    { name: 'Frog',    speed: 45, r: 12, color: '#43a047', score: 100 },
  },
  leafScore: 100,
};
// buildLevel(w,h,blockSeed,leafCount) -> ASCII map rows
function buildLevel(w, h, seed, leafCount) {
  // deterministic pseudo-random from seed
  let s = seed >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const g = [];
  for (let y = 0; y < h; y++) { const r = []; for (let x = 0; x < w; x++) r.push('#'); g.push(r); }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) g[y][x] = '.';
  // scatter wall blocks (2x2 or 1x3), keep clear of spawn row/col and each other
  const blocks = Math.floor(w * h / 60);
  let placed = 0, guard = 0;
  while (placed < blocks && guard++ < 500) {
    const bw = rnd() < 0.5 ? 1 : 2, bh = rnd() < 0.5 ? 1 : 2;
    const bx = 1 + ((rnd() * (w - bw - 2)) | 0), by = 1 + ((rnd() * (h - bh - 2)) | 0);
    if (bx < 3 && by < 3) continue; // keep spawn corner open
    let ok = true;
    for (let y = by - 1; y <= by + bh && ok; y++) for (let x = bx - 1; x <= bx + bw && ok; x++)
      if (g[y] && g[y][x] !== '.') ok = false;
    if (!ok) continue;
    for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) g[y][x] = '#';
    placed++;
  }
  // place leaves on random floor cells away from spawn
  const cells = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++)
    if (g[y][x] === '.' && (x > 4 || y > 4)) cells.push([x, y]);
  for (let i = cells.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const leaves = cells.slice(0, leafCount);
  for (const [x, y] of leaves) g[y][x] = 'L';
  g[1][1] = 'P';
  return { w, h, map: g.map(r => r.join('')), leafTotal: leafCount };
}
DATA.levels = [
  { name: 'Grădina de Dimineață', ...buildLevel(22, 14, 7, 6), hazards: [['ladybug', 3], ['bird', 1]] },
  { name: 'Seră Plină de Frunze',   ...buildLevel(26, 16, 42, 8), hazards: [['ladybug', 5], ['spider', 2], ['bird', 1]] },
  { name: 'Grădina Secretă',        ...buildLevel(30, 18, 1337, 10), hazards: [['ladybug', 6], ['spider', 3], ['bird', 2], ['frog', 2]] },
];
if (typeof module !== 'undefined') module.exports = DATA;

'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');
global.DATA = require(path.join(ROOT, 'js/data.js'));
global.SIM = require(path.join(ROOT, 'js/sim.js'));
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log('FAIL', n); } };
const step = (s, inp, n) => { for (let i = 0; i < n; i++) SIM.step(s, inp, 0.016); };

const s = SIM.create();
ok(s.phase === 'title', 'title phase');
SIM.start(s);
ok(s.phase === 'play', 'play starts');
ok(s.s.segs.length === DATA.caterpillar.startLen, 'caterpillar length');
ok(s.s.leaves.length === DATA.levels[0].leafTotal, 'leaves placed');
ok(s.s.hz.length > 0, 'hazards spawned');

// movement: head moves right
const x0 = s.s.head.x;
step(s, { r: true }, 40);
ok(s.s.head.x > x0 + 10, 'head moves');

// no 180 turn: facing right, press left only -> should not reverse instantly
const d0 = { ...s.s.dir };
SIM.setDir(s, -1, 0);
ok(!(s.s.wantDir.x === -1 && s.s.wantDir.y === 0 && d0.x === 1 && d0.y === 0), 'no instant reverse');

// leaf collection: teleport head onto a leaf
const lf = s.s.leaves.find(l => !l.got);
s.s.head.x = lf.x; s.s.head.y = lf.y;
step(s, {}, 3);
ok(lf.got === true, 'leaf collected');
ok(s.score >= DATA.leafScore, 'leaf scores');
ok(s.s.segs.length > DATA.caterpillar.startLen || s.s.gotLeaves > 0, 'progress tracked');

// hazard collision costs a life
s.s.inv = 0;
const h = s.s.hz[0];
h.x = s.s.head.x; h.y = s.s.head.y;
const lives0 = s.lives;
step(s, {}, 3);
ok(s.lives === lives0 - 1 || s.phase === 'over', 'hazard hits lose life');

// clear level: eat all leaves
while (s.phase === 'play') {
  const l2 = s.s.leaves.find(l => !l.got);
  if (!l2) break;
  s.s.head.x = l2.x; s.s.head.y = l2.y;
  step(s, {}, 5);
  if (s.phase === 'over') break;
}
ok(['levelclear','over','win'].includes(s.phase), 'level resolves');
// advance through levelclear
if (s.phase === 'levelclear') { step(s, {}, 5); ok(s.level === 1 || s.phase === 'win', 'advances level'); }

// full campaign: cheat through all levels
const s2 = SIM.create(); SIM.start(s2);
for (let guard = 0; guard < 80 && s2.phase !== 'win' && s2.phase !== 'over'; guard++) {
  if (s2.phase === 'play') {
    const l3 = s2.s.leaves.find(l => !l.got);
    if (l3) { s2.s.head.x = l3.x; s2.s.head.y = l3.y; step(s2, {}, 3); }
    s2.s.hz.length = 0; // keep test deterministic
    step(s2, {}, 2);
  } else step(s2, {}, 3);
}
ok(s2.phase === 'win', 'campaign winnable → win');
ok(s2.score > 0, 'score accumulated');

// game over path
const s3 = SIM.create(); SIM.start(s3);
s3.lives = 1; s3.s.inv = 0;
const h3 = s3.s.hz[0]; h3.x = s3.s.head.x; h3.y = s3.s.head.y;
step(s3, {}, 5);
ok(s3.phase === 'over', '0 lives → game over');

// walls block movement
const s4 = SIM.create(); SIM.start(s4);
// find a wall tile adjacent to head and try to walk into it
const hx = Math.floor(s4.s.head.x / DATA.tile), hy = Math.floor(s4.s.head.y / DATA.tile);
let wallDir = null;
for (const [dx, dy, k] of [[1,0,'r'],[-1,0,'l'],[0,1,'d'],[0,-1,'u']]) {
  if (s4.s.grid[hy + dy] && s4.s.grid[hy + dy][hx + dx] === '#') { wallDir = k; break; }
}
if (wallDir) {
  step(s4, { [wallDir]: true }, 90);
  const tx = Math.floor(s4.s.head.x / DATA.tile), ty = Math.floor(s4.s.head.y / DATA.tile);
  ok(s4.s.grid[ty] && s4.s.grid[ty][tx] !== '#', 'head never inside wall');
} else ok(true, 'wall test skipped (open spawn)');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

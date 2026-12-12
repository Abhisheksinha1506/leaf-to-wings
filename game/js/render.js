'use strict';
const RENDER = (() => {
  const VW = 960, VH = 640;
  function draw(ctx, s) {
    ctx.fillStyle = '#1b3a1b'; ctx.fillRect(0, 0, VW, VH);
    if (s.phase === 'title') return drawTitle(ctx, s);
    if (['over','win','levelclear'].includes(s.phase) && s.phase !== 'levelclear') return drawEnd(ctx, s);
    const T = DATA.tile, g = s.s;
    const ox = (VW - g.W * T) / 2, oy = (VH - g.H * T) / 2 + 8;
    // garden floor
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
      if (g.grid[y][x] === '#') {
        ctx.fillStyle = '#4e342e'; ctx.fillRect(ox + x * T, oy + y * T, T, T);
        ctx.fillStyle = '#66bb6a'; ctx.beginPath(); ctx.arc(ox + x * T + T / 2, oy + y * T + T / 2, T * 0.32, 0, 7); ctx.fill();
        ctx.fillStyle = '#81c784'; ctx.beginPath(); ctx.arc(ox + x * T + T / 2 - 4, oy + y * T + T / 2 - 4, T * 0.16, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = ((x + y) % 2) ? '#558b2f' : '#5d9c3a'; ctx.fillRect(ox + x * T, oy + y * T, T, T);
      }
    }
    // leaves
    for (const lf of g.leaves) {
      if (lf.got) continue;
      const bob = Math.sin(s.time * 3 + lf.x) * 2;
      ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.ellipse(ox + lf.x, oy + lf.y + bob, 9, 6, 0.6, 0, 7); ctx.fill();
      ctx.strokeStyle = '#a5d6a7'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ox + lf.x - 6, oy + lf.y + bob + 3); ctx.lineTo(ox + lf.x + 6, oy + lf.y + bob - 3); ctx.stroke();
    }
    // hazards
    for (const h of g.hz) {
      const X = ox + h.x, Y = oy + h.y;
      ctx.fillStyle = h.color; ctx.beginPath(); ctx.arc(X, Y, h.r, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
      if (h.type === 'ladybug') { ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(X - 4, Y); ctx.lineTo(X + 4, Y); ctx.stroke(); }
      if (h.type === 'spider') { ctx.strokeStyle = h.color; ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + i * 8, Y - h.r - 4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + i * 8, Y + h.r + 4); ctx.stroke(); } }
      if (h.type === 'bird') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y - 4, 5, 0, 7); ctx.fill(); }
      if (h.type === 'frog') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X - 4, Y - 3, 2.5, 0, 7); ctx.arc(X + 4, Y - 3, 2.5, 0, 7); ctx.fill(); }
    }
    // caterpillar: draw tail→head
    const blink = g.inv > 0 && ((g.inv * 8) | 0) % 2 === 0;
    ctx.globalAlpha = blink ? 0.45 : 1;
    for (let i = g.segs.length - 1; i >= 0; i--) {
      const sg = g.segs[i], X = ox + sg.x, Y = oy + sg.y;
      const t = i / Math.max(1, g.segs.length - 1);
      ctx.fillStyle = i === 0 ? '#fb8c00' : `rgb(${200 - t * 80 | 0},${120 + t * 40 | 0},40)`;
      ctx.beginPath(); ctx.arc(X, Y, i === 0 ? 11 : 9 - t * 3, 0, 7); ctx.fill();
      ctx.strokeStyle = '#e65100'; ctx.lineWidth = 1; ctx.stroke();
      if (i === 0) {
        // eyes + antennae facing dir
        const a = Math.atan2(g.dir.y, g.dir.x);
        ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(X, Y - 6); ctx.quadraticCurveTo(X + Math.cos(a - 0.5) * 14, Y - 14, X + Math.cos(a - 0.5) * 18, Y - 18); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X, Y - 6); ctx.quadraticCurveTo(X + Math.cos(a + 0.5) * 14, Y - 14, X + Math.cos(a + 0.5) * 18, Y - 18); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X + Math.cos(a) * 6 - Math.sin(a) * 4, Y + Math.sin(a) * 6 + Math.cos(a) * 4, 3, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(X + Math.cos(a) * 6 + Math.sin(a) * 4, Y + Math.sin(a) * 6 - Math.cos(a) * 4, 3, 0, 7); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(X + Math.cos(a) * 7 - Math.sin(a) * 4, Y + Math.sin(a) * 7 + Math.cos(a) * 4, 1.5, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(X + Math.cos(a) * 7 + Math.sin(a) * 4, Y + Math.sin(a) * 7 - Math.cos(a) * 4, 1.5, 0, 7); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // particles
    for (const pt of g.parts) { ctx.globalAlpha = Math.min(1, pt.t * 2); ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(ox + pt.x, oy + pt.y, pt.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    // HUD
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, VW, 44);
    ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = '#a5d6a7'; ctx.fillText(DATA.levels[s.level].name, 12, 19);
    ctx.fillStyle = '#ffd54f'; ctx.textAlign = 'right';
    ctx.fillText(`SCORE ${s.score}  LEAVES ${g.gotLeaves}/${g.leafTotal}  LEN ${g.segs.length}`, VW - 12, 19); ctx.textAlign = 'left';
    // lives
    for (let i = 0; i < s.lives; i++) { ctx.fillStyle = '#fb8c00'; ctx.beginPath(); ctx.arc(14 + i * 18, 36, 6, 0, 7); ctx.fill(); }
    if (g.msgT > 0) { ctx.fillStyle = '#ef5350'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center'; ctx.fillText(g.msg, VW / 2, VH - 12); }
    // progress pips
    let px = VW - 14;
    for (let i = DATA.levels.length - 1; i >= 0; i--) {
      ctx.fillStyle = i < s.level ? '#66bb6a' : i === s.level ? '#fb8c00' : '#444';
      ctx.beginPath(); ctx.arc(px, 36, 5, 0, 7); ctx.fill(); px -= 16;
    }
  }
  function drawTitle(ctx, s) {
    ctx.fillStyle = '#1b3a1b'; ctx.fillRect(0, 0, VW, VH);
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${0.15 + (i % 4) * 0.1})`; ctx.fillRect((i * 97) % VW, (i * 61) % VH, 3, 3); }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fb8c00'; ctx.font = 'bold 44px monospace';
    ctx.fillText('LEAF TO WINGS', VW / 2, VH / 2 - 90);
    ctx.fillStyle = '#a5d6a7'; ctx.font = 'bold 18px monospace';
    ctx.fillText('— the little caterpillars —', VW / 2, VH / 2 - 60);
    ctx.fillStyle = '#ccc'; ctx.font = '14px monospace';
    ctx.fillText('Eat, grow, take wing', VW / 2, VH / 2 - 24);
    ctx.fillText('Guide the caterpillar through 3 gardens. Eat every leaf.', VW / 2, VH / 2 + 4);
    ctx.fillText('Avoid ladybugs, spiders, birds and frogs!', VW / 2, VH / 2 + 26);
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 18px monospace';
    ctx.fillText('WASD move · ENTER start', VW / 2, VH / 2 + 76);
  }
  function drawEnd(ctx, s) {
    ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center';
    ctx.fillStyle = s.phase === 'win' ? '#ffd54f' : '#ef5350';
    ctx.font = 'bold 38px monospace';
    ctx.fillText(s.phase === 'win' ? 'FLUTTERBY!' : 'THE CATERPILLAR FALLS', VW / 2, VH / 2 - 30);
    ctx.fillStyle = '#fff'; ctx.font = '18px monospace';
    ctx.fillText(`SCORE ${s.score} — reached level ${s.level + 1}/3`, VW / 2, VH / 2 + 10);
    ctx.fillStyle = '#a5d6a7'; ctx.font = '14px monospace';
    ctx.fillText(s.phase === 'win' ? 'The garden is safe… for now.' : 'The garden grows on without you.');
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 16px monospace';
    ctx.fillText('ENTER — title', VW / 2, VH / 2 + 56);
  }
  return { draw, VW, VH };
})();

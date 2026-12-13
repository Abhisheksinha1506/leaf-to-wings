'use strict';
// Leaf to Wings — canvas renderer.
// Garden snake-adventure: 3 themed gardens, hedge walls, leaf pickups,
// detailed hazards (ladybug/spider/bird/frog), segmented caterpillar,
// particles, styled HUD + screens.
const RENDER = (() => {
  const VW = 960, VH = 640;
  const FX = (typeof window !== 'undefined' ? window.FX : require('./fx.js'));
  let T = 0;

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) * (1 + f)));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) * (1 + f)));
    const b = Math.max(0, Math.min(255, (n & 255) * (1 + f)));
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }

  // garden palettes per level index
  const GARDENS = [
    { grassA: '#4c8a35', grassB: '#5a9a40', hedge: '#2e5d24', hedgeHi: '#4a8a3a', flower: '#ff8a80', sky: '#bfe3a8' },
    { grassA: '#3f7a4a', grassB: '#4a8a55', hedge: '#1e4028', hedgeHi: '#35704a', flower: '#ce93d8', sky: '#a8d8b0' },
    { grassA: '#2e6a3a', grassB: '#387a45', hedge: '#0f3018', hedgeHi: '#1e5a30', flower: '#ffd54f', sky: '#8ac89a' },
  ];

  function draw(ctx, s) {
    T += 1 / 60;
    ctx.fillStyle = '#101810'; ctx.fillRect(0, 0, VW, VH);
    if (s.phase === 'title') return drawTitle(ctx, s);
    if (['over', 'win'].includes(s.phase)) return drawEnd(ctx, s);
    const T_ = DATA.tile, g = s.s;
    const ox = (VW - g.W * T_) / 2, oy = (VH - g.H * T_) / 2 + 6;
    const gd = GARDENS[Math.min(s.level, 2)];

    ctx.save();
    // garden border frame
    ctx.fillStyle = '#3a2a18'; ctx.fillRect(ox - 8, oy - 8, g.W * T_ + 16, g.H * T_ + 16);
    ctx.strokeStyle = '#5a452a'; ctx.lineWidth = 3; ctx.strokeRect(ox - 8, oy - 8, g.W * T_ + 16, g.H * T_ + 16);

    // grass
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
      const px = ox + x * T_, py = oy + y * T_;
      if (g.grid[y][x] === '#') {
        // hedge tile: rounded bush
        ctx.fillStyle = gd.hedge;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(px + 1, py + 1, T_ - 2, T_ - 2, 8) : ctx.rect(px + 1, py + 1, T_ - 2, T_ - 2); ctx.fill();
        ctx.fillStyle = gd.hedgeHi;
        ctx.beginPath(); ctx.arc(px + T_ * 0.35, py + T_ * 0.4, T_ * 0.22, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(px + T_ * 0.65, py + T_ * 0.55, T_ * 0.18, 0, 7); ctx.fill();
        // flower on some hedge tiles
        if ((x * 31 + y * 17) % 23 === 0) {
          ctx.fillStyle = gd.flower;
          for (let i = 0; i < 5; i++) {
            const a = i * Math.PI * 2 / 5;
            ctx.beginPath(); ctx.arc(px + T_ / 2 + Math.cos(a) * 5, py + T_ / 2 + Math.sin(a) * 5, 2.4, 0, 7); ctx.fill();
          }
          ctx.fillStyle = '#fff8e1'; ctx.beginPath(); ctx.arc(px + T_ / 2, py + T_ / 2, 2.4, 0, 7); ctx.fill();
        }
      } else {
        ctx.fillStyle = ((x + y) % 2) ? gd.grassA : gd.grassB;
        ctx.fillRect(px, py, T_, T_);
        // grass blades
        if ((x * 13 + y * 7) % 5 === 0) {
          ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(px + 8, py + 30); ctx.lineTo(px + 6, py + 24); ctx.moveTo(px + 14, py + 32); ctx.lineTo(px + 15, py + 26); ctx.stroke();
        }
      }
    }
    // soft light from top
    const lg = ctx.createLinearGradient(0, oy, 0, oy + g.H * T_);
    lg.addColorStop(0, 'rgba(255,255,230,0.10)'); lg.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = lg; ctx.fillRect(ox, oy, g.W * T_, g.H * T_);

    // leaves
    for (const lf of g.leaves) {
      if (lf.got) continue;
      const bob = Math.sin(T * 3 + lf.x) * 2.5;
      const X = ox + lf.x, Y = oy + lf.y + bob;
      // glow
      FX.glow(ctx, X, Y, 14, '#a5d6a7', 0.3 + 0.15 * Math.sin(T * 4 + lf.x));
      ctx.save(); ctx.translate(X, Y); ctx.rotate(0.6 + Math.sin(T * 2 + lf.y) * 0.2);
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 6.5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#a5d6a7'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-7, 3); ctx.quadraticCurveTo(0, 0, 8, -3); ctx.stroke();
      ctx.restore();
    }

    // hazards
    for (const h of g.hz) {
      const X = ox + h.x, Y = oy + h.y;
      const wob = Math.sin(T * 5 + h.x) * 1.5;
      if (h.type === 'ladybug') {
        // red dome with spots + legs
        ctx.fillStyle = h.color;
        ctx.beginPath(); ctx.ellipse(X, Y, h.r, h.r * 0.85, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#b71c1c'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(X - h.r, Y); ctx.lineTo(X + h.r, Y); ctx.stroke();
        ctx.fillStyle = '#1a1a1a';
        for (const [sx, sy] of [[-0.4, -0.3], [0.3, -0.45], [-0.15, 0.35], [0.45, 0.2]]) {
          ctx.beginPath(); ctx.arc(X + sx * h.r * 2, Y + sy * h.r * 2, 1.8, 0, 7); ctx.fill();
        }
        // head
        ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(X + h.r * 0.9, Y - 2, 3.5, 0, 7); ctx.fill();
        ctx.strokeStyle = '#263238'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(X + h.r * 1.1, Y - 4); ctx.lineTo(X + h.r * 1.5, Y - 8 + wob); ctx.stroke();
      } else if (h.type === 'spider') {
        // body + 8 legs animated
        ctx.fillStyle = h.color;
        ctx.beginPath(); ctx.ellipse(X, Y + 3, h.r * 0.8, h.r * 0.6, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(X, Y - h.r * 0.5, h.r * 0.55, 0, 7); ctx.fill();
        ctx.fillStyle = '#ff5252';
        ctx.beginPath(); ctx.arc(X - 2.5, Y - h.r * 0.6, 1.8, 0, 7); ctx.arc(X + 2.5, Y - h.r * 0.6, 1.8, 0, 7); ctx.fill();
        ctx.strokeStyle = h.color; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          const side = i < 2 ? -1 : 1, k = i % 2;
          const swing = Math.sin(T * 8 + i * 1.7 + h.x) * 4;
          ctx.beginPath();
          ctx.moveTo(X + side * h.r * 0.5, Y - 2 + k * 6);
          ctx.lineTo(X + side * (h.r + 7), Y - 8 + k * 8 + swing);
          ctx.lineTo(X + side * (h.r + 11), Y - 14 + k * 10 + swing * 1.4);
          ctx.stroke();
        }
      } else if (h.type === 'bird') {
        // little bird hovering
        const flap = Math.sin(T * 10 + h.x) * 4;
        ctx.fillStyle = h.color;
        ctx.beginPath(); ctx.ellipse(X, Y, h.r * 0.9, h.r * 0.6, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(X + h.r * 0.6, Y - h.r * 0.3, h.r * 0.4, 0, 7); ctx.fill();
        // wings
        ctx.fillStyle = '#64b5f6';
        ctx.beginPath(); ctx.ellipse(X - 2, Y - h.r * 0.7 - flap * 0.4, h.r * 0.7, h.r * 0.25, -0.4, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(X - 2, Y - h.r * 0.7 + flap * 0.4, h.r * 0.7, h.r * 0.25, 0.4, 0, 7); ctx.fill();
        // beak + eye
        ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.moveTo(X + h.r, Y - h.r * 0.3); ctx.lineTo(X + h.r * 1.5, Y - h.r * 0.15); ctx.lineTo(X + h.r, Y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X + h.r * 0.75, Y - h.r * 0.45, 1.8, 0, 7); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(X + h.r * 0.8, Y - h.r * 0.45, 0.9, 0, 7); ctx.fill();
      } else if (h.type === 'frog') {
        // frog: green blob + eyes on top
        ctx.fillStyle = h.color;
        ctx.beginPath(); ctx.ellipse(X, Y + 3, h.r, h.r * 0.7, 0, 0, 7); ctx.fill();
        // eye bumps
        ctx.beginPath(); ctx.arc(X - h.r * 0.45, Y - h.r * 0.45, h.r * 0.32, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(X + h.r * 0.45, Y - h.r * 0.45, h.r * 0.32, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(X - h.r * 0.45, Y - h.r * 0.5, h.r * 0.18, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(X + h.r * 0.45, Y - h.r * 0.5, h.r * 0.18, 0, 7); ctx.fill();
        ctx.fillStyle = '#1a3a10';
        ctx.beginPath(); ctx.arc(X - h.r * 0.45, Y - h.r * 0.5, h.r * 0.09, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(X + h.r * 0.45, Y - h.r * 0.5, h.r * 0.09, 0, 7); ctx.fill();
        // smile
        ctx.strokeStyle = '#1a3a10'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(X, Y + 2, h.r * 0.4, 0.3, Math.PI - 0.3); ctx.stroke();
      }
    }

    // caterpillar: tail → head
    const blink = g.inv > 0 && ((g.inv * 8) | 0) % 2 === 0;
    ctx.globalAlpha = blink ? 0.45 : 1;
    for (let i = g.segs.length - 1; i >= 0; i--) {
      const sg = g.segs[i], X = ox + sg.x, Y = oy + sg.y;
      const t = i / Math.max(1, g.segs.length - 1);
      const rad = i === 0 ? 11.5 : 9.5 - t * 3;
      // segment with gradient orange→green
      const cr = 251 - t * 90 | 0, cg = 140 + t * 60 | 0;
      ctx.fillStyle = i === 0 ? '#fb8c00' : `rgb(${cr},${cg},${40 + t * 20 | 0})`;
      ctx.beginPath(); ctx.arc(X, Y, rad, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(120,50,0,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
      // segment stripe
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(X, Y, rad * 0.6, T * 2 + i, T * 2 + i + 2); ctx.stroke();
      if (i === 0) {
        // head: eyes + antennae + smile
        const a = Math.atan2(g.dir.y, g.dir.x);
        ctx.strokeStyle = '#33691e'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(X + Math.cos(a + s * 0.6) * 6, Y + Math.sin(a + s * 0.6) * 6 - 4);
          ctx.quadraticCurveTo(X + Math.cos(a + s * 0.9) * 14, Y + Math.sin(a + s * 0.9) * 14 - 10, X + Math.cos(a + s * 1.1) * 17, Y + Math.sin(a + s * 1.1) * 17 - 14);
          ctx.stroke();
          ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(X + Math.cos(a + s * 1.1) * 17, Y + Math.sin(a + s * 1.1) * 17 - 14, 2.5, 0, 7); ctx.fill();
        }
        // eyes
        const ex = Math.cos(a), ey = Math.sin(a);
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(X + ex * 6 - ey * 4, Y + ey * 6 + ex * 4 - 3, 3.4, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(X + ex * 6 + ey * 4, Y + ey * 6 - ex * 4 - 3, 3.4, 0, 7); ctx.fill();
        ctx.fillStyle = '#1a1a1a';
        ctx.beginPath(); ctx.arc(X + ex * 7 - ey * 4, Y + ey * 7 + ex * 4 - 3, 1.7, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(X + ex * 7 + ey * 4, Y + ey * 7 - ex * 4 - 3, 1.7, 0, 7); ctx.fill();
        // smile
        ctx.strokeStyle = '#7a3a00'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(X + ex * 8, Y + ey * 8 + 2, 3.5, 0.4, Math.PI - 0.4); ctx.stroke();
        // blush
        ctx.fillStyle = 'rgba(255,150,150,0.5)';
        ctx.beginPath(); ctx.arc(X + ex * 4 - ey * 8, Y + ey * 4 + ex * 8 + 3, 2.5, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(X + ex * 4 + ey * 8, Y + ey * 4 - ex * 8 + 3, 2.5, 0, 7); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // particles
    for (const pt of g.parts) {
      ctx.globalAlpha = Math.min(1, pt.t * 2); ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(ox + pt.x, oy + pt.y, pt.r || 2.5, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    hud(ctx, s, g);
    FX.vignette(ctx, VW, VH, 0.4);
  }

  function hud(ctx, s, g) {
    FX.panel(ctx, 10, 8, VW - 20, 42, { radius: 10, fill: 'rgba(10,18,10,0.9)', border: 'rgba(165,214,167,0.35)' });
    FX.text(ctx, DATA.levels[s.level].name.toUpperCase(), 18, 19, 13, '#a5d6a7', { align: 'left', bold: true });
    FX.text(ctx, `LEAVES ${g.gotLeaves}/${g.leafTotal}   LEN ${g.segs.length}   SCORE ${s.score}`, VW - 18, 19, 12, '#ffd54f', { align: 'right' });
    // lives as caterpillar icons
    for (let i = 0; i < s.lives; i++) {
      ctx.fillStyle = '#fb8c00';
      ctx.beginPath(); ctx.arc(18 + i * 20, 36, 6, 0, 7); ctx.fill();
      ctx.strokeStyle = '#e65100'; ctx.lineWidth = 1; ctx.stroke();
    }
    // level pips right
    let px = VW - 16;
    for (let i = DATA.levels.length - 1; i >= 0; i--) {
      ctx.fillStyle = i < s.level ? '#66bb6a' : i === s.level ? '#fb8c00' : 'rgba(255,255,255,0.15)';
      ctx.beginPath(); ctx.arc(px, 36, 5, 0, 7); ctx.fill(); px -= 15;
    }
    FX.text(ctx, 'WASD move · eat every leaf · dodge the garden', VW / 2, VH - 10, 11, '#7a9a70', {});
    if (g.msgT > 0 && g.msg) {
      FX.text(ctx, g.msg, VW / 2, VH - 34, 16, '#ef5350', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.9)', alpha: Math.min(1, g.msgT) });
    }
  }

  function drawTitle(ctx, s) {
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, '#2a4a1e'); g.addColorStop(0.6, '#1b3a14'); g.addColorStop(1, '#0f200c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    // garden silhouettes + butterflies
    for (let i = 0; i < 8; i++) {
      const x = 60 + i * 120, h = 120 + (i % 3) * 40;
      ctx.fillStyle = '#0f200c';
      ctx.beginPath(); ctx.ellipse(x, VH - 160 - h * 0.3, 40, h * 0.5, 0, 0, 7); ctx.fill();
      ctx.fillRect(x - 4, VH - 160, 8, h * 0.7);
    }
    for (let i = 0; i < 8; i++) {
      const x = (i * 211 + Math.sin(T * 2 + i) * 30 + VW) % VW, y = 100 + (i * 67) % 260;
      const flap = Math.sin(T * 12 + i) * 0.7;
      ctx.fillStyle = ['#ff8a80', '#ffd54f', '#ce93d8', '#80d8ff'][i % 4];
      ctx.save(); ctx.translate(x, y); ctx.scale(Math.cos(flap), 1);
      ctx.beginPath(); ctx.ellipse(-5, 0, 6, 8, -0.4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5, 0, 6, 8, 0.4, 0, 7); ctx.fill();
      ctx.restore();
    }
    FX.text(ctx, 'LEAF TO WINGS', VW / 2, VH * 0.26, 54, '#fb8c00', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.85)', shadow: true });
    FX.text(ctx, '— the little caterpillars —', VW / 2, VH * 0.37, 19, '#a5d6a7', { bold: true });
    FX.text(ctx, 'Eat, grow, take wing', VW / 2, VH * 0.5, 17, '#cfe8c0');
    FX.text(ctx, 'Guide the caterpillar through 3 gardens. Eat every leaf.', VW / 2, VH * 0.55, 14, '#9ab888');
    FX.text(ctx, 'Avoid ladybugs, spiders, birds and frogs!', VW / 2, VH * 0.6, 13, '#ffab91');
    FX.text(ctx, 'WASD move · ENTER start', VW / 2, VH * 0.8, 17, '#ffd54f', { bold: true });
    FX.vignette(ctx, VW, VH, 0.55);
  }

  function drawEnd(ctx, s) {
    ctx.fillStyle = 'rgba(5,10,5,0.85)'; ctx.fillRect(0, 0, VW, VH);
    const win = s.phase === 'win';
    FX.panel(ctx, VW / 2 - 300, VH / 2 - 110, 600, 220, { radius: 18, fill: 'rgba(12,22,10,0.95)', border: win ? '#ffd54f' : '#ef5350' });
    FX.text(ctx, win ? 'FLUTTERBY!' : 'THE CATERPILLAR FALLS', VW / 2, VH / 2 - 66, 42, win ? '#ffd54f' : '#ef5350', { bold: true });
    FX.text(ctx, `SCORE ${s.score} — reached level ${s.level + 1}/3`, VW / 2, VH / 2 - 14, 18, '#eef2fa');
    FX.text(ctx, win ? 'The garden is safe… for now.' : 'The garden grows on without you.', VW / 2, VH / 2 + 26, 14, '#9aa888');
    FX.text(ctx, 'ENTER — title', VW / 2, VH / 2 + 80, 15, '#ffd54f', { bold: true });
  }

  return { draw, VW, VH };
})();
if (typeof module !== 'undefined') module.exports = RENDER;

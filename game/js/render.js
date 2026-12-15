// Riverfront Pursuit — canvas renderer.
// A night chase up a riverside road seen from above: the river runs along the
// left with a railing and lamp posts, rooftops with lit windows line the
// right, and the asphalt carries lane markings, crossings and manholes that
// scroll with your speed. The agency car, street-gang sedans, armored vans,
// the Mire creature rising from the river, explosive barrels, rescue
// beacons, supply crates, gas clouds, power cores and the armored Gideon
// truck are all drawn as shaded sprites, with muzzle flashes, tracers and
// explosions. The HUD shows mission, armor, score, missiles and objectives;
// briefings and results are drawn as agency dossiers. Reads the state and
// draws it; it never changes the rules.
//
// The canvas keeps the size game.js gives it; on sharp screens the renderer
// draws at the screen's pixel density inside that same size.
const SH_RENDER = (() => {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const D = G.SH_DATA;
  const ROAD_HALF = D.ROAD.halfWidth;
  const FONT = "'Trebuchet MS','Segoe UI',system-ui,sans-serif";
  const INK = '#080b12';
  const MAX_RATIO = 2;
  const CAM_BACK = 200;                        // the player sits this far above the bottom edge
  const calmQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const look = { last: 0, size: null };
  let ctx = null;

  /** Draws at device pixel density while keeping the CSS size game.js chose. */
  function begin(cv) {
    if (!look.size || (cv.width !== look.size.pw || cv.height !== look.size.ph)) {
      const lw = look.size && cv.width === look.size.pw ? look.size.w : cv.width, lh = look.size && cv.height === look.size.ph ? look.size.h : cv.height;
      const ratio = Math.min(MAX_RATIO, G.devicePixelRatio || 1);
      cv.style.width = lw + 'px'; cv.style.height = lh + 'px';
      cv.width = Math.round(lw * ratio); cv.height = Math.round(lh * ratio);
      look.size = { w: lw, h: lh, ratio, pw: cv.width, ph: cv.height };
    }
    ctx = cv.getContext('2d');
    const { w, h, ratio } = look.size, v = FX.view, now = performance.now() / 1000;
    v.dt = Math.min(0.05, look.last ? now - look.last : 0); look.last = now; v.t += v.dt; v.calm = calmQuery.matches;
    v.k = ratio; v.x = 0; v.y = 0; v.w = w; v.h = h;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.globalAlpha = 1; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    return { W: w, H: h, t: v.t };
  }
  const fill = (c, lw) => FX.ink(ctx, c, lw == null ? 2 : lw, INK);
  const pulse = t => FX.view.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;
  const camOf = st => st.player.y - CAM_BACK;
  const w2s = (st, wx, wy, W, H) => [W / 2 + wx, H - (wy - camOf(st))];

  // ---------- street ----------
  function street(st, W, H, t, dim) {
    const camY = camOf(st), L = W / 2 - ROAD_HALF, Rr = W / 2 + ROAD_HALF;
    // river (left)
    ctx.fillStyle = FX.fade(ctx, 0, 0, L, 0, ['#06182c', '#0b2a46']); ctx.fillRect(0, 0, L - 14, H);
    ctx.strokeStyle = 'rgba(120,180,255,.18)'; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const y = ((FX.rnd(i) * H + camY * 0.9 + (FX.view.calm ? 0 : t * 10)) % (H + 40)); const x = FX.rnd(i * 3) * (L - 40) + 8; ctx.beginPath(); ctx.moveTo(x, H - y); ctx.lineTo(x + 16 + FX.rnd(i * 5) * 20, H - y); ctx.stroke(); }
    // lamp reflections on the water
    const lp = 260, lo = camY % lp;
    for (let y = -lo; y < H + lp; y += lp) { const sy = H - y; FX.glow(ctx, L - 40, sy, 60, '#ffcc66', 0.08); }
    // embankment + railing
    ctx.fillStyle = '#4a4f5a'; ctx.fillRect(L - 14, 0, 14, H);
    ctx.fillStyle = '#2d3039'; ctx.fillRect(L - 18, 0, 4, H);
    for (let y = -(camY % 40); y < H + 40; y += 40) { ctx.fillStyle = '#6b7280'; ctx.fillRect(L - 18, H - y, 4, 3); }
    // buildings (right)
    ctx.fillStyle = '#12151d'; ctx.fillRect(Rr + 12, 0, W - Rr - 12, H);
    const bp = 160, bo = camY % bp, bi = Math.floor(camY / bp);
    for (let k = -1; k < H / bp + 2; k++) {
      const y = H - (k * bp - bo) - bp, id = bi + k, bw = W - Rr - 24;
      if (bw < 20) break;
      ctx.fillStyle = ['#1d2230', '#22283a', '#1a1f2b'][(id % 3 + 3) % 3]; ctx.fillRect(Rr + 20, y + 8, bw, bp - 16);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(Rr + 20, y + 8, bw, bp - 16);
      ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(Rr + 20, y + 8, bw, 10);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const on = FX.rnd(id * 31 + i * 7 + j) > 0.45;
        if (!on) continue;
        const wx = Rr + 30 + i * (bw - 20) / 4, wy = y + 26 + j * 40;
        ctx.fillStyle = dim ? '#4a4230' : '#ffd77a'; ctx.globalAlpha = 0.75; ctx.fillRect(wx, wy, 10, 8); ctx.globalAlpha = 1;
      }
      if ((id % 4 + 4) % 4 === 0) { ctx.fillStyle = '#ff3d71'; ctx.globalAlpha = dim ? 0.3 : 0.8; ctx.fillRect(Rr + 22, y + bp / 2 - 6, 4, 24); ctx.globalAlpha = 1; }   // neon sign edge
    }
    // pavement
    ctx.fillStyle = '#3a3e48'; ctx.fillRect(Rr, 0, 12, H); ctx.fillRect(L - 4, 0, 4, H);
    // road
    ctx.fillStyle = FX.fade(ctx, L, 0, Rr, 0, ['#22252d', '#2c2f38', '#22252d']); ctx.fillRect(L, 0, Rr - L, H);
    for (let i = 0; i < 40; i++) { const y = (FX.rnd(i * 9) * 900 + camY) % 900; ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(L + FX.rnd(i * 11) * (Rr - L), H - y, 6, 3); }
    ctx.fillStyle = '#e0c060'; ctx.fillRect(L + 4, 0, 3, H); ctx.fillRect(Rr - 7, 0, 3, H);
    const dp = 90, off = camY % dp;
    for (let y = -off; y < H + dp; y += dp) {
      ctx.fillStyle = '#d8d8d8'; ctx.fillRect(W / 2 - 13, H - y - 40, 3, 40); ctx.fillRect(W / 2 + 10, H - y - 40, 3, 40);
      ctx.fillStyle = 'rgba(200,200,200,.5)'; ctx.fillRect(W / 2 - ROAD_HALF / 2 - 2, H - y - 30, 4, 30); ctx.fillRect(W / 2 + ROAD_HALF / 2 - 2, H - y - 30, 4, 30);
    }
    const cwp = 700, co = camY % cwp;
    for (let y = -co; y < H + cwp; y += cwp) { const sy = H - y; for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(230,230,230,.4)'; ctx.fillRect(L + 12 + i * 36, sy - 14, 20, 28); } FX.disc(ctx, W / 2 + 70, sy - 200, 10); fill('#3a3a3a', 1.5); }
    // street lamps
    for (let y = -lo; y < H + lp; y += lp) {
      const sy = H - y;
      FX.glow(ctx, L + 30, sy, 70, '#ffd27a', dim ? 0.05 : 0.14); FX.glow(ctx, Rr - 30, sy - lp / 2, 70, '#ffd27a', dim ? 0.05 : 0.14);
      FX.disc(ctx, L - 8, sy, 5); fill('#ffe9b0', 1.5); FX.disc(ctx, Rr + 6, sy - lp / 2, 5); fill('#ffe9b0', 1.5);
    }
    // finish line
    const fy = H - (st.mission.length - camY);
    if (fy > -40 && fy < H + 40) { for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#111' : '#fff'; ctx.fillRect(L + i * 30, fy + j * 12 - 12, 30, 12); } }
  }

  // ---------- sprites ----------
  function car(x, y, body, trim, len, wid) {
    FX.shadow(ctx, x + 3, y + 4, wid * 0.6, len * 0.5, 0.35);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { FX.box(ctx, x + dx * wid / 2 - 3, y + dy * len * 0.3 - 5, 6, 10, 2); ctx.fillStyle = '#0a0a0a'; ctx.fill(); }
    FX.box(ctx, x - wid / 2, y - len / 2, wid, len, wid * 0.3); fill(FX.fade(ctx, x - wid / 2, 0, x + wid / 2, 0, ['#00000055', body, body, '#00000066']), 2);
    FX.box(ctx, x - wid / 2 + 3, y - len * 0.22, wid - 6, len * 0.42, 4); ctx.fillStyle = '#1b2433'; ctx.fill();
    FX.box(ctx, x - wid / 2 + 4, y - len * 0.2, wid - 8, len * 0.12, 3); ctx.fillStyle = '#6f8fb8'; ctx.fill();
    if (trim) { ctx.fillStyle = trim; ctx.fillRect(x - 2.5, y - len / 2, 5, len); }
  }
  function player(st, W, H, t) {
    const p = st.player, [x, y] = w2s(st, p.x, p.y, W, H);
    ctx.globalAlpha = p.invuln > 0 && !FX.view.calm && Math.floor(p.invuln * 12) % 2 === 0 ? 0.4 : 1;
    for (const dx of [-7, 7]) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, y - 22, 0, y - 120); g.addColorStop(0, 'rgba(255,250,220,.35)'); g.addColorStop(1, 'rgba(255,250,220,0)'); ctx.fillStyle = g; FX.poly(ctx, [x + dx - 3, y - 22, x + dx + 3, y - 22, x + dx + 22, y - 120, x + dx - 22, y - 120]); ctx.fill(); ctx.restore(); }
    car(x, y, '#cfd6de', '#c0392b', 42, 24);
    for (const dx of [-7, 7]) { FX.disc(ctx, x + dx, y - 20, 2.5); ctx.fillStyle = '#fffde7'; ctx.fill(); FX.disc(ctx, x + dx, y + 20, 2.5); ctx.fillStyle = '#ff1744'; ctx.fill(); }
    if (p.speed > 200 && !FX.view.calm) for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(255,255,255,${0.15 - i * 0.04})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 10 + i * 10, y + 24); ctx.lineTo(x - 10 + i * 10, y + 24 + p.speed * 0.12); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  function enemy(e, x, y, t) {
    if (e.type === 'barrel') {
      FX.shadow(ctx, x + 2, y + 3, 11, 11, 0.4);
      FX.disc(ctx, x, y, e.r); fill(FX.fade(ctx, x - e.r, 0, x + e.r, 0, ['#8a6d00', '#f4c20d', '#8a6d00']), 2);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; FX.disc(ctx, x, y, e.r * 0.6); ctx.stroke();
      FX.text(ctx, '!', x, y + 4, { size: 12, weight: 900, font: FONT, color: '#c62828' });
      return;
    }
    if (e.type === 'mire') {
      const wob = FX.view.calm ? 0 : Math.sin(t * 6 + e.phase) * 2;
      FX.disc(ctx, x, y + 6, e.r + 8, e.r * 0.6); ctx.fillStyle = 'rgba(60,140,180,.35)'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - e.r, y + 8); ctx.quadraticCurveTo(x - e.r - 2, y - e.r - 6 + wob, x, y - e.r - 10); ctx.quadraticCurveTo(x + e.r + 2, y - e.r - 6 - wob, x + e.r, y + 8); ctx.closePath();
      fill(FX.fade(ctx, 0, y - e.r - 10, 0, y + 8, ['#2e8b8b', '#1a5276', '#0e2f45']), 2);
      for (const dx of [-5, 5]) { FX.disc(ctx, x + dx, y - e.r * 0.5, 3.4); ctx.fillStyle = '#d4ff5c'; ctx.fill(); FX.glow(ctx, x + dx, y - e.r * 0.5, 8, '#d4ff5c', 0.5); }
      for (const dx of [-1, 1]) { ctx.strokeStyle = '#1a5276'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + dx * e.r * 0.8, y); ctx.lineTo(x + dx * (e.r + 8), y - 8 + wob); ctx.stroke(); }
      return;
    }
    const ed = D.ENEMIES[e.type], heavy = e.type === 'heavy';
    car(x, y, ed.color, heavy ? '#424242' : null, e.r * 2.8, e.r * 1.6);
    for (const dx of [-e.r * 0.45, e.r * 0.45]) { FX.disc(ctx, x + dx, y + e.r * 1.35, 2.5); ctx.fillStyle = '#ffe0a0'; ctx.fill(); FX.glow(ctx, x + dx, y + e.r * 1.6, 14, '#ffe0a0', 0.3); }
    if (heavy) { ctx.strokeStyle = '#9e9e9e'; ctx.lineWidth = 2; ctx.strokeRect(x - e.r * 0.6, y - e.r * 0.9, e.r * 1.2, e.r * 1.4); FX.disc(ctx, x, y - 2, 5); fill('#616161', 1.5); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.lineTo(x, y + 14); ctx.stroke(); }
    if (e.maxHp > 1 && e.hp < e.maxHp) FX.bar(ctx, x - 14, y - e.r * 1.5 - 8, 28, 4, e.hp / e.maxHp, ['#ff8a80', '#d50000']);
  }
  function pickup(k, x, y, t) {
    const bob = FX.view.calm ? 0 : Math.sin(t * 4 + k.y) * 2;
    if (k.type === 'rescue') {
      ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 3; ctx.globalAlpha = 0.5 + (FX.view.calm ? 0 : Math.sin(t * 5) * 0.3); FX.disc(ctx, x, y, 20); ctx.stroke(); ctx.globalAlpha = 1;
      FX.disc(ctx, x, y - 10 + bob, 5); fill('#f1c9a5', 1.5); FX.box(ctx, x - 5, y - 5 + bob, 10, 13, 3); fill('#42a5f5', 1.5);
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 5, y - 3 + bob); ctx.lineTo(x + 11, y - 13 + bob * 2); ctx.stroke();
      return;
    }
    FX.shadow(ctx, x + 2, y + 10, 12, 4, 0.4);
    FX.box(ctx, x - 11, y - 9 + bob, 22, 18, 3); fill(k.type === 'missile' ? '#8d6e3f' : '#2e7d32', 2);
    if (k.type === 'missile') { FX.poly(ctx, [x - 6, y + 4 + bob, x, y - 7 + bob, x + 6, y + 4 + bob]); fill('#ffca28', 1.2); }
    else { ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, y - 6 + bob, 4, 12); ctx.fillRect(x - 6, y - 2 + bob, 12, 4); }
  }
  function boss(b, x, y, t) {
    FX.shadow(ctx, x + 4, y + 6, 40, 52, 0.45);
    if (b.vuln) FX.glow(ctx, x, y, 70, '#b388ff', 0.4 + (FX.view.calm ? 0 : Math.sin(t * 6) * 0.15));
    for (const dx of [-30, 30]) for (const dy of [-30, 0, 24]) { FX.box(ctx, x + dx - 5, y + dy - 8, 10, 16, 3); ctx.fillStyle = '#0a0a0a'; ctx.fill(); }
    FX.box(ctx, x - 30, y - 46, 60, 76, 8); fill(FX.fade(ctx, x - 30, 0, x + 30, 0, b.vuln ? ['#4a148c', '#8e24aa', '#4a148c'] : ['#2f3137', '#5a5d66', '#2f3137']), 2.5);
    for (let i = 0; i < 4; i++) { ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 28, y - 30 + i * 16); ctx.lineTo(x + 28, y - 30 + i * 16); ctx.stroke(); }
    for (const dx of [-24, 18]) for (const dy of [-38, 16]) { FX.disc(ctx, x + dx + 3, y + dy, 2); ctx.fillStyle = '#9e9e9e'; ctx.fill(); }
    FX.box(ctx, x - 22, y - 42, 44, 16, 4); fill('#1b1d22', 2);
    for (const dx of [-12, 12]) { FX.disc(ctx, x + dx, y - 34, 4); ctx.fillStyle = b.vuln ? '#e1bee7' : '#ff1744'; ctx.fill(); FX.glow(ctx, x + dx, y - 34, 10, b.vuln ? '#e1bee7' : '#ff1744', 0.5); }
    FX.disc(ctx, x, y + 6, 12); fill('#3a3c42', 2);
    ctx.save(); ctx.translate(x, y + 6); ctx.rotate(Math.PI / 2 + (FX.view.calm ? 0 : Math.sin(t) * 0.3)); FX.box(ctx, 0, -3, 30, 6, 2); fill('#26282c', 1.5); ctx.restore();
    FX.text(ctx, 'GIDEON', x, y + 46, { size: 11, weight: 900, font: FONT, color: '#fff', line: INK, width: 3 });
  }
  function core(c, x, y, t) {
    FX.glow(ctx, x, y, 30, '#ff9800', 0.5 + (FX.view.calm ? 0 : Math.sin(t * 8) * 0.15));
    FX.box(ctx, x - 14, y - 14, 28, 28, 4); fill('#37474f', 2);
    FX.disc(ctx, x, y, c.r * 0.75); fill('#ffb74d', 2);
    ctx.strokeStyle = '#ffe0b2'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = (FX.view.calm ? 0 : t * 3) + i * 2.1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); ctx.stroke(); }
    FX.bar(ctx, x - 14, y - 22, 28, 4, c.hp / c.maxHp, ['#ffe082', '#ff6f00']);
  }

  // ---------- world ----------
  function world(s, st, W, H, t, dim) {
    street(st, W, H, t, dim);
    const on = (y, m) => y > -m && y < H + m;
    for (const k of st.pickups) { const [x, y] = w2s(st, k.x, k.y, W, H); if (on(y, 30)) pickup(k, x, y, t); }
    for (const c of st.cores) { if (c.dead || c.hp <= 0) continue; const [x, y] = w2s(st, c.x, c.y, W, H); if (on(y, 30)) core(c, x, y, t); }
    for (const e of st.enemies) { if (e.dead) continue; const [x, y] = w2s(st, e.x, e.y, W, H); if (on(y, 40)) enemy(e, x, y, t); }
    if (st.boss && !st.boss.dead) { const [x, y] = w2s(st, st.boss.x, st.boss.y, W, H); if (on(y, 80)) boss(st.boss, x, y, t); }
    for (const g of st.gas) {
      const [x, y] = w2s(st, g.x, g.y, W, H), a = Math.min(1, g.t);
      for (let i = 0; i < 5; i++) { const ang = i * 1.26 + (FX.view.calm ? 0 : t * 0.6); FX.disc(ctx, x + Math.cos(ang) * g.r * 0.4, y + Math.sin(ang) * g.r * 0.4, g.r * 0.55); ctx.fillStyle = `rgba(120,220,90,${0.18 * a})`; ctx.fill(); }
    }
    for (const b of st.ebullets) {
      const [x, y] = w2s(st, b.x, b.y, W, H);
      if (b.friendly) { FX.glow(ctx, x, y + 10, 14, '#ff9800', 0.6); FX.box(ctx, x - 3, y - 8, 6, 16, 3); fill('#eceff1', 1.2); FX.poly(ctx, [x - 3, y - 8, x, y - 14, x + 3, y - 8]); fill('#ff5252', 1); }
      else { FX.glow(ctx, x, y, 10, '#ff5252', 0.7); FX.disc(ctx, x, y, 4); ctx.fillStyle = '#ffcdd2'; ctx.fill(); }
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of st.bullets) { const [x, y] = w2s(st, b.x, b.y, W, H); const g = ctx.createLinearGradient(0, y + 14, 0, y - 6); g.addColorStop(0, 'rgba(255,220,100,0)'); g.addColorStop(1, 'rgba(255,240,170,1)'); ctx.fillStyle = g; ctx.fillRect(x - 1.5, y - 6, 3, 20); }
    ctx.restore();
    player(st, W, H, t);
    if (st.fireCd > D.WEAPONS.gun.cd - 0.06 && !dim) { const [x, y] = w2s(st, st.player.x, st.player.y, W, H); FX.glow(ctx, x, y - 26, 14, '#ffe082', 0.8); }
    for (const b of st.booms || []) {
      const [x, y] = w2s(st, b.x, b.y, W, H), f = 1 - b.t / 0.4;
      FX.glow(ctx, x, y, 40 + f * 50, '#ff9800', 0.8 * (1 - f));
      ctx.strokeStyle = `rgba(255,224,130,${1 - f})`; ctx.lineWidth = 4; FX.disc(ctx, x, y, 20 + f * 50); ctx.stroke();
    }
    if (dim) { ctx.fillStyle = 'rgba(4,6,12,.5)'; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- HUD ----------
  function hud(s, st, W, H, t) {
    const p = st.player, m = st.mission;
    FX.box(ctx, 8, 8, Math.min(300, W - 16), 108, 10); fill('rgba(8,11,18,.82)', 2);
    FX.text(ctx, m.name, 20, 28, { size: 13, weight: 900, font: FONT, color: '#ffd76a', align: 'left', fit: Math.min(276, W - 40) });
    FX.text(ctx, 'ARMOR', 20, 50, { size: 11, weight: 800, font: FONT, color: '#9fb4cf', align: 'left' });
    FX.bar(ctx, 70, 41, 130, 12, p.hp / D.PLAYER.hp, p.hp > 35 ? ['#69f0ae', '#00a152'] : ['#ff8a80', '#d50000']);
    FX.text(ctx, String(Math.ceil(p.hp)), 214, 51, { size: 12, weight: 700, font: FONT, color: '#fff', align: 'left' });
    FX.text(ctx, `SCORE ${st.score}`, 20, 72, { size: 13, weight: 800, font: FONT, color: '#fff', align: 'left' });
    FX.text(ctx, 'MISSILES', 130, 72, { size: 11, weight: 800, font: FONT, color: '#9fd0ff', align: 'left' });
    const ms = st.missiles || 0;
    for (let i = 0; i < Math.min(ms, 6); i++) { FX.poly(ctx, [196 + i * 10, 74, 200 + i * 10, 62, 204 + i * 10, 74]); fill('#ffca28', 1); }
    if (!ms) FX.text(ctx, '0 [X]', 196, 72, { size: 11, weight: 400, font: FONT, color: '#607d8b', align: 'left' });
    if (!m.boss) {
      const ok = st.kills >= m.kills && st.rescues >= m.rescues;
      FX.text(ctx, `Targets ${Math.min(st.kills, m.kills)}/${m.kills}`, 20, 96, { size: 12, weight: 700, font: FONT, color: st.kills >= m.kills ? '#69f0ae' : '#ffd28a', align: 'left' });
      FX.text(ctx, `Civilians ${Math.min(st.rescues, m.rescues)}/${m.rescues}`, 130, 96, { size: 12, weight: 700, font: FONT, color: st.rescues >= m.rescues ? '#69f0ae' : '#ffd28a', align: 'left' });
      if (ok) FX.text(ctx, '✓', 236, 97, { size: 16, weight: 900, font: FONT, color: '#69f0ae', align: 'left' });
    } else {
      const left = st.cores.filter(c => !c.dead && c.hp > 0).length;
      FX.text(ctx, 'Cores', 20, 96, { size: 12, weight: 700, font: FONT, color: '#ffb0b0', align: 'left' });
      for (let i = 0; i < 3; i++) { FX.disc(ctx, 70 + i * 16, 92, 5); fill(i < left ? '#ff9800' : '#37474f', 1.2); }
      if (st.boss) { FX.text(ctx, 'Gideon', 130, 96, { size: 12, weight: 700, font: FONT, color: '#ffb0b0', align: 'left' }); FX.bar(ctx, 180, 88, 90, 8, Math.max(0, st.boss.hp) / st.boss.maxHp, st.boss.vuln ? ['#e1bee7', '#8e24aa'] : ['#90a4ae', '#455a64']); }
    }
    // speed
    const mph = Math.round(p.speed * 0.6);
    FX.box(ctx, W - 92, 8, 84, 46, 10); fill('rgba(8,11,18,.82)', 2);
    FX.text(ctx, String(mph), W - 50, 36, { size: 24, weight: 900, font: FONT, color: '#fff' });
    FX.text(ctx, 'MPH', W - 50, 49, { size: 9, weight: 700, font: FONT, color: '#9fb4cf' });
    if (s.subtitle && s.subT > 0) {
      const lines = s.subtitle.split('\n'), w = Math.min(W - 20, 520), h = 18 + lines.length * 18;
      ctx.globalAlpha = Math.min(1, s.subT * 2);
      FX.box(ctx, W / 2 - w / 2, H - h - 26, w, h, 10); fill('rgba(8,11,18,.86)', 2); ctx.strokeStyle = 'rgba(255,215,106,.4)'; ctx.lineWidth = 1.5; ctx.stroke();
      lines.forEach((ln, i) => FX.text(ctx, ln, W / 2, H - h - 26 + 22 + i * 18, { size: i ? 12 : 14, weight: i ? 400 : 800, font: FONT, color: i ? '#e8dcc0' : '#ffe9a8', fit: w - 20 }));
      ctx.globalAlpha = 1;
    }
    FX.text(ctx, 'WASD drive · SPACE fire · X missile', W - 12, H - 8, { size: 10, weight: 400, font: FONT, color: '#6b7a90', align: 'right' });
  }

  // ---------- cards ----------
  function wrapLines(text, maxW) {
    const words = text.split(' '), out = []; let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    out.push(line); return out;
  }
  function dossier(W, H, y, h) {
    const w = Math.min(500, W - 24), x = W / 2 - w / 2;
    FX.box(ctx, x, y, w, h, 10); fill('rgba(10,14,22,.95)', 2.5);
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.5; FX.box(ctx, x + 6, y + 6, w - 12, h - 12, 7); ctx.stroke();
    return { x, w };
  }
  function title(W, H, t) {
    ctx.fillStyle = FX.fade(ctx, 0, 0, 0, H, ['#0a1222', '#1a1030', '#2a1424']); ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 50; i++) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(FX.rnd(i) * W, FX.rnd(i * 3) * H * 0.4, 1.5, 1.5); }
    let x = 0, i = 0;
    while (x < W) {
      const bw = 34 + FX.rnd(i) * 50, bh = 120 + FX.rnd(i * 3) * 220;
      ctx.fillStyle = i % 2 ? '#141b2b' : '#18213a'; ctx.fillRect(x, H * 0.72 - bh, bw, bh);
      for (let wy = H * 0.72 - bh + 10; wy < H * 0.72 - 10; wy += 16) for (let wx = x + 6; wx < x + bw - 8; wx += 12) if (FX.rnd(wx * 3 + wy) > 0.6) { ctx.fillStyle = '#ffd77a'; ctx.globalAlpha = 0.6; ctx.fillRect(wx, wy, 5, 6); ctx.globalAlpha = 1; }
      x += bw + 4; i++;
    }
    ctx.fillStyle = FX.fade(ctx, 0, H * 0.72, 0, H, ['#0b2a46', '#06182c']); ctx.fillRect(0, H * 0.72, W, H * 0.28);
    for (let k = 0; k < 30; k++) { ctx.fillStyle = 'rgba(255,215,122,.35)'; ctx.fillRect(FX.rnd(k * 7) * W, H * 0.74 + FX.rnd(k * 9) * H * 0.24, 8 + FX.rnd(k) * 16, 2); }
    car(W * 0.5 + (FX.view.calm ? 0 : Math.sin(t) * 6), H * 0.62, '#cfd6de', '#c0392b', 70, 40);
    const y = H * 0.2;
    FX.box(ctx, W / 2 - Math.min(230, W / 2 - 10), y - 52, Math.min(460, W - 20), 208, 14); fill('rgba(8,11,18,.78)', 2);
    FX.text(ctx, 'RIVERFRONT', W / 2, y, { size: Math.min(52, W / 9), weight: 900, font: FONT, color: '#ffd76a', line: INK, width: 7 });
    FX.text(ctx, 'PURSUIT', W / 2, y + 52, { size: Math.min(52, W / 9), weight: 900, font: FONT, color: '#ffd76a', line: INK, width: 7 });
    FX.text(ctx, 'Own the river road', W / 2, y + 86, { size: 17, weight: 700, font: FONT, color: '#9fd0ff' });
    D.MISSIONS.forEach((m, k) => FX.text(ctx, m.name, W / 2, y + 124 + k * 20, { size: 12, weight: 700, font: FONT, color: '#c8d4e0', fit: W - 30 }));
    ctx.globalAlpha = pulse(t); FX.text(ctx, 'PRESS ENTER TO BEGIN', W / 2, H * 0.82, { size: 17, weight: 900, font: FONT, color: '#ffe9a8', line: INK, width: 4 }); ctx.globalAlpha = 1;
    FX.text(ctx, 'WASD/arrows drive · SPACE fire · X missile · ENTER advance', W / 2, H - 26, { size: 11, weight: 400, font: FONT, color: '#9fb4cf', fit: W - 20 });
  }
  function briefing(s, W, H, t) {
    world(s, s.race, W, H, t, true);
    const m = s.race.mission;
    ctx.font = `14px ${FONT}`;
    const lines = wrapLines(m.brief, Math.min(500, W - 24) - 50), h = 140 + lines.length * 20, y = H / 2 - h / 2;
    const { x, w } = dossier(W, H, y, h);
    FX.box(ctx, x + w - 110, y + 16, 90, 22, 4); ctx.strokeStyle = '#c62828'; ctx.lineWidth = 2; ctx.stroke();
    FX.text(ctx, 'CLASSIFIED', x + w - 65, y + 32, { size: 11, weight: 900, font: FONT, color: '#ef5350' });
    FX.text(ctx, m.name, x + 24, y + 62, { size: 18, weight: 900, font: FONT, color: '#ffd76a', align: 'left', fit: w - 48 });
    lines.forEach((ln, i) => FX.text(ctx, ln, x + 24, y + 92 + i * 20, { size: 14, weight: 400, font: FONT, color: '#e8dcc0', align: 'left' }));
    const goal = m.boss ? 'Objective: destroy 3 power cores, then Gideon' : `Objective: ${m.kills} targets · ${m.rescues} civilians`;
    FX.text(ctx, goal, x + 24, y + h - 46, { size: 12, weight: 700, font: FONT, color: '#9fd0ff', align: 'left' });
    ctx.globalAlpha = pulse(t); FX.text(ctx, 'PRESS ENTER TO DEPLOY', W / 2, y + h - 18, { size: 14, weight: 900, font: FONT, color: '#ffe9a8' }); ctx.globalAlpha = 1;
  }
  function end(s, W, H, t, text, color) {
    world(s, s.race, W, H, t, true);
    const y = H / 2 - 100, { x, w } = dossier(W, H, y, 200);
    FX.text(ctx, text, W / 2, y + 58, { size: 28, weight: 900, font: FONT, color, line: INK, width: 5, fit: w - 30 });
    FX.text(ctx, `SCORE ${s.score}`, W / 2, y + 100, { size: 20, weight: 800, font: FONT, color: '#fff' });
    if (s.race && s.scene !== 'gameOver') FX.text(ctx, `This mission +${s.race.score}`, W / 2, y + 126, { size: 13, weight: 400, font: FONT, color: '#9fb4cf' });
    const prompt = s.scene === 'missionComplete' ? 'ENTER — next mission' : s.scene === 'victory' ? 'ENTER — back to title' : 'ENTER — retry mission';
    ctx.globalAlpha = pulse(t); FX.text(ctx, prompt, W / 2, y + 170, { size: 15, weight: 800, font: FONT, color: '#ffe9a8' }); ctx.globalAlpha = 1;
  }

  function draw(s, cv) {
    const { W, H, t } = begin(cv);
    ctx.fillStyle = '#0b0e14'; ctx.fillRect(0, 0, W, H);
    if (s.scene === 'title') { title(W, H, t); return; }
    const st = s.race; if (!st) return;
    if (s.scene === 'briefing') { briefing(s, W, H, t); return; }
    if (s.scene === 'missionComplete') { end(s, W, H, t, 'MISSION COMPLETE', '#7CFC9A'); return; }
    if (s.scene === 'gameOver') { end(s, W, H, t, 'AGENT DOWN', '#ff5555'); return; }
    if (s.scene === 'victory') { end(s, W, H, t, 'CHICAGO IS OURS — VICTORY', '#ffd700'); return; }
    world(s, st, W, H, t, false);
    FX.vignette(ctx, 0.35);
    hud(s, st, W, H, t);
  }

  return { draw };
})();
if (typeof window !== 'undefined') window.SH_RENDER = SH_RENDER;
if (typeof module !== 'undefined') module.exports = SH_RENDER;

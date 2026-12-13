// Riverfront Pursuit — canvas renderer.
// Night-time vertical pursuit through Chicago's river district:
// neon-edged avenue, lit storefronts, streetlamps, the river
// along the west curb. Detailed cars, Mire creatures, explosive
// barrels, Gideon boss, tracers and booms. Same draw(s, cv) API.
const SH_RENDER = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).SH_DATA;
  const ROAD_HALF = D.ROAD.halfWidth;
  let TT = 0;

  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = (h ^ (h >> 13)) * 1274126177;
    return ((h ^ (h >> 16)) >>> 0) / 4294967296;
  }

  function w2s(st, wx, wy, cv) {
    const camY = st.player.y - 200;
    return [cv.width / 2 + wx, cv.height - (wy - camY)];
  }

  function draw(s, cv) {
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    TT += 1 / 60;
    ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, W, H);

    if (s.scene === 'title') { drawTitle(s, ctx, W, H); return; }
    const st = s.race; if (!st) return;

    if (s.scene === 'briefing') { drawBriefing(s, ctx, W, H); return; }
    if (s.scene === 'missionComplete') { drawEnd(s, ctx, W, H, 'MISSION COMPLETE', '#7CFC9A'); drawRaceWorld(s, ctx, W, H, st, true); return; }
    if (s.scene === 'gameOver') { drawEnd(s, ctx, W, H, 'AGENT DOWN', '#ff5555'); drawRaceWorld(s, ctx, W, H, st, true); return; }
    if (s.scene === 'victory') { drawEnd(s, ctx, W, H, 'CHICAGO IS OURS — VICTORY', '#ffd700'); drawRaceWorld(s, ctx, W, H, st, true); return; }

    drawRaceWorld(s, ctx, W, H, st, false);
  }

  function drawRaceWorld(s, ctx, W, H, st, dim) {
    const cv = ctx.canvas;
    const p = st.player, m = st.mission;
    const camY = p.y - 200;
    const roadL = W / 2 - ROAD_HALF, roadR = W / 2 + ROAD_HALF;

    // --- environment backdrop: night city ---
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, dim ? '#0a0d14' : '#0d1220');
    bg.addColorStop(1, dim ? '#0a0d14' : '#101826');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // sidewalks
    ctx.fillStyle = dim ? '#0d1017' : '#141821';
    ctx.fillRect(0, 0, roadL - 10, H); ctx.fillRect(roadR + 10, 0, W - roadR - 10, H);
    // curb lines
    ctx.fillStyle = dim ? '#1c2230' : '#232a3a';
    ctx.fillRect(roadL - 10, 0, 10, H); ctx.fillRect(roadR, 0, 10, H);
    ctx.fillStyle = dim ? '#3a2030' : '#5a2a3a'; // neon curb strip
    ctx.fillRect(roadL - 8, 0, 2, H); ctx.fillRect(roadR + 6, 0, 2, H);

    // river along the far west edge — animated water
    const riverW = Math.min(roadL - 30, W * 0.16);
    if (riverW > 20) {
      const wy0 = Math.floor(camY / 200) * 200;
      for (let wy = wy0; wy < camY + H + 200; wy += 200) {
        const sy = H - (wy - camY);
        const wh = hash(Math.floor(wy / 200), 7) * 6;
        ctx.fillStyle = dim ? '#0a1620' : '#0e2233';
        ctx.fillRect(0, sy - 200, riverW, 200);
        // wave glints
        ctx.strokeStyle = dim ? 'rgba(80,160,200,0.15)' : 'rgba(90,170,210,0.3)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) {
          const wx = 6 + hash(i, Math.floor(wy / 200)) * (riverW - 14);
          const wob = Math.sin(TT * 1.6 + wy * 0.01 + i) * 4;
          ctx.beginPath(); ctx.moveTo(wx, sy - 60 - i * 36 + wob); ctx.quadraticCurveTo(wx + 8, sy - 66 - i * 36 + wob, wx + 16, sy - 60 - i * 36 + wob); ctx.stroke();
        }
        void wh;
      }
      // embankment wall
      ctx.fillStyle = dim ? '#1a1420' : '#241c26';
      ctx.fillRect(riverW, 0, 12, H);
      ctx.fillStyle = dim ? '#2a2030' : '#3a2c3a';
      ctx.fillRect(riverW + 2, 0, 3, H);
      // railing posts
      ctx.fillStyle = dim ? '#222' : '#3a3444';
      const postOff = (camY % 80);
      for (let y = -postOff; y < H + 80; y += 80) ctx.fillRect(riverW + 3, y, 6, 3);
      ctx.fillRect(riverW + 3, 0, 2, H);
    }

    // buildings — east side (right of road) and west block behind promenade
    drawBuildings(ctx, W, H, camY, roadL, roadR, riverW, dim);

    // road surface
    const rdg = ctx.createLinearGradient(roadL, 0, roadR, 0);
    rdg.addColorStop(0, dim ? '#191d26' : '#1f232c');
    rdg.addColorStop(0.5, dim ? '#21252f' : '#272b36');
    rdg.addColorStop(1, dim ? '#191d26' : '#1f232c');
    ctx.fillStyle = rdg; ctx.fillRect(roadL, 0, roadR - roadL, H);
    // asphalt texture — speckle
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let i = 0; i < 40; i++) {
      const ty = (Math.floor(camY / 60) * 60 + i * 97) % (camY + H + 60) - camY;
      const tx = roadL + hash(i, Math.floor(camY / 60)) * (roadR - roadL);
      ctx.fillRect(tx, ty, 2, 2);
    }
    // edge lines
    ctx.fillStyle = dim ? '#8a7a50' : '#e8d8a0';
    ctx.fillRect(roadL + 4, 0, 3, H); ctx.fillRect(roadR - 7, 0, 3, H);
    // lane dashes
    const dashPeriod = 90;
    const off = (camY % dashPeriod);
    for (let y = -off; y < H + dashPeriod; y += dashPeriod) {
      ctx.fillStyle = dim ? '#6a6f7a' : '#c8cdd8';
      ctx.fillRect(W / 2 - 2, y, 4, 42);
    }
    // center double line
    ctx.fillStyle = dim ? '#5a5f6a' : '#d8dce6';
    for (let y = -off; y < H + dashPeriod; y += dashPeriod) {
      ctx.fillRect(W / 2 - 16, y, 3, 42); ctx.fillRect(W / 2 + 13, y, 3, 42);
    }
    // crosswalks
    const cw = 700, cOff = (camY % cw);
    for (let wy = camY - cOff; wy < camY + H + cw; wy += cw) {
      const sy = H - (wy - camY);
      ctx.fillStyle = dim ? 'rgba(200,200,200,0.22)' : 'rgba(230,230,235,0.4)';
      for (let i = 0; i < 8; i++) ctx.fillRect(roadL + 12 + i * 34, sy - 14, 18, 28);
    }
    // manhole covers
    const mhOff = camY % 500;
    for (let wy = camY - mhOff; wy < camY + H + 500; wy += 500) {
      const sy = H - (wy - camY);
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.arc(W / 2 - 40, sy, 12, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(W / 2 + 40, sy + 200, 12, 0, 7); ctx.fill(); ctx.stroke();
    }
    // finish line
    const fy = H - (m.length - camY);
    if (fy > -40 && fy < H + 40) {
      for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) {
        ctx.fillStyle = dim ? '#777' : '#fff'; ctx.fillRect(roadL + i * 30, fy + j * 12 - 12, 30, 12);
      }
      ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
      ctx.fillText('FINISH', W / 2, fy - 8);
    }

    // streetlamps — pools of light on road
    const lampOff = camY % 400;
    for (let wy = camY - lampOff; wy < camY + H + 400; wy += 400) {
      const sy = H - (wy - camY);
      for (const side of [-1, 1]) {
        const lx = side < 0 ? roadL - 14 : roadR + 14;
        // light pool on road
        const lg = ctx.createRadialGradient(lx + side * -18, sy, 4, lx + side * -18, sy, 90);
        lg.addColorStop(0, dim ? 'rgba(255,210,120,0.12)' : 'rgba(255,214,140,0.22)');
        lg.addColorStop(1, 'rgba(255,210,120,0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx + side * -18, sy, 90, 0, 7); ctx.fill();
        // pole + head
        ctx.fillStyle = '#0a0c10'; ctx.fillRect(lx - 2, sy - 4, 4, 10);
        ctx.fillStyle = '#1c2230'; ctx.fillRect(lx - 1, sy - 8, 2, 6);
        ctx.fillStyle = '#ffd9a0'; ctx.beginPath(); ctx.arc(lx + side * -6, sy - 9, 3, 0, 7); ctx.fill();
        ctx.fillStyle = `rgba(255,220,160,${0.7 + 0.3 * Math.sin(TT * 7 + wy)})`;
        ctx.beginPath(); ctx.arc(lx + side * -6, sy - 9, 1.6, 0, 7); ctx.fill();
      }
    }

    // pickups
    for (const k of st.pickups) {
      const [sx, sy] = w2s(st, k.x, k.y, cv);
      if (sy < -20 || sy > H + 20) continue;
      ctx.save(); ctx.translate(sx, sy);
      const bob = Math.sin(TT * 3 + k.x) * 2;
      ctx.translate(0, bob);
      // glow
      const pc = k.type === 'rescue' ? '74,144,217' : k.type === 'missile' ? '217,164,74' : '106,196,106';
      const pg = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
      pg.addColorStop(0, `rgba(${pc},0.35)`); pg.addColorStop(1, `rgba(${pc},0)`);
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fill();
      if (k.type === 'rescue') {
        // civilian in distress — figure with arms up
        ctx.fillStyle = '#4a90d9'; ctx.beginPath(); ctx.arc(0, 6, 10, 0, 7); ctx.fill();
        ctx.fillStyle = '#e8c8a0'; ctx.beginPath(); ctx.arc(0, -6, 6, 0, 7); ctx.fill();
        ctx.strokeStyle = '#e8c8a0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(-12, -8); ctx.moveTo(6, 2); ctx.lineTo(12, -8); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('SOS', 0, -18);
      } else if (k.type === 'missile') {
        ctx.fillStyle = '#d9a44a';
        ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(7, 6); ctx.lineTo(-7, 6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#8a6a2a'; ctx.fillRect(-3, 6, 6, 6);
        ctx.fillStyle = `rgba(255,120,60,${0.6 + 0.4 * Math.sin(TT * 10)})`;
        ctx.beginPath(); ctx.arc(0, 14, 3, 0, 7); ctx.fill();
      } else {
        // medkit
        ctx.fillStyle = '#e8e8e8'; ctx.fillRect(-11, -9, 22, 18);
        ctx.fillStyle = '#d33'; ctx.fillRect(-3, -6, 6, 12); ctx.fillRect(-7, -2, 14, 4);
        ctx.strokeStyle = '#999'; ctx.lineWidth = 1.5; ctx.strokeRect(-11, -9, 22, 18);
      }
      ctx.restore();
    }

    // gas clouds
    for (const g of st.gas) {
      const [sx, sy] = w2s(st, g.x, g.y, cv);
      const gr = ctx.createRadialGradient(sx, sy, 4, sx, sy, g.r);
      gr.addColorStop(0, `rgba(120,220,90,${0.35 + 0.1 * Math.sin(TT * 5)})`); gr.addColorStop(1, 'rgba(120,220,90,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(sx, sy, g.r, 0, 7); ctx.fill();
      // toxic particles
      ctx.fillStyle = 'rgba(160,240,110,0.5)';
      for (let i = 0; i < 6; i++) {
        const a = TT * 2 + i * 1.05, rr = g.r * (0.3 + 0.5 * hash(i, Math.floor(g.x)));
        ctx.beginPath(); ctx.arc(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr * 0.6, 2.5, 0, 7); ctx.fill();
      }
    }

    // power cores
    for (const c of st.cores) {
      if (c.dead || c.hp <= 0) continue;
      const [sx, sy] = w2s(st, c.x, c.y, cv);
      if (sy < -20 || sy > H + 20) continue;
      const pulse = 0.7 + 0.3 * Math.sin(TT * 4 + c.x);
      const cg = ctx.createRadialGradient(sx, sy, 2, sx, sy, c.r + 12);
      cg.addColorStop(0, `rgba(255,170,60,${0.5 * pulse})`); cg.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(sx, sy, c.r + 12, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff9933'; ctx.beginPath(); ctx.arc(sx, sy, c.r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7a4a10'; ctx.lineWidth = 2; ctx.stroke();
      // core segments by hp
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      for (let i = 0; i < c.maxHp; i++) {
        const a0 = -Math.PI / 2 + i * (Math.PI * 2 / c.maxHp);
        ctx.beginPath(); ctx.arc(sx, sy, c.r + 4, a0, a0 + (c.hp > i ? Math.PI * 2 / c.maxHp - 0.15 : 0.01)); ctx.stroke();
      }
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
      ctx.fillText('PWR', sx, sy + 3);
      // hp bar
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(sx - 14, sy + c.r + 5, 28, 4);
      ctx.fillStyle = '#ff9933'; ctx.fillRect(sx - 14, sy + c.r + 5, 28 * c.hp / c.maxHp, 4);
    }

    // explosions (booms)
    for (const b of (st.booms || [])) {
      const [sx, sy] = w2s(st, b.x, b.y, cv);
      const k = 1 - b.t / 0.4;
      ctx.strokeStyle = `rgba(255,${180 - k * 120 | 0},60,${1 - k})`; ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(sx, sy, 10 + k * 55, 0, 7); ctx.stroke();
      ctx.fillStyle = `rgba(255,220,120,${0.5 * (1 - k)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 12 + k * 30, 0, 7); ctx.fill();
    }

    // enemies
    for (const e of st.enemies) {
      if (e.dead) continue;
      const [sx, sy] = w2s(st, e.x, e.y, cv);
      if (sy < -30 || sy > H + 30) continue;
      const ed = D.ENEMIES[e.type];
      ctx.save(); ctx.translate(sx, sy);
      if (e.type === 'barrel') drawBarrel(ctx, e, TT);
      else if (e.type === 'mire') drawMire(ctx, e, TT);
      else if (e.type === 'heavy') drawHeavy(ctx, e, TT);
      else drawGoon(ctx, e, TT);
      // hp pips
      if (e.hp < e.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(-16, -e.r * 1.8 - 8, 32, 4);
        ctx.fillStyle = '#ff6a5a'; ctx.fillRect(-16, -e.r * 1.8 - 8, 32 * e.hp / e.maxHp, 4);
      }
      ctx.restore();
    }

    // boss Gideon
    if (st.boss && !st.boss.dead) {
      const [sx, sy] = w2s(st, st.boss.x, st.boss.y, cv);
      ctx.save(); ctx.translate(sx, sy);
      // shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(0, 34, 52, 14, 0, 0, 7); ctx.fill();
      const vuln = st.boss.vuln;
      const bodyCol = vuln ? '#7a3ad0' : '#3a3f4e';
      // treads
      ctx.fillStyle = '#1c2028'; ctx.fillRect(-46, 18, 92, 20);
      ctx.fillStyle = '#2e3440';
      for (let i = -40; i <= 40; i += 12) { ctx.beginPath(); ctx.arc(i, 28, 5, 0, 7); ctx.fill(); }
      // hull
      const hg = ctx.createLinearGradient(0, -50, 0, 20);
      hg.addColorStop(0, vuln ? '#9a5ae8' : '#565e70'); hg.addColorStop(1, bodyCol);
      ctx.fillStyle = hg; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-38, -52, 76, 72, 8) : ctx.rect(-38, -52, 76, 72); ctx.fill();
      ctx.strokeStyle = '#14181f'; ctx.lineWidth = 2; ctx.stroke();
      // armor plates
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-38, -30); ctx.lineTo(38, -30); ctx.moveTo(-38, -8); ctx.lineTo(38, -8); ctx.stroke();
      // turret
      ctx.save(); ctx.translate(0, -52); ctx.rotate(Math.sin(TT) * 0.4 * st.boss.dir);
      ctx.fillStyle = '#2a2f3a'; ctx.fillRect(-8, -26, 16, 28);
      ctx.fillStyle = '#454e5e'; ctx.fillRect(-4, -44, 8, 20);
      ctx.restore();
      // eyes / core ports
      ctx.fillStyle = vuln ? '#e8b0ff' : '#8899aa';
      ctx.beginPath(); ctx.arc(-16, -38, 6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(16, -38, 6, 0, 7); ctx.fill();
      ctx.fillStyle = vuln ? '#fff' : '#3a4250';
      ctx.beginPath(); ctx.arc(-16, -38, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(16, -38, 2.5, 0, 7); ctx.fill();
      // exhaust
      ctx.fillStyle = `rgba(120,160,200,${0.4 + 0.3 * Math.sin(TT * 12)})`;
      ctx.beginPath(); ctx.arc(-30, 38, 5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(30, 38, 5, 0, 7); ctx.fill();
      // name + hp
      ctx.fillStyle = vuln ? '#d0a0ff' : '#ffb0b0'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
      ctx.fillText('GIDEON' + (vuln ? ' — EXPOSED' : ''), 0, -62);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(-40, 44, 80, 6);
      ctx.fillStyle = '#8a2be2'; ctx.fillRect(-40, 44, 80 * st.boss.hp / st.boss.maxHp, 6);
      ctx.restore();
    }

    // enemy bullets — red tracers
    for (const b of st.ebullets) {
      if (b.friendly) continue;
      const [sx, sy] = w2s(st, b.x, b.y, cv);
      const tx = sx - (b.vx || 0) * 0.02, ty = sy - (b.vy || 0) * 0.02;
      ctx.strokeStyle = 'rgba(255,80,80,0.5)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.strokeStyle = '#ff5050'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.fillStyle = '#ffd0d0'; ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, 7); ctx.fill();
    }
    // player bullets — cyan tracers + missiles
    for (const b of st.bullets) {
      const [sx, sy] = w2s(st, b.x, b.y, cv);
      const tx = sx - (b.vx || 0) * 0.02, ty = sy - (b.vy || 0) * 0.02;
      ctx.strokeStyle = 'rgba(120,220,255,0.55)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.strokeStyle = '#7ae0ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(sx, sy); ctx.stroke();
    }
    for (const b of st.ebullets.filter(b => b.friendly)) {
      const [sx, sy] = w2s(st, b.x, b.y, cv);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.atan2(b.vy || 1, b.vx || 0) + Math.PI / 2);
      ctx.fillStyle = '#d9a44a';
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(5, 6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255,140,50,${0.7 + 0.3 * Math.sin(TT * 20)})`;
      ctx.beginPath(); ctx.arc(0, 8, 3, 0, 7); ctx.fill();
      ctx.restore();
    }

    // player car — detailed top-down
    const [px, py] = w2s(st, p.x, p.y, cv);
    ctx.save(); ctx.translate(px, py);
    if (p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    drawPlayerCar(ctx, p, TT);
    ctx.restore();
    // headlight glow
    const hg2 = ctx.createRadialGradient(px, py - 20, 4, px, py - 20, 70);
    hg2.addColorStop(0, 'rgba(255,240,180,0.25)'); hg2.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = hg2; ctx.beginPath(); ctx.arc(px, py - 20, 70, 0, 7); ctx.fill();

    // HUD
    drawHUD(s, ctx, W, H, st);
  }

  function drawPlayerCar(ctx, p, t) {
    // exhaust shimmer
    ctx.fillStyle = `rgba(140,160,200,${0.25 + 0.15 * Math.sin(t * 15)})`;
    ctx.beginPath(); ctx.arc(-8, 22, 3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(8, 22, 3, 0, 7); ctx.fill();
    // wheels
    ctx.fillStyle = '#0c0e12';
    ctx.fillRect(-17, -14, 7, 12); ctx.fillRect(10, -14, 7, 12);
    ctx.fillRect(-17, 6, 7, 12); ctx.fillRect(10, 6, 7, 12);
    // body — wedge sports car
    const bg = ctx.createLinearGradient(-14, 0, 14, 0);
    bg.addColorStop(0, '#9aa4b4'); bg.addColorStop(0.5, '#dfe6f0'); bg.addColorStop(1, '#8a94a4');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(0, -24); ctx.lineTo(13, -8); ctx.lineTo(15, 14); ctx.lineTo(9, 20);
    ctx.lineTo(-9, 20); ctx.lineTo(-15, 14); ctx.lineTo(-13, -8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a5468'; ctx.lineWidth = 1.5; ctx.stroke();
    // red racing stripe
    ctx.fillStyle = '#c0392b'; ctx.fillRect(-3, -22, 6, 40);
    // windshield + roof
    ctx.fillStyle = '#1a2438'; ctx.beginPath(); ctx.moveTo(-9, -14); ctx.lineTo(9, -14); ctx.lineTo(11, -2); ctx.lineTo(-11, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a3448'; ctx.fillRect(-10, -2, 20, 10);
    // headlights
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-11, -20, 5, 3); ctx.fillRect(6, -20, 5, 3);
    // taillights
    ctx.fillStyle = '#ff4040'; ctx.fillRect(-11, 17, 5, 3); ctx.fillRect(6, 17, 5, 3);
    // spoiler
    ctx.fillStyle = '#3a4250'; ctx.fillRect(-14, 20, 28, 4);
    ctx.fillRect(-12, 16, 3, 6); ctx.fillRect(9, 16, 3, 6);
  }

  function drawGoon(ctx, e, t) {
    // sedan — dark muscle car
    ctx.fillStyle = '#0a0c10'; ctx.fillRect(-13, -16, 5, 9); ctx.fillRect(8, -16, 5, 9); // wheels
    ctx.fillRect(-13, 8, 5, 9); ctx.fillRect(8, 8, 5, 9);
    const g = ctx.createLinearGradient(-12, 0, 12, 0);
    g.addColorStop(0, '#8a1f1f'); g.addColorStop(0.5, '#c0392b'); g.addColorStop(1, '#8a1f1f');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-12, -20, 24, 40, 5) : ctx.rect(-12, -20, 24, 40); ctx.fill();
    ctx.fillStyle = '#1a2438'; ctx.fillRect(-8, -14, 16, 10); // windshield
    ctx.fillStyle = '#ff5050'; ctx.fillRect(-10, -18, 4, 3); ctx.fillRect(6, -18, 4, 3);
    void t;
  }
  function drawHeavy(ctx, e, t) {
    // armored SUV
    ctx.fillStyle = '#0a0c10'; ctx.fillRect(-15, -18, 6, 10); ctx.fillRect(9, -18, 6, 10);
    ctx.fillRect(-15, 9, 6, 10); ctx.fillRect(9, 9, 6, 10);
    const g = ctx.createLinearGradient(-14, 0, 14, 0);
    g.addColorStop(0, '#4a1212'); g.addColorStop(0.5, '#7b241c'); g.addColorStop(1, '#4a1212');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-14, -24, 28, 48, 4) : ctx.rect(-14, -24, 28, 48); ctx.fill();
    // ram plow
    ctx.fillStyle = '#888'; ctx.fillRect(-16, -26, 32, 6);
    ctx.fillStyle = '#1a2438'; ctx.fillRect(-9, -16, 18, 8);
    ctx.fillStyle = '#ffb040'; ctx.fillRect(-12, -22, 4, 3); ctx.fillRect(8, -22, 4, 3);
    // gun turret
    ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(0, -18, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillRect(-2, -30, 4, 14);
    void t;
  }
  function drawMire(ctx, e, t) {
    // Mire — creature rising from a water pool
    const wob = Math.sin(t * 5 + e.phase) * 0.15;
    // pool
    ctx.fillStyle = 'rgba(20,60,90,0.8)';
    ctx.beginPath(); ctx.ellipse(0, 14, 20, 8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(100,180,220,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, 14, 20, 8, 0, 0, 7); ctx.stroke();
    ctx.save(); ctx.rotate(wob);
    // body — serpentine
    const g = ctx.createLinearGradient(0, -20, 0, 14);
    g.addColorStop(0, '#2e6b8a'); g.addColorStop(1, '#0e2a3a');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, -4, 13, 20, 0, 0, 7); ctx.fill();
    // head
    ctx.fillStyle = '#1a4a60';
    ctx.beginPath(); ctx.ellipse(0, -22, 10, 9, 0, 0, 7); ctx.fill();
    // jaw
    ctx.fillStyle = '#0e2a3a';
    ctx.beginPath(); ctx.ellipse(0, -18, 7, 4, 0, 0, 7); ctx.fill();
    // eyes — pale
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath(); ctx.arc(-4, -25, 2.2, 0, 7); ctx.arc(4, -25, 2.2, 0, 7); ctx.fill();
    // fins
    ctx.fillStyle = '#1a4a60';
    ctx.beginPath(); ctx.ellipse(-14, -6, 5, 10, -0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(14, -6, 5, 10, 0.4, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawBarrel(ctx, e, t) {
    // explosive barrel — hazard stripes + blinking light
    ctx.fillStyle = '#5a3a10'; ctx.fillRect(-10, -12, 20, 24);
    ctx.fillStyle = '#b7950b'; ctx.fillRect(-10, -12, 20, 6); ctx.fillRect(-10, 6, 20, 6);
    ctx.fillStyle = '#3a2408';
    ctx.fillRect(-10, -3, 20, 3); ctx.fillRect(-10, 3, 20, 3);
    ctx.strokeStyle = '#2a1a06'; ctx.lineWidth = 1.5; ctx.strokeRect(-10, -12, 20, 24);
    const blink = Math.sin(t * 8) > 0;
    ctx.fillStyle = blink ? '#ff4040' : '#802020';
    ctx.beginPath(); ctx.arc(0, -15, 3, 0, 7); ctx.fill();
  }

  function drawBuildings(ctx, W, H, camY, roadL, roadR, riverW, dim) {
    // east block buildings
    const blockX = roadR + 16;
    const blockW = W - blockX - 8;
    if (blockW > 30) {
      const bOff = Math.floor(camY / 260) * 260;
      for (let wy = bOff; wy < camY + H + 260; wy += 260) {
        const bh = hash(Math.floor(wy / 260), 3) * 60 + 200;
        const sy = H - (wy - camY);
        // facade
        ctx.fillStyle = dim ? '#0e1420' : '#131a28';
        ctx.fillRect(blockX, sy - bh, blockW, bh);
        ctx.fillStyle = dim ? '#0a0e16' : '#0e1420';
        ctx.fillRect(blockX, sy - bh, blockW, 10); // roof lip
        // windows grid
        for (let r = 0; r < Math.floor(bh / 34); r++) {
          for (let cxi = 0; cxi < Math.floor(blockW / 26); cxi++) {
            const lit = hash(Math.floor(wy / 260) * 31 + r * 7 + cxi, 11);
            const wx = blockX + 8 + cxi * 26, wyy = sy - bh + 18 + r * 34;
            if (lit < 0.42) {
              ctx.fillStyle = lit < 0.12 ? 'rgba(140,220,255,0.85)' : 'rgba(255,210,140,0.8)';
            } else {
              ctx.fillStyle = 'rgba(30,40,60,0.9)';
            }
            ctx.fillRect(wx, wyy, 14, 18);
            if (lit >= 0.42) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(wx, wyy, 14, 4); }
          }
        }
        // neon sign on some buildings
        if (hash(Math.floor(wy / 260), 5) < 0.4) {
          const signs = ['LIQUOR', 'DINER', 'HOTEL', 'PAWN', 'BAR'];
          const si = Math.floor(hash(Math.floor(wy / 260), 6) * signs.length);
          const flick = hash(Math.floor(wy / 260), 7) < 0.15 ? (Math.sin(TT * 20) > 0 ? 1 : 0.2) : 1;
          ctx.globalAlpha = flick;
          ctx.fillStyle = ['#ff4a8a', '#40e0ff', '#ffd76a', '#7CFC9A', '#c88aff'][si];
          ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
          ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
          ctx.fillText(signs[si], blockX + blockW / 2, sy - bh + 14);
          ctx.shadowBlur = 0; ctx.globalAlpha = 1;
        }
        // storefront awning at street level
        ctx.fillStyle = 'rgba(60,80,110,0.9)';
        ctx.fillRect(blockX + 4, sy - 26, Math.min(blockW - 8, 90), 10);
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        for (let i = 0; i < 6; i++) ctx.fillRect(blockX + 6 + i * 15, sy - 26, 7, 10);
      }
    }
    // west block behind promenade
    const westX = riverW + 12;
    const westW = roadL - 10 - westX;
    if (westW > 30) {
      const bOff = Math.floor(camY / 300) * 300;
      for (let wy = bOff; wy < camY + H + 300; wy += 300) {
        const bh = hash(Math.floor(wy / 300), 9) * 80 + 220;
        const sy = H - (wy - camY);
        ctx.fillStyle = dim ? '#0b0f18' : '#10151f';
        ctx.fillRect(westX, sy - bh, westW, bh);
        for (let r = 0; r < Math.floor(bh / 38); r++) {
          for (let cxi = 0; cxi < Math.floor(westW / 30); cxi++) {
            const lit = hash(Math.floor(wy / 300) * 17 + r * 5 + cxi, 13);
            const wx = westX + 8 + cxi * 30, wyy = sy - bh + 16 + r * 38;
            ctx.fillStyle = lit < 0.3 ? 'rgba(255,200,120,0.7)' : 'rgba(25,35,55,0.9)';
            ctx.fillRect(wx, wyy, 15, 20);
          }
        }
      }
    }
  }

  function drawHUD(s, ctx, W, H, st) {
    const p = st.player;
    // left vitals panel
    ctx.fillStyle = 'rgba(5,8,14,0.82)'; ctx.fillRect(10, 14, 220, 92);
    ctx.strokeStyle = 'rgba(127,179,217,0.35)'; ctx.strokeRect(10.5, 14.5, 219, 91);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'left';
    ctx.fillText(m_name(st), 20, 34);
    // HP bar
    ctx.fillStyle = '#1a0f10'; ctx.fillRect(20, 42, 180, 12);
    const hpf = Math.max(0, p.hp / 100);
    const hg = ctx.createLinearGradient(20, 0, 200, 0);
    hg.addColorStop(0, hpf > 0.3 ? '#3aa655' : '#d04040'); hg.addColorStop(1, hpf > 0.3 ? '#7ce08a' : '#ff7050');
    ctx.fillStyle = hg; ctx.fillRect(21, 43, 178 * hpf, 10);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.strokeRect(20.5, 42.5, 179, 11);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px monospace';
    ctx.fillText(`HP ${Math.ceil(p.hp)}/100`, 24, 62);
    ctx.fillStyle = '#9fd0ff'; ctx.font = '12px monospace';
    ctx.fillText(`SCORE ${st.score}`, 20, 76);
    ctx.fillStyle = '#ffd28a';
    ctx.fillText(`MISSILES ${st.missiles || 0}  [X]`, 20, 92);
    // objectives panel
    if (!st.mission.boss) {
      const done = st.kills >= st.mission.kills && st.rescues >= st.mission.rescues;
      ctx.fillStyle = 'rgba(5,8,14,0.82)'; ctx.fillRect(10, 112, 250, done ? 52 : 34);
      ctx.strokeStyle = done ? 'rgba(124,252,154,0.5)' : 'rgba(255,210,138,0.3)';
      ctx.strokeRect(10.5, 112.5, 249, done ? 51 : 33);
      ctx.fillStyle = done ? '#7CFC9A' : '#ffd28a'; ctx.font = '12px monospace';
      ctx.fillText(`OBJ  Kills ${st.kills}/${st.mission.kills}   Civilians ${st.rescues}/${st.rescues}`, 20, 132);
      if (done) ctx.fillText('✓ OBJECTIVES COMPLETE — reach the finish', 20, 150);
    } else {
      const coresLeft = st.cores.filter(c => !c.dead && c.hp > 0).length;
      ctx.fillStyle = 'rgba(5,8,14,0.82)'; ctx.fillRect(10, 112, 280, 52);
      ctx.strokeStyle = 'rgba(255,176,176,0.35)'; ctx.strokeRect(10.5, 112.5, 279, 51);
      ctx.fillStyle = '#ffb0b0'; ctx.font = '12px monospace';
      ctx.fillText(`OBJ  Gideon ${Math.max(0, st.boss ? st.boss.hp : 0)}/${st.boss ? st.boss.maxHp : 1}   Cores ${coresLeft}/3`, 20, 132);
      ctx.fillStyle = '#c88aff'; ctx.fillText('Destroy the power cores to expose him', 20, 150);
    }
    // speed + progress top-right
    ctx.fillStyle = 'rgba(5,8,14,0.82)'; ctx.fillRect(W - 170, 14, 160, 46);
    ctx.strokeStyle = 'rgba(127,179,217,0.35)'; ctx.strokeRect(W - 169.5, 14.5, 159, 45);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'right';
    ctx.fillText(Math.round(p.speed * 0.6) + ' mph', W - 24, 36);
    // mission progress bar
    const prog = Math.min(1, p.y / st.mission.length);
    ctx.fillStyle = '#1a2230'; ctx.fillRect(W - 160, 44, 140, 8);
    ctx.fillStyle = '#7fb3d9'; ctx.fillRect(W - 160, 44, 140 * prog, 8);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.strokeRect(W - 160.5, 44.5, 141, 7);
    ctx.textAlign = 'left';
    // subtitle
    if (s.subtitle && s.subT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(W / 2 - 330, H - 82, 660, 60);
      ctx.strokeStyle = 'rgba(201,168,106,0.5)'; ctx.strokeRect(W / 2 - 330, H - 82, 660, 60);
      ctx.fillStyle = '#ffe9a8'; ctx.font = '14px Georgia'; ctx.textAlign = 'center';
      const lines = s.subtitle.split('\n');
      lines.forEach((ln, i) => ctx.fillText(ln, W / 2, H - 56 + i * 19));
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = '#445'; ctx.font = '11px monospace'; ctx.textAlign = 'right';
    ctx.fillText('WASD drive · SPACE fire · X missile', W - 16, H - 10);
    ctx.textAlign = 'left';
  }
  function m_name(st) { return st.mission.name; }

  function drawTitle(s, ctx, W, H) {
    // night skyline over water
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#04060c'); g.addColorStop(0.55, '#0a1420'); g.addColorStop(1, '#0e1e2e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // stars
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 60; i++) ctx.fillRect((i * 197) % W, (i * 89) % (H * 0.4), 1.5, 1.5);
    // moon
    ctx.fillStyle = '#e8e4d0'; ctx.beginPath(); ctx.arc(W * 0.78, H * 0.16, 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#0a1420'; ctx.beginPath(); ctx.arc(W * 0.78 - 8, H * 0.16 - 6, 22, 0, 7); ctx.fill();
    // skyline silhouettes + lit windows
    let x = 0; let bi = 0;
    while (x < W) {
      const bw = 46 + (bi * 37) % 70, bh = 90 + (bi * 53) % 190;
      ctx.fillStyle = '#0a1018'; ctx.fillRect(x, H * 0.62 - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,205,120,0.55)';
      for (let r = 0; r < Math.floor(bh / 26); r++) for (let c = 0; c < Math.floor(bw / 18); c++) {
        if (hash(bi * 13 + r * 3 + c, 7) < 0.35) ctx.fillRect(x + 5 + c * 18, H * 0.62 - bh + 12 + r * 26, 7, 10);
      }
      x += bw + 10; bi++;
    }
    // water reflection strip
    ctx.fillStyle = '#081420'; ctx.fillRect(0, H * 0.62, W, H * 0.38);
    ctx.strokeStyle = 'rgba(120,190,230,0.2)'; ctx.lineWidth = 1;
    for (let i = 0; i < 14; i++) {
      const wy = H * 0.64 + i * 12;
      ctx.beginPath(); ctx.moveTo(0, wy + Math.sin(TT * 2 + i) * 2); ctx.lineTo(W, wy); ctx.stroke();
    }
    // car silhouette driving
    ctx.fillStyle = '#1a2030';
    ctx.beginPath(); ctx.moveTo(W * 0.5, H * 0.78); ctx.lineTo(W * 0.5 + 16, H * 0.88); ctx.lineTo(W * 0.5 - 16, H * 0.88); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,60,60,0.9)'; ctx.fillRect(W * 0.5 - 12, H * 0.865, 4, 3); ctx.fillRect(W * 0.5 + 8, H * 0.865, 4, 3);
    ctx.fillStyle = 'rgba(255,220,150,0.9)'; ctx.fillRect(W * 0.5 - 12, H * 0.8, 4, 3); ctx.fillRect(W * 0.5 + 8, H * 0.8, 4, 3);
    // title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 46px Georgia';
    ctx.shadowColor = '#c9a86a'; ctx.shadowBlur = 22;
    ctx.fillText('RIVERFRONT PURSUIT', W / 2, H * 0.36);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#7fb3d9'; ctx.font = 'italic 17px Georgia';
    ctx.fillText('Own the river road', W / 2, H * 0.36 + 32);
    ctx.fillStyle = '#8899aa'; ctx.font = '13px monospace';
    ctx.fillText(D.MISSIONS.map(m => m.name).join('  →  '), W / 2, H * 0.52);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px monospace';
    const pulse = 0.6 + 0.4 * Math.sin(TT * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS ENTER TO BEGIN', W / 2, H * 0.66);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#556'; ctx.font = '11px monospace';
    ctx.fillText('WASD/arrows drive · SPACE fire · X missile · ENTER advance', W / 2, H - 28);
  }

  function drawBriefing(s, ctx, W, H) {
    drawRaceWorld(s, ctx, W, H, s.race, true);
    ctx.fillStyle = 'rgba(4,8,14,0.88)'; ctx.fillRect(W / 2 - 350, H / 2 - 160, 700, 320);
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.5; ctx.strokeRect(W / 2 - 350, H / 2 - 160, 700, 320);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 22px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(s.race.mission.name, W / 2, H / 2 - 118);
    ctx.fillStyle = '#e8dcc0'; ctx.font = '14px Georgia';
    wrap(ctx, s.race.mission.brief, W / 2, H / 2 - 88, 620, 21);
    ctx.fillStyle = '#9fd0ff'; ctx.font = 'bold 14px monospace';
    const pulse = 0.6 + 0.4 * Math.sin(TT * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS ENTER TO DEPLOY', W / 2, H / 2 + 128);
    ctx.globalAlpha = 1;
  }

  function drawEnd(s, ctx, W, H, text, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = color; ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center';
    ctx.shadowColor = color; ctx.shadowBlur = 16;
    ctx.fillText(text, W / 2, H / 2 - 34);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff'; ctx.font = 'bold 17px monospace';
    ctx.fillText('SCORE ' + s.score, W / 2, H / 2 + 4);
    ctx.fillStyle = '#8899aa'; ctx.font = '14px monospace';
    if (s.scene === 'missionComplete') ctx.fillText('ENTER — next mission', W / 2, H / 2 + 48);
    else if (s.scene === 'victory') ctx.fillText('ENTER — back to title', W / 2, H / 2 + 48);
    else ctx.fillText('ENTER — retry mission', W / 2, H / 2 + 48);
  }

  function wrap(ctx, text, cx, y, maxW, lh) {
    const words = text.split(' '); let line = '', yy = y;
    ctx.textAlign = 'center';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, cx, yy); line = w; yy += lh; }
      else line = t;
    }
    ctx.fillText(line, cx, yy);
  }

  return { draw };
})();
if (typeof window !== 'undefined') window.SH_RENDER = SH_RENDER;
if (typeof module !== 'undefined') module.exports = SH_RENDER;

const SH_RENDER = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).SH_DATA;
  const ROAD_HALF = D.ROAD.halfWidth;

  function w2s(st, wx, wy, cv) {
    const camY = st.player.y - 200;
    return [cv.width / 2 + wx, cv.height - (wy - camY)];
  }

  function draw(s, cv) {
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.fillStyle = '#0b0e14'; ctx.fillRect(0, 0, W, H);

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

    // road
    const roadL = W / 2 - ROAD_HALF, roadR = W / 2 + ROAD_HALF;
    ctx.fillStyle = dim ? '#1a1d24' : '#23262e';
    ctx.fillRect(roadL, 0, roadR - roadL, H);
    // edge lines
    ctx.fillStyle = '#c8b060';
    ctx.fillRect(roadL, 0, 4, H); ctx.fillRect(roadR - 4, 0, 4, H);
    // lane dashes (scrolling)
    ctx.fillStyle = '#8a8f9a';
    const dashPeriod = 90;
    const off = (camY % dashPeriod);
    for (let y = -off; y < H + dashPeriod; y += dashPeriod) {
      ctx.fillRect(W / 2 - 2, y, 4, 40);
    }
    // center double line
    ctx.fillStyle = '#d8d8d8';
    for (let y = -off; y < H + dashPeriod; y += dashPeriod) {
      ctx.fillRect(W / 2 - 14, y, 3, 40); ctx.fillRect(W / 2 + 11, y, 3, 40);
    }
    // sidewalks/buildings
    ctx.fillStyle = dim ? '#10131a' : '#171a22';
    ctx.fillRect(0, 0, roadL - 8, H); ctx.fillRect(roadR + 8, 0, W - roadR - 8, H);
    // building windows
    ctx.fillStyle = dim ? '#1e2430' : '#232b3d';
    const wy0 = Math.floor(camY / 120) * 120;
    for (let wy = wy0; wy < camY + H + 120; wy += 120) {
      for (const side of [0, 1]) {
        const bx = side === 0 ? 20 : roadR + 28;
        const bw = roadL - 48;
        const by = H - (wy - camY);
        ctx.fillRect(bx, by, bw, 90);
        ctx.fillStyle = dim ? '#161b26' : '#2e3a55';
        for (let wx = 0; wx < 5; wx++) for (let wy2 = 0; wy2 < 3; wy2++) {
          if ((wx * 7 + wy2 * 3 + Math.floor(wy / 120)) % 4 !== 0) ctx.fillRect(bx + 8 + wx * 20, by + 10 + wy2 * 26, 10, 14);
        }
        ctx.fillStyle = dim ? '#10131a' : '#171a22';
      }
    }
    // crosswalks every ~700px
    ctx.fillStyle = 'rgba(220,220,220,0.35)';
    const cw = 700, cOff = (camY % cw);
    for (let wy = camY - cOff; wy < camY + H + cw; wy += cw) {
      const sy = H - (wy - camY);
      for (let i = 0; i < 8; i++) ctx.fillRect(roadL + 10 + i * 34, sy - 12, 18, 24);
    }
    // finish line
    const fy = H - (m.length - camY);
    if (fy > -40 && fy < H + 40) {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) ctx.fillRect(roadL + i * 30, fy + j * 12 - 12, 30, 12);
    }

    // pickups
    for (const k of st.pickups) {
      const [sx, sy] = w2s(st, k.x, k.y, cv);
      if (sy < -20 || sy > H + 20) continue;
      ctx.save(); ctx.translate(sx, sy);
      if (k.type === 'rescue') {
        ctx.fillStyle = '#4a90d9'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✚', 0, 5);
      } else if (k.type === 'missile') {
        ctx.fillStyle = '#d9a44a'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(8, 8); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#6ac46a'; ctx.fillRect(-10, -8, 20, 16);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('+', 0, 4);
      }
      ctx.restore();
    }

    // gas clouds
    for (const g of st.gas) {
      const [sx, sy] = w2s(st, g.x, g.y, cv);
      const gr = ctx.createRadialGradient(sx, sy, 4, sx, sy, g.r);
      gr.addColorStop(0, 'rgba(120,220,90,0.5)'); gr.addColorStop(1, 'rgba(120,220,90,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(sx, sy, g.r, 0, Math.PI * 2); ctx.fill();
    }

    // cores
    for (const c of st.cores) {
      if (c.dead || c.hp <= 0) continue;
      const [sx, sy] = w2s(st, c.x, c.y, cv);
      if (sy < -20 || sy > H + 20) continue;
      ctx.fillStyle = '#ff9933'; ctx.beginPath(); ctx.arc(sx, sy, c.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PWR', sx, sy + 3);
    }

    // enemies
    for (const e of st.enemies) {
      if (e.dead) continue;
      const [sx, sy] = w2s(st, e.x, e.y, cv);
      if (sy < -30 || sy > H + 30) continue;
      const ed = D.ENEMIES[e.type];
      ctx.save(); ctx.translate(sx, sy);
      ctx.fillStyle = ed.color;
      ctx.beginPath();
      if (e.type === 'barrel') { ctx.arc(0, 0, e.r, 0, Math.PI * 2); }
      else { ctx.rect(-e.r, -e.r * 1.4, e.r * 2, e.r * 2.4); }
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(-e.r, -e.r * 1.4, e.r * 2, 4);
      if (e.type === 'mire') { ctx.fillStyle = '#dff'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('~', 0, -e.r - 4); }
      ctx.restore();
    }

    // boss
    if (st.boss && !st.boss.dead) {
      const [sx, sy] = w2s(st, st.boss.x, st.boss.y, cv);
      ctx.save(); ctx.translate(sx, sy);
      ctx.fillStyle = st.boss.vuln ? '#8a2be2' : '#4a4a55';
      ctx.beginPath(); ctx.rect(-30, -44, 60, 70); ctx.fill();
      ctx.fillStyle = st.boss.vuln ? '#d0a0ff' : '#777';
      ctx.fillRect(-22, -36, 14, 14); ctx.fillRect(8, -36, 14, 14); // eyes
      ctx.fillStyle = '#222'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('GIDEON', 0, 20);
      ctx.restore();
    }

    // enemy bullets
    for (const b of st.ebullets) {
      if (b.friendly) continue;
      const [sx, sy] = w2s(st, b.x, b.y, cv);
      ctx.fillStyle = '#ff4444'; ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fill();
    }
    // player bullets / missiles
    for (const b of [...st.bullets, ...st.ebullets.filter(b => b.friendly)]) {
      const [sx, sy] = w2s(st, b.x, b.y, cv);
      ctx.fillStyle = b.friendly ? '#66ccff' : '#ffe066';
      ctx.fillRect(sx - 2, sy - 8, 4, 12);
    }

    // player car
    const [px, py] = w2s(st, p.x, p.y, cv);
    ctx.save(); ctx.translate(px, py);
    if (p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0) ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#d4d4d4'; ctx.beginPath();
    ctx.moveTo(0, -22); ctx.lineTo(12, 12); ctx.lineTo(-12, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(-12, 2, 24, 8);
    ctx.fillStyle = '#222'; ctx.fillRect(-14, 10, 6, 8); ctx.fillRect(8, 10, 6, 8);
    ctx.restore();

    // HUD
    ctx.textAlign = 'left'; ctx.font = 'bold 14px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(m.name, 16, 26);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#ffb0b0';
    ctx.fillText('HP ' + Math.ceil(p.hp) + '/100', 16, 48);
    ctx.fillStyle = '#fff'; ctx.fillText('SCORE ' + st.score, 16, 68);
    ctx.fillStyle = '#9fd0ff'; ctx.fillText('MISSILES ' + (st.missiles || 0) + '  [X]', 16, 88);
    // objectives
    if (!m.boss) {
      ctx.fillStyle = st.kills >= m.kills && st.rescues >= m.rescues ? '#7CFC9A' : '#ffd28a';
      ctx.fillText(`OBJ  Kills ${st.kills}/${m.kills}   Civilians ${st.rescues}/${m.rescues}`, 16, 108);
    } else {
      const coresLeft = st.cores.filter(c => !c.dead && c.hp > 0).length;
      ctx.fillStyle = '#ffb0b0';
      ctx.fillText(`OBJ  Gideon ${Math.max(0, st.boss.hp)}/${st.boss.maxHp}   Cores ${coresLeft}/3`, 16, 108);
    }
    // speed
    ctx.fillStyle = '#888'; ctx.textAlign = 'right';
    ctx.fillText(Math.round(p.speed * 0.6) + ' mph', W - 16, 30);
    if (s.subtitle && s.subT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(W / 2 - 320, H - 76, 640, 56);
      ctx.strokeStyle = '#666'; ctx.strokeRect(W / 2 - 320, H - 76, 640, 56);
      ctx.fillStyle = '#ffe9a8'; ctx.font = '14px Georgia'; ctx.textAlign = 'center';
      const lines = s.subtitle.split('\n');
      lines.forEach((ln, i) => ctx.fillText(ln, W / 2, H - 52 + i * 18));
    }
    // controls hint
    ctx.fillStyle = '#556'; ctx.font = '11px monospace'; ctx.textAlign = 'right';
    ctx.fillText('WASD drive · SPACE fire · X missile', W - 16, H - 10);
  }

  function drawTitle(s, ctx, W, H) {
    ctx.fillStyle = '#0d1420'; ctx.fillRect(0, 0, W, H);
    // skyline
    ctx.fillStyle = '#16202e';
    let x = 0;
    while (x < W) { const bw = 40 + (x * 37 % 60); const bh = 80 + (x * 53 % 160); ctx.fillRect(x, H - 200 - bh, bw, bh); x += bw + 8; }
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 42px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('RIVERFRONT PURSUIT', W / 2, H / 2 - 60);
    ctx.fillStyle = '#7fb3d9'; ctx.font = '16px Georgia';
    ctx.fillText('Own the river road', W / 2, H / 2 - 34);
    ctx.fillStyle = '#c8d4e0'; ctx.font = '14px monospace';
    ctx.fillStyle = '#8899aa'; ctx.font = '13px monospace';
    const names = D.MISSIONS.map(m => m.name).join('  →  ');
    ctx.fillText(names, W / 2, H / 2 + 40);
    ctx.fillStyle = '#ffe9a8'; ctx.font = '15px monospace';
    ctx.fillText('PRESS ENTER TO BEGIN', W / 2, H / 2 + 90);
    ctx.fillStyle = '#667'; ctx.font = '11px monospace';
    ctx.fillText('WASD/arrows drive · SPACE fire · X missile · ENTER advance', W / 2, H - 30);
  }

  function drawBriefing(s, ctx, W, H) {
    drawRaceWorld(s, ctx, W, H, s.race, true);
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(W / 2 - 340, H / 2 - 150, 680, 300);
    ctx.strokeStyle = '#c9a86a'; ctx.strokeRect(W / 2 - 340, H / 2 - 150, 680, 300);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(s.race.mission.name, W / 2, H / 2 - 110);
    ctx.fillStyle = '#e8dcc0'; ctx.font = '14px Georgia';
    wrap(ctx, s.race.mission.brief, W / 2, H / 2 - 80, 620, 20);
    ctx.fillStyle = '#9fd0ff'; ctx.font = '13px monospace';
    ctx.fillText('PRESS ENTER TO DEPLOY', W / 2, H / 2 + 120);
  }

  function drawEnd(s, ctx, W, H, text, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = color; ctx.font = 'bold 30px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(text, W / 2, H / 2 - 30);
    ctx.fillStyle = '#fff'; ctx.font = '16px monospace';
    ctx.fillText('SCORE ' + s.score, W / 2, H / 2 + 6);
    ctx.fillStyle = '#8899aa'; ctx.font = '14px monospace';
    if (s.scene === 'missionComplete') ctx.fillText('ENTER — next mission', W / 2, H / 2 + 50);
    else if (s.scene === 'victory') ctx.fillText('ENTER — back to title', W / 2, H / 2 + 50);
    else ctx.fillText('ENTER — retry mission', W / 2, H / 2 + 50);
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

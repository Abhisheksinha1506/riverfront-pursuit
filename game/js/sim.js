const SH_SIM = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).SH_DATA;
  const P = D.PLAYER, R = D.ROAD;

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function newGame() {
    return { scene: 'title', missionIdx: -1, score: 0, missionsDone: 0, subtitle: null, subT: 0 };
  }

  function subtitle(s, text, dur) { s.subtitle = text; s.subT = dur || 3; }

  function startMission(s, idx) {
    const m = D.MISSIONS[idx];
    const rng = mulberry32(idx * 7919 + 13);
    const st = {
      scene: 'race', mission: m, missionIdx: idx,
      player: { x: 0, y: 0, hp: P.hp, speed: 0, invuln: 0 },
      bullets: [], ebullets: [], enemies: [], pickups: [], gas: [], cores: [], boss: null,
      kills: 0, rescues: 0, score: 0, dist: 0, time: 0, over: false,
      spawnTable: [], spawnIdx: 0, bossSpawned: false,
      fireCd: 0, missileCd: 0, missiles: 0, parent: s,
    };
    s.missionIdx = idx;
    // precompute deterministic spawns along mission length
    const table = [];
    for (let y = 700; y < m.length; y += 550 + rng() * 450) {
      const type = m.enemyMix[Math.floor(rng() * m.enemyMix.length)];
      const x = (rng() * 2 - 1) * (R.halfWidth - 40);
      table.push({ y, x, type });
    }
    // rescue beacons at fixed fractions
    [0.35, 0.7].forEach(f => table.push({ y: Math.floor(m.length * f), x: (rng() * 2 - 1) * (R.halfWidth - 50), type: 'rescue' }));
    // scattered missiles/health
    for (let y = 1200; y < m.length; y += 1600 + rng() * 800) {
      table.push({ y, x: (rng() * 2 - 1) * (R.halfWidth - 40), type: rng() < 0.6 ? 'missile' : 'health' });
    }
    table.sort((a, b) => a.y - b.y);
    st.spawnTable = table;
    // barrels as static hazards already in mix ('barrel' type, speed 0)
    s.race = st;
    s.scene = 'race';
    subtitle(s, m.name + '\n' + m.brief.split('\n')[0], 5);
    s.briefT = 6; // briefing card timer handled by game.js
    return st;
  }

  const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

  function spawnFromTable(st) {
    const p = st.player;
    while (st.spawnIdx < st.spawnTable.length && st.spawnTable[st.spawnIdx].y < p.y + 1400) {
      const sp = st.spawnTable[st.spawnIdx++];
      if (sp.type === 'rescue' || sp.type === 'missile' || sp.type === 'health') {
        st.pickups.push({ x: sp.x, y: sp.y, type: sp.type, r: 14 });
      } else {
        const e = D.ENEMIES[sp.type];
        st.enemies.push({ x: sp.x, y: sp.y, type: sp.type, hp: e.hp, maxHp: e.hp, speed: e.speed, r: e.r, shootT: 1 + Math.random() * 1.5, phase: Math.random() * 6 });
      }
    }
  }

  function spawnBoss(st) {
    const b = st.mission.boss;
    st.boss = { x: 0, y: st.player.y + 700, hp: b.hp, maxHp: b.hp, r: 30, t: 0, gasT: b.gasEvery, vuln: false, dir: 1 };
    // three power cores around the boss arena
    const by = st.boss.y;
    st.cores = [
      { x: -R.halfWidth * 0.7, y: by - 260, hp: 3, maxHp: 3, r: 12 },
      { x: R.halfWidth * 0.7, y: by - 260, hp: 3, maxHp: 3, r: 12 },
      { x: 0, y: by - 480, hp: 3, maxHp: 3, r: 12 },
    ];
    subtitle(st.parent || st, 'WARNING: HOSTILE ARMOR DETECTED\nGIDEON: "Power down, gutter rat."', 4);
  }

  function hurtPlayer(st, dmg, src) {
    const p = st.player;
    if (p.invuln > 0 || st.over) return;
    p.hp -= dmg; p.invuln = 0.8;
    if (p.hp <= 0) { p.hp = 0; st.over = true; st.scene = 'gameOver'; if (st.parent) st.parent.scene = 'gameOver'; }
    else subtitle(st.parent || st, src || 'Direct hit!', 1.2);
  }

  function explode(st, x, y, radius, dmg) {
    // barrel explosion: damages enemies and player in radius
    for (const e of st.enemies) {
      if (dist2(e, { x, y }) < (radius + e.r) ** 2) damageEnemy(st, e, dmg, true);
    }
    const p = st.player;
    if (dist2(p, { x, y }) < (radius + P.r) ** 2) hurtPlayer(st, dmg, 'Barrel blast!');
    st.booms = st.booms || []; st.booms.push({ x, y, t: 0.4 });
  }

  function damageEnemy(st, e, dmg, byBlast) {
    e.hp -= dmg;
    if (e.hp <= 0 && !e.dead) {
      e.dead = true;
      const val = D.ENEMIES[e.type].score;
      st.kills++;
      st.score += val;
      if (e.type === 'barrel') explode(st, e.x, e.y, 70, 3);
      else subtitle(st.parent || st, e.type === 'mire' ? 'Mire dragged under!' : 'Target destroyed +' + val, 1);
    }
  }

  function update(s, dt, input) {
    const st = s.race;
    if (!st || st.over) { if (s.subT > 0) s.subT -= dt; return; }
    st.time += dt;
    if (s.subT > 0) s.subT -= dt;
    const p = st.player, m = st.mission;

    // --- player driving ---
    const up = input.up || input.throttle, down = input.down || input.brake;
    const left = input.left, right = input.right;
    if (up) p.speed = Math.min(P.maxSpeed, p.speed + P.accel * dt);
    else if (down) p.speed = Math.max(0, p.speed - P.brake * dt);
    else p.speed = Math.max(0, p.speed - 60 * dt); // engine drag
    const steer = (left ? -1 : 0) + (right ? 1 : 0);
    p.x += steer * 210 * (0.4 + 0.6 * p.speed / P.maxSpeed) * dt;
    p.x = Math.max(-R.halfWidth + P.r, Math.min(R.halfWidth - P.r, p.x));
    p.y += p.speed * dt;
    st.dist = Math.max(st.dist, p.y);
    if (p.invuln > 0) p.invuln -= dt;

    spawnFromTable(st);

    // --- boss spawn trigger (mission 3) ---
    if (m.boss && !st.bossSpawned && p.y > 2500) { st.bossSpawned = true; spawnBoss(st); }

    // --- player fire ---
    if (input.fire) {
      st.fireCd -= dt;
      if (st.fireCd <= 0) {
        const w = D.WEAPONS.gun;
        st.bullets.push({ x: p.x, y: p.y + 18, vx: 0, vy: w.speed, dmg: w.dmg, life: 1.6 });
        st.fireCd = w.cd;
      }
    }
    if (input.missile && st.missiles > 0) {
      st.missiles--; st.missileCd = (st.missileCd || 0) - dt;
      if (st.missileCd <= 0) {
        st.ebullets.push({ x: p.x, y: p.y + 18, vx: 0, vy: 520, dmg: 3, life: 2, friendly: true });
        st.missileCd = 0.9;
      }
    }
    st.missiles = st.missiles || 0;

    // --- bullets ---
    for (const b of st.bullets) { b.y += b.vy * dt; b.life -= dt; }
    st.bullets = st.bullets.filter(b => b.life > 0 && Math.abs(b.x) < R.halfWidth + 40);
    for (const b of st.ebullets) { b.y += b.vy * dt; b.life -= dt; }
    st.ebullets = st.ebullets.filter(b => b.life > 0);

    // bullet vs enemies/cores/boss
    const targets = [...st.enemies, ...st.cores];
    if (st.boss) targets.push(st.boss);
    for (const b of st.bullets) {
      if (b.dead) continue;
      for (const t of targets) {
        if (t.dead || t.hp <= 0) continue;
        const rr = (t.r || 14) + 4;
        if (dist2(b, t) < rr * rr) {
          b.dead = true;
          if (t === st.boss) {
            if (st.boss.vuln) { st.boss.hp -= b.dmg; st.score += 10; if (st.boss.hp <= 0) bossDown(st); }
            else { st.score += 5; subtitle(st.parent || st, 'Armor immune — find the power cores!', 1.5); }
          } else if (st.cores.includes(t)) {
            t.hp -= b.dmg; st.score += 25;
            if (t.hp <= 0) { t.dead = true; onCoreDown(st); }
          } else {
            damageEnemy(st, t, b.dmg);
          }
          break;
        }
      }
    }
    st.bullets = st.bullets.filter(b => !b.dead);
    // missiles (friendly ebullets) vs enemies/boss
    for (const b of st.ebullets) {
      if (!b.friendly || b.dead) continue;
      for (const t of [...st.enemies, ...(st.boss ? [st.boss] : [])]) {
        if (t.dead || t.hp <= 0) continue;
        const rr = (t.r || 14) + 6;
        if (dist2(b, t) < rr * rr) {
          b.dead = true;
          if (t === st.boss) { if (st.boss.vuln) { st.boss.hp -= b.dmg; if (st.boss.hp <= 0) bossDown(st); } }
          else damageEnemy(st, t, b.dmg);
          break;
        }
      }
    }

    // --- enemies ---
    for (const e of st.enemies) {
      if (e.dead) continue;
      const ed = D.ENEMIES[e.type];
      if (e.type === 'barrel') { /* static */ }
      else {
        // drift toward player x, scroll down relative to world (they move slower than player advance)
        const dx = p.x - e.x;
        e.x += Math.sign(dx) * Math.min(Math.abs(dx), ed.speed * 0.55 * dt);
        e.y -= ed.speed * 0.35 * dt; // enemies slowly retreat south
        e.phase += dt;
        // shooting
        e.shootT -= dt;
        const dy = e.y - p.y;
        if (e.shootT <= 0 && dy > 60 && dy < 700 && Math.abs(dx) < 120) {
          e.shootT = e.type === 'heavy' ? 1.6 : 2.2;
          st.ebullets.push({ x: e.x, y: e.y - 14, vx: 0, vy: -260, dmg: 8, life: 2.5 });
        }
      }
      // collide with player
      const rr = (e.r || 14) + P.r - 4;
      if (dist2(e, p) < rr * rr) {
        if (e.type === 'mire') {
          hurtPlayer(st, 15, 'Mire dragged you under!');
          p.speed *= 0.4; e.dead = true; st.kills++;
        } else if (e.type === 'barrel') {
          explode(st, e.x, e.y, 70, 25); e.dead = true;
        } else {
          hurtPlayer(st, 20, ed.label + ' rammed you!');
          damageEnemy(st, e, 99, true); // kamikaze enemy dies too
        }
      }
    }
    st.enemies = st.enemies.filter(e => !e.dead && e.y > p.y - 900);

    // --- pickups ---
    for (const k of st.pickups) {
      const rr = k.r + P.r + 6;
      if (dist2(k, p) < rr * rr) {
        k.dead = true;
        if (k.type === 'rescue') { st.rescues++; st.score += 500; subtitle(st.parent || st, 'CIVILIAN RESCUED +500', 1.6); }
        else if (k.type === 'missile') { st.missiles = (st.missiles || 0) + 2; subtitle(st.parent || st, 'Missiles +2', 1); }
        else { p.hp = Math.min(P.hp, p.hp + 25); subtitle(st.parent || st, 'Armor patch +25', 1); }
      }
    }
    st.pickups = st.pickups.filter(k => !k.dead && k.y > p.y - 400);

    // --- boss ---
    if (st.boss && !st.boss.dead) {
      const b = st.boss;
      b.t += dt;
      b.x += b.dir * 60 * dt;
      if (Math.abs(b.x) > R.halfWidth - 50) b.dir *= -1;
      // boss shoots spreads when vulnerable
      if (b.vuln) {
        b.shootT = (b.shootT || 0) - dt;
        if (b.shootT <= 0) {
          b.shootT = 1.4;
          for (let i = -1; i <= 1; i++) st.ebullets.push({ x: b.x, y: b.y - 24, vx: i * 90, vy: -300, dmg: 10, life: 3 });
        }
      }
      // gas attack (Cobalt signature)
      b.gasT -= dt;
      if (b.gasT <= 0) {
        b.gasT = D.MISSIONS[st.missionIdx].boss.gasEvery;
        const gx = (Math.random() * 2 - 1) * (R.halfWidth - 40);
        st.gas.push({ x: gx, y: p.y + 350 + Math.random() * 200, r: 55, t: 4 });
        subtitle(st.parent || st, 'GAS CLOUD — Cobalt signature attack!', 1.8);
      }
      // boss rams
      const rr = b.r + P.r - 6;
      if (dist2(b, p) < rr * rr) hurtPlayer(st, 30, 'GIDEON sideswiped you!');
    }
    // gas clouds drift & damage
    for (const g of st.gas) {
      g.t -= dt; g.y -= 40 * dt;
      if (dist2(g, p) < (g.r + P.r * 0.5) ** 2) hurtPlayer(st, 10, 'Breathing Cobalt gas!');
    }
    st.gas = st.gas.filter(g => g.t > 0);
    if (st.booms) st.booms = st.booms.filter(b => (b.t -= dt) > 0);

    // --- mission completion ---
    const done = m.boss
      ? (st.boss && st.boss.dead)
      : (st.kills >= m.kills && st.rescues >= m.rescues);
    if (st.parent) st.parent.scene = st.scene === 'race' ? 'race' : st.scene;
    if (done && !st.over) {
      st.scene = m.boss ? 'victory' : 'missionComplete'; s.scene = st.scene;
      s.score += st.score;
      s.missionsDone++;
      subtitle(s, 'MISSION COMPLETE\n+' + st.score + ' total score', 4);
    }
    // fail if ran past end without objectives (soft fail -> still completable by backtracking? just allow continue)
    if (!m.boss && p.y >= m.length && !(st.kills >= m.kills && st.rescues >= m.rescues)) {
      // reached end early — keep playing until objectives met (enemies keep coming is wrong; stop spawning)
      // mark reachedEnd so spawner stops adding beyond table anyway
    }
    // cleanup far-behind enemies handled above; far-ahead handled by table window
  }

  function onCoreDown(st) {
    st.coresDestroyed = (st.coresDestroyed || 0) + 1;
    st.score += 1000;
    subtitle(st.parent || st, 'POWER CORE DESTROYED ' + st.coresDestroyed + '/' + st.mission.boss.cores, 2);
    if (st.coresDestroyed >= st.mission.boss.cores && st.boss) {
      st.boss.vuln = true;
      subtitle(st.parent || st, 'GIDEON POWER OFFLINE — WEAPONS FREE!', 3);
    }
  }

  function bossDown(st) {
    st.boss.dead = true; st.score += 5000;
    subtitle(st.parent || st, 'GIDEON DESTROYED +5000', 4);
    st.scene = 'victory'; st.parent.scene = 'victory';
  }

  function nextMission(s) {
    const n = s.missionIdx + 1;
    if (n >= D.MISSIONS.length) { s.scene = 'victory'; return null; }
    return startMission(s, n);
  }

  return { D, newGame, startMission, update, nextMission, spawnBoss, damageEnemy, explode, hurtPlayer };
})();
if (typeof module !== 'undefined') module.exports = SH_SIM;
if (typeof window !== 'undefined') window.SH_SIM = SH_SIM;

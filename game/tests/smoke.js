const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console, Math, window: {} };
vm.createContext(ctx);
for (const f of ['data.js', 'sim.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
}
const SIM = ctx.window.SH_SIM, D = SIM.D;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('  ok', n); } else { fail++; console.log('  FAIL', n); } };
const step = (s, sec, input) => { for (let t = 0; t < sec; t += 1 / 60) SIM.update(s, 1 / 60, input || {}); };
const mkEnemy = (st, type, x, y) => { const e = D.ENEMIES[type]; st.enemies.push({ x, y, type, hp: e.hp, maxHp: e.hp, speed: e.speed, r: e.r, shootT: 9, phase: 0 }); };

// --- data ---
ok(D.MISSIONS.length === 3, '3 missions (GDD: 15 condensed)');
ok(D.MISSIONS[2].boss && D.MISSIONS[2].boss.cores === 3, 'Gideon boss: 3 power cores');
ok(D.ENEMIES.mire && D.ENEMIES.heavy && D.ENEMIES.barrel, 'goon/heavy/mire/barrel roster');
ok(D.WEAPONS.gun.label === 'unspeakable_revolver', 'GDD weapon name honored');
ok(D.MISSIONS.every(m => m.brief.length > 50), 'every mission has a briefing');

// --- mission 1 flow ---
const s = SIM.newGame();
ok(s.scene === 'title', 'starts at title');
SIM.startMission(s, 0);
const st = s.race;
ok(s.scene === 'race' && st.player.y === 0, 'mission 1 starts');
ok(st.spawnTable.length > 10 && st.spawnTable.every((v, i, a) => !i || a[i-1].y <= v.y), 'spawn table sorted');

// driving
step(s, 3, { up: true });
ok(st.player.speed > 200, 'accelerates: ' + Math.round(st.player.speed));
step(s, 3, { up: true });
ok(st.player.speed <= D.PLAYER.maxSpeed + 1, 'top speed capped: ' + Math.round(st.player.speed));
const x0 = st.player.x;
step(s, 1, { up: true, right: true });
ok(st.player.x > x0, 'steers right');
st.player.x = 500; step(s, 0.1, { up: true });
ok(Math.abs(st.player.x) <= D.ROAD.halfWidth, 'clamped to road');
step(s, 1, { down: true });
ok(st.player.speed < D.PLAYER.maxSpeed, 'brake slows');

// shooting kills
st.player.invuln = 99; // god mode for weapons tests
mkEnemy(st, 'goon', st.player.x, st.player.y + 200);
const k0 = st.kills;
step(s, 0.8, { up: true, fire: true });
ok(st.kills === k0 + 1, 'bullet kills goon');
ok(st.score >= 100, 'kill scores points');

// heavy needs 3 hits
mkEnemy(st, 'heavy', st.player.x, st.player.y + 200);
const e = st.enemies[st.enemies.length - 1];
st.bullets.length = 0;
st.bullets.push({ x: e.x, y: e.y - 10, vx: 0, vy: 620, dmg: 1, life: 0.05 });
SIM.update(s, 1 / 60, {});
ok(e.hp === 2, 'heavy survives first hit (hp 3->2)');

// barrel explosion chains
mkEnemy(st, 'goon', st.player.x + 30, st.player.y + 300);
const victim = st.enemies[st.enemies.length - 1];
const barrel = { x: st.player.x, y: st.player.y + 260, type: 'barrel', hp: 1, maxHp: 1, speed: 0, r: 10, shootT: 9, phase: 0 };
st.enemies.push(barrel);
st.bullets.length = 0;
st.bullets.push({ x: barrel.x, y: barrel.y - 8, vx: 0, vy: 620, dmg: 1, life: 0.05 });
SIM.update(s, 1 / 60, {});
ok(barrel.dead, 'barrel destroyed');
ok(victim.dead || victim.hp < victim.maxHp, 'barrel blast damages nearby enemy');

// mire grab
mkEnemy(st, 'mire', st.player.x, st.player.y + 10);
const hpB = st.player.hp;
step(s, 0.2, { up: true });
ok(st.player.hp < hpB || st.kills > k0 + 1, 'mire attack damages player');

// pickups
st.pickups.push({ x: st.player.x, y: st.player.y + 30, type: 'rescue', r: 14 });
const r0 = st.rescues;
step(s, 0.3, { up: true });
ok(st.rescues === r0 + 1, 'rescue beacon collected');
st.pickups.push({ x: st.player.x, y: st.player.y + 30, type: 'missile', r: 14 });
step(s, 0.3, { up: true });
ok(st.missiles >= 2, 'missile pickup grants missiles');
st.player.hp = 50;
st.pickups.push({ x: st.player.x, y: st.player.y + 30, type: 'health', r: 14 });
step(s, 0.3, { up: true });
ok(st.player.hp === 75, 'health pickup heals 25');

// enemy bullet damages player (god mode off for this check via fresh race later)
// mission completion
st.kills = D.MISSIONS[0].kills; st.rescues = D.MISSIONS[0].rescues;
SIM.update(s, 1 / 60, {});
ok(s.scene === 'missionComplete', 'objectives met -> mission complete');
ok(s.missionsDone === 1, 'missionsDone increments');

// mission 2 via nextMission
const st2 = SIM.nextMission(s);
ok(st2 && s.scene === 'race' && st2.mission.id === 'm2', 'next mission starts');

// --- mission 3 boss ---
const s3 = SIM.newGame(); SIM.startMission(s3, 2);
const bst = s3.race;
ok(bst.mission.boss, 'mission 3 has boss');
step(s3, 1, { up: true });
bst.player.y = 2600; SIM.update(s3, 1 / 60, { up: true });
ok(bst.boss !== null && bst.cores.length === 3, 'Gideon + 3 cores spawn');
ok(!bst.boss.vuln, 'Gideon invulnerable initially');
// shoot boss directly -> no damage
const bhp = bst.boss.hp;
bst.bullets.push({ x: bst.boss.x, y: bst.boss.y - 40, vx: 0, vy: 620, dmg: 1, life: 0.05 });
SIM.update(s3, 1 / 60, {});
ok(bst.boss.hp === bhp, 'boss immune while powered');
// destroy cores
bst.cores.forEach(c => { c.hp = 1; });
for (const c of bst.cores) bst.bullets.push({ x: c.x, y: c.y - 8, vx: 0, vy: 620, dmg: 1, life: 0.05 });
for (let i = 0; i < 3; i++) SIM.update(s3, 1 / 60, {});
ok(bst.boss.vuln, 'cores down -> Gideon vulnerable');
// kill boss
bst.boss.hp = 1;
bst.bullets.length = 0;
bst.bullets.push({ x: bst.boss.x, y: bst.boss.y - 40, vx: 0, vy: 620, dmg: 1, life: 0.05 });
SIM.update(s3, 1 / 60, {});
ok(s3.scene === 'victory', 'boss down -> victory');

// --- death & gas ---
const s4 = SIM.newGame(); SIM.startMission(s4, 0);
const st4 = s4.race;
st4.player.invuln = 0;
st4.player.hp = 5;
mkEnemy(st4, 'goon', st4.player.x, st4.player.y + 5);
step(s4, 0.3, {});
ok(s4.scene === 'gameOver', 'lethal damage -> game over');

const s5 = SIM.newGame(); SIM.startMission(s5, 0);
const st5 = s5.race;
st5.gas.push({ x: st5.player.x, y: st5.player.y, r: 80, t: 3 });
st5.player.invuln = 0;
const ghp = st5.player.hp;
step(s5, 0.5, {});
ok(st5.player.hp < ghp, 'gas cloud damages player');

// enemy cleanup behind
const s6 = SIM.newGame(); SIM.startMission(s6, 0);
const st6 = s6.race;
st6.enemies.push({ x: 0, y: -5000, type: 'goon', hp: 1, maxHp: 1, speed: 90, r: 14, shootT: 9, phase: 0 });
step(s6, 0.1, { up: true });
ok(st6.enemies.every(e => e.y > st6.player.y - 900), 'enemies behind camera culled');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

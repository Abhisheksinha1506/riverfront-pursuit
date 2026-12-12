const SH_DATA = {
  // Gideon invulnerable boss (power cores), Mire water enemies, Cobalt gas,
  // unspeakable_revolver weapon page, mission briefings + subtitles.
  MISSIONS: [
    {
      id: 'm1', name: 'MISSION 1 — RIVER PATROL',
      brief: 'Agent. Chicago\'s north river district is crawling with Cobalt\' street muscle. Patrol the grid, thin their numbers, and recover any civilians the drop-ships flagged. The R-20 is yours. Try not to scratch it — the agency pays for those.',
      length: 9000, kills: 8, rescues: 2, enemyMix: ['goon', 'goon', 'heavy'], barrels: 3,
      boss: null,
    },
    {
      id: 'm2', name: 'MISSION 2 — MIRE\'S REACH',
      brief: 'Intelligence confirms it: something is pulling our drivers under near the riverworks. They call it Mire. It climbs out of the water like it owns the street — because it does. Expect ambushes from both sides. Watch the barrels.',
      length: 9000, kills: 10, rescues: 2, enemyMix: ['goon', 'mire', 'heavy', 'barrel'], barrels: 5,
      boss: null,
    },
    {
      id: 'm3', name: 'MISSION 3 — OPERATION GIDEON',
      brief: 'This is it. Gideon — Cobalt\' chief enforcer — is armored like a bank vault and laughing at our ordnance. Standard procedure: find his power feeds and cut them. Three cores, agent. Then put him in the river with the rest.',
      length: 7000, kills: 0, rescues: 0, enemyMix: ['goon', 'mire'], barrels: 2,
      boss: { name: 'GIDEON', hp: 24, cores: 3, gasEvery: 6 },
    },
  ],
  ENEMIES: {
    goon:   { hp: 1, speed: 90,  score: 100, color: '#c0392b', r: 14, label: 'Goons' },
    heavy:  { hp: 3, speed: 55,  score: 250, color: '#7b241c', r: 17, label: 'Heavy' },
    mire: { hp: 2, speed: 130, score: 300, color: '#1a5276', r: 15, label: 'Mire' },
    barrel: { hp: 1, speed: 0,   score: 50,  color: '#b7950b', r: 10, label: 'Barrel' }, // explosive
  },
  WEAPONS: {
    gun:    { dmg: 1, cd: 0.18, speed: 620, label: 'unspeakable_revolver' },
    missile:{ dmg: 3, cd: 0.9,  speed: 420, label: 'missile' },
  },
  PLAYER: { hp: 100, accel: 340, maxSpeed: 330, brake: 500, steer: 3.2, r: 15 },
  ROAD: { halfWidth: 150, scrollOff: 190 }, // road half-width px, camera offset
};
if (typeof module !== 'undefined') module.exports = SH_DATA;
if (typeof window !== 'undefined') window.SH_DATA = SH_DATA;

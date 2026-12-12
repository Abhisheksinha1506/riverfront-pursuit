(() => {
  const cv = document.getElementById('game');
  cv.width = Math.min(560, innerWidth - 20); cv.height = Math.min(780, innerHeight - 20);
  const ctx = cv.getContext('2d');
  let s = SH_SIM.newGame();
  const keys = {};

  function input() {
    return {
      up: !!(keys['w'] || keys['arrowup']),
      down: !!(keys['s'] || keys['arrowdown']),
      left: !!(keys['a'] || keys['arrowleft']),
      right: !!(keys['d'] || keys['arrowright']),
      fire: !!(keys[' '] || keys['spacebar']),
      missile: !!keys['x'],
    };
  }

  function deploy(idx) {
    SH_SIM.startMission(s, idx);
    s.scene = 'briefing'; // show mission card before GO
  }

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase()) || e.key === ' ') e.preventDefault();
    keys[k === ' ' ? ' ' : k] = true;
    keys[e.key.toLowerCase()] = true;

    if (s.scene === 'title' && (k === 'enter' || k === ' ')) { deploy(0); }
    else if (s.scene === 'briefing' && k === 'enter') { s.scene = 'race'; }
    else if (s.scene === 'missionComplete' && k === 'enter') {
      const nxt = SH_SIM.nextMission(s);
      if (nxt) s.scene = 'briefing'; else s.scene = 'victory';
    }
    else if (s.scene === 'victory' && k === 'enter') { s = SH_SIM.newGame(); }
    else if (s.scene === 'gameOver' && k === 'enter') { deploy(s.missionIdx); }
  });
  addEventListener('keyup', e => {
    keys[e.key.toLowerCase()] = false;
    if (e.key === ' ') keys[' '] = false;
  });

  let last = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (s.scene === 'race') SH_SIM.update(s, dt, input());
    SH_RENDER.draw(s, cv);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

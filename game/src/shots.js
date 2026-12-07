'use strict';
/* Adegan screenshot deterministik (?shot=cover|shoot|goal|result):
   render asli game sendiri, disusun agar terbaca sekilas. */
(function () {
  function place(G, team, slot, x, y, face, speed) {
    const p = G.players[team][slot];
    p.x = x; p.y = y; p.face = face;
    p.vx = face * (speed || 0); p.vy = 0;
    p.speedNow = speed || 0;
    p.runPhase = slot * 1.9 + team;
    p.stamina = 0.55 + ((slot * 13 + team * 7) % 40) / 100;
    return p;
  }

  function baseScene(G) {
    G.phase = 'play';
    G.shotFreeze = true;
    G.half = 2;
    G.clock = 29.6;                 /* clock terbaca 67:24 babak 2 */
    G.score = [2, 1];
    G.stats = { shots: [7, 5], passes: [18, 14], saves: [2, 3] };
    SENJA.TEAMS[0].dir = -1;        /* babak 2: Senja menyerang ke kiri */
    SENJA.TEAMS[1].dir = 1;
    G.confetti = [];
    G.banner = null;
    G.power = 0; G.charging = false;
  }

  /* 1 — Cover: match berjalan, dua tim tersebar, bola diperebutkan. */
  function shotCover(G) {
    baseScene(G);
    place(G, 0, 0, 95, 30, -1, 0);          /* kiper Senja (gawang kanan) */
    place(G, 0, 1, 76, 16, -1, 9);
    place(G, 0, 2, 78, 44, -1, 8);
    const carrier = place(G, 0, 3, 56, 33, -1, 13);
    place(G, 0, 4, 34, 20, -1, 12);
    place(G, 1, 0, 5, 30, 1, 0);           /* kiper Malam (gawang kiri) */
    place(G, 1, 1, 22, 40, 1, 9);
    place(G, 1, 2, 26, 15, 1, 10);
    place(G, 1, 3, 50, 27, 1, 14);         /* menekan pembawa bola */
    place(G, 1, 4, 64, 46, 1, 11);
    G.controlled = carrier;
    G.ball.owner = carrier;
    G.ball.x = 54.2; G.ball.y = 33.6; G.ball.z = 0;
    SENJA.match.spawnDust(G, 58, 34, 8);
    G.dust.forEach((d) => { d.life = 0.5; });
  }

  /* 2 — Momen tembakan: power meter penuh, bola naik, kiper melompat. */
  function shotShoot(G) {
    baseScene(G);
    place(G, 0, 0, 95, 31, -1, 0);
    place(G, 0, 1, 72, 14, -1, 8);
    place(G, 0, 2, 74, 47, -1, 7);
    place(G, 0, 3, 44, 44, -1, 11);
    const shooter = place(G, 0, 4, 24, 35, -1, 13);
    const keeper = place(G, 1, 0, 5.5, 33.5, 1, 6);
    keeper.dive = 1;
    place(G, 1, 1, 15, 13, 1, 12);
    place(G, 1, 2, 20, 47, 1, 9);
    place(G, 1, 3, 38, 26, 1, 13);
    place(G, 1, 4, 58, 40, 1, 10);
    G.controlled = shooter;
    G.charging = true;
    G.power = 0.86;
    G.ball.owner = null;
    G.ball.x = 14.5; G.ball.y = 33.8; G.ball.z = 3.4;
    G.ball.vx = -46; G.ball.vy = -1.5; G.ball.spin = 2.2;
    G.ball.trail = [];
    for (let i = 1; i <= 8; i++) {
      G.ball.trail.push({ x: 14.5 + i * 1.55, y: 33.8 + i * 0.16, z: 3.4 - i * 0.34 });
    }
    SENJA.match.spawnDust(G, 25, 36, 9);
    G.dust.forEach((d) => { d.life = 0.5; });
  }

  /* 3 — Perayaan gol: banner besar, confetti, pemain melompat, skor berubah. */
  function shotGoal(G) {
    baseScene(G);
    G.phase = 'goal';
    G.phaseTimer = 2.8;
    G.score = [3, 1];
    G.excitement = 1;
    place(G, 0, 0, 95, 30, -1, 0);
    const a = place(G, 0, 1, 40, 18, -1, 4);
    const b = place(G, 0, 2, 30, 44, -1, 4);
    const c = place(G, 0, 3, 20, 27, -1, 5);
    const d = place(G, 0, 4, 13, 36, -1, 5);
    [a, b, c, d].forEach((p, i) => { p.jump = 0.55 + i * 0.13; p.celebrate = 1; });
    place(G, 1, 0, 5, 34, 1, 0);
    place(G, 1, 1, 24, 14, 1, 3);
    place(G, 1, 2, 28, 48, 1, 3);
    place(G, 1, 3, 46, 34, 1, 4);
    place(G, 1, 4, 62, 22, 1, 4);
    G.controlled = d;
    G.ball.owner = null;
    G.ball.x = 1.6; G.ball.y = 30.8; G.ball.z = 1.2;
    SENJA.match.spawnConfetti(G, 0);
    G.confetti.forEach((cf) => { cf.y = Math.random() * 560; cf.life = 3; });
    SENJA.match.showBanner(G, 'GOOOL!', 'GARUDA SENJA mencetak gol! Skor 3 - 1', 2.8);
    G.banner.until = 2.4;
  }

  /* 4 — Layar hasil akhir di atas lapangan yang masih hidup. */
  function shotResult(G) {
    baseScene(G);
    G.phase = 'fulltime';
    G.score = [3, 1];
    G.excitement = 0.8;
    place(G, 0, 0, 95, 30, -1, 0);
    place(G, 0, 1, 70, 18, -1, 5);
    place(G, 0, 2, 72, 44, -1, 5);
    place(G, 0, 3, 48, 30, -1, 6);
    place(G, 0, 4, 30, 24, -1, 6);
    place(G, 1, 0, 5, 30, 1, 0);
    place(G, 1, 1, 24, 42, 1, 4);
    place(G, 1, 2, 26, 16, 1, 4);
    place(G, 1, 3, 52, 40, 1, 5);
    place(G, 1, 4, 66, 26, 1, 5);
    G.controlled = G.players[0][3];
    G.ball.owner = null;
    G.ball.x = 50; G.ball.y = 30; G.ball.z = 0;
    SENJA.match.spawnConfetti(G, 0);
    G.confetti.forEach((cf) => { cf.y = Math.random() * 620; cf.life = 3; });
  }

  function applyShot(G, name) {
    if (name === 'cover') shotCover(G);
    else if (name === 'shoot') shotShoot(G);
    else if (name === 'goal') shotGoal(G);
    else if (name === 'result') shotResult(G);
    else return false;
    return true;
  }

  SENJA.shots = { applyShot };
})();

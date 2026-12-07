'use strict';
/* Mesin pertandingan: babak, clock, kickoff, gol, perayaan, hasil akhir. */
(function () {
  const { TEAMS, MATCH, PITCH, clamp, dist } = SENJA;

  function createMatch() {
    const players = SENJA.players.createTeams();
    const G = {
      phase: 'title',           /* title | kickoff | play | goal | halftime | fulltime */
      phaseTimer: 0,
      half: 1,
      clock: 0,                 /* detik nyata dalam babak berjalan */
      score: [0, 0],
      players,
      ball: SENJA.ball.createBall(),
      controlled: players[0][4],
      power: 0, charging: false,
      excitement: 0,
      confetti: [],
      dust: [],
      banner: null,
      lastScorer: null,
      paused: false,
      shotFreeze: false,
      stats: { shots: [0, 0], passes: [0, 0], saves: [0, 0] },
      hooks: {},
    };
    G.hooks = {
      aiPass: (p) => passBall(G, p, null),
      aiShoot: (p, power) => shootBall(G, p, power, 0),
      aiTackle: (p, owner) => tackle(G, p, owner),
      keeperDistribute: (keeper) => distribute(G, keeper),
      onSave: (keeper) => {
        G.stats.saves[keeper.team]++;
        G.excitement = Math.max(G.excitement, 0.55);
        SENJA.audio.roar(false);
        showBanner(G, 'TEPISAN KIPEEER!', TEAMS[keeper.team].name + ' selamat dari kebobolan', 1.1);
      },
    };
    SENJA.players.resetToFormation(players, 0);
    SENJA.ball.placeBall(G.ball, 50, 30);
    G.ball.owner = G.controlled;
    return G;
  }

  function showBanner(G, big, small, seconds) {
    G.banner = { big, small, until: seconds, total: seconds };
  }

  function startMatch(G) {
    TEAMS[0].dir = 1; TEAMS[1].dir = -1;
    G.score = [0, 0];
    G.half = 1; G.clock = 0;
    G.stats = { shots: [0, 0], passes: [0, 0], saves: [0, 0] };
    G.players.flat().forEach((p) => { p.stamina = 1; });
    setupKickoff(G, 0);
    SENJA.audio.whistle();
    showBanner(G, 'BABAK 1', 'Garuda Senja menyerang ke kanan — selamat bertanding!', 1.8);
  }

  function setupKickoff(G, kickoffTeam) {
    const taker = SENJA.players.resetToFormation(G.players, kickoffTeam);
    SENJA.ball.placeBall(G.ball, 50, 30);
    G.ball.owner = taker;
    G.ball.lastTouch = taker;
    if (kickoffTeam === 0) G.controlled = taker;
    else G.controlled = nearestOutfielder(G, 0, G.ball.x, G.ball.y);
    G.phase = 'kickoff';
    G.phaseTimer = MATCH.kickoffSeconds;
    G.power = 0; G.charging = false;
  }

  function nearestOutfielder(G, team, x, y) {
    return G.players[team]
      .filter((p) => p.role !== 'GK')
      .sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0];
  }

  /* Oper ke rekan terbaik searah bidikan (atau paling terbuka untuk AI). */
  function passBall(G, passer, aim) {
    if (G.ball.owner !== passer) return false;
    const mates = G.players[passer.team].filter((m) => m !== passer && m.role !== 'GK');
    let best = null, bestScore = -Infinity;
    for (const m of mates) {
      const dx = m.x - passer.x, dy = m.y - passer.y;
      const d = Math.hypot(dx, dy) || 1;
      let score = -d * 0.55 + (dx * TEAMS[passer.team].dir) * 0.9;
      if (aim && (aim.x || aim.y)) {
        const al = Math.hypot(aim.x, aim.y) || 1;
        score += ((dx / d) * (aim.x / al) + (dy / d) * (aim.y / al)) * 26;
      }
      const nearestOpp = Math.min(...G.players[1 - passer.team]
        .map((o) => dist(o.x, o.y, m.x, m.y)));
      score += Math.min(nearestOpp, 14) * 0.8;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (!best) return false;
    const lead = 0.34;
    const tx = best.x + best.vx * lead, ty = best.y + best.vy * lead;
    const d = dist(passer.x, passer.y, tx, ty);
    SENJA.ball.kickBall(G.ball, tx - passer.x, ty - passer.y,
      clamp(15 + d * 0.85, 17, 34), d > 26 ? 4.5 : 0, passer);
    G.ball.intended = best;
    passer.kickCd = 0.35;
    G.stats.passes[passer.team]++;
    SENJA.audio.kick(0.25);
    return true;
  }

  /* Tembakan: arah ke mulut gawang, aimY menggeser bidikan, bola naik. */
  function shootBall(G, shooter, power, aimY) {
    if (G.ball.owner !== shooter) return false;
    const gx = TEAMS[shooter.team].dir > 0 ? PITCH.w : 0;
    const spread = (Math.random() - 0.5) * (2.2 + power * 3.4);
    const ty = clamp(30 + (aimY || 0) * PITCH.goalHalf * 0.95 + spread, 18, 42);
    const speed = 30 + power * 30;
    const lift = 3.5 + power * 8.5;
    SENJA.ball.kickBall(G.ball, gx - shooter.x, ty - shooter.y, speed, lift, shooter);
    G.ball.intended = null;
    shooter.kickCd = 0.5;
    G.stats.shots[shooter.team]++;
    SENJA.audio.kick(0.45 + power * 0.55);
    spawnDust(G, shooter.x, shooter.y, 7);
    return true;
  }

  function tackle(G, tackler, owner) {
    tackler.tackleCd = 1.15;
    const chance = owner.team === 0 ? 0.52 : 0.62;
    if (Math.random() < chance) {
      G.ball.owner = tackler;
      G.ball.lastTouch = tackler;
      G.ball.intended = null;
      owner.kickCd = 0.45;
      if (tackler.team === 0) G.controlled = tackler;
      spawnDust(G, owner.x, owner.y, 6);
      SENJA.audio.kick(0.3);
      return true;
    }
    tackler.vx *= 0.25; tackler.vy *= 0.25;
    return false;
  }

  function distribute(G, keeper) {
    const mates = G.players[keeper.team].filter((m) => m.role === 'MF' || m.role === 'FW');
    const target = mates[(Math.random() * mates.length) | 0];
    SENJA.ball.kickBall(G.ball, target.x - keeper.x, target.y - keeper.y, 33, 9, keeper);
    G.ball.intended = target;
    SENJA.audio.kick(0.6);
  }

  function spawnDust(G, x, y, count) {
    for (let i = 0; i < count; i++) {
      G.dust.push({
        x: x + (Math.random() - 0.5) * 2, y: y + (Math.random() - 0.5) * 1.4,
        vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2,
        life: 0.55 + Math.random() * 0.4, r: 0.5 + Math.random() * 0.8,
      });
    }
  }

  function spawnConfetti(G, teamIndex) {
    const colours = ['#ffd94d', '#f6f1e7', TEAMS[teamIndex].jersey, TEAMS[teamIndex].trim, '#4ea5d9', '#f2994a'];
    for (let i = 0; i < 170; i++) {
      G.confetti.push({
        x: Math.random() * SENJA.W, y: -30 - Math.random() * 260,
        vx: (Math.random() - 0.5) * 46, vy: 66 + Math.random() * 95,
        w: 5 + Math.random() * 7, h: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 9,
        c: colours[(Math.random() * colours.length) | 0],
        life: 3.4,
      });
    }
  }

  function onGoal(G, scoringTeam) {
    G.score[scoringTeam]++;
    G.lastScorer = scoringTeam;
    G.phase = 'goal';
    G.phaseTimer = MATCH.celebrateSeconds;
    G.excitement = 1;
    G.ball.owner = null;
    G.players[scoringTeam].forEach((p, i) => { p.celebrate = 1; p.jump = (i % 3) * 0.22; });
    spawnConfetti(G, scoringTeam);
    SENJA.audio.roar(true);
    SENJA.audio.whistle();
    showBanner(G, 'GOOOL!', TEAMS[scoringTeam].name + ' mencetak gol! Skor ' +
      G.score[0] + ' - ' + G.score[1], MATCH.celebrateSeconds);
  }

  function endHalf(G) {
    if (G.half === 1) {
      G.half = 2; G.clock = 0;
      TEAMS[0].dir = -1; TEAMS[1].dir = 1;   /* tukar sisi */
      G.phase = 'halftime';
      G.phaseTimer = MATCH.halftimeSeconds;
      SENJA.audio.whistle();
      showBanner(G, 'BABAK 2', 'Tukar sisi! Garuda Senja kini menyerang ke kiri', MATCH.halftimeSeconds);
      setupKickoffPositionsOnly(G, 1);
    } else {
      G.phase = 'fulltime';
      G.excitement = G.score[0] >= G.score[1] ? 1 : 0.35;
      if (G.score[0] > G.score[1]) spawnConfetti(G, 0);
      SENJA.audio.finalWhistle();
      SENJA.audio.roar(G.score[0] > G.score[1]);
    }
  }

  function setupKickoffPositionsOnly(G, kickoffTeam) {
    const taker = SENJA.players.resetToFormation(G.players, kickoffTeam);
    SENJA.ball.placeBall(G.ball, 50, 30);
    G.ball.owner = taker;
    G.controlled = nearestOutfielder(G, 0, 50, 30);
  }

  /* Jam laga: 60 detik nyata dipetakan ke 45 menit per babak. */
  function clockText(G) {
    const base = (G.half - 1) * 45 * 60;
    const shown = base + (G.clock / MATCH.halfSeconds) * 45 * 60;
    const mm = Math.floor(shown / 60), ss = Math.floor(shown % 60);
    return String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
  }

  /* Bola bebas: pemain terdekat yang cukup pelan bolanya mengambil alih. */
  function tryPickup(G) {
    const ball = G.ball;
    if (ball.owner || ball.looseTimer > 0) return;
    const speed = Math.hypot(ball.vx, ball.vy);
    let best = null, bestD = Infinity;
    for (const p of G.players.flat()) {
      if (p.kickCd > 0.28) continue;
      const d = dist(p.x, p.y, ball.x, ball.y);
      const reach = p.role === 'GK' ? 2.7 : 2.15;
      if (d < reach && d < bestD) { best = p; bestD = d; }
    }
    if (!best) return;
    if (best.role === 'GK') {
      if (speed > 17) return;               /* terlalu kencang: tepisan yang bekerja */
      ball.owner = best; ball.lastTouch = best; ball.intended = null;
      best.aiThink = 0.85;
      SENJA.audio.roar(false);
      return;
    }
    if (speed > 30 && ball.intended !== best) {
      /* Sentuhan pertama gagal: bola memantul menjauh. */
      ball.vx *= 0.42; ball.vy *= 0.42;
      ball.looseTimer = 0.22;
      return;
    }
    ball.owner = best;
    ball.lastTouch = best;
    ball.intended = null;
    ball.z = 0; ball.vz = 0;
    if (best.team === 0) G.controlled = best;
  }

  function updateParticles(G, dt) {
    G.confetti = G.confetti.filter((c) => {
      c.life -= dt;
      c.x += c.vx * dt + Math.sin(c.life * 5 + c.rot) * 22 * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      return c.life > 0 && c.y < SENJA.H + 24;
    });
    G.dust = G.dust.filter((d) => {
      d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt;
      return d.life > 0;
    });
    G.players.flat().forEach((p) => {
      if (p.jump > 0) p.jump = Math.max(0, p.jump - dt * 1.5);
      if (p.celebrate > 0 && p.jump === 0 && G.phase === 'goal') p.jump = 0.98;
      if (G.phase !== 'goal') p.celebrate = 0;
    });
    G.excitement = Math.max(0, G.excitement - dt * 0.32);
    if (G.banner) {
      G.banner.until -= dt;
      if (G.banner.until <= 0) G.banner = null;
    }
  }

  function updateMatch(G, dt) {
    updateParticles(G, dt);
    if (G.phase === 'title' || G.phase === 'fulltime') return;
    if (G.phase === 'kickoff' || G.phase === 'halftime') {
      G.phaseTimer -= dt;
      if (G.phaseTimer <= 0) {
        G.phase = 'play';
        SENJA.audio.whistle();
      }
      return;
    }
    if (G.phase === 'goal') {
      G.phaseTimer -= dt;
      SENJA.ball.stepBall(G.ball, dt * 0.35);
      /* Jaring menahan bola: redam dan jaga tetap di mulut gawang. */
      G.ball.vx *= Math.max(0, 1 - dt * 7);
      G.ball.vy *= Math.max(0, 1 - dt * 7);
      G.ball.x = clamp(G.ball.x, -1.4, PITCH.w + 1.4);
      if (G.phaseTimer <= 0) setupKickoff(G, 1 - G.lastScorer);
      return;
    }
    /* phase === 'play' */
    G.clock += dt;
    if (G.clock >= MATCH.halfSeconds) { endHalf(G); return; }
    const event = SENJA.ball.stepBall(G.ball, dt);
    if (event === 'goal0') onGoal(G, 1);
    else if (event === 'goal1') onGoal(G, 0);
    else if (event === 'post') {
      SENJA.audio.post();
      G.excitement = Math.max(G.excitement, 0.7);
      showBanner(G, 'KENA TIANG!', 'Bola memantul keluar — nyaris saja!', 1.2);
    }
    tryPickup(G);
  }

  SENJA.match = {
    createMatch, startMatch, setupKickoff, passBall, shootBall, tackle,
    nearestOutfielder, clockText, updateMatch, showBanner, spawnConfetti, spawnDust,
  };
})();

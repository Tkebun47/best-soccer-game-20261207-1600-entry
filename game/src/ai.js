'use strict';
/* Kecerdasan buatan: pressing, menjaga formasi, menggiring, kiper menepis. */
(function () {
  const { TEAMS, PITCH, clamp, dist, lerp } = SENJA;

  /* Gerakkan pemain menuju titik target dengan akselerasi dan stamina. */
  function moveToward(p, tx, ty, dt, sprint) {
    const dx = tx - p.x, dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    const tired = p.stamina < 0.18;
    let top = p.baseSpeed * (sprint && !tired ? 1.42 : 1);
    if (tired) top *= 0.82;
    if (sprint && d > 2 && p.stamina > 0) p.stamina = clamp(p.stamina - dt * 0.17, 0, 1);
    else p.stamina = clamp(p.stamina + dt * 0.075, 0, 1);
    let wantX = 0, wantY = 0;
    if (d > 0.45) {
      const ease = clamp(d / 3.2, 0.25, 1);
      wantX = (dx / d) * top * ease;
      wantY = (dy / d) * top * ease;
    }
    const blend = Math.min(1, dt * 7.5);
    p.vx += (wantX - p.vx) * blend;
    p.vy += (wantY - p.vy) * blend;
    p.x = clamp(p.x + p.vx * dt, 1.2, PITCH.w - 1.2);
    p.y = clamp(p.y + p.vy * dt, 1.2, PITCH.h - 1.2);
    p.speedNow = Math.hypot(p.vx, p.vy);
    if (Math.abs(p.vx) > 1.2) p.face = Math.sign(p.vx);
    p.runPhase += p.speedNow * dt * 1.55;
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    p.kickCd = Math.max(0, p.kickCd - dt);
    if (p.dive !== 0) p.dive *= Math.max(0, 1 - dt * 3.2);
    return d;
  }

  function goalX(teamIndex) { return TEAMS[teamIndex].dir > 0 ? PITCH.w : 0; }
  function ownGoalX(teamIndex) { return TEAMS[teamIndex].dir > 0 ? 0 : PITCH.w; }

  /* Titik formasi yang bergeser mengikuti bola: tim maju saat menyerang. */
  function shiftedHome(p, ball, attacking) {
    const dir = TEAMS[p.team].dir;
    const pull = attacking ? 13 : -6;
    const ballPull = (ball.x - 50) * dir * 0.16;
    return {
      x: clamp(p.homeX + dir * (pull + ballPull), 3, 97),
      y: clamp(lerp(p.homeY, ball.y, 0.22), 3, 57),
    };
  }

  function nearestOpponents(players, p, count) {
    return players[1 - p.team]
      .filter((o) => o.role !== 'GK')
      .sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))
      .slice(0, count);
  }

  /* Kiper: mengikuti garis gawang, keluar menutup sudut, menepis tembakan. */
  function updateKeeper(G, keeper, dt) {
    const ball = G.ball;
    const gx = ownGoalX(keeper.team);
    const out = TEAMS[keeper.team].dir;
    const ballDist = dist(keeper.x, keeper.y, ball.x, ball.y);
    const threat = Math.abs(ball.x - gx) < 30;
    const tx = gx + out * (threat ? 4.6 : 3.1);
    const ty = clamp(30 + (ball.y - 30) * 0.62, 30 - PITCH.goalHalf - 1.5, 30 + PITCH.goalHalf + 1.5);
    if (ball.owner === keeper) {
      moveToward(keeper, gx + out * 7, 30, dt, false);
      keeper.aiThink -= dt;
      if (keeper.aiThink <= 0) {
        keeper.aiThink = 1.2;
        G.hooks.keeperDistribute(keeper);
      }
      return;
    }
    moveToward(keeper, tx, ty, dt, threat && ballDist > 4);
    /* Tepisan: bola kencang menuju gawang yang terjangkau tangan kiper. */
    const speed = Math.hypot(ball.vx, ball.vy);
    const headingIn = (gx === 0 && ball.vx < -8) || (gx === PITCH.w && ball.vx > 8);
    if (!ball.owner && headingIn && speed > 15 && ballDist < 2.6 && ball.z < 6.5) {
      keeper.dive = Math.sign(ball.y - keeper.y) || 1;
      ball.vx = out * (13 + Math.random() * 7);
      ball.vy = (ball.y < 30 ? -1 : 1) * (9 + Math.random() * 8);
      ball.vz = 5;
      ball.lastTouch = keeper;
      G.hooks.onSave(keeper);
    }
  }

  /* Pemilik bola AI: giring ke gawang, hindari lawan, oper atau tembak. */
  function updateBallCarrier(G, p, dt) {
    const ball = G.ball;
    const gx = goalX(p.team);
    const distGoal = dist(p.x, p.y, gx, 30);
    const pressers = nearestOpponents(G.players, p, 1);
    const pressure = pressers.length ? dist(pressers[0].x, pressers[0].y, p.x, p.y) : 99;
    let tx = gx, ty = 30 + (p.y < 30 ? 4 : -4);
    if (pressure < 7 && pressers[0]) {
      ty = clamp(p.y + (p.y < pressers[0].y ? -11 : 11), 4, 56);
      tx = p.x + TEAMS[p.team].dir * 12;
    }
    const sprint = pressure > 9 && p.stamina > 0.35;
    moveToward(p, tx, ty, dt, sprint);
    p.aiThink -= dt;
    if (p.aiThink > 0 || p.kickCd > 0) return;
    p.aiThink = 0.32 + Math.random() * 0.3;
    if (distGoal < 27 && Math.abs(p.y - 30) < 19) {
      G.hooks.aiShoot(p, clamp(1.15 - distGoal / 34, 0.45, 1));
    } else if (pressure < 5.2 && Math.random() < 0.72) {
      G.hooks.aiPass(p);
    } else if (Math.random() < 0.10) {
      G.hooks.aiPass(p);
    }
  }

  /* Satu pemain lapangan AI (bukan yang dikendalikan manusia). */
  function updateOutfielder(G, p, dt) {
    const ball = G.ball;
    const owner = ball.owner;
    if (owner === p) { updateBallCarrier(G, p, dt); return; }
    const myBall = owner && owner.team === p.team;
    const theirBall = owner && owner.team !== p.team;
    const loose = !owner;

    if (loose) {
      const mates = G.players[p.team].filter((m) => m.role !== 'GK' && m !== G.controlled);
      const closest = mates.sort((a, b) =>
        dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y))[0];
      if (closest === p) {
        const lead = 0.22;
        moveToward(p, ball.x + ball.vx * lead, ball.y + ball.vy * lead, dt, true);
        return;
      }
    }
    if (theirBall) {
      /* Pressing: dua terdekat menekan pembawa bola, sisanya goal-side. */
      const mates = G.players[p.team].filter((m) => m.role !== 'GK' && m !== G.controlled);
      const ranked = mates.sort((a, b) =>
        dist(a.x, a.y, owner.x, owner.y) - dist(b.x, b.y, owner.x, owner.y));
      const rank = ranked.indexOf(p);
      const pressCount = Math.abs(owner.x - ownGoalX(p.team)) < 55 ? 2 : 1;
      if (rank < pressCount) {
        const gx = ownGoalX(p.team);
        const tx = lerp(owner.x, gx, 0.16), ty = lerp(owner.y, 30, 0.16);
        moveToward(p, tx, ty, dt, p.stamina > 0.25);
        /* Tackle bersih bila cukup dekat dan cooldown habis. */
        if (dist(p.x, p.y, owner.x, owner.y) < 2.5 && p.tackleCd <= 0) {
          G.hooks.aiTackle(p, owner);
        }
        return;
      }
      const home = shiftedHome(p, ball, false);
      moveToward(p, home.x, home.y, dt, false);
      return;
    }
    /* Tim menguasai bola (atau bola bebas jauh): cari ruang, jaga lebar. */
    const home = shiftedHome(p, ball, !!myBall);
    if (myBall && p.role === 'FW') {
      home.x = clamp(home.x + TEAMS[p.team].dir * 9, 4, 96);
      home.y = clamp(30 + (p.homeY < 30 ? -13 : 13), 4, 56);
    }
    moveToward(p, home.x, home.y, dt, false);
  }

  function updateTeamAI(G, dt) {
    G.players.flat().forEach((p) => {
      if (p === G.controlled) return;
      if (p.role === 'GK') updateKeeper(G, p, dt);
      else updateOutfielder(G, p, dt);
    });
  }

  SENJA.ai = { moveToward, updateTeamAI, goalX, ownGoalX };
})();

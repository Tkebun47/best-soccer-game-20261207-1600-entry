'use strict';
/* SENJA STADION — loop utama: kendali pemain, aksi, render satu frame penuh. */
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const G = SENJA.match.createMatch();
  let time = 0;
  let last = performance.now();

  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  if (shotName) SENJA.shots.applyShot(G, shotName);

  function inside(btn, x, y) {
    return btn && x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h;
  }

  SENJA.input.attachInput(canvas, {
    onMute() { SENJA.audio.toggleMute(); },
    onPause() {
      if (G.phase === 'play' || G.phase === 'kickoff') G.paused = !G.paused;
    },
    onConfirm() {
      if (G.phase === 'title' || G.phase === 'fulltime') SENJA.match.startMatch(G);
    },
    onSwitch() { switchPlayer(); },
    onClick(x, y) {
      if (G.phase === 'title' && inside(G.titleButton, x, y)) SENJA.match.startMatch(G);
      else if (G.phase === 'fulltime' && inside(G.resultButton, x, y)) SENJA.match.startMatch(G);
    },
  });

  /* Ganti pemain aktif: rekan terdekat berikutnya ke bola. */
  function switchPlayer() {
    if (G.phase !== 'play') return;
    const mates = G.players[0]
      .filter((p) => p.role !== 'GK' && p !== G.controlled)
      .sort((a, b) => SENJA.dist(a.x, a.y, G.ball.x, G.ball.y) -
                      SENJA.dist(b.x, b.y, G.ball.x, G.ball.y));
    if (mates.length && G.ball.owner !== G.controlled) G.controlled = mates[0];
  }

  /* Pemain yang dikendalikan manusia: gerak, sprint, oper, tackle, tembak. */
  function updateControlled(dt) {
    const p = G.controlled;
    const move = SENJA.input.moveVector();
    const sprint = SENJA.input.sprinting() && (move.x || move.y);
    const tx = p.x + move.x * 30, ty = p.y + move.y * 30;
    if (move.x || move.y) SENJA.ai.moveToward(p, tx, ty, dt, sprint);
    else SENJA.ai.moveToward(p, p.x, p.y, dt, false);
    if (sprint && p.speedNow > 15 && Math.random() < 0.5) {
      SENJA.match.spawnDust(G, p.x, p.y, 1);
    }

    if (G.phase !== 'play') return;
    const owner = G.ball.owner;

    /* Oper bila menguasai, tackle/pressing bila lawan menguasai. */
    if (SENJA.input.passPressed()) {
      if (owner === p) {
        SENJA.match.passBall(G, p, move);
      } else if (owner && owner.team === 1 &&
                 SENJA.dist(p.x, p.y, owner.x, owner.y) < 3.1 && p.tackleCd <= 0) {
        SENJA.match.tackle(G, p, owner);
      }
    }

    /* Tahan untuk mengisi tenaga, lepas untuk menembak. */
    if (owner === p && SENJA.input.shootHeld()) {
      G.charging = true;
      G.power = SENJA.clamp(G.power + dt * 1.35, 0, 1);
    } else if (G.charging) {
      if (owner === p) SENJA.match.shootBall(G, p, 0.25 + G.power * 0.75, move.y);
      G.charging = false;
      G.power = 0;
    }
  }

  function update(dt) {
    time += dt;
    if (G.shotFreeze) {
      /* Mode screenshot: visual hidup (penonton/confetti), simulasi beku. */
      G.confetti.forEach((c) => {
        c.y += c.vy * dt * 0.55;
        c.x += Math.sin(time * 3 + c.rot) * 14 * dt;
        c.rot += c.vr * dt;
        if (c.y > SENJA.H + 20) c.y = -20;
      });
      if (G.banner) G.banner.until = Math.max(G.banner.until, 1.2);
      return;
    }
    if (G.paused) return;
    if (G.phase === 'play' || G.phase === 'kickoff') {
      updateControlled(dt);
      SENJA.ai.updateTeamAI(G, dt);
    } else if (G.phase === 'goal' || G.phase === 'halftime' || G.phase === 'fulltime') {
      G.players.flat().forEach((p) => {
        p.speedNow *= Math.max(0, 1 - dt * 4);
        p.vx *= Math.max(0, 1 - dt * 4);
        p.vy *= Math.max(0, 1 - dt * 4);
      });
    }
    SENJA.match.updateMatch(G, dt);
    SENJA.input.endFrame();
  }

  /* Gambar satu frame: latar, gawang jauh, pemain+bola urut kedalaman, HUD. */
  function render() {
    const excitement = G.phase === 'goal' || G.phase === 'fulltime' ? 1 : G.excitement;
    SENJA.pitch.drawBackdrop(ctx, time, excitement);
    SENJA.pitch.drawGoal(ctx, 0);
    SENJA.pitch.drawGoal(ctx, 1);
    SENJA.hud.drawDust(ctx, G);
    const drawables = G.players.flat().map((p) => ({ y: p.y, player: p }));
    drawables.push({ y: G.ball.y + 0.01, ball: true });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) {
      if (d.ball) SENJA.ball.drawBall(ctx, G.ball);
      else SENJA.players.drawPlayer(ctx, d.player, { active: d.player === G.controlled && G.phase !== 'title', t: time });
    }
    SENJA.pitch.drawVignette(ctx, time);
    SENJA.hud.drawConfetti(ctx, G);
    if (G.phase !== 'title') {
      SENJA.hud.drawScoreboard(ctx, G);
      SENJA.hud.drawPowerAndStamina(ctx, G, time);
      SENJA.hud.drawControlsHint(ctx, G);
    }
    SENJA.hud.drawBanner(ctx, G);
    if (G.phase === 'title') SENJA.hud.drawTitle(ctx, G, time);
    if (G.phase === 'fulltime') SENJA.hud.drawResult(ctx, G, time);
    if (G.paused) SENJA.hud.drawPaused(ctx);
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* Kait play-test otomatis (tidak dipakai saat bermain normal). */
  window.__senja = { G, start: () => SENJA.match.startMatch(G) };
})();

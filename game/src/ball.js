'use strict';
/* Bola: fisika gesek, pantulan papan/tiang, tendangan naik, gambar + jejak. */
(function () {
  const { PITCH, toScreen, depthScale, clamp } = SENJA;

  function createBall() {
    return {
      x: 50, y: 30, z: 0, vx: 0, vy: 0, vz: 0,
      owner: null, lastTouch: null, spin: 0, trail: [], looseTimer: 0,
    };
  }

  function placeBall(ball, x, y) {
    ball.x = x; ball.y = y; ball.z = 0;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    ball.trail.length = 0;
  }

  /* Tendang bola ke arah (dx,dy) dengan kecepatan dan angkatan z. */
  function kickBall(ball, dx, dy, speed, lift, kicker) {
    const len = Math.hypot(dx, dy) || 1;
    ball.vx = (dx / len) * speed;
    ball.vy = (dy / len) * speed;
    ball.vz = lift || 0;
    ball.owner = null;
    ball.lastTouch = kicker || null;
    ball.looseTimer = 0.16;
    ball.trail.length = 0;
  }

  /* Satu langkah fisika; mengembalikan 'goal0' | 'goal1' | 'post' | null.
     goal0 = bola masuk gawang kiri (tim 1 mencetak), goal1 sebaliknya. */
  function stepBall(ball, dt) {
    if (ball.owner) {
      const o = ball.owner;
      const ahead = 1.55;
      const tx = o.x + (o.vx !== 0 || o.vy !== 0 ? o.vx : o.face * 6) / 6 * ahead;
      const ty = o.y + o.vy / 6 * ahead;
      ball.x += (clamp(tx, 0.6, PITCH.w - 0.6) - ball.x) * Math.min(1, dt * 14);
      ball.y += (clamp(ty, 0.6, PITCH.h - 0.6) - ball.y) * Math.min(1, dt * 14);
      ball.z = Math.max(0, ball.z - dt * 22);
      ball.vx = o.vx; ball.vy = o.vy;
      ball.spin += o.speedNow * dt * 2.4;
      return null;
    }
    ball.looseTimer = Math.max(0, ball.looseTimer - dt);
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.z > 0 || ball.vz > 0) {
      ball.z += ball.vz * dt;
      ball.vz -= 46 * dt;
      if (ball.z <= 0) { ball.z = 0; ball.vz = Math.abs(ball.vz) > 7 ? -ball.vz * 0.42 : 0; }
    }
    const friction = ball.z > 0.4 ? 0.35 : 1.55;
    const damp = Math.exp(-friction * dt);
    ball.vx *= damp; ball.vy *= damp;
    if (Math.hypot(ball.vx, ball.vy) < 0.35 && ball.z === 0) { ball.vx = 0; ball.vy = 0; }
    ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 2.2;

    /* Jejak kecepatan untuk tembakan keras. */
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 26) {
      ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
      if (ball.trail.length > 9) ball.trail.pop();
    } else if (ball.trail.length) ball.trail.pop();

    /* Papan pantul sisi lapangan (aturan arcade yang jelas). */
    if (ball.y < 0.7) { ball.y = 0.7; ball.vy = Math.abs(ball.vy) * 0.72; }
    if (ball.y > PITCH.h - 0.7) { ball.y = PITCH.h - 0.7; ball.vy = -Math.abs(ball.vy) * 0.72; }

    /* Garis gawang: masuk mulut gawang = gol, kena tiang = pantul. */
    const inMouth = Math.abs(ball.y - 30) < PITCH.goalHalf;
    const nearPost = Math.abs(Math.abs(ball.y - 30) - PITCH.goalHalf) < 0.55;
    if (ball.x < 0.4) {
      if (inMouth && ball.z < 7.5) return 'goal0';
      if (nearPost && ball.vx < -6) { ball.x = 0.4; ball.vx = Math.abs(ball.vx) * 0.62; return 'post'; }
      ball.x = 0.4; ball.vx = Math.abs(ball.vx) * 0.72;
    }
    if (ball.x > PITCH.w - 0.4) {
      if (inMouth && ball.z < 7.5) return 'goal1';
      if (nearPost && ball.vx > 6) { ball.x = PITCH.w - 0.4; ball.vx = -Math.abs(ball.vx) * 0.62; return 'post'; }
      ball.x = PITCH.w - 0.4; ball.vx = -Math.abs(ball.vx) * 0.72;
    }
    return null;
  }

  function drawBall(ctx, ball) {
    const s = toScreen(ball.x, ball.y);
    const k = depthScale(ball.y);
    const r = 10 * k;
    /* Jejak tembakan. */
    ball.trail.forEach((pt, i) => {
      const p = toScreen(pt.x, pt.y);
      ctx.fillStyle = `rgba(255,240,200,${0.42 - i * 0.042})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y - pt.z * 3.4 * k, r * (1 - i * 0.07), 0, Math.PI * 2);
      ctx.fill();
    });
    /* Bayangan menyusut saat bola naik. */
    const liftPx = ball.z * 3.4 * k;
    ctx.fillStyle = 'rgba(6,26,14,0.40)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 2 * k, r * (1 - Math.min(0.45, ball.z * 0.05)), r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    const cy = s.y - r * 0.8 - liftPx;
    const g = ctx.createRadialGradient(s.x - r * 0.35, cy - r * 0.4, r * 0.2, s.x, cy, r * 1.15);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.75, '#eef1f4');
    g.addColorStop(1, '#b9c2cc');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(s.x, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(30,36,48,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    /* Panel hitam berputar mengikuti gelindingan. */
    ctx.save();
    ctx.beginPath(); ctx.arc(s.x, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#1d2430';
    for (let i = 0; i < 5; i++) {
      const a = ball.spin + i * (Math.PI * 2 / 5);
      const px = s.x + Math.cos(a) * r * 0.62;
      const py = cy + Math.sin(a) * r * 0.62;
      ctx.beginPath();
      for (let v = 0; v < 5; v++) {
        const va = a + v * (Math.PI * 2 / 5);
        const vx = px + Math.cos(va) * r * 0.30;
        const vy = py + Math.sin(va) * r * 0.30;
        if (v === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(s.x, cy, r * 0.30, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  SENJA.ball = { createBall, placeBall, kickBall, stepBall, drawBall };
})();

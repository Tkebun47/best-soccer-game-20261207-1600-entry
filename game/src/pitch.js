'use strict';
/* Latar stadion senja: langit, tribun penonton, lampu sorot, rumput, garis, gawang. */
(function () {
  const { W, H, PITCH, VIEW, toScreen, lerp, clamp } = SENJA;

  /* Penonton dibuat sekali (deterministik) supaya tribun terasa hidup. */
  const crowd = [];
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const CROWD_COLOURS = ['#f2c14e', '#e4572e', '#f6f1e7', '#7fb069', '#4ea5d9', '#d92632', '#f4a6c0', '#2a9d8f'];
  for (let row = 0; row < 7; row++) {
    for (let i = 0; i < 150; i++) {
      crowd.push({
        x: 70 + rnd() * (W - 140),
        y: 90 + row * 11.5 + rnd() * 4,
        r: 3.4 + rnd() * 2.2,
        c: CROWD_COLOURS[(rnd() * CROWD_COLOURS.length) | 0],
        phase: rnd() * Math.PI * 2,
        home: rnd() < 0.55,
      });
    }
  }
  const flags = [];
  for (let i = 0; i < 9; i++) flags.push({ x: 130 + i * 128, y: 74 + (i % 2) * 8, home: i % 2 === 0, phase: i * 0.9 });

  function drawSky(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, 230);
    g.addColorStop(0, '#241047');
    g.addColorStop(0.45, '#5b2a72');
    g.addColorStop(0.78, '#c94f4f');
    g.addColorStop(1, '#f2994a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 240);
    /* Matahari senja rendah di tengah, di belakang tribun. */
    const sun = ctx.createRadialGradient(640, 196, 6, 640, 196, 150);
    sun.addColorStop(0, 'rgba(255,214,140,0.95)');
    sun.addColorStop(0.25, 'rgba(255,160,90,0.55)');
    sun.addColorStop(1, 'rgba(255,140,80,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(440, 30, 400, 210);
    ctx.fillStyle = '#ffd98c';
    ctx.beginPath(); ctx.arc(640, 198, 30, 0, Math.PI * 2); ctx.fill();
    /* Bintang awal malam + awan tipis melayang. */
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 46; i++) {
      const sx = (i * 173) % W, sy = 8 + ((i * 61) % 66);
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + i));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(70,32,96,0.55)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 330 + t * (4 + i * 2)) % (W + 260)) - 130;
      const cy = 30 + i * 17;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 86, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 52, cy + 5, 58, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    /* Siluet atap kampung + menara air di kejauhan. */
    ctx.fillStyle = '#2c1749';
    ctx.beginPath();
    ctx.moveTo(0, 96);
    const roofs = [38, 62, 48, 78, 55, 88, 60, 72, 44, 66, 52, 80, 58, 46, 70, 54];
    roofs.forEach((hgt, i) => {
      const x = i * 84;
      ctx.lineTo(x + 20, 96 - hgt * 0.42);
      ctx.lineTo(x + 42, 96 - hgt * 0.62);
      ctx.lineTo(x + 64, 96 - hgt * 0.42);
      ctx.lineTo(x + 84, 96);
    });
    ctx.lineTo(W, 120); ctx.lineTo(0, 120);
    ctx.closePath(); ctx.fill();
  }

  function drawStands(ctx, t, excitement) {
    /* Badan tribun. */
    const g = ctx.createLinearGradient(0, 78, 0, 196);
    g.addColorStop(0, '#3d2066');
    g.addColorStop(1, '#241040');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(36, 196); ctx.lineTo(76, 82); ctx.lineTo(W - 76, 82); ctx.lineTo(W - 36, 196);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#180a30';
    ctx.fillRect(60, 76, W - 120, 10);
    /* Penonton bergoyang; saat gol mereka melompat. */
    const jump = excitement > 0 ? Math.abs(Math.sin(t * 9)) * 7 * excitement : 0;
    for (const fan of crowd) {
      const sway = Math.sin(t * 2.1 + fan.phase) * 1.6;
      const lift = fan.home ? jump * (0.5 + 0.5 * Math.sin(fan.phase)) : jump * 0.25;
      ctx.fillStyle = fan.c;
      ctx.beginPath();
      ctx.arc(fan.x + sway, fan.y - lift, fan.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(fan.x + sway - fan.r * 0.8, fan.y - lift + fan.r * 0.7, fan.r * 1.6, fan.r * 1.1);
    }
    /* Bendera dua kubu berkibar di atas tribun. */
    for (const flag of flags) {
      const team = SENJA.TEAMS[flag.home ? 0 : 1];
      ctx.strokeStyle = '#d8d2e8'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(flag.x, flag.y + 26); ctx.lineTo(flag.x, flag.y - 14); ctx.stroke();
      for (let s = 0; s < 2; s++) {
        ctx.fillStyle = team.flag[s];
        ctx.beginPath();
        const wob = Math.sin(t * 6 + flag.phase + s) * 3.4;
        ctx.moveTo(flag.x, flag.y - 14 + s * 8);
        ctx.quadraticCurveTo(flag.x + 17, flag.y - 16 + s * 8 + wob, flag.x + 34, flag.y - 12 + s * 8 + wob * 1.5);
        ctx.lineTo(flag.x + 34, flag.y - 5 + s * 8 + wob * 1.5);
        ctx.quadraticCurveTo(flag.x + 17, flag.y - 8 + s * 8 + wob, flag.x, flag.y - 6 + s * 8);
        ctx.closePath(); ctx.fill();
      }
    }
    /* Papan iklan orisinal di kaki tribun. */
    const boards = [
      ['KOPI SENJA', '#f2994a', '#2c1749'], ['SATE MADURA ASLI', '#f6f1e7', '#9e1420'],
      ['BENGKEL JAYA', '#ffd94d', '#122a73'], ['WARUNG BU TINI', '#19c37d', '#0c2b1d'],
      ['ES TEH KAMPUNG', '#4ea5d9', '#ffffff'], ['TOKO BERKAH', '#f4a6c0', '#5b2a72'],
    ];
    boards.forEach((b, i) => {
      const x = 92 + i * 186, y = 171;
      ctx.fillStyle = b[1];
      ctx.fillRect(x, y, 178, 21);
      ctx.fillStyle = b[2];
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b[0], x + 89, y + 11);
    });
  }

  function drawFloodlight(ctx, x, y, aimX, t) {
    ctx.strokeStyle = '#1c1033'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x, y + 150); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = '#241040';
    ctx.fillRect(x - 34, y - 20, 68, 30);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      const flicker = 0.9 + 0.1 * Math.sin(t * 23 + c * 3 + r * 7);
      ctx.fillStyle = `rgba(255,244,196,${flicker})`;
      ctx.beginPath(); ctx.arc(x - 24 + c * 16, y - 12 + r * 14, 5.4, 0, Math.PI * 2); ctx.fill();
    }
    const cone = ctx.createLinearGradient(x, y, aimX, 620);
    cone.addColorStop(0, 'rgba(255,238,180,0.30)');
    cone.addColorStop(1, 'rgba(255,238,180,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(x - 30, y + 8); ctx.lineTo(x + 30, y + 8);
    ctx.lineTo(aimX + 250, 660); ctx.lineTo(aimX - 250, 660);
    ctx.closePath(); ctx.fill();
  }

  function pitchPath(ctx) {
    const a = toScreen(0, 0), b = toScreen(PITCH.w, 0);
    const c = toScreen(PITCH.w, PITCH.h), d = toScreen(0, PITCH.h);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath();
  }

  function drawGrass(ctx) {
    /* Apron gelap di sekeliling lapangan. */
    ctx.fillStyle = '#173d24';
    ctx.fillRect(0, 194, W, H - 194);
    pitchPath(ctx);
    const g = ctx.createLinearGradient(0, VIEW.farY, 0, VIEW.nearY);
    g.addColorStop(0, '#2e7d46');
    g.addColorStop(0.55, '#359754');
    g.addColorStop(1, '#2a7a41');
    ctx.fillStyle = g; ctx.fill();
    /* Garis rumput dua warna mengikuti perspektif. */
    ctx.save(); pitchPath(ctx); ctx.clip();
    for (let i = 0; i < 10; i++) {
      if (i % 2) continue;
      const a = toScreen(i * 10, 0), b = toScreen(i * 10 + 10, 0);
      const c = toScreen(i * 10 + 10, PITCH.h), d = toScreen(i * 10, PITCH.h);
      ctx.fillStyle = 'rgba(255,255,220,0.075)';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
      ctx.closePath(); ctx.fill();
    }
    /* Genangan cahaya sorot di tengah lapangan. */
    const glow = ctx.createRadialGradient(640, 430, 60, 640, 430, 560);
    glow.addColorStop(0, 'rgba(255,246,200,0.16)');
    glow.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 180, W, 540);
    /* Bintik rumput halus. */
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    for (let i = 0; i < 260; i++) {
      const gx = (i * 389) % W, gy = 205 + ((i * 211) % 455);
      ctx.fillRect(gx, gy, 3, 1.6);
    }
    ctx.restore();
  }

  function line(ctx, x1, y1, x2, y2, width) {
    const a = toScreen(x1, y1), b = toScreen(x2, y2);
    ctx.lineWidth = width || 3;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }

  function drawMarkings(ctx) {
    ctx.strokeStyle = 'rgba(250,252,246,0.92)';
    ctx.lineCap = 'round';
    pitchPath(ctx); ctx.lineWidth = 3.4; ctx.stroke();
    line(ctx, 50, 0, 50, PITCH.h, 3);
    /* Lingkaran tengah digambar sebagai elips perspektif. */
    const c = toScreen(50, 30);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 104, 52, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(250,252,246,0.95)';
    ctx.beginPath(); ctx.arc(c.x, c.y, 4, 0, Math.PI * 2); ctx.fill();
    /* Kotak penalti + titik penalti + busur, dua sisi. */
    [0, 1].forEach((side) => {
      const gx = side ? PITCH.w : 0, dir = side ? -1 : 1;
      const bx = gx + dir * PITCH.boxW;
      const y0 = 30 - PITCH.boxH / 2, y1 = 30 + PITCH.boxH / 2;
      line(ctx, gx, y0, bx, y0, 3); line(ctx, bx, y0, bx, y1, 3); line(ctx, bx, y1, gx, y1, 3);
      const sx = gx + dir * 6;
      line(ctx, gx, 22.5, sx, 22.5, 2.6); line(ctx, sx, 22.5, sx, 37.5, 2.6); line(ctx, sx, 37.5, gx, 37.5, 2.6);
      const spot = toScreen(gx + dir * PITCH.spotX, 30);
      ctx.beginPath(); ctx.arc(spot.x, spot.y, 3.6, 0, Math.PI * 2); ctx.fill();
      const arcC = toScreen(bx, 30);
      ctx.beginPath();
      ctx.ellipse(arcC.x, arcC.y, 42, 30, 0, side ? Math.PI * 0.62 : -Math.PI * 0.38,
        side ? Math.PI * 1.38 : Math.PI * 0.38);
      ctx.stroke();
    });
    /* Sudut lapangan: bendera kecil. */
    [[0, 0], [100, 0], [0, 60], [100, 60]].forEach(([x, y], i) => {
      const p = toScreen(x, y);
      ctx.strokeStyle = '#f6f1e7'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 22); ctx.stroke();
      ctx.fillStyle = i % 2 ? '#ffd94d' : '#d92632';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 22); ctx.lineTo(p.x + 14, p.y - 17); ctx.lineTo(p.x, p.y - 12);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(250,252,246,0.92)';
    });
  }

  /* Gawang: tiang putih, mistar, jaring miring ke belakang. */
  function drawGoal(ctx, side) {
    const gx = side ? PITCH.w : 0, out = side ? 1 : -1;
    const top = toScreen(gx, 30 - PITCH.goalHalf);
    const bot = toScreen(gx, 30 + PITCH.goalHalf);
    const depth = 30, lift = 46;
    const backTop = { x: top.x + out * depth, y: top.y - lift + 10 };
    const backBot = { x: bot.x + out * depth, y: bot.y - lift + 16 };
    ctx.fillStyle = 'rgba(240,246,255,0.20)';
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - lift); ctx.lineTo(backTop.x, backTop.y);
    ctx.lineTo(backBot.x, backBot.y); ctx.lineTo(bot.x, bot.y - lift);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(240,246,255,0.5)'; ctx.lineWidth = 1.1;
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      ctx.beginPath();
      ctx.moveTo(lerp(top.x, bot.x, t), lerp(top.y, bot.y, t) - lift);
      ctx.lineTo(lerp(backTop.x, backBot.x, t), lerp(backTop.y, backBot.y, t));
      ctx.stroke();
    }
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      ctx.beginPath();
      ctx.moveTo(lerp(top.x, backTop.x, t), lerp(top.y - lift, backTop.y, t));
      ctx.lineTo(lerp(bot.x, backBot.x, t), lerp(bot.y - lift, backBot.y, t));
      ctx.stroke();
    }
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(top.x, top.y); ctx.lineTo(top.x, top.y - lift);
    ctx.lineTo(bot.x, bot.y - lift); ctx.lineTo(bot.x, bot.y);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - lift); ctx.lineTo(backTop.x, backTop.y);
    ctx.moveTo(bot.x, bot.y - lift); ctx.lineTo(backBot.x, backBot.y);
    ctx.stroke();
  }

  function drawBackdrop(ctx, t, excitement) {
    drawSky(ctx, t);
    drawStands(ctx, t, excitement);
    drawGrass(ctx);
    drawMarkings(ctx);
    drawFloodlight(ctx, 66, 64, 330, t);
    drawFloodlight(ctx, W - 66, 64, W - 330, t);
  }

  function drawVignette(ctx, t) {
    const g = ctx.createRadialGradient(640, 380, 340, 640, 380, 820);
    g.addColorStop(0, 'rgba(10,4,24,0)');
    g.addColorStop(1, 'rgba(10,4,24,0.42)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.028)';
    for (let i = 0; i < 90; i++) {
      const gx = (i * 733 + ((t * 60) | 0) * 37) % W;
      const gy = (i * 419 + ((t * 60) | 0) * 91) % H;
      ctx.fillRect(gx, gy, 1.6, 1.6);
    }
  }

  SENJA.pitch = { drawBackdrop, drawGoal, drawVignette, clamp };
})();

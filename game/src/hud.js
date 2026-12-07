'use strict';
/* HUD: papan skor kayu bercahaya, power meter, stamina, banner, layar judul/hasil. */
(function () {
  const { W, H, TEAMS, clamp, toScreen, depthScale } = SENJA;

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* Papan skor di atas: nama tim, skor besar, clock dan babak. */
  function drawScoreboard(ctx, G) {
    const w = 648, h = 64, x = (W - w) / 2, y = 9;
    ctx.fillStyle = 'rgba(20,10,36,0.88)';
    roundedRect(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = '#f2994a'; ctx.lineWidth = 2.4;
    roundedRect(ctx, x, y, w, h, 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,217,77,0.35)'; ctx.lineWidth = 1;
    roundedRect(ctx, x + 5, y + 5, w - 10, h - 10, 10); ctx.stroke();
    /* Lampu kecil di sekeliling papan. */
    for (let i = 0; i < 18; i++) {
      const lx = x + 16 + i * ((w - 32) / 17);
      ctx.fillStyle = i % 2 ? '#ffd94d' : '#f2994a';
      ctx.beginPath(); ctx.arc(lx, y + 4, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(lx, y + h - 4, 2.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textBaseline = 'middle';
    /* Tim kiri + kanan dengan blok warna jersey. */
    [[0, x + 18, 'left'], [1, x + w - 18, 'right']].forEach(([ti, tx, align]) => {
      const team = TEAMS[ti];
      ctx.fillStyle = team.jersey;
      const bx = align === 'left' ? tx : tx - 30;
      roundedRect(ctx, bx, y + 15, 30, 32, 6); ctx.fill();
      ctx.fillStyle = team.trim;
      ctx.fillRect(bx, y + 21, 30, 4);
      ctx.fillStyle = '#f6f1e7';
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.textAlign = align;
      const nameX = align === 'left' ? tx + 40 : tx - 40;
      ctx.fillText(team.name, nameX, y + 25);
      ctx.fillStyle = 'rgba(246,241,231,0.62)';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText('TEMBAKAN ' + G.stats.shots[ti], nameX, y + 45);
    });
    /* Skor + clock di tengah. */
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 38px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(G.score[0] + ' - ' + G.score[1], W / 2, y + 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 15px ui-monospace, monospace';
    const clock = G.phase === 'fulltime' ? '90:00' : SENJA.match.clockText(G);
    ctx.fillText(clock + '  ·  BABAK ' + G.half, W / 2, y + 50);
  }

  /* Meter tenaga tembakan di atas pemain aktif + stamina di bawahnya. */
  function drawPowerAndStamina(ctx, G, t) {
    const p = G.controlled;
    if (!p) return;
    const s = toScreen(p.x, p.y);
    const k = depthScale(p.y);
    if (G.charging || G.power > 0.02) {
      const w = 86, x = s.x - w / 2, y = s.y - 104 * k;
      ctx.fillStyle = 'rgba(16,8,30,0.82)';
      roundedRect(ctx, x - 4, y - 17, w + 8, 30, 8); ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.font = '900 11px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('TENAGA TEMBAKAN', s.x, y - 8);
      const grad = ctx.createLinearGradient(x, 0, x + w, 0);
      grad.addColorStop(0, '#19c37d'); grad.addColorStop(0.6, '#ffd94d'); grad.addColorStop(1, '#d92632');
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      roundedRect(ctx, x, y, w, 9, 4); ctx.fill();
      ctx.fillStyle = grad;
      roundedRect(ctx, x, y, Math.max(6, w * clamp(G.power, 0, 1)), 9, 4); ctx.fill();
    }
    /* Stamina pemain aktif: batang kecil di bawah cincin. */
    const w = 54, x = s.x - w / 2, y = s.y + 13 * k;
    ctx.fillStyle = 'rgba(10,20,14,0.72)';
    roundedRect(ctx, x - 2, y - 2, w + 4, 10, 5); ctx.fill();
    ctx.fillStyle = p.stamina < 0.2 ? '#e4572e' : '#7fb069';
    roundedRect(ctx, x, y, Math.max(4, w * p.stamina), 6, 3); ctx.fill();
  }

  function drawControlsHint(ctx, G) {
    if (G.phase === 'title' || G.phase === 'fulltime') return;
    ctx.fillStyle = 'rgba(16,8,30,0.66)';
    roundedRect(ctx, 18, H - 40, 742, 30, 9); ctx.fill();
    ctx.fillStyle = 'rgba(246,241,231,0.92)';
    ctx.font = '700 13.5px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('WASD/panah gerak · Shift sprint · J/klik oper/tackle · tahan K/spasi tembak · L ganti pemain · M suara', 30, H - 24);
    ctx.fillStyle = 'rgba(16,8,30,0.66)';
    roundedRect(ctx, W - 252, H - 40, 234, 30, 9); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.textAlign = 'center';
    const owner = G.ball.owner;
    const label = !owner ? 'BOLA BEBAS — REBUT!'
      : owner.team === 0 ? 'KAMU MENGUASAI BOLA'
      : 'LAWAN MENGUASAI BOLA — PRESSING!';
    ctx.fillText(label, W - 135, H - 24);
  }

  function drawBanner(ctx, G) {
    if (!G.banner) return;
    const b = G.banner;
    const age = b.total - b.until;
    const pop = clamp(age / 0.22, 0, 1);
    const scale = 0.7 + 0.3 * (1 - Math.pow(1 - pop, 3));
    const fade = clamp(b.until / 0.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(W / 2, 252);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 92px system-ui, sans-serif';
    ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(36,16,64,0.92)';
    ctx.strokeText(b.big, 0, 0);
    const grad = ctx.createLinearGradient(0, -46, 0, 46);
    grad.addColorStop(0, '#fff3c4'); grad.addColorStop(0.55, '#ffd94d'); grad.addColorStop(1, '#f2994a');
    ctx.fillStyle = grad;
    ctx.fillText(b.big, 0, 0);
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeText(b.small, 0, 62);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.small, 0, 62);
    ctx.restore();
  }

  function drawConfetti(ctx, G) {
    for (const c of G.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.c;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
  }

  function drawDust(ctx, G) {
    for (const d of G.dust) {
      const s = toScreen(d.x, d.y);
      ctx.fillStyle = `rgba(232,220,190,${clamp(d.life, 0, 0.55)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y - 3, d.r * 7 * depthScale(d.y), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function bigButton(ctx, x, y, w, h, label, t) {
    const pulse = 1 + Math.sin(t * 4) * 0.02;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(pulse, pulse);
    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, '#e4572e'); grad.addColorStop(1, '#b81f2d');
    ctx.fillStyle = grad;
    roundedRect(ctx, -w / 2, -h / 2, w, h, 16); ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
    roundedRect(ctx, -w / 2, -h / 2, w, h, 16); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 27px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
    ctx.restore();
    return { x, y, w, h };
  }

  /* Layar pembuka: judul raksasa di atas stadion yang sudah hidup. */
  function drawTitle(ctx, G, t) {
    ctx.fillStyle = 'rgba(18,7,38,0.44)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 118px system-ui, sans-serif';
    ctx.lineWidth = 18; ctx.strokeStyle = 'rgba(36,16,64,0.95)';
    ctx.strokeText('SENJA STADION', W / 2, 238);
    const grad = ctx.createLinearGradient(0, 180, 0, 300);
    grad.addColorStop(0, '#fff3c4'); grad.addColorStop(0.5, '#ffd94d'); grad.addColorStop(1, '#e4572e');
    ctx.fillStyle = grad;
    ctx.fillText('SENJA STADION', W / 2, 238);
    ctx.font = '800 25px system-ui, sans-serif';
    ctx.lineWidth = 8;
    const sub = 'Sepak bola arcade 5v5 di bawah lampu sorot kampung';
    ctx.strokeText(sub, W / 2, 318);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, W / 2, 318);
    ctx.font = '800 20px system-ui, sans-serif';
    const versus = 'GARUDA SENJA  vs  BANTENG MALAM  ·  2 babak × 45 menit';
    ctx.strokeText(versus, W / 2, 356);
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(versus, W / 2, 356);
    G.titleButton = bigButton(ctx, W / 2 - 170, 404, 340, 66, '▶  MULAI BERTANDING', t);
    ctx.font = '700 16.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.fillText('WASD/panah gerak · Shift sprint (stamina) · J/klik oper & tackle', W / 2, 512);
    ctx.fillText('Tahan K/spasi untuk tenaga tembakan · L/Tab ganti pemain · P jeda · M suara', W / 2, 540);
    ctx.fillStyle = 'rgba(255,217,77,0.95)';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('Papan pantul di sisi lapangan — bola tidak pernah keluar. Tekan Enter atau klik tombol.', W / 2, 578);
  }

  /* Layar hasil: skor final, pemenang, statistik, main lagi. */
  function drawResult(ctx, G, t) {
    ctx.fillStyle = 'rgba(18,7,38,0.52)';
    ctx.fillRect(0, 0, W, H);
    const panelW = 680, panelH = 400, x = (W - panelW) / 2, y = 128;
    ctx.fillStyle = 'rgba(24,12,46,0.94)';
    roundedRect(ctx, x, y, panelW, panelH, 24); ctx.fill();
    ctx.strokeStyle = '#f2994a'; ctx.lineWidth = 3;
    roundedRect(ctx, x, y, panelW, panelH, 24); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 27px system-ui, sans-serif';
    ctx.fillText('PELUIT PANJANG — PERTANDINGAN SELESAI', W / 2, y + 44);
    const verdict = G.score[0] > G.score[1] ? '🏆 GARUDA SENJA MENANG!'
      : G.score[0] < G.score[1] ? 'BANTENG MALAM MENANG'
      : 'HASIL IMBANG — SAMA KUAT!';
    ctx.font = '900 46px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(verdict, W / 2, y + 102);
    /* Skor raksasa dengan blok jersey. */
    [0, 1].forEach((ti) => {
      const cx = W / 2 + (ti === 0 ? -196 : 196);
      ctx.fillStyle = TEAMS[ti].jersey;
      roundedRect(ctx, cx - 34, y + 140, 68, 62, 10); ctx.fill();
      ctx.fillStyle = TEAMS[ti].trim;
      ctx.fillRect(cx - 34, y + 152, 68, 7);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.fillText(TEAMS[ti].name, cx, y + 224);
    });
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.fillText(G.score[0] + ' - ' + G.score[1], W / 2, y + 172);
    ctx.fillStyle = 'rgba(246,241,231,0.9)';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(
      'Tembakan ' + G.stats.shots[0] + ' - ' + G.stats.shots[1] +
      '   ·   Operan ' + G.stats.passes[0] + ' - ' + G.stats.passes[1] +
      '   ·   Tepisan kiper ' + G.stats.saves[0] + ' - ' + G.stats.saves[1],
      W / 2, y + 262);
    G.resultButton = bigButton(ctx, W / 2 - 160, y + 292, 320, 62, '↻  MAIN LAGI', t);
  }

  function drawPaused(ctx) {
    ctx.fillStyle = 'rgba(18,7,38,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('JEDA', W / 2, H / 2 - 24);
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText('Tekan P atau Esc untuk melanjutkan', W / 2, H / 2 + 26);
  }

  SENJA.hud = {
    drawScoreboard, drawPowerAndStamina, drawControlsHint, drawBanner,
    drawConfetti, drawDust, drawTitle, drawResult, drawPaused,
  };
})();

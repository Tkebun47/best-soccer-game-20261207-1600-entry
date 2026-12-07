'use strict';
/* Pemain 5v5: pembuatan tim dan gambar badan prosedural bernomor. */
(function () {
  const { TEAMS, FORMATION, SKINS, HAIRS, toScreen, depthScale, clamp } = SENJA;

  function homePosition(team, slot) {
    const f = FORMATION[slot];
    return {
      x: team.dir > 0 ? f.x : 100 - f.x,
      y: team.dir > 0 ? f.y : 60 - f.y,
    };
  }

  function createPlayer(teamIndex, slot) {
    const team = TEAMS[teamIndex];
    const home = homePosition(team, slot);
    return {
      team: teamIndex, slot, role: FORMATION[slot].role, num: FORMATION[slot].num,
      x: home.x, y: home.y, homeX: home.x, homeY: home.y,
      vx: 0, vy: 0, face: team.dir, runPhase: slot * 1.7, speedNow: 0,
      baseSpeed: FORMATION[slot].speed,
      stamina: 1, tackleCd: 0, kickCd: 0, dive: 0, jump: 0, celebrate: 0,
      skin: SKINS[(teamIndex * 3 + slot) % SKINS.length],
      hair: HAIRS[(teamIndex * 2 + slot) % HAIRS.length],
      aiThink: Math.random() * 0.3, aiTx: home.x, aiTy: home.y,
    };
  }

  function createTeams() {
    return [0, 1].map((ti) => FORMATION.map((_, slot) => createPlayer(ti, slot)));
  }

  function resetToFormation(players, kickoffTeam) {
    players.flat().forEach((p) => {
      const home = homePosition(TEAMS[p.team], p.slot);
      p.homeX = home.x; p.homeY = home.y;
      p.x = home.x; p.y = home.y; p.vx = 0; p.vy = 0; p.dive = 0; p.jump = 0;
      p.face = TEAMS[p.team].dir;
    });
    /* Penendang kickoff berdiri di titik tengah. */
    const taker = players[kickoffTeam][4];
    taker.x = 50 - TEAMS[kickoffTeam].dir * 1.2;
    taker.y = 30;
    return taker;
  }

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* Satu pemain: kaki berayun, jersey bernomor, arah hadap mengikuti gerak. */
  function drawPlayer(ctx, p, opts) {
    const team = TEAMS[p.team];
    const s = toScreen(p.x, p.y);
    const k = depthScale(p.y);
    const h = 69 * k;
    const jumpY = p.jump > 0 ? Math.sin(p.jump * Math.PI) * 16 * k : 0;
    const diveX = p.dive !== 0 ? Math.sign(p.dive) * 14 * k * Math.min(1, Math.abs(p.dive)) : 0;
    const cx = s.x + diveX, feetY = s.y - jumpY;
    const running = clamp(p.speedNow / 16, 0, 1.3);
    const swing = Math.sin(p.runPhase) * 11 * k * running;
    const bob = Math.abs(Math.cos(p.runPhase)) * 2.6 * k * running;

    /* Bayangan lembut di rumput. */
    ctx.fillStyle = 'rgba(6,26,14,0.38)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 3 * k, 17 * k, 5.2 * k, 0, 0, Math.PI * 2);
    ctx.fill();

    /* Cincin + panah pemain aktif. */
    if (opts.active) {
      const pulse = 1 + Math.sin(opts.t * 6) * 0.07;
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 3 * k, 21 * k * pulse, 7 * k * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      const ay = feetY - h - 16 * k + Math.sin(opts.t * 6) * 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 7 * k, ay); ctx.lineTo(cx + 7 * k, ay); ctx.lineTo(cx, ay + 9 * k);
      ctx.closePath(); ctx.fill();
    }

    const hipY = feetY - h * 0.46 - bob;
    const shoulderY = feetY - h * 0.78 - bob;
    const lean = clamp(p.vx * 0.55, -7, 7) * k;

    /* Kaki: paha kulit, kaus kaki tim, sepatu gelap. */
    [-1, 1].forEach((side) => {
      const footX = cx + side * 5.4 * k + (side > 0 ? swing : -swing);
      const footY = feetY - Math.max(0, side > 0 ? Math.cos(p.runPhase) : -Math.cos(p.runPhase)) * 5 * k * running;
      const kneeX = cx + side * 5 * k + (side > 0 ? swing : -swing) * 0.55;
      const kneeY = (hipY + footY) / 2;
      ctx.strokeStyle = p.skin; ctx.lineWidth = 6.4 * k; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + side * 4.6 * k, hipY); ctx.lineTo(kneeX, kneeY); ctx.stroke();
      ctx.strokeStyle = p.role === 'GK' ? '#20242e' : team.socks; ctx.lineWidth = 5.6 * k;
      ctx.beginPath(); ctx.moveTo(kneeX, kneeY); ctx.lineTo(footX, footY - 2 * k); ctx.stroke();
      ctx.fillStyle = '#171a21';
      ctx.beginPath();
      ctx.ellipse(footX + p.face * 3.4 * k, footY, 6.4 * k, 3 * k, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    /* Celana pendek. */
    ctx.fillStyle = p.role === 'GK' ? '#20242e' : team.shorts;
    roundedRect(ctx, cx - 10.5 * k + lean * 0.3, hipY - 8 * k, 21 * k, 14 * k, 4 * k);
    ctx.fill();
    ctx.fillStyle = team.trim;
    ctx.fillRect(cx - 10.5 * k + lean * 0.3, hipY + 3.4 * k, 21 * k, 2.4 * k);

    /* Lengan berayun berlawanan dengan kaki; kiper merentangkan tangan. */
    [-1, 1].forEach((side) => {
      const armSwing = p.role === 'GK'
        ? side * 15 * k
        : (side > 0 ? -swing : swing) * 0.8;
      const handX = cx + lean + side * 13 * k + armSwing * 0.5;
      const handY = shoulderY + (p.role === 'GK' ? 4 * k : 17 * k);
      ctx.strokeStyle = p.role === 'GK' ? team.keeper : team.jersey;
      ctx.lineWidth = 6 * k; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + lean + side * 9.5 * k, shoulderY + 3 * k);
      ctx.lineTo(handX, handY);
      ctx.stroke();
      ctx.fillStyle = p.skin;
      ctx.beginPath(); ctx.arc(handX, handY + 2 * k, 3.6 * k, 0, Math.PI * 2); ctx.fill();
      if (p.role === 'GK') {
        ctx.fillStyle = '#f6f1e7';
        ctx.beginPath(); ctx.arc(handX, handY + 2 * k, 4.6 * k, 0, Math.PI * 2); ctx.fill();
      }
    });

    /* Jersey dengan garis trim dan nomor punggung besar. */
    const jerseyGrad = ctx.createLinearGradient(cx - 12 * k, shoulderY, cx + 12 * k, hipY);
    const main = p.role === 'GK' ? team.keeper : team.jersey;
    jerseyGrad.addColorStop(0, main);
    jerseyGrad.addColorStop(1, p.role === 'GK' ? '#c47f00' : team.jerseyDark);
    ctx.fillStyle = jerseyGrad;
    roundedRect(ctx, cx - 12 * k + lean * 0.7, shoulderY, 24 * k, hipY - shoulderY + 2 * k, 6 * k);
    ctx.fill();
    ctx.fillStyle = team.trim;
    ctx.fillRect(cx - 12 * k + lean * 0.7, shoulderY + 4.5 * k, 24 * k, 3 * k);
    ctx.fillStyle = p.team === 0 ? '#ffffff' : '#ffd94d';
    if (p.role === 'GK') ctx.fillStyle = '#241040';
    ctx.font = `900 ${17 * k}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), cx + lean * 0.7, (shoulderY + hipY) / 2 + 4 * k);

    /* Kepala + rambut. */
    const headY = shoulderY - 9.5 * k;
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(cx + lean, headY, 8.6 * k, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.arc(cx + lean - p.face * 0.8 * k, headY - 2.6 * k, 8.4 * k, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.fillRect(cx + lean - 8.4 * k, headY - 5.4 * k, 16.8 * k, 3.4 * k);
  }

  SENJA.players = { createTeams, resetToFormation, drawPlayer, homePosition };
})();

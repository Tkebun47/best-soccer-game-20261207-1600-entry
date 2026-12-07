'use strict';
/* SENJA STADION — konfigurasi lapangan, tim, dan tempo pertandingan. */
const SENJA = window.SENJA = {};

SENJA.W = 1280;
SENJA.H = 720;

/* Lapangan logis: x 0..100 (gawang ke gawang), y 0..60 (sisi ke sisi). */
SENJA.PITCH = { w: 100, h: 60, goalHalf: 5.2, boxW: 14, boxH: 30, spotX: 10 };

/* Trapesium perspektif di layar: tepi jauh lebih sempit dan lebih tinggi. */
SENJA.VIEW = {
  farY: 196, nearY: 668,
  farLeft: 168, farRight: 1112,
  nearLeft: 56, nearRight: 1224,
};

SENJA.MATCH = {
  halfSeconds: 60,          /* satu babak 60 detik nyata = 45 menit jam laga */
  celebrateSeconds: 2.8,
  kickoffSeconds: 1.1,
  halftimeSeconds: 2.4,
};

SENJA.TEAMS = [
  {
    id: 'senja', name: 'GARUDA SENJA', short: 'SENJA', dir: 1,
    jersey: '#d92632', jerseyDark: '#9e1420', trim: '#ffffff',
    shorts: '#f4f1e8', socks: '#d92632', keeper: '#ffb400',
    flag: ['#d92632', '#ffffff'],
  },
  {
    id: 'malam', name: 'BANTENG MALAM', short: 'MALAM', dir: -1,
    jersey: '#1d3fae', jerseyDark: '#122a73', trim: '#ffd94d',
    shorts: '#101c3f', socks: '#1d3fae', keeper: '#19c37d',
    flag: ['#1d3fae', '#ffd94d'],
  },
];

/* Formasi 5v5 relatif terhadap arah serang tim (x dari gawang sendiri). */
SENJA.FORMATION = [
  { role: 'GK', x: 4,  y: 30, num: 1,  speed: 13 },
  { role: 'DF', x: 24, y: 18, num: 4,  speed: 15.5 },
  { role: 'DF', x: 24, y: 42, num: 5,  speed: 15.5 },
  { role: 'MF', x: 40, y: 30, num: 8,  speed: 16.5 },
  { role: 'FW', x: 47, y: 30, num: 9,  speed: 17.5 },
];

SENJA.SKINS = ['#8d5524', '#a9713f', '#c68642', '#e0ac69', '#6f4420'];
SENJA.HAIRS = ['#14100c', '#241a10', '#0d0d0d', '#33241a', '#1a120b'];

SENJA.clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
SENJA.lerp = (a, b, t) => a + (b - a) * t;
SENJA.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

/* Petakan titik logis lapangan ke piksel layar (perspektif miring). */
SENJA.toScreen = function toScreen(x, y) {
  const v = SENJA.VIEW, p = SENJA.PITCH;
  const t = y / p.h;                       /* 0 jauh, 1 dekat */
  const left = SENJA.lerp(v.farLeft, v.nearLeft, t);
  const right = SENJA.lerp(v.farRight, v.nearRight, t);
  const sy = SENJA.lerp(v.farY, v.nearY, Math.pow(t, 1.12));
  return { x: left + (x / p.w) * (right - left), y: sy, depth: t };
};

/* Skala pemain/bola menurut kedalaman: dekat lebih besar. */
SENJA.depthScale = function depthScale(y) {
  return SENJA.lerp(0.72, 1.28, y / SENJA.PITCH.h);
};

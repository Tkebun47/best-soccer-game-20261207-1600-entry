'use strict';
/* Suara prosedural WebAudio: peluit, tendangan, sorak penonton. Tanpa berkas. */
(function () {
  let ctx = null, master = null, muted = false, crowdGain = null;

  function ensureAudio() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    startCrowdBed();
    return true;
  }

  function noiseBuffer(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  /* Dengung penonton terus-menerus: noise terfilter rendah, sangat pelan. */
  function startCrowdBed() {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(2.5);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 520; filter.Q.value = 0.55;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.028;
    src.connect(filter); filter.connect(crowdGain); crowdGain.connect(master);
    src.start();
  }

  function whistleBlast(long) {
    if (!ensureAudio()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square'; osc.frequency.value = 2350;
    const trill = ctx.createOscillator();
    trill.frequency.value = 42;
    const trillGain = ctx.createGain(); trillGain.gain.value = 420;
    trill.connect(trillGain); trillGain.connect(osc.frequency);
    const gain = ctx.createGain();
    const dur = long ? 0.85 : 0.32;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.11, t + 0.02);
    gain.gain.setValueAtTime(0.11, t + dur - 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t); trill.start(t); osc.stop(t + dur); trill.stop(t + dur);
  }

  function kickThump(power) {
    if (!ensureAudio()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150 + power * 60, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.13);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22 + power * 0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(gain); gain.connect(master);
    osc.start(t); osc.stop(t + 0.18);
  }

  function postClang() {
    if (!ensureAudio()) return;
    const t = ctx.currentTime;
    [1180, 1760].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle'; osc.frequency.value = f;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09 - i * 0.03, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(gain); gain.connect(master);
      osc.start(t); osc.stop(t + 0.52);
    });
  }

  /* Sorak gol: noise bandpass yang membengkak lalu surut. */
  function crowdRoar(big) {
    if (!ensureAudio()) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(2.6);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.Q.value = 0.7;
    filter.frequency.setValueAtTime(650, t);
    filter.frequency.linearRampToValueAtTime(1050, t + 0.35);
    filter.frequency.linearRampToValueAtTime(560, t + 2.2);
    const gain = ctx.createGain();
    const peak = big ? 0.5 : 0.26;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t); src.stop(t + 2.6);
    if (crowdGain) {
      crowdGain.gain.cancelScheduledValues(t);
      crowdGain.gain.setValueAtTime(0.09, t);
      crowdGain.gain.linearRampToValueAtTime(0.028, t + 3);
    }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.55;
    return muted;
  }

  SENJA.audio = {
    unlock: ensureAudio,
    whistle: () => whistleBlast(false),
    finalWhistle: () => { whistleBlast(false); setTimeout(() => whistleBlast(true), 380); },
    kick: kickThump,
    post: postClang,
    roar: crowdRoar,
    toggleMute,
    isMuted: () => muted,
  };
})();

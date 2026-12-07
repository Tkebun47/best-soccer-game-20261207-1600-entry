'use strict';
/* Input keyboard + mouse: gerak, sprint, oper/tackle, tembak, ganti pemain. */
(function () {
  const keys = new Set();
  const pressed = new Set();
  let mouse = { x: 0, y: 0, clicked: false, down: false };

  function attachInput(canvas, hooks) {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
      if (!keys.has(k)) pressed.add(k);
      keys.add(k);
      SENJA.audio.unlock();
      if (k === 'm') hooks.onMute();
      if (k === 'p' || k === 'escape') hooks.onPause();
      if (k === 'enter') hooks.onConfirm();
      if (k === 'l' || k === 'tab') hooks.onSwitch();
    });
    window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => keys.clear());
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width * SENJA.W;
      mouse.y = (e.clientY - r.top) / r.height * SENJA.H;
    });
    canvas.addEventListener('mousedown', (e) => {
      SENJA.audio.unlock();
      mouse.down = true;
      mouse.clicked = true;
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width * SENJA.W;
      mouse.y = (e.clientY - r.top) / r.height * SENJA.H;
      hooks.onClick(mouse.x, mouse.y);
    });
    window.addEventListener('mouseup', () => { mouse.down = false; });
  }

  /* Vektor gerak dari WASD/panah, dinormalkan. */
  function moveVector() {
    let x = 0, y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y);
    return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  const isDown = (k) => keys.has(k);
  const wasPressed = (k) => pressed.has(k);
  function endFrame() { pressed.clear(); mouse.clicked = false; }

  SENJA.input = {
    attachInput, moveVector, isDown, wasPressed, endFrame,
    get mouse() { return mouse; },
    sprinting: () => keys.has('shift'),
    shootHeld: () => keys.has('k') || keys.has(' '),
    passPressed: () => pressed.has('j') || mouse.clicked,
  };
})();

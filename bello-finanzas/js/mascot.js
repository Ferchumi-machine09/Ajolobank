/* ===== Bello Finanzas · mascota: ajolote que nada =====
   Hoja del sprite (img/ajolote.png): celdas de 30×18 px, 8 columnas × 3 filas.
   Filas: 0 nada (8 cuadros, mira a la izquierda; se voltea para ir a la derecha) · 1 descansa (4) · 2 contento (4).
   Nada de un lado a otro con vaivén, a veces se detiene a flotar y, con mouse, se acerca al cursor.
   Al tocarlo se pone contento y salen notas musicales (♪ ♫ ♬); con «Sonido» activo en Mi ajolote suena una notita.
   Se ve encima de las ventanas para capturar datos, pero ahí no estorba los clics. */
const AJO_SPRITE = 'img/ajolote.png';
const AJO = { cw: 30, ch: 18, cols: 8, rows: 3 };
const Cat = (() => {   // el nombre se conserva: app.js y pet.js llaman a Cat.*
  const ROW = { swim: 0, rest: 1, happy: 2 };
  const NOTES = ['♪', '♫', '♬', '♩', '♪', '♫'];
  /* Notas en pixel art: negras, sencillas y siempre del mismo tamaño (12 filas, cuadro de 2 px) */
  const NOTE_PIX = [
    ['.....#', '.....#', '.....#', '.....#', '.....#', '.....#', '.....#', '.....#', '.#####', '######', '######', '.####.'],
    ['.....####.', '.....#.###', '.....#..##', '.....#...#', '.....#...#', '.....#....', '.....#', '.....#', '.#####', '######', '######', '.####.'],
    ['.....#', '.....#', '.....#', '.....#', '.....#', '.....#', '.....#', '.....#', '.####.', '##..##', '##..##', '.####.'],
    ['.....########', '.....########', '.....#......#', '.....#......#', '.....#......#', '.....#......#', '.....#......#', '.....#......#', '.#####..#####', '######.######', '######.######', '.####...####.']
  ];
  const NOTE_PX = 2;
  let bag = [], lastShape = -1;
  const nextShape = () => { if (!bag.length) { bag = NOTE_PIX.map((_, i) => i).sort(() => Math.random() - .5); if (bag[bag.length - 1] === lastShape) bag.reverse(); } lastShape = bag.pop(); return lastShape; };
  function noteSVG() {
    const g = NOTE_PIX[nextShape()].map(r => r.split('')); const h = g.length, w = Math.max(...g.map(r => r.length)); const on = (x, y) => g[y] && g[y][x] === '#';
    let o = '', f = '';
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      if (on(x, y)) f += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) o += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
    return `<svg viewBox="-1 -1 ${w + 2} ${h + 2}" width="${(w + 2) * NOTE_PX}" height="${(h + 2) * NOTE_PX}" shape-rendering="crispEdges"><g class="ol">${o}</g><g fill="#000">${f}</g></svg>`;
  }
  const BLUBS = ['blup', 'blub~', 'glu glu', 'blup blup', 'blubb…', '~blub~', 'plop'];
  let el, spr, bub, x = 0, y = 0, targetX = 0, targetY = 0, state = 'float', frame = 0, frameT = 0, stateT = 0, stateDur = 0, last = 0, raf = 0, bubT = 0;
  let scale = 4, facing = 'left', bobT = 0, hovering = false, followCool = 0, bandH = 120, audio = null, swimsLeft = 0;
  const mouse = { x: -1, y: -1, t: -1e9 };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const finePointer = () => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } };
  const cw = () => AJO.cw * scale, ch = () => AJO.ch * scale;
  const overlayOpen = () => !!document.querySelector('.drawer, .sheet, .modal');
  const pet = () => (typeof S !== 'undefined' && S.data && S.data.pet) || {};
  const bounds = () => {
    if (overlayOpen()) return [12, Math.max(12, innerWidth - cw() - 12)];
    const side = document.querySelector('.side'); const r = side && getComputedStyle(side).display !== 'none' ? side.getBoundingClientRect().right : 0;
    return [r + 12, Math.max(r + 12, innerWidth - cw() - 12)];
  };
  const clampX = v => { const [a, b] = bounds(); return Math.min(Math.max(v, a), b); };
  const clampY = v => Math.min(0, Math.max(-bandH, v));

  function mount() {
    if (el) return;
    el = document.createElement('button');
    el.type = 'button'; el.className = 'rm-ajo'; el.setAttribute('aria-label', 'Ajolote de Bello Finanzas: tócalo');
    el.innerHTML = '<span class="spr"></span><span class="bub" aria-live="polite"></span>';
    spr = el.querySelector('.spr'); bub = el.querySelector('.bub');
    spr.style.backgroundImage = `url("${AJO_SPRITE}")`;
    el.addEventListener('click', tap);
    el.addEventListener('mouseenter', () => { hovering = true; });
    el.addEventListener('mouseleave', () => { hovering = false; });
    document.body.append(el);
    measure(); x = rnd(...bounds()); targetX = x; y = -rnd(10, bandH * .6); targetY = y; place();
    set('float', rnd(1500, 3500));
    addEventListener('resize', () => { measure(); x = clampX(x); targetX = clampX(targetX); y = clampY(y); place(); });
    document.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = performance.now(); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = 0; loop(); } });
    // ventanas para capturar datos: el ajolote queda encima, pero sin tapar clics
    new MutationObserver(() => el.classList.toggle('over', overlayOpen())).observe(document.body, { childList: true, subtree: true });
    refresh(); loop();
  }
  function measure() {
    scale = innerWidth < 640 ? 3 : 4; bandH = Math.round(Math.min(150, Math.max(70, innerHeight * .18)));
    el.style.setProperty('--cw', cw() + 'px'); el.style.setProperty('--ch', ch() + 'px');
  }
  function place() { el.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y + bobY())}px,0)`; }
  function bobY() { return reduce() ? 0 : Math.sin(bobT / (state === 'swim' || state === 'follow' ? 520 : 900)) * (state === 'happy' ? 0 : 3.5); }
  function draw() {
    const row = state === 'happy' ? ROW.happy : (state === 'swim' || state === 'follow') ? ROW.swim : ROW.rest;
    spr.style.backgroundPosition = `${-frame * cw()}px ${-row * ch()}px`;
    spr.classList.toggle('flip', ROW.swim === row && facing === 'right');
  }
  function face() { if (Math.abs(targetX - x) > 2) facing = targetX > x ? 'right' : 'left'; }
  function set(s, dur = 0) {
    state = s; stateT = 0; stateDur = dur; frame = 0; frameT = 0;
    if (s === 'swim' || s === 'follow') face();
    draw();
  }
  function say(t, ms = 2200) { bub.textContent = t; el.classList.add('talk'); clearTimeout(bubT); bubT = setTimeout(() => el.classList.remove('talk'), ms); }

  /* Notas musicales que suben y se mecen */
  /* Salen de una en una, cada vez una forma distinta, y suben meciéndose */
  let noteSide = 1;
  function notes(n = 4) {
    n = Math.min(n, 5);
    for (let i = 0; i < n; i++) {
      const delay = i * 420 + rnd(0, 120); noteSide *= -1;
      setTimeout(() => {
        if (!el || el.hidden) return;
        const p = document.createElement('span'); p.className = 'rm-ajo-note'; p.innerHTML = noteSVG(); p.setAttribute('aria-hidden', 'true');
        p.style.setProperty('--dx', `${noteSide * rnd(14, 30)}px`); p.style.setProperty('--dy', `${-rnd(56, 84)}px`);
        p.style.left = `${rnd(40, 58)}%`;
        el.appendChild(p); setTimeout(() => p.remove(), 2300); plink();
      }, delay);
    }
  }
  function plink() {
    if (!pet().sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume();
      const f = pick([523.25, 587.33, 659.25, 783.99, 880, 1046.5]); const t = audio.currentTime;
      const o = audio.createOscillator(), g = audio.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .7);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .75);
    } catch (e) {}
  }

  function decide() {
    const r = Math.random();
    if (reduce()) return set('float', rnd(4000, 8000));
    if (r < .62) { targetX = rnd(...bounds()); targetY = -rnd(6, bandH); return set('swim'); }
    if (r < .9) return set('float', rnd(2500, 6000));
    swimsLeft = 2; targetX = rnd(...bounds()); targetY = -rnd(6, bandH); return set('swim');
  }
  function arrive() {
    if (swimsLeft > 0) { swimsLeft--; targetX = rnd(...bounds()); targetY = -rnd(6, bandH); set('swim'); return; }
    return Math.random() < .55 ? set('float', rnd(2000, 5000)) : decide();
  }
  function tap() {
    if (state === 'happy') { notes(3); return; }
    say(pick(BLUBS), 1800); notes(4);
    const prev = state; set('happy', 1700); if (prev === 'swim') swimsLeft = 0;
  }
  function income(amount) {
    if (!el) return;
    targetX = clampX(innerWidth / 2 - cw() / 2); targetY = -rnd(20, bandH * .7);
    say(amount ? `+${money0(amount)} ${pick(['blup!', 'blub blub!', '♪♫'])}` : 'blub blub ♫', 3400);
    notes(5);
    reduce() ? set('happy', 2500) : set('swim');
    swimsLeft = 0;
  }
  function wantsFollow(now) {
    return finePointer() && !reduce() && state !== 'happy' && state !== 'follow' && followCool <= 0 && now - mouse.t < 900 && Math.random() < .012;
  }

  function tick(dt) {
    const now = performance.now(); stateT += dt; frameT += dt; bobT += dt; followCool -= dt;
    if (wantsFollow(now)) { say('blup?', 900); set('follow'); }
    const fs = state === 'happy' ? 130 : (state === 'swim' || state === 'follow') ? (Math.abs(targetX - x) > 200 ? 85 : 120) : 650;
    if (frameT >= fs) { frameT = 0; frame = (frame + 1) % (state === 'swim' || state === 'follow' ? AJO.cols : 4); draw(); }
    if (state === 'follow') {
      if (now - mouse.t > 3500 || stateT > 20000) { followCool = rnd(8000, 16000); return decide(); }
      targetX = clampX(mouse.x - cw() / 2); targetY = clampY(mouse.y - (innerHeight - 10 - ch() / 2)); face(); draw();
    }
    if (state === 'swim' || state === 'follow') {
      const sp = (state === 'follow' ? 120 : 52) * dt / 1000; const d = targetX - x;
      if (Math.abs(d) <= sp) { x = targetX; if (state === 'swim') { place(); return arrive(); } } else x += Math.sign(d) * sp;
      const dy = targetY - y; y += Math.sign(dy) * Math.min(Math.abs(dy), 22 * dt / 1000);
    } else if (state === 'float') {
      const dy = targetY - y; if (Math.abs(dy) > 1) y += Math.sign(dy) * Math.min(Math.abs(dy), 12 * dt / 1000);
    }
    place();
    if (stateDur && stateT >= stateDur) decide();
  }
  function loop() {
    cancelAnimationFrame(raf);
    const step = t => { if (document.hidden || !el.isConnected || el.hidden) return; if (!last) last = t; const dt = Math.min(100, t - last); last = t; tick(dt); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  /* Aplica el color elegido en Mi ajolote */
  function refresh() { if (!el) return; el.dataset.skin = pet().skin || 'rosa'; }
  function call() { if (!el) return; targetX = clampX(innerWidth / 2 - cw() / 2); targetY = -rnd(20, bandH * .7); say(pick(BLUBS), 1600); swimsLeft = 0; set('swim'); }
  function nap() { if (!el) return; say('zzz… blub', 1800); set('float', rnd(20000, 40000)); }
  function sync(locked) { if (!el) return; const off = !!locked || !!pet().hidden; el.hidden = off; if (!off) refresh(); if (!off && !document.hidden) { last = 0; loop(); } }
  return { mount, income, sync, tap, refresh, playWith() {}, call, nap, say: (t, ms) => el && say(t, ms) };
})();

// ingresos registrados → el ajolote celebra
addEventListener('rm:tx', e => { const t = e.detail || {}; if (t.type === 'ingreso') Cat.income(Number(t.amount) || 0); });
// iOS: activa :active en botones al tocar
document.addEventListener('touchstart', () => {}, { passive: true });

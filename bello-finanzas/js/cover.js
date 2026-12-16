/* ===== Bello Finanzas · portada: montañas, brújula y monedas en ASCII sobre esferas desenfocadas + candado ===== */
const LOCK_KEY = 'bello.lock'; const UNLOCK_KEY = 'bello.unlocked';
function hash(i, j, s = 0) { let h = (i * 374761393 + j * 668265263 + s * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1274126177; h = h ^ (h >>> 16); return ((h >>> 0) % 1000) / 1000; }
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* Cumbres: tres cordilleras con nieve, de la más clara (lejos) a la más oscura (cerca) */
function ridge(g, W, H, base, amp, seed, c0, c1, snow) {
  const pts = []; const n = 9;
  for (let k = 0; k <= n; k++) pts.push([k / n * W * 1.1 - W * .05, base - amp * (.35 + hash(k, seed, 1) * .65) * (k % 2 ? 1 : .55)]);
  const gr = g.createLinearGradient(0, base - amp, 0, H); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.beginPath(); g.moveTo(-10, H);
  pts.forEach(([x, y], i) => { if (i === 0) g.lineTo(x, y); else { const [px, py] = pts[i - 1]; g.lineTo((px + x) / 2, Math.min(py, y) - amp * .12 * hash(i, seed, 2)); g.lineTo(x, y); } });
  g.lineTo(W + 10, H); g.closePath(); g.fill();
  if (snow) pts.forEach(([x, y], i) => { if (i === 0 || i === n || (i % 2 === 0 && hash(i, seed, 3) > .5)) return; const s = amp * (.14 + hash(i, seed, 4) * .1); g.fillStyle = snow; g.beginPath(); g.moveTo(x, y - amp * .12 * hash(i, seed, 2)); g.lineTo(x - s * .9, y + s * .9); g.lineTo(x - s * .3, y + s * .6); g.lineTo(x + s * .15, y + s); g.lineTo(x + s * .9, y + s * .8); g.closePath(); g.fill(); });
}
/* Brújula: aro con marcas, rosa de cuatro puntas, aguja norte cobre */
function compassAt(g, cx, cy, s, rot) {
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.strokeStyle = '#E8EEF2'; g.lineWidth = s * .06; g.beginPath(); g.arc(0, 0, s, 0, Math.PI * 2); g.stroke();
  g.lineWidth = s * .025; g.beginPath(); g.arc(0, 0, s * .8, 0, Math.PI * 2); g.stroke();
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2, L = k % 9 === 0 ? .22 : (k % 3 === 0 ? .12 : .06); g.lineWidth = s * (k % 9 === 0 ? .05 : .025); g.beginPath(); g.moveTo(Math.cos(a) * s * .98, Math.sin(a) * s * .98); g.lineTo(Math.cos(a) * s * (.98 - L), Math.sin(a) * s * (.98 - L)); g.stroke(); }
  const star = (len, wid, col, ang) => { g.save(); g.rotate(ang); g.fillStyle = col; g.beginPath(); g.moveTo(0, -len); g.lineTo(wid, 0); g.lineTo(0, len * .08); g.lineTo(-wid, 0); g.closePath(); g.fill(); g.restore(); };
  for (let k = 0; k < 4; k++) star(s * .62, s * .12, '#B8CCD8', k * Math.PI / 2 + Math.PI / 4 * 0);
  star(s * .74, s * .15, '#E7924F', 0); star(s * .5, s * .12, '#F4F7F9', Math.PI);
  g.fillStyle = '#17252E'; g.beginPath(); g.arc(0, 0, s * .06, 0, Math.PI * 2); g.fill();
  g.restore();
}
/* Moneda: disco cobre con borde y un signo $ grande */
function coinAt(g, cx, cy, r, tilt = 0) {
  g.save(); g.translate(cx, cy); g.rotate(tilt);
  const gr = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); gr.addColorStop(0, '#F6C58C'); gr.addColorStop(.6, '#D98A4B'); gr.addColorStop(1, '#8F4F25');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#FCE3C2'; g.lineWidth = r * .08; g.beginPath(); g.arc(0, 0, r * .84, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#FFF1DC'; g.font = `700 ${r * 1.15}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, r * .06);
  g.restore();
}
/* Capa de emblemas: moneda grande, brújula y cordilleras (paleta petróleo, acero y cobre) */
function drawEmblems(W, H, seed = 3) {
  const c = mkCanvas(W, H), g = c.getContext('2d'); const m = Math.min(W, H);
  ridge(g, W, H, H * .60, H * .22, seed + 1, '#C9D8E2', '#7C98AA', '#FFFFFF');
  ridge(g, W, H, H * .72, H * .20, seed + 4, '#7E9DB1', '#3F6075', '#EAF1F6');
  ridge(g, W, H, H * .86, H * .16, seed + 7, '#46687D', '#1E3340', null);
  coinAt(g, W * .27, H * .27, m * .15, -.25);
  compassAt(g, W * .72, H * .27, m * .17, .2);
  coinAt(g, W * .16, H * .56, m * .06, .3); coinAt(g, W * .86, H * .56, m * .045, -.2);
  return c;
}
/* Capa de esferas metálicas (cobre, acero, musgo, petróleo) muy desenfocadas */
function drawOrbs(W, H, seed = 5) {
  const c = mkCanvas(W, H), g = c.getContext('2d');
  const fr = [['#D98A4B', '#8F4F25'], ['#6F93AC', '#2E4757'], ['#7C9A52', '#3E5A2A'], ['#9FB6C4', '#4E6B7E'], ['#B9BF4A', '#6A6F26'], ['#2E5A6E', '#16303C']];
  for (let k = 0; k < 14; k++) { const [c1, c2] = fr[k % fr.length]; const x = hash(k, seed, 1) * W, y = H * .1 + hash(k, seed, 2) * H * .8, r = Math.min(W, H) * (.09 + hash(k, seed, 3) * .14); const gr = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.globalAlpha = .9; g.beginPath(); g.ellipse(x, y, r * (1 + hash(k, seed, 4) * .3), r, hash(k, seed, 5) * 3, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1; return c;
}
const RAMP = ' .·:;-~=+*#%@';
function asciiFy(src, cell = 7, boost = 1.2) {
  const w = src.width, h = src.height, out = mkCanvas(w, h), g = out.getContext('2d'); const data = src.getContext('2d').getImageData(0, 0, w, h).data;
  g.font = `600 ${cell + 3}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
    let r = 0, gg = 0, b = 0, a = 0, n = 0;
    for (let yy = y; yy < Math.min(h, y + cell); yy += 2) for (let xx = x; xx < Math.min(w, x + cell); xx += 2) { const i = (yy * w + xx) * 4; r += data[i]; gg += data[i + 1]; b += data[i + 2]; a += data[i + 3]; n++; }
    r /= n; gg /= n; b /= n; a /= n * 255; if (a < .12) continue;
    const lum = (.3 * r + .59 * gg + .11 * b) / 255 * a; const idx = Math.min(RAMP.length - 1, Math.round(lum * (RAMP.length - 1))); if (idx === 0) continue;
    g.fillStyle = `rgba(${Math.min(255, r * boost)},${Math.min(255, gg * boost)},${Math.min(255, b * boost)},${Math.min(1, a + .15)})`;
    g.fillText(RAMP[idx], x + cell / 2, y + cell / 2);
  }
  return out;
}
function glitch(src, seed = 1, amount = 1) {
  const w = src.width, h = src.height, out = mkCanvas(w, h), g = out.getContext('2d'); g.drawImage(src, 0, 0);
  const bands = 5 + Math.floor(hash(seed, 7) * 4);
  for (let k = 0; k < bands; k++) { const y = Math.floor(hash(k, seed, 11) * h * .9), bh = 4 + Math.floor(hash(k, seed, 12) * h * .06); const dx = (hash(k, seed, 13) - .5) * w * .12 * amount, sx = 1 + (hash(k, seed, 14) - .5) * .25 * amount; g.clearRect(0, y, w, bh); g.drawImage(src, 0, y, w, bh, dx + (w - w * sx) / 2, y, w * sx, bh); }
  return out;
}
/* Composición limpia: degradado azul, esferas suaves al fondo y los emblemas dibujados nítidos encima */
function drawCover(canvas, seed = 3) {
  const W = 720, H = 720; canvas.width = W; canvas.height = H; const g = canvas.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#16304F'); bg.addColorStop(1, '#0B1626'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.filter = 'blur(34px)'; g.globalAlpha = .5; g.drawImage(drawOrbs(W, H, seed + 2), 0, 0); g.restore();
  g.drawImage(drawEmblems(W, H, seed), 0, 0);
}

/* ---------- Candado ---------- */
async function sha(str) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function lockGet() { try { return JSON.parse(localStorage.getItem(LOCK_KEY) || 'null'); } catch (e) { return null; } }
function isUnlocked() { if (typeof CLOUD !== 'undefined' && CLOUD.enabled) return !!CLOUD.user; try { return sessionStorage.getItem(UNLOCK_KEY) === '1'; } catch (e) { return true; } }
function unlockLocal() { try { sessionStorage.setItem(UNLOCK_KEY, '1'); } catch (e) {} S.locked = false; render(); }
function lockApp() { try { sessionStorage.removeItem(UNLOCK_KEY); } catch (e) {} S.locked = true; if (typeof CLOUD !== 'undefined' && CLOUD.user) cloudSignOut(); else render(); }

function coverHTML() {
  const lock = lockGet(); const email = (lock && lock.email) || (window.SUPABASE && window.SUPABASE.email) || '';
  return `<section class="login">
    <div class="login-art" aria-hidden="true"><div class="art-frame"><canvas id="cover-art"></canvas><span class="art-num">/01</span><span class="art-cap">Cumbres<br>y brújula</span></div></div>
    <div class="login-body">
      <h1 class="logo">bello finanzas</h1>
      <form class="login-form" id="gate" autocomplete="on">
        <input type="email" name="email" value="${esc(email)}" autocomplete="username" hidden>
        <div class="field"><label for="gate-pw">Contraseña</label><input id="gate-pw" name="password" type="password" autocomplete="current-password" required></div>
        <p class="form-error" id="gate-err" aria-live="polite"></p>
        <button class="btn primary" type="submit">Entrar</button>
      </form>
    </div>
  </section>`;
}
function bindCover(root) {
  const cv = root.querySelector('#cover-art'); if (cv) { const draw = () => drawCover(cv, 3); if (document.fonts && document.fonts.load) document.fonts.load("600 10px Inter").then(draw, draw); else draw(); }
  const f = root.querySelector('#gate'); const err = root.querySelector('#gate-err'); const show = m => { err.textContent = m; };
  const cloud = typeof CLOUD !== 'undefined' && CLOUD.enabled; const lock = lockGet();
  f.addEventListener('submit', async e => {
    e.preventDefault(); show('');
    const email = f.email.value.trim().toLowerCase(); const pw = f.password.value;
    if (cloud) { const { error } = await CLOUD.client.auth.signInWithPassword({ email, password: pw }); if (error) show(/invalid/i.test(error.message) ? 'Correo o contraseña incorrectos' : error.message); return; }
    if (!lock) { if (pw.length < 6) { show('Contraseña incorrecta'); return; } try { localStorage.setItem(LOCK_KEY, JSON.stringify({ email, hash: await sha(email + '|' + pw) })); } catch (x) {} unlockLocal(); return; }
    if (email === lock.email && await sha(email + '|' + pw) === lock.hash) unlockLocal(); else show('Correo o contraseña incorrectos');
  });
  const first = f.querySelector('#gate-pw'); if (first && innerWidth > 900) first.focus();
}

/* Cambiar contraseña local (candado del navegador) */
function formLocalPassword() {
  const lock = lockGet();
  openDrawer({ title: 'Cambiar contraseña', eyebrow: 'Sesión', body: `${lock ? F.text('cur', 'Contraseña actual', '', '', 'type="password" autocomplete="current-password" required') : ''}${F.text('pw1', 'Nueva contraseña', '', '', 'type="password" autocomplete="new-password" required minlength="6"')}${F.text('pw2', 'Repite la nueva contraseña', '', '', 'type="password" autocomplete="new-password" required')}`, saveLabel: 'Guardar',
    onSave: async (o) => { const email = (lock && lock.email) || (window.SUPABASE && window.SUPABASE.email) || ''; if (lock && await sha(email + '|' + o.cur) !== lock.hash) { toast('La contraseña actual no es correcta'); return; } if (o.pw1.length < 6) { toast('Mínimo 6 caracteres'); return; } if (o.pw1 !== o.pw2) { toast('Las contraseñas no coinciden'); return; } try { localStorage.setItem(LOCK_KEY, JSON.stringify({ email, hash: await sha(email + '|' + o.pw1) })); } catch (x) {} closeDrawer(); toast('Contraseña actualizada'); } });
}

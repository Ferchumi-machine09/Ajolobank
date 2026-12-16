/* ===== Bello Finanzas · Mi ajolote: nombre, color, sonido y llamarlo ===== */
const AXO_SKINS = [['rosa', 'Rosa', '#F0A5BD'], ['dorado', 'Dorado', '#E8B64A'], ['menta', 'Menta', '#7FD1AE'], ['azul', 'Azul', '#6FB0E8'], ['lila', 'Lila', '#A58BE0']];
function petState() { const p = S.data.pet || (S.data.pet = {}); if (!p.skin) p.skin = 'rosa'; return p; }
function viewAjolote() {
  const p = petState(); const nm = p.name ? esc(p.name) : 'Mi ajolote'; const sc = innerWidth < 640 ? 4 : 5;
  const cw = AJO.cw * sc, ch = AJO.ch * sc;
  return `
  <div class="ph"><div><div class="eyebrow">Tu compañero</div><h1 class="squig">${nm}</h1><p>Nada por abajo mientras usas la app. Tócalo y salen notas musicales; cuando registras un ingreso, nada feliz hacia el centro.</p></div>
    <div class="acts"><button class="btn" data-act="mascot">${icon('x')}<span>${p.hidden ? 'Mostrar ajolote' : 'Quitar ajolote'}</span></button><button class="btn" data-pet-call>${icon('sparkle')}<span>Llamarlo</span></button><button class="btn primary" data-pet-nap>${icon('cal')}<span>A flotar</span></button></div></div>
  <section class="card pet-stage">
    <div class="axo-pond" data-skin="${p.skin}">
      <span class="axo-bub b1"></span><span class="axo-bub b2"></span><span class="axo-bub b3"></span>
      <span class="axo-swimmer" style="--cw:${cw}px;--cw8:${cw * AJO.cols}px;width:${cw}px;height:${ch}px"><span class="spr" style="background-image:url('${AJO_SPRITE}');background-size:${cw * AJO.cols}px ${ch * AJO.rows}px;width:${cw}px;height:${ch}px"></span></span>
    </div>
    <p class="pet-cap">Toca al ajolote de abajo (el que anda por la pantalla) para escuchar notitas y ver cómo se pone contento.</p>
  </section>
  <section class="pet-grid">
    <div class="card"><div class="ch"><h2>Nombre</h2></div><input class="inp" data-pet-name maxlength="20" placeholder="Ej. Xólotl, Pancho, Nube" value="${esc(p.name || '')}"></div>
    <div class="card"><div class="ch"><h2>Sonido</h2><span class="ch-sub">${p.sound ? 'activado' : 'apagado'}</span></div>
      <button class="pet-opt${p.sound ? ' on' : ''}" data-pet-sound aria-pressed="${!!p.sound}"><span class="pet-ic"><b class="axo-note">♪</b></span><span>${p.sound ? 'Suena una notita al tocarlo' : 'Solo notas en pantalla, sin sonido'}</span>${p.sound ? `<i class="pet-ok">${icon('check')}</i>` : ''}</button></div>
    <div class="card wide"><div class="ch"><h2>Color</h2><span class="ch-sub">solo cambia el ajolote</span></div>
      <div class="pet-colors">${AXO_SKINS.map(([k, n, c]) => `<button class="pet-col${p.skin === k ? ' on' : ''}" data-pet-skin="${k}" style="--c:${c}" aria-label="${n}" title="${n}"></button>`).join('')}</div></div>
  </section>`;
}
function bindAjolote(root) {
  const p = petState(); const redo = () => { saveData(); Cat.refresh(); const y = scrollY; render(); window.scrollTo(0, y); };
  root.querySelectorAll('[data-pet-skin]').forEach(b => b.addEventListener('click', () => { p.skin = b.dataset.petSkin; redo(); Cat.say('blup ♪'); }));
  const snd = root.querySelector('[data-pet-sound]'); if (snd) snd.addEventListener('click', () => { p.sound = !p.sound; redo(); if (p.sound) Cat.tap(); });
  const name = root.querySelector('[data-pet-name]'); if (name) name.addEventListener('change', () => { p.name = name.value.trim().slice(0, 20); saveData(); const y = scrollY; render(); window.scrollTo(0, y); });
  const call = root.querySelector('[data-pet-call]'); if (call) call.addEventListener('click', () => Cat.call());
  const nap = root.querySelector('[data-pet-nap]'); if (nap) nap.addEventListener('click', () => Cat.nap());
}
VIEWS.ajolote = { title: 'Mi ajolote', icon: 'sparkle', fn: viewAjolote, bind: bindAjolote };

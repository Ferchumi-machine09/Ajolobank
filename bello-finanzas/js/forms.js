/* ===== Bello Finanzas · drawer y formularios ===== */
function closeDrawer() { document.querySelectorAll('.veil,.drawer,.sheet').forEach(e => e.remove()); document.removeEventListener('keydown', escClose); }
function escClose(e) { if (e.key === 'Escape') closeDrawer(); }
function openDrawer({ title, eyebrow, body, onSave, onDelete, saveLabel = 'Guardar', deleteLabel = 'Eliminar' }) {
  closeDrawer();
  const veil = document.createElement('div'); veil.className = 'veil'; veil.addEventListener('click', closeDrawer);
  const dr = document.createElement('aside'); dr.className = 'drawer'; dr.setAttribute('role', 'dialog'); dr.setAttribute('aria-label', title);
  dr.innerHTML = `<div class="dh"><div>${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}<h2>${title}</h2></div><button class="btn icon quiet" data-close aria-label="Cerrar">${icon('x')}</button></div><form class="body" novalidate>${body}</form><div class="df">${onDelete ? `<button class="btn danger" data-del>${icon('trash')}${deleteLabel}</button>` : ''}<span class="grow"></span><button class="btn quiet" data-close>Cancelar</button>${onSave ? `<button class="btn primary" data-save>${saveLabel}</button>` : ''}</div>`;
  document.body.append(veil, dr);
  dr.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeDrawer));
  const form = dr.querySelector('form');
  form.addEventListener('submit', e => { e.preventDefault(); if (onSave) onSave(readForm(form), form); });
  if (onSave) dr.querySelector('[data-save]').addEventListener('click', () => onSave(readForm(form), form));
  if (onDelete) dr.querySelector('[data-del]').addEventListener('click', onDelete);
  document.addEventListener('keydown', escClose);
  const first = form.querySelector('input:not([type=hidden]):not([type=radio]),select'); if (first && innerWidth > 900) first.focus();
  return dr;
}
/* Campos de dinero: solo números. Quita letras, espacios, comas y $; deja un solo punto decimal. */
function cleanMoney(v, int) {
  let s = String(v == null ? '' : v).replace(/,/g, '').replace(/[^0-9.]/g, '');
  if (int) return s.replace(/\./g, '');
  const i = s.indexOf('.'); if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '');
  return s;
}
function moneyNum(v, int) { const s = cleanMoney(v, int); return s === '' || s === '.' ? null : Number(s); }
(function () {
  const isM = el => el && el.matches && el.matches('input[data-money]');
  const fix = el => {
    const int = el.dataset.money === 'int'; const old = el.value; const c = cleanMoney(old, int); if (c === old) return;
    let pos = null; try { pos = el.selectionStart; } catch (e) {}
    const keep = pos == null ? null : cleanMoney(old.slice(0, pos), int).length;
    el.value = c; if (keep != null) { try { el.setSelectionRange(keep, keep); } catch (e) {} }
  };
  document.addEventListener('beforeinput', e => {
    const el = e.target; if (!isM(el) || e.inputType !== 'insertText' || e.data == null) return;
    if (/[^0-9.,\s$]/.test(e.data) || (el.dataset.money === 'int' && /[.,]/.test(e.data))) e.preventDefault();
  }, true);
  document.addEventListener('input', e => { if (isM(e.target)) fix(e.target); }, true);
  document.addEventListener('change', e => { if (isM(e.target)) fix(e.target); }, true);
  document.addEventListener('focusout', e => { if (isM(e.target)) { fix(e.target); if (e.target.value === '.') e.target.value = ''; } }, true);
  document.addEventListener('paste', e => {
    const el = e.target; if (!isM(el)) return; const t = (e.clipboardData || window.clipboardData || {}).getData; if (!t) return;
    e.preventDefault(); const txt = cleanMoney((e.clipboardData || window.clipboardData).getData('text'), el.dataset.money === 'int');
    const a = el.selectionStart == null ? el.value.length : el.selectionStart, b = el.selectionEnd == null ? a : el.selectionEnd;
    el.value = el.value.slice(0, a) + txt + el.value.slice(b); fix(el); el.dispatchEvent(new Event('input', { bubbles: true }));
  }, true);
})();
function readForm(form) {
  const o = {};
  form.querySelectorAll('[name]').forEach(el => {
    if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; else if (!(el.name in o)) o[el.name] = o[el.name]; return; }
    if (el.type === 'checkbox') { o[el.name] = el.checked; return; }
    o[el.name] = el.hasAttribute('data-money') ? moneyNum(el.value, el.dataset.money === 'int') : el.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value.trim();
  });
  return o;
}
const F = {
  text: (n, l, v = '', ph = '', extra = '') => `<div class="f"><label for="fx-${n}">${l}</label><input class="inp" id="fx-${n}" name="${n}" value="${esc(v)}" placeholder="${esc(ph)}" ${extra}></div>`,
  num: (n, l, v = '', ph = '', extra = '') => `<div class="f"><label for="fx-${n}">${l}</label><input class="inp" id="fx-${n}" name="${n}" type="text" inputmode="${['cutDay', 'payDay', 'day', 'months'].includes(n) ? 'numeric' : 'decimal'}" data-money="${['cutDay', 'payDay', 'day', 'months'].includes(n) ? 'int' : 'dec'}" autocomplete="off" value="${v ?? ''}" placeholder="${esc(ph)}" ${extra.replace(/\s*(min|max)="[^"]*"/g, '')}></div>`,
  amount: (n, v = '') => `<div class="f amt-f"><label for="fx-${n}">Monto</label><div class="amt-box"><span class="amt-cur" aria-hidden="true">$</span><input class="inp amount" id="fx-${n}" name="${n}" type="text" inputmode="decimal" data-money="dec" autocomplete="off" value="${v ?? ''}" placeholder="0" required><span class="amt-code" aria-hidden="true">MXN</span></div><div class="amt-quick" role="group" aria-label="Sumar rápido">${[50, 100, 500, 1000].map(x => `<button type="button" data-plus="${x}">+${x.toLocaleString('es-MX')}</button>`).join('')}<button type="button" data-plus="0" class="clr">Borrar</button></div></div>`,
  date: (n, l, v) => `<div class="f"><label for="fx-${n}">${l}</label><input class="inp" id="fx-${n}" name="${n}" type="date" value="${v || todayISO()}"></div>`,
  month: (n, l, v) => `<div class="f"><label for="fx-${n}">${l}</label><input class="inp" id="fx-${n}" name="${n}" type="month" value="${v || thisMonth()}"></div>`,
  sel: (n, l, opts, v, hint = '') => `<div class="f" data-f="${n}"><label for="fx-${n}">${l}</label><select class="sel" id="fx-${n}" name="${n}">${opts.map(([k, t]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>${hint ? `<div class="hint">${hint}</div>` : ''}</div>`,
  seg: (n, opts, v) => `<div class="seg" data-f="${n}">${opts.map(([k, t]) => `<label><input type="radio" name="${n}" value="${k}"${k === v ? ' checked' : ''}>${t}</label>`).join('')}</div>`,
  combo: (n, l, hint = '', ph = 'Escribe o elige…') => `<div class="f combo" data-f="${n}"><label for="fx-${n}">${l}</label><div class="cb"><input class="inp cb-q" id="fx-${n}" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="cb-${n}" placeholder="${esc(ph)}"><button type="button" class="cb-arrow" tabindex="-1" aria-label="Ver opciones"><svg class="i" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button><input type="hidden" name="${n}"><div class="cb-list" id="cb-${n}" role="listbox" hidden></div></div>${hint ? `<div class="hint">${hint}</div>` : ''}</div>`,
  toggle: (n, l, v) => `<label class="toggle"><input type="checkbox" name="${n}"${v ? ' checked' : ''}>${l}</label>`,
  area: (n, l, v = '') => `<div class="f"><label for="fx-${n}">${l}</label><textarea class="inp" id="fx-${n}" name="${n}" rows="2">${esc(v)}</textarea></div>`,
  colors: (n, v) => `<div class="f"><label>Color</label><div class="swatches">${CAT_COLORS.map(c => `<label style="--c:${c}"><input type="radio" name="${n}" value="${c}"${c === v ? ' checked' : ''}></label>`).join('')}</div></div>`,
  icons: (n, v) => `<div class="f"><label>Ícono</label><div class="icons">${CAT_ICON_KEYS.map(k => `<label><input type="radio" name="${n}" value="${k}"${k === v ? ' checked' : ''}>${icon(k)}</label>`).join('')}</div></div>`,
};
const catOpts = kind => S.data.categories.filter(c => c.kind === kind).map(c => [c.id, c.name]);
const accOpts = () => S.data.accounts.map(a => [a.id, a.name]);
const cardOpts = () => S.data.cards.map(c => [c.id, c.name]);
const allAccOpts = () => [...S.data.accounts.map(a => [a.id, a.name]), ...S.data.cards.map(c => [c.id, `${c.name} (crédito)`])];
/* Opción para crear un concepto nuevo sin salir del formulario */
const NEW_CAT = '__new';
const catOptsNew = kind => [...catOpts(kind), [NEW_CAT, '+ Nueva categoría…']];
const newCatBox = () => `<div class="newcat" hidden><div class="f"><label for="fx-newcat">Nueva categoría</label><input class="inp" id="fx-newcat" placeholder="Ej. Café, Regalos, Clases…" maxlength="40" autocomplete="off"></div><div class="swatches sm">${CAT_COLORS.map(c => `<button type="button" class="sw" data-c="${c}" style="--c:${c}" aria-label="Color"></button>`).join('')}</div><div class="newcat-acts"><button type="button" class="btn quiet sm" data-nc="cancel">Cancelar</button><button type="button" class="btn primary sm" data-nc="ok">${icon('plus')}Crear y usar</button></div></div>`;
function bindNewCat(form, kindOf) {
  const sel = form.querySelector('[name=categoryId]'); const box = form.querySelector('.newcat'); const inp = box.querySelector('#fx-newcat');
  let prev = sel.value, color = null;
  const pickColor = c => { color = c; box.querySelectorAll('.sw').forEach(b => b.classList.toggle('on', b.dataset.c === c)); };
  const close = () => { box.hidden = true; inp.value = ''; };
  sel.addEventListener('focus', () => { if (sel.value !== NEW_CAT) prev = sel.value; });
  sel.addEventListener('change', () => {
    if (sel.value !== NEW_CAT) { prev = sel.value; return; }
    sel.value = prev; box.hidden = false;
    pickColor(nextCatColor(kindOf()));
    inp.focus();
  });
  box.querySelectorAll('.sw').forEach(b => b.addEventListener('click', () => pickColor(b.dataset.c)));
  const create = () => {
    const name = inp.value.trim(); if (!name) { toast('Escribe el nombre de la categoría'); inp.focus(); return; }
    const kind = kindOf();
    let c = S.data.categories.find(x => x.kind === kind && x.name.toLowerCase() === name.toLowerCase());
    if (!c) { c = { id: uid(), name, icon: kind === 'ingreso' ? 'wallet' : 'dots', color, kind }; S.data.categories.push(c); saveData(); toast(`Categoría “${name}” creada`); }
    else toast(`“${c.name}” ya existía, la elegí`);
    sel.innerHTML = catOptsNew(kind).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join(''); sel.value = c.id; prev = c.id; close();
  };
  box.querySelector('[data-nc=ok]').addEventListener('click', create);
  box.querySelector('[data-nc=cancel]').addEventListener('click', () => { close(); sel.focus(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); create(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); sel.focus(); } });
  return close;
}
/* Campo con sugerencias: escribes, filtra tus opciones; si escribes algo nuevo,
   ofrece guardarlo como cuenta y pide confirmación (con el tipo) antes de crearla. */
const fold = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const ACC_TYPES = [['debito', 'Débito / banco'], ['efectivo', 'Efectivo']];
function bindCombo(form, name, cfg0 = {}) {
  let cfg = { noun: 'cuenta', adj: 'nueva', types: ACC_TYPES, guess: nm => /efectivo|cash|cartera|monedero/.test(fold(nm)) ? 'efectivo' : 'debito', empty: 'Aún no tienes cuentas guardadas. Escribe su nombre, por ejemplo «BBVA» o «Efectivo».', ...cfg0 };
  const wrap = form.querySelector(`[data-f="${name}"] .cb`), q = wrap.querySelector('.cb-q'), hid = wrap.querySelector(`[name="${name}"]`), list = wrap.querySelector('.cb-list');
  let opts = [], active = -1, confirming = false, quiet = false;
  const label = id => (opts.find(o => o[0] === id) || [])[1] || '';
  const open = on => { list.hidden = !on; q.setAttribute('aria-expanded', on); wrap.classList.toggle('open', on); if (!on) { confirming = false; active = -1; } };
  const choose = (id, silent) => {
    hid.value = id || ''; q.value = label(id);
    wrap.classList.toggle('filled', !!hid.value);
    if (!silent) { hid.dispatchEvent(new Event('change', { bubbles: true })); wrap.classList.remove('pop'); void wrap.offsetWidth; wrap.classList.add('pop'); }
  };
  const items = () => [...list.querySelectorAll('[data-id],[data-new]')];
  const paint = () => {
    if (confirming) return;
    const t = fold(q.value); const typed = q.value.trim();
    const showAll = !t || (hid.value && t === fold(label(hid.value)));   // recién enfocado: muestra todo
    const shown = opts.filter(([, l]) => showAll || fold(l).includes(t));
    const exact = opts.some(([, l]) => fold(l) === t);
    list.innerHTML = shown.map(([id, l]) => `<button type="button" role="option" class="cb-it${id === hid.value ? ' on' : ''}" data-id="${id}">${esc(l)}</button>`).join('')
      + (typed && !exact && cfg.onCreate ? `<button type="button" role="option" class="cb-it cb-new" data-new>${icon('plus')}<span>Guardar «${esc(typed)}» como ${cfg.noun} ${cfg.adj}</span></button>` : '')
      + (!shown.length && (!typed || !cfg.onCreate) ? `<div class="cb-empty">${cfg.empty}</div>` : '');
    active = -1;
  };
  const ask = () => {
    const nm = q.value.trim(); if (!nm) return;
    confirming = true; open(true);
    const ex = cfg.extra;
    list.innerHTML = `<div class="cb-ask" role="dialog" aria-label="Confirmar ${cfg.noun} ${cfg.adj}"><p>¿Guardar <b>«${esc(nm)}»</b> como ${cfg.noun} ${cfg.adj}?</p>
      ${cfg.types ? `<div class="cb-type" role="radiogroup" aria-label="Tipo de ${cfg.noun}">${cfg.types.map(([k, l]) => `<button type="button" data-t="${k}" aria-pressed="false">${l}</button>`).join('')}</div>` : ''}
      ${ex ? `<label class="cb-extra"><span>${ex.label}</span><span class="cb-extra-box"><i aria-hidden="true">$</i><input class="inp" type="text" inputmode="decimal" data-money="dec" autocomplete="off" placeholder="${esc(ex.ph || '0')}" value="${ex.value ? ex.value() || '' : ''}"></span></label>` : ''}
      <div class="cb-acts"><button type="button" class="btn quiet sm" data-a="no">Cancelar</button><button type="button" class="btn primary sm" data-a="si">${icon('check')}Sí, guardar</button></div></div>`;
    let type = cfg.types ? (cfg.guess ? cfg.guess(nm) : cfg.types[0][0]) : null;
    const mark = () => list.querySelectorAll('[data-t]').forEach(b => { b.classList.toggle('on', b.dataset.t === type); b.setAttribute('aria-pressed', b.dataset.t === type); });
    mark();
    list.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { type = b.dataset.t; mark(); }));
    const exIn = list.querySelector('.cb-extra input');
    const cancel = () => { confirming = false; paint(); quiet = true; q.focus(); quiet = false; };
    const save = () => {
      const val = exIn ? parseFloat(exIn.value) : null;
      if (ex && ex.required && !(val > 0)) { toast(ex.need || 'Escribe el monto'); exIn.focus(); return; }
      const id = cfg.onCreate(nm, type, val); if (id && !opts.some(o => o[0] === id)) opts = [...opts, [id, nm]]; confirming = false; open(false); choose(id); quiet = true; q.focus(); quiet = false;
    };
    list.querySelector('[data-a=no]').addEventListener('click', cancel);
    list.querySelector('[data-a=si]').addEventListener('click', save);
    if (exIn) { exIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); } }); exIn.focus(); exIn.select(); }
    else list.querySelector('[data-a=si]').focus();
  };
  list.addEventListener('mousedown', e => { if (!e.target.closest('input')) e.preventDefault(); });       // no perder el foco al tocar la lista
  list.addEventListener('click', e => { const b = e.target.closest('[data-id],[data-new]'); if (!b) return; if (b.dataset.new !== undefined) ask(); else { choose(b.dataset.id); open(false); } });
  q.addEventListener('focus', () => { if (quiet) return; paint(); open(true); q.select(); });
  q.addEventListener('input', () => { confirming = false; paint(); open(true); });
  wrap.querySelector('.cb-arrow').addEventListener('click', () => { if (list.hidden) { q.focus(); } else open(false); });
  q.addEventListener('keydown', e => {
    if (confirming) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); confirming = false; paint(); } return; }
    const its = items();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(true); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + its.length) % Math.max(1, its.length); its.forEach((b, i) => b.classList.toggle('act', i === active)); its[active] && its[active].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const b = its[active] || its.find(x => x.dataset.id && fold(x.textContent) === fold(q.value)) || its.find(x => x.dataset.id);
      if (b && b.dataset.id) { choose(b.dataset.id); open(false); } else if (q.value.trim() && cfg.onCreate) ask();
    } else if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); e.stopPropagation(); open(false); q.value = label(hid.value); }
  });
  wrap.addEventListener('focusout', () => setTimeout(() => {
    if (wrap.contains(document.activeElement) || confirming) return;
    const hit = opts.find(([, l]) => fold(l) === fold(q.value));
    if (hit && hit[0] !== hid.value) choose(hit[0]); else q.value = label(hid.value);
    open(false);
  }, 0));
  return {
    setOpts(o) { opts = o; if (hid.value && !opts.some(x => x[0] === hid.value)) choose('', true); else q.value = label(hid.value); if (!list.hidden) paint(); },
    set(id, silent = true) { choose(opts.some(o => o[0] === id) ? id : '', silent); },
    config(o) { cfg = { ...cfg, ...o }; if (!list.hidden) { confirming = false; paint(); } },
  };
}
/* Crea una cuenta desde un formulario (ya confirmada por la usuaria) */
function quickAccount(name, type) {
  let a = S.data.accounts.find(x => fold(x.name) === fold(name));
  if (!a) { a = { id: uid(), name, type, institution: '', opening: 0 }; S.data.accounts.push(a); saveData(); toast(`Cuenta «${name}» guardada`); }
  return a.id;
}
/* Crea una deuda desde “Pago de deuda” con el total que se debe (ya confirmada) */
function quickDebt(name, _type, total) {
  let d = S.data.debts.find(x => fold(x.name) === fold(name));
  if (!d) { d = { id: uid(), name, creditor: '', original: total, initial: total, monthly: null, payDay: 15, rate: null, start: thisMonth() }; S.data.debts.push(d); saveData(); toast(`Deuda «${name}» guardada · puedes completar sus datos en Deudas`); }
  return d.id;
}
function need(form, ok, msg) { if (!ok) { toast(msg); return false; } return true; }

/* ---------- Mover dinero entre mis cuentas ---------- */
function formMover(preset = {}) {
  const A = S.data.accounts;
  if (A.length < 2) { toast('Para mover dinero necesitas al menos dos cuentas. Agrega la otra.'); formAccount(null); return; }
  const from = preset.accountId || (mainAccount() || A[0]).id;
  const to = preset.targetId || (A.find(a => a.id !== from) || {}).id;
  const body = `<p class="hint mv-intro">Pasaste dinero de una cuenta a otra. No cuenta como gasto ni como ingreso: solo cambia cuánto hay en cada cuenta.</p>
    ${F.amount('amount', preset.amount)}
    <div class="mv-pair"><div class="fr">${F.sel('accountId', 'De la cuenta', accOpts(), from)}${F.sel('targetId', 'A la cuenta', accOpts(), to)}</div><button type="button" class="btn quiet sm mv-swap" data-swap aria-label="Invertir las cuentas">${icon('swap')}Invertir</button></div>
    <div class="mv-live" aria-live="polite"></div>
    <div class="fr">${F.date('date', 'Fecha', preset.date)}${F.text('desc', 'Nota (opcional)', '', 'Ej. Para la renta')}</div>`;
  const dr = openDrawer({ title: 'Mover dinero', eyebrow: 'Entre mis cuentas', body, saveLabel: 'Mover',
    onSave: (o, form) => {
      if (!need(form, o.amount > 0, 'Escribe cuánto dinero moviste')) return;
      if (!need(form, o.accountId && o.targetId, 'Elige las dos cuentas')) return;
      if (!need(form, o.accountId !== o.targetId, 'Elige dos cuentas distintas')) return;
      const a = byId(A, o.accountId), b = byId(A, o.targetId); const date = o.date || todayISO();
      const left = a ? accountBalanceAt(a, date) - o.amount : 0;
      const tx = { id: uid(), type: 'transferencia', date, desc: o.desc || `De ${a.name} a ${b.name}`, amount: o.amount, method: 'transferencia', accountId: o.accountId, targetId: o.targetId, categoryId: null, fixed: false, fromFreelance: false, notes: '' };
      S.data.transactions.push(tx); saveData(); closeDrawer(); render();
      dispatchEvent(new CustomEvent('rm:tx', { detail: tx }));
      toast(`Movido ${money2(o.amount)} de ${a.name} a ${b.name}${left < 0 ? ' · ojo: ' + a.name + ' queda en negativo' : ''}`);
    } });
  const form = dr.querySelector('form'); const live = form.querySelector('.mv-live');
  const paint = () => {
    const o = readForm(form); const a = byId(A, o.accountId), b = byId(A, o.targetId); const amt = o.amount > 0 ? o.amount : 0; const d = o.date || todayISO();
    if (!a || !b) { live.innerHTML = ''; return; }
    const row = (x, sign) => { const now = accountBalanceAt(x, d); return `<div class="mv-r"><b>${esc(x.name)}</b><span class="num">${money2(now)}</span><i aria-hidden="true">→</i><span class="num ${amt ? (sign < 0 && now - amt < 0 ? 'neg' : 'pos') : ''}">${money2(now + sign * amt)}</span></div>`; };
    live.innerHTML = a.id === b.id ? '<div class="hint">Elige dos cuentas distintas.</div>' : row(a, -1) + row(b, 1);
  };
  form.addEventListener('input', paint); form.addEventListener('change', paint);
  form.querySelector('[data-swap]').addEventListener('click', () => { const f = form.querySelector('[name=accountId]'), t = form.querySelector('[name=targetId]'); const x = f.value; f.value = t.value; t.value = x; paint(); });
  paint();
}

/* ---------- Movimiento ---------- */
function formTx(t, preset = {}) {
  const isNew = !t; const v = { type: 'gasto', date: todayISO(), method: 'debito', accountId: (mainAccount() || S.data.accounts[0] || {}).id, categoryId: 'alimentacion', fixed: false, ...preset, ...(t || {}) };
  const body = `
    ${F.seg('type', Object.entries(TYPES), v.type)}
    ${F.amount('amount', typeof mxAmountShown === 'function' ? mxAmountShown(v) : v.amount)}
    <div class="fr">${F.date('date', 'Fecha', v.date)}${F.text('desc', 'Descripción', v.desc, 'Ej. Súper, Gasolina…', 'required')}</div>
    ${F.sel('categoryId', 'Categoría', catOptsNew(v.type === 'ingreso' ? 'ingreso' : 'gasto'), v.categoryId)}
    ${newCatBox()}
    <div class="f cc-f" data-f="cc"><label>¿Es con tarjeta de crédito?</label>${F.seg('cc', [['no', 'No, cuenta o efectivo'], ['si', 'Sí, tarjeta de crédito']], (v.method === 'credito' || byId(S.data.cards, v.accountId)) ? 'si' : 'no')}<div class="hint cc-hint"></div></div>
    ${F.sel('method', 'Método de pago', Object.entries(METHODS), v.method)}
    ${F.combo('accountId', 'Cuenta o tarjeta', '', 'Escribe o elige, ej. HSBC, Nu, Efectivo')}
    <div class="acc-pills" role="radiogroup" aria-label="Elige la cuenta" hidden></div>
    <div class="tx-live" aria-live="polite" hidden></div>
    ${F.combo('targetId', 'Destino', '', 'Escribe o elige…')}
    ${F.toggle('fixed', 'Es un gasto fijo (renta, servicios, mensualidades…)', v.fixed)}
    <label class="toggle ff"><input type="checkbox" name="fromFreelance"${v.fromFreelance ? ' checked' : ''}><span>Lo pagué con dinero de freelance</span></label>
    ${typeof mxTxFields === 'function' ? mxTxFields(v) : ''}
    ${F.area('notes', 'Notas (opcional)', v.notes)}`;
  const dr = openDrawer({ title: isNew ? ({ gasto: '¿Qué gastaste?', ingreso: '¿Cuánto entró?', pago_tarjeta: 'Pago de tarjeta', pago_deuda: 'Abono a una deuda', ahorro: '¿Cuánto apartaste?', transferencia: 'Mover entre cuentas' }[v.type] || 'Nuevo movimiento') : 'Editar movimiento', eyebrow: isNew ? 'Registrar' : dateLong(v.date), body, saveLabel: isNew ? 'Registrar' : 'Guardar cambios',
    onSave: (o, form) => {
      if (!need(form, o.amount > 0, 'Escribe un monto mayor a cero')) return; if (!need(form, o.desc, 'Escribe una descripción')) return;
      if (!need(form, o.accountId, 'Elige la cuenta, o escribe una nueva y guárdala')) return;
      const isCard = !!byId(S.data.cards, o.accountId); const cc = o.cc === 'si' && ['gasto', 'ingreso'].includes(o.type); delete o.cc;
      if (cc && !isCard) { if (!need(form, false, S.data.cards.length ? 'Elige la tarjeta de crédito' : 'Primero agrega una tarjeta en la sección Tarjetas')) return; }
      if (['gasto', 'ingreso'].includes(o.type) && isCard) o.method = 'credito';
      if (o.type === 'gasto' && o.method === 'credito' && !isCard) o.method = 'debito';
      if (!['gasto', 'ingreso'].includes(o.type) && isCard) { if (!need(form, false, 'Elige una cuenta de débito o efectivo')) return; }
      if (['transferencia', 'pago_tarjeta', 'pago_deuda'].includes(o.type) && !o.targetId) { if (!need(form, false, 'Elige el destino')) return; }
      if (!['gasto', 'ingreso'].includes(o.type)) o.categoryId = null;
      if (!['gasto', 'ingreso', 'pago_deuda'].includes(o.type)) o.fixed = false;
      if (!['transferencia', 'pago_tarjeta', 'pago_deuda'].includes(o.type)) o.targetId = null;
      if (!['gasto', 'ahorro'].includes(o.type)) o.fromFreelance = false;
      if (o.type === 'pago_deuda') { const d = byId(S.data.debts, o.targetId); if (d && !(d.monthly > 0) && o.fixed) d.monthly = o.amount; }
      if (o.type === 'ingreso' && o.method === 'credito' && !isCard) o.method = 'transferencia';
      if (typeof mxTxSave === 'function') mxTxSave(o);
      const after = typeof txAfterNote === 'function' ? txAfterNote(o, t) : '';
      if (isNew) { S.data.transactions.push({ id: uid(), ...o }); toast(after || (o.type === 'ingreso' ? 'Ingreso registrado' : 'Movimiento registrado')); dispatchEvent(new CustomEvent('rm:tx', { detail: o })); }
      else { Object.assign(t, o); toast(after || 'Cambios guardados'); }
      saveData(); closeDrawer(); render();
      if (isNew && o.type === 'ingreso' && typeof planSplit === 'function') planSplit(o);
    },
    onDelete: isNew ? null : () => confirmBox('¿Eliminar este movimiento?', t.recurringId ? 'Es un gasto recurrente: solo se quitará de este mes.' : 'Esta acción no se puede deshacer.', () => { if (t.recurringId) S.data.skips.push(t.id); S.data.transactions = S.data.transactions.filter(x => x.id !== t.id); saveData(); closeDrawer(); render(); toast('Movimiento eliminado'); }) });
  const form = dr.querySelector('form');
  if (typeof mxBindTxFields === 'function') mxBindTxFields(form);
  const acc = bindCombo(form, 'accountId', { onCreate: quickAccount });
  const dest = bindCombo(form, 'targetId');
  const FIXED_LABEL = { gasto: 'Es un gasto fijo (renta, servicios, mensualidades…)', ingreso: 'Es un ingreso fijo (sueldo, renta que cobras, pensión…)', pago_deuda: 'Es un pago fijo de cada mes (mensualidad)' };
  const closeNewCat = bindNewCat(form, () => form.querySelector('[name=type]:checked').value === 'ingreso' ? 'ingreso' : 'gasto');
  const sync = () => {
    const type = form.querySelector('[name=type]:checked').value; const method = form.querySelector('[name=method]');
    const show = (n, on) => { const el = form.querySelector(`[data-f="${n}"]`); if (el) el.hidden = !on; };
    const gi = type === 'gasto' || type === 'ingreso'; const ccOn = gi && (form.querySelector('[name=cc]:checked') || {}).value === 'si';
    show('categoryId', gi); if (!gi) closeNewCat(); show('cc', gi); show('method', type === 'gasto' && !ccOn);
    [...method.options].forEach(op => { op.hidden = op.value === 'credito'; }); if (!ccOn && method.value === 'credito') method.value = 'debito';
    const hint = form.querySelector('.cc-hint'); hint.textContent = !S.data.cards.length && ccOn ? 'Aún no tienes tarjetas: agrégalas en la sección Tarjetas.' : ccOn ? (type === 'ingreso' ? 'Reembolso o saldo a favor en tu tarjeta: baja lo que debes, no cuenta como dinero disponible.' : 'Se suma a lo que debes en la tarjeta; no sale de tus cuentas hoy.') : '';
    show('targetId', ['transferencia', 'pago_tarjeta', 'pago_deuda'].includes(type));
    const ff = form.querySelector('.toggle.ff'); ff.hidden = !(['gasto', 'ahorro'].includes(type) && S.data.categories.some(c => c.split)); ff.querySelector('span').textContent = type === 'ahorro' ? 'Este ahorro viene de un ingreso freelance' : 'Lo pagué con dinero de freelance';
    const tg = form.querySelector('.toggle:not(.ff)'); tg.hidden = !FIXED_LABEL[type]; if (FIXED_LABEL[type]) tg.lastChild.textContent = FIXED_LABEL[type];
    form.querySelector('label[for=fx-accountId]').textContent = type === 'transferencia' ? 'Desde la cuenta' : type === 'gasto' ? 'Cuenta o efectivo' : type === 'ingreso' ? 'Cuenta donde entra' : 'Cuenta desde la que pagas';
    // categorías por tipo
    const cs = form.querySelector('[name=categoryId]'); const kind = type === 'ingreso' ? 'ingreso' : 'gasto';
    if (cs.dataset.kind !== kind) { const cur = cs.value; closeNewCat(); cs.innerHTML = catOptsNew(kind).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join(''); cs.dataset.kind = kind; if ([...cs.options].some(o => o.value === cur)) cs.value = cur; else if (kind === 'ingreso') cs.value = 'sueldo'; }
    // cuentas: sólo débito/efectivo salvo gasto
    const as = form.querySelector('[name=accountId]'); let cur = as.value; const opts = ccOn ? cardOpts() : accOpts();
    if (!opts.some(o => o[0] === cur)) cur = ccOn ? ((S.data.cards[0] || {}).id || '') : ((S.data.accounts.find(a => method.value === 'efectivo' ? a.type === 'efectivo' : a.type !== 'efectivo') || S.data.accounts[0] || {}).id || '');
    acc.setOpts(opts); acc.set(cur);
    paintPills(ccOn ? [] : opts, cur);
    form.querySelector('label[for=fx-accountId]').textContent = ccOn ? '¿Cuál tarjeta?' : form.querySelector('label[for=fx-accountId]').textContent;
    // destino
    const tcur = form.querySelector('[name=targetId]').value;
    const topts = type === 'transferencia' ? accOpts().filter(o => o[0] !== as.value) : type === 'pago_tarjeta' ? cardOpts() : type === 'pago_deuda' ? S.data.debts.map(d => [d.id, d.name]) : [];
    dest.config(type === 'transferencia' ? { onCreate: quickAccount, noun: 'cuenta', types: ACC_TYPES, extra: null, empty: 'Escribe el nombre de la cuenta a la que mueves el dinero.' }
      : type === 'pago_deuda' ? { onCreate: quickDebt, noun: 'deuda', types: null, extra: { label: '¿Cuánto debes en total?', ph: 'Ej. 18000', required: true, need: 'Escribe cuánto debes en total' }, empty: 'Aún no tienes deudas. Escribe a quién le debes, ej. «Préstamo de mamá» o «Crédito auto».' }
      : { onCreate: null, noun: 'tarjeta', types: null, extra: null, empty: 'Aún no tienes tarjetas de crédito. Agrégalas en la sección Tarjetas.' });
    dest.setOpts(topts); dest.set(topts.some(o => o[0] === tcur) ? tcur : (topts.length === 1 ? topts[0][0] : ''));
    form.querySelector('label[for=fx-targetId]').textContent = type === 'transferencia' ? 'A la cuenta' : type === 'pago_tarjeta' ? 'Tarjeta que pagas' : 'Deuda que pagas';
    if (ccOn) method.value = 'credito';
    if (typeof txLiveHTML === 'function') { const box = form.querySelector('.tx-live'); const h = txLiveHTML(form, t); box.innerHTML = h; box.hidden = !h; }
  };
  // botones rápidos con cada cuenta y su saldo de hoy
  const pills = form.querySelector('.acc-pills'); let pillKey = '';
  function paintPills(opts, cur) {
    const show = opts.length > 1 && opts.length <= 10; pills.hidden = !show; if (!show) return;
    const key = opts.map(o => o[0]).join('|');
    if (key !== pillKey) {
      pillKey = key; pills._goo = false; pills.classList.remove('goo-tabs');
      pills.innerHTML = opts.map(([id, nm]) => { const a = byId(S.data.accounts, id); return `<button type="button" role="radio" class="acc-pill" data-id="${id}"><b>${esc(nm)}</b>${a ? `<small>${money0(accountBalanceAt(a, todayISO()))}</small>` : ''}</button>`; }).join('');
    }
    pills.querySelectorAll('.acc-pill').forEach(b => { const on = b.dataset.id === cur; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    pills.dispatchEvent(new Event('change'));
  }
  pills.addEventListener('click', e => { const b = e.target.closest('.acc-pill'); if (!b) return; acc.set(b.dataset.id, false); });
  acc.setOpts(allAccOpts()); acc.set(v.accountId);
  dest.setOpts([...accOpts(), ...cardOpts(), ...S.data.debts.map(d => [d.id, d.name])]); dest.set(v.targetId);
  form.addEventListener('change', e => {
    if (!['type', 'accountId', 'method', 'cc', 'categoryId', 'date', 'fromFreelance'].includes(e.target.name)) return;
    if (e.target.name === 'method' && e.target.value === 'efectivo') { const a = S.data.accounts.find(x => x.type === 'efectivo'); const c = byId(S.data.accounts, form.querySelector('[name=accountId]').value); if (a && c && c.type !== 'efectivo') acc.set(a.id); }
    sync();
  });
  form.addEventListener('input', e => { if (e.target.name === 'amount') { const box = form.querySelector('.tx-live'); const h = typeof txLiveHTML === 'function' ? txLiveHTML(form, t) : ''; box.innerHTML = h; box.hidden = !h; } });
  sync();
}

/* ---------- Tarjeta ---------- */
function formCard(c) {
  const isNew = !c; const v = { cutDay: 15, payDay: 5, minPct: 5, color: '#9B2B5A', opening: 0, ...(c || {}) };
  const body = `<div class="fr">${F.text('name', 'Nombre', v.name, 'Ej. BBVA Azul', 'required')}${F.text('institution', 'Institución', v.institution, 'Ej. BBVA')}</div>
    <div class="fr">${F.num('limit', 'Límite de crédito', v.limit, '20000', 'required')}${F.num('opening', isNew ? 'Saldo actual (lo que debes hoy)' : 'Saldo inicial registrado', v.opening, '0')}</div>
    <div class="fr">${F.num('cutDay', 'Día de corte', v.cutDay, '15', 'min="1" max="31"')}${F.num('payDay', 'Día límite de pago', v.payDay, '5', 'min="1" max="31"')}</div>
    <div class="fr">${F.num('minPct', 'Pago mínimo (% del saldo)', v.minPct, '5')}${F.num('noInterest', 'Pago para no generar intereses', v.noInterest, 'Automático', '')}</div>
    ${F.num('rate', 'Tasa de interés anual (%) · opcional', v.rate, '42.9')}
    ${F.colors('color', v.color)}
    <div class="hint">El saldo se actualiza solo con cada compra a crédito, mensualidad y pago que registres. “Pago para no generar intereses” se calcula con el saldo del cierre anterior si lo dejas vacío.</div>`;
  openDrawer({ title: isNew ? 'Agregar tarjeta' : 'Editar tarjeta', eyebrow: 'Tarjeta de crédito', body, saveLabel: isNew ? 'Agregar' : 'Guardar',
    onSave: (o, f) => { if (!need(f, o.name, 'Escribe el nombre')) return; if (!need(f, o.limit > 0, 'Escribe el límite')) return; o.opening = o.opening || 0; if (isNew) S.data.cards.push({ id: uid(), ...o }); else Object.assign(c, o); saveData(); closeDrawer(); render(); toast(isNew ? 'Tarjeta agregada' : 'Tarjeta guardada'); },
    onDelete: isNew ? null : () => confirmBox(`¿Eliminar ${c.name}?`, 'Se eliminarán también sus compras a meses. Los movimientos se conservan.', () => { S.data.cards = S.data.cards.filter(x => x.id !== c.id); S.data.installments = S.data.installments.filter(i => i.cardId !== c.id); saveData(); closeDrawer(); render(); toast('Tarjeta eliminada'); }) });
}
function detailCard(c) {
  const m = cardMonth(c, S.month); const ym = S.month;
  const inst = S.data.installments.filter(i => i.cardId === c.id && installmentInfo(i, ym).active);
  const txs = S.data.transactions.filter(t => inMonth(t, ym) && ((t.type === 'gasto' && t.accountId === c.id) || (t.type === 'pago_tarjeta' && t.targetId === c.id))).sort((a, b) => b.date.localeCompare(a.date));
  const body = `<dl class="detail"><dt>Saldo actual</dt><dd class="num"><b>${money0(m.bal)}</b></dd><dt>Límite</dt><dd class="num">${money0(c.limit)}</dd><dt>Disponible</dt><dd class="num pos">${money0(m.available)}</dd><dt>Utilización</dt><dd class="num">${pct(m.util)}</dd><dt>Corte</dt><dd>día ${c.cutDay}</dd><dt>Límite de pago</dt><dd>${dateLong(m.payDate)} ${statusTag(m.status)}</dd><dt>Pago mínimo</dt><dd class="num">${money0(m.minPay)}</dd><dt>Sin intereses</dt><dd class="num">${money0(m.noInterest)}</dd><dt>Pagado este mes</dt><dd class="num">${money0(m.paid)}</dd><dt>Compras del mes</dt><dd class="num">${money0(m.purchases)}</dd>${inst.length ? `<dt>Mensualidades</dt><dd class="num">${money0(m.instMonthly)} (${inst.map(i => esc(i.desc)).join(', ')})</dd>` : ''}</dl>
    <div class="chips"><button type="button" class="btn primary sm" data-pay>${icon('check')}Registrar pago</button><button type="button" class="btn secondary sm" data-buy>${icon('plus')}Compra con esta tarjeta</button><button type="button" class="btn secondary sm" data-edit>${icon('edit')}Editar</button></div>
    <div><div class="eyebrow" style="margin-bottom:6px">Movimientos de ${monthLabel(ym)}</div><div class="list">${txs.length ? txs.map(t => txRow(t)).join('') : '<p class="mut">Sin movimientos este mes.</p>'}</div></div>`;
  const dr = openDrawer({ title: c.name, eyebrow: c.institution || 'Tarjeta de crédito', body });
  dr.querySelector('[data-pay]').addEventListener('click', () => formTx(null, { type: 'pago_tarjeta', targetId: c.id, amount: Math.max(0, Math.min(m.noInterest, m.prev) - m.paid) || m.bal, desc: `Pago ${c.name}`, method: 'transferencia' }));
  dr.querySelector('[data-buy]').addEventListener('click', () => formTx(null, { type: 'gasto', accountId: c.id, method: 'credito' }));
  dr.querySelector('[data-edit]').addEventListener('click', () => formCard(c));
  dr.querySelectorAll('[data-tx]').forEach(r => r.addEventListener('click', () => formTx(byId(S.data.transactions, r.dataset.tx))));
}

/* ---------- Compra a meses ---------- */
function formInstallment(i) {
  const isNew = !i; const v = { months: 12, start: thisMonth(), cardId: (S.data.cards[0] || {}).id, categoryId: 'compras', ...(i || {}) };
  const body = `${F.text('desc', 'Descripción', v.desc, 'Ej. Laptop', 'required')}
    <div class="fr">${F.num('total', 'Monto total', v.total, '18000', 'required')}${F.num('months', 'Número de meses', v.months, '12', 'min="1" required')}</div>
    <div class="fr">${F.month('start', 'Mes de inicio', v.start)}${F.sel('cardId', 'Tarjeta', cardOpts(), v.cardId)}</div>
    ${F.sel('categoryId', 'Categoría', catOpts('gasto'), v.categoryId)}
    <div class="hint" id="ins-calc"></div>`;
  const dr = openDrawer({ title: isNew ? 'Compra a meses' : 'Editar compra a meses', eyebrow: 'Pago diferido', body, saveLabel: isNew ? 'Registrar' : 'Guardar',
    onSave: (o, f) => { if (!need(f, o.desc && o.total > 0 && o.months > 0, 'Completa descripción, monto y meses')) return; if (!need(f, o.cardId, 'Agrega una tarjeta primero')) return; if (isNew) S.data.installments.push({ id: uid(), ...o }); else Object.assign(i, o); saveData(); closeDrawer(); render(); toast('Compra a meses guardada'); },
    onDelete: isNew ? null : () => confirmBox(`¿Eliminar ${i.desc}?`, 'Dejará de sumarse a la tarjeta y al presupuesto.', () => { S.data.installments = S.data.installments.filter(x => x.id !== i.id); saveData(); closeDrawer(); render(); toast('Eliminada'); }) });
  const f = dr.querySelector('form'); const calc = () => { const o = readForm(f); const el = f.querySelector('#ins-calc'); if (o.total > 0 && o.months > 0) { const end = addMonths(o.start || thisMonth(), o.months - 1); el.innerHTML = `Mensualidad de <b>${money(o.total / o.months)}</b> · termina en <b>${monthLabel(end)}</b>. No la registres además como gasto: la mensualidad se suma sola cada mes a la tarjeta y a tus gastos fijos.`; } else el.textContent = ''; };
  f.addEventListener('input', calc); calc();
}

/* ---------- Deuda ---------- */
function formDebt(d) {
  const isNew = !d; const v = { payDay: 15, start: thisMonth(), ...(d || {}) };
  const body = `<div class="fr">${F.text('name', 'Nombre de la deuda', v.name, 'Ej. Crédito del auto', 'required')}${F.text('creditor', 'Acreedor', v.creditor, 'Ej. Banco, familiar…')}</div>
    <div class="fr">${F.num('original', 'Monto original', v.original, '30000', 'required')}${F.num('initial', isNew ? 'Saldo pendiente hoy' : 'Saldo pendiente al registrarla', v.initial, '18000', 'required')}</div>
    <div class="fr">${F.num('monthly', 'Pago mensual', v.monthly, '2000')}${F.num('payDay', 'Día de pago', v.payDay, '15', 'min="1" max="31"')}</div>
    <div class="fr">${F.num('rate', 'Tasa anual (%) · opcional', v.rate, '0')}${F.month('start', 'Mes en que la registras', v.start)}</div>
    <div class="hint">El saldo baja con cada “Pago de deuda” que registres. La fecha estimada de liquidación se calcula con el pago mensual.</div>`;
  openDrawer({ title: isNew ? 'Agregar deuda' : 'Editar deuda', eyebrow: 'Deuda', body, saveLabel: isNew ? 'Agregar' : 'Guardar',
    onSave: (o, f) => { if (!need(f, o.name && o.original > 0, 'Escribe nombre y monto original')) return; if (o.initial == null) o.initial = o.original; if (isNew) S.data.debts.push({ id: uid(), ...o }); else Object.assign(d, o); saveData(); closeDrawer(); render(); toast(isNew ? 'Deuda agregada' : 'Deuda guardada'); },
    onDelete: isNew ? null : () => confirmBox(`¿Eliminar ${d.name}?`, 'Los pagos registrados se conservan como movimientos.', () => { S.data.debts = S.data.debts.filter(x => x.id !== d.id); saveData(); closeDrawer(); render(); toast('Deuda eliminada'); }) });
}
function detailDebt(d) {
  const i = debtInfo(d, S.month);
  const txs = S.data.transactions.filter(t => t.type === 'pago_deuda' && t.targetId === d.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  const body = `<dl class="detail"><dt>Pendiente</dt><dd class="num"><b>${money0(i.pending)}</b></dd><dt>Original</dt><dd class="num">${money0(d.original)}</dd><dt>Pagado</dt><dd class="num pos">${money0(i.paidTotal)} (${pct(i.progress)})</dd><dt>Pago mensual</dt><dd class="num">${money0(d.monthly)}</dd><dt>Próximo pago</dt><dd>${dateLong(i.payDate)} ${i.done ? '' : statusTag(i.status)}</dd><dt>Liquidación</dt><dd>${i.done ? 'Liquidada' : i.endMonth ? monthLabel(i.endMonth) : '—'}</dd>${d.rate ? `<dt>Tasa</dt><dd>${d.rate}% anual</dd>` : ''}</dl>
    <div class="chips"><button type="button" class="btn primary sm" data-pay>${icon('check')}Registrar pago</button><button type="button" class="btn secondary sm" data-edit>${icon('edit')}Editar</button></div>
    <div><div class="eyebrow" style="margin-bottom:6px">Pagos</div><div class="list">${txs.length ? txs.map(t => txRow(t)).join('') : '<p class="mut">Sin pagos registrados.</p>'}</div></div>`;
  const dr = openDrawer({ title: d.name, eyebrow: d.creditor || 'Deuda', body });
  dr.querySelector('[data-pay]').addEventListener('click', () => formTx(null, { type: 'pago_deuda', targetId: d.id, amount: d.monthly, desc: `Pago ${d.name}`, method: 'transferencia' }));
  dr.querySelector('[data-edit]').addEventListener('click', () => formDebt(d));
  dr.querySelectorAll('[data-tx]').forEach(r => r.addEventListener('click', () => formTx(byId(S.data.transactions, r.dataset.tx))));
}

/* ---------- Recurrente ---------- */
function formRecurring(r) {
  const isNew = !r; const v = { freq: 'mensual', day: 1, categoryId: 'servicios', method: 'debito', accountId: (S.data.accounts[0] || {}).id, start: thisMonth(), active: true, ...(r || {}) };
  const body = `${F.text('name', 'Nombre', v.name, 'Ej. Netflix, Renta…', 'required')}
    <div class="fr">${F.num('amount', 'Monto', v.amount, '219', 'required')}${F.sel('freq', 'Frecuencia', Object.entries(FREQ), v.freq)}</div>
    <div class="fr">${F.num('day', 'Día de cobro', v.day, '1', 'min="1" max="31"')}${F.month('start', 'Desde', v.start)}</div>
    ${F.sel('categoryId', 'Categoría', catOpts('gasto'), v.categoryId)}
    <div class="fr">${F.sel('method', 'Método de pago', Object.entries(METHODS), v.method)}${F.sel('accountId', 'Cuenta o tarjeta', allAccOpts(), v.accountId)}</div>
    ${F.toggle('active', 'Activo (se agrega automáticamente cada mes)', v.active)}`;
  const dr = openDrawer({ title: isNew ? 'Gasto recurrente' : 'Editar recurrente', eyebrow: 'Se repite', body, saveLabel: isNew ? 'Agregar' : 'Guardar',
    onSave: (o, f) => { if (!need(f, o.name && o.amount > 0, 'Escribe nombre y monto')) return; if (byId(S.data.cards, o.accountId)) o.method = 'credito'; else if (o.method === 'credito') o.method = 'debito'; if (isNew) S.data.recurring.push({ id: uid(), ...o }); else { Object.assign(r, o); S.data.transactions.filter(t => t.recurringId === r.id && t.date.slice(0, 7) >= thisMonth()).forEach(t => Object.assign(t, { desc: o.name, amount: o.amount, categoryId: o.categoryId, method: o.method, accountId: o.accountId })); } saveData(); closeDrawer(); render(); toast('Recurrente guardado'); },
    onDelete: isNew ? null : () => confirmBox(`¿Eliminar ${r.name}?`, 'Se quitará de este mes en adelante. Los meses pasados se conservan.', () => { S.data.recurring = S.data.recurring.filter(x => x.id !== r.id); S.data.transactions = S.data.transactions.filter(t => !(t.recurringId === r.id && t.date.slice(0, 7) >= thisMonth())); saveData(); closeDrawer(); render(); toast('Recurrente eliminado'); }) });
  // Método y cuenta van de la mano: crédito ⇄ tarjeta, efectivo ⇄ cuenta de efectivo
  const form = dr && dr.querySelector ? dr.querySelector('form') : document.querySelector('.drawer form');
  const m = form.querySelector('[name=method]'), as = form.querySelector('[name=accountId]');
  const pick = k => { const accs = S.data.accounts; return (k === 'efectivo' ? accs.find(a => a.type === 'efectivo') : accs.find(a => a.type !== 'efectivo')) || accs[0]; };
  m.addEventListener('change', () => {
    const isCard = !!byId(S.data.cards, as.value);
    if (m.value === 'credito' && !isCard) { if (S.data.cards[0]) as.value = S.data.cards[0].id; else { toast('Agrega una tarjeta de crédito en Tarjetas para usar este método'); m.value = 'debito'; } }
    else if (m.value !== 'credito' && isCard) { const a = pick(m.value); if (a) as.value = a.id; else { toast('Agrega una cuenta de débito o efectivo en Ajustes'); m.value = 'credito'; } }
    else if (m.value === 'efectivo') { const a = S.data.accounts.find(x => x.type === 'efectivo'); const c = byId(S.data.accounts, as.value); if (a && c && c.type !== 'efectivo') as.value = a.id; }
  });
  as.addEventListener('change', () => { const isCard = !!byId(S.data.cards, as.value); if (isCard) m.value = 'credito'; else if (m.value === 'credito') m.value = 'debito'; });
}

/* ---------- Categoría ---------- */
function formCategory(c) {
  const isNew = !c; const v = { kind: 'gasto', icon: 'dots', color: CAT_COLORS[0], ...(c || {}) };
  const body = `${F.text('name', 'Nombre', v.name, 'Ej. Hogar', 'required')}${F.seg('kind', [['gasto', 'Gasto'], ['ingreso', 'Ingreso']], v.kind)}${F.icons('icon', v.icon)}${F.colors('color', v.color)}`;
  openDrawer({ title: isNew ? 'Nueva categoría' : 'Editar categoría', eyebrow: 'Categoría', body, saveLabel: isNew ? 'Crear' : 'Guardar',
    onSave: (o, f) => { if (!need(f, o.name, 'Escribe el nombre')) return; if (isNew) S.data.categories.push({ id: uid(), ...o }); else Object.assign(c, o); saveData(); closeDrawer(); render(); toast('Categoría guardada'); },
    onDelete: isNew || c.id === 'otros' ? null : () => confirmBox(`¿Eliminar ${c.name}?`, 'Sus movimientos pasarán a “Otros”.', () => { S.data.transactions.forEach(t => { if (t.categoryId === c.id) t.categoryId = c.kind === 'ingreso' ? 'otros_ing' : 'otros'; }); S.data.recurring.forEach(r => { if (r.categoryId === c.id) r.categoryId = 'otros'; }); delete S.data.budgets[c.id]; S.data.categories = S.data.categories.filter(x => x.id !== c.id); saveData(); closeDrawer(); render(); toast('Categoría eliminada'); }) });
}

/* ---------- Presupuesto ---------- */
function nextCatColor(kind = 'gasto', group) {
  const cs = S.data.categories.filter(c => c.kind === kind);
  const n = (list, hex) => list.filter(c => String(c.color).toUpperCase() === hex).length;
  const inG = group ? cs.filter(c => c.group === group) : [];
  // el color menos usado; si hay grupo, primero los que no estén en ese grupo
  return CAT_SPREAD.map(i => CAT_COLORS[i]).map((hex, o) => [hex, n(inG, hex) * 1000 + n(cs, hex) * 10 + o / 100]).sort((a, b) => a[1] - b[1])[0][0];
}
/* Crea un concepto (categoría de gasto) desde Presupuesto, ya confirmado */
function quickConcept(name) {
  let c = S.data.categories.find(x => x.kind === 'gasto' && fold(x.name) === fold(name));
  if (!c) { c = { id: uid(), name, icon: 'dots', color: nextCatColor('gasto'), kind: 'gasto' }; S.data.categories.push(c); saveData(); toast(`Concepto «${name}» creado`); }
  return c.id;
}
function formBudget(catId) {
  const c = catId ? byId(S.data.categories, catId) : null;
  const cur = c ? S.data.budgets[c.id] : null;
  const body = c
    ? `${F.text('catName', 'Concepto', c.name, 'Ej. Súper, Café, Gimnasio', 'required maxlength="40"')}${F.colors('catColor', String(c.color).toUpperCase())}<div class="fr">${F.num('amount', 'Presupuesto mensual', cur, '4000', 'required')}${F.sel('catGroup', 'Grupo', [['', 'Sin grupo'], ...PLAN_GROUPS], c.group || '')}</div>${F.toggle('catFixed', 'Es un gasto fijo (no se puede recortar)', isFixedCat(c))}<div class="hint">El nombre y el color cambian en toda la app (movimientos, gráficas y reportes). El monto aplica a todos los meses.</div>`
    : `${F.combo('categoryId', 'Concepto', 'Elige uno de tus conceptos o escribe uno nuevo (ej. Café, Gimnasio, Regalos) y guárdalo.', 'Escribe o elige un concepto')}${F.colors('catColor', '')}<div class="fr">${F.num('amount', 'Presupuesto mensual', '', '4000', 'required')}${F.sel('catGroup', 'Grupo', [['', 'Sin grupo'], ...PLAN_GROUPS], '')}</div>${F.toggle('catFixed', 'Es un gasto fijo (no se puede recortar)', false)}<div class="hint">Aplica a todos los meses. Verás una alerta discreta si te pasas.</div>`;
  const dr = openDrawer({ title: c ? (cur ? 'Editar concepto' : 'Asignar presupuesto') : 'Nuevo concepto', eyebrow: 'Presupuesto', body, saveLabel: 'Guardar',
    onSave: (o, f) => {
      const id = c ? c.id : o.categoryId;
      if (!need(f, id, 'Elige un concepto, o escribe uno nuevo y guárdalo')) return;
      if (c && !need(f, (o.catName || '').trim(), 'Escribe el nombre del concepto')) return;
      if (!need(f, o.amount > 0, 'Escribe un monto')) return;
      const k = byId(S.data.categories, id);
      if (k) { if (c) k.name = o.catName.trim(); if (o.catColor) k.color = o.catColor; if (o.catGroup) k.group = o.catGroup; else delete k.group; k.fixedCost = !!o.catFixed; }
      S.data.budgets[id] = o.amount; saveData(); closeDrawer(); render(); toast('Presupuesto guardado');
    },
    onDelete: cur ? () => { delete S.data.budgets[c.id]; saveData(); closeDrawer(); render(); toast('Presupuesto quitado'); } : null, deleteLabel: 'Quitar presupuesto' });
  if (!c) {
    const form = dr.querySelector('form');
    const paintColor = () => { const k = byId(S.data.categories, form.querySelector('[name=categoryId]').value); const hex = k ? String(k.color).toUpperCase() : ''; form.querySelectorAll('[name=catColor]').forEach(r => { r.checked = r.value === hex; }); if (k && S.data.budgets[k.id]) { const a = form.querySelector('[name=amount]'); if (!a.value) a.value = S.data.budgets[k.id]; } if (k) { form.querySelector('[name=catFixed]').checked = isFixedCat(k); const g = form.querySelector('[name=catGroup]'); if (k.group) g.value = k.group; } };
    const cb = bindCombo(form, 'categoryId', { onCreate: quickConcept, noun: 'concepto', adj: 'nuevo', types: null, empty: 'Escribe el nombre de tu primer concepto, ej. «Súper» o «Renta».' });
    const opts = () => S.data.categories.filter(k => k.kind === 'gasto').map(k => [k.id, S.data.budgets[k.id] ? `${k.name} · ${money0(S.data.budgets[k.id])}` : k.name]);
    cb.setOpts(opts());
    form.querySelector('[name=categoryId]').addEventListener('change', () => { cb.setOpts(opts()); paintColor(); });
  }
}

/* ---------- Cuenta ---------- */
/* Tus cuentas de siempre: se crean de un jalón desde Ajustes */
const MY_ACCOUNTS = [['HSBC', 'HSBC'], ['Nu', 'Nu'], ['Mercado Pago', 'Mercado Pago'], ['Ualá', 'Ualá'], ['Fondeadora', 'Fondeadora']];
const missingMyAccounts = () => MY_ACCOUNTS.filter(([n]) => !S.data.accounts.some(a => fold(a.name).includes(fold(n)) || fold(a.institution || '') === fold(n))).map(([n]) => n);
function addMyAccounts() {
  const miss = missingMyAccounts(); if (!miss.length) return;
  miss.forEach(n => S.data.accounts.push({ id: uid(), name: n, type: 'debito', institution: (MY_ACCOUNTS.find(x => x[0] === n) || [])[1] || '', opening: 0 }));
  if (!byId(S.data.accounts, S.data.mainAccountId)) { const h = mainAccount(); if (h) S.data.mainAccountId = h.id; }
  saveData(); render(); toast(`Listo: ${miss.join(', ')}. Toca cada una para poner cuánto tiene.`);
}
function formAccount(a) {
  const isNew = !a; const v = { type: 'debito', opening: 0, ...(a || {}) };
  const today = todayISO(), now = isNew ? 0 : accountBalanceAt(a, today), isMain = !isNew && mainAccount() === a;
  const body = `${F.text('name', 'Nombre', v.name, 'Ej. HSBC, Nu, Ualá, Mercado Pago', 'required')}${F.seg('type', [['debito', 'Débito o app'], ['efectivo', 'Efectivo']], v.type)}<div class="fr">${F.text('institution', 'Banco o app', v.institution, 'Opcional')}${F.num('opening', isNew ? '¿Cuánto tiene hoy?' : '¿Cuánto tiene hoy? (aprox.)', isNew ? v.opening : Math.round(now * 100) / 100, '0')}</div>
    ${F.toggle('main', 'Verla en Inicio (cuenta principal)', isNew ? !S.data.accounts.length : isMain)}
    <div class="hint">${isNew ? 'Desde aquí, el saldo sube con cada ingreso y baja con cada gasto, pago o transferencia que registres en esta cuenta.' : `Si el número no cuadra con tu app, escribe lo que de verdad tiene y se ajusta sin tocar tus movimientos.${a ? ` Este mes: entró ${money2(accountFlow(a, thisMonth()).in)} y salió ${money2(accountFlow(a, thisMonth()).out)}.` : ''}`}</div>`;
  openDrawer({ title: isNew ? 'Agregar cuenta' : `Editar ${a.name}`, eyebrow: 'Cuenta', body, saveLabel: isNew ? 'Agregar' : 'Guardar',
    onSave: (o, f) => {
      if (!need(f, o.name, 'Escribe el nombre')) return;
      const want = Number(o.opening) || 0, main = !!o.main; delete o.main;
      if (isNew) { o.opening = want; const n = { id: uid(), ...o }; S.data.accounts.push(n); if (main) S.data.mainAccountId = n.id; }
      else { o.opening = (a.opening || 0) + (want - now); Object.assign(a, o); if (main) S.data.mainAccountId = a.id; else if (isMain) S.data.mainAccountId = (S.data.accounts.find(x => x !== a) || a).id; }
      saveData(); closeDrawer(); render(); toast('Cuenta guardada');
    },
    onDelete: isNew ? null : () => confirmBox(`¿Eliminar ${a.name}?`, isMain ? 'Los movimientos se conservan. Es la que ves en Inicio: después elige otra desde ahí.' : 'Los movimientos se conservan.', () => { S.data.accounts = S.data.accounts.filter(x => x.id !== a.id); if (S.data.mainAccountId === a.id) S.data.mainAccountId = (mainAccount() || {}).id || null; saveData(); closeDrawer(); render(); toast('Cuenta eliminada'); }) });
}

/* Monto: botones de suma rápida con animación */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-plus]'); if (!b) return;
  const box = b.closest('.amt-f'), inp = box && box.querySelector('input.amount'); if (!inp) return;
  const add = Number(b.dataset.plus); const from = Number(inp.value) || 0; const to = add ? Math.round((from + add) * 100) / 100 : 0;
  const wrap = box.querySelector('.amt-box'); wrap.classList.remove('bump'); void wrap.offsetWidth; wrap.classList.add('bump');
  const fire = () => inp.dispatchEvent(new Event('input', { bubbles: true }));
  let reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (err) {}
  if (!add || reduce) { inp.value = add ? to : ''; fire(); inp.focus(); return; }
  cancelAnimationFrame(inp._raf); const t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / 380), ease = 1 - Math.pow(1 - k, 3); inp.value = k < 1 ? Math.round(from + (to - from) * ease) : to; if (k < 1) inp._raf = requestAnimationFrame(step); else fire(); };
  inp._raf = requestAnimationFrame(step);
});

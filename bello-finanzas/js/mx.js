/* ===== Bello Finanzas · FinanzasMX =====
   Lo que pide el documento funcional (FinanzasMX_Proyecto): disponible real y 3 niveles en Inicio, etiquetas propias,
   gasto hormiga, ruta de deudas (avalancha / bola de nieve / mixta con simulador), ahorro por tipos con retiro,
   monedas (MXN, USD, CNY) e importación/exportación CSV. Tono siempre calmado: se informa y se sugiere, no se regaña. */

const MX_TAG_GROUPS = { contexto: 'Contexto', valor: 'Valor personal', proyecto: 'Proyecto o meta', persona: 'Persona', estado: 'Estado' };
const MX_TAGS_DEFAULT = [
  ['t_trabajo', 'Trabajo', 'contexto', '#2F6BFF'], ['t_casa', 'Casa', 'contexto', '#18B66A'], ['t_salidas', 'Salidas', 'contexto', '#FF9F1C'],
  ['t_necesito', 'Lo necesito', 'valor', '#10B3C9'], ['t_gusto', 'Me da gusto', 'valor', '#A04BE0'], ['t_inversion', 'Invierto en mí', 'valor', '#10BFA0'],
  ['t_negocio', 'Mi negocio', 'proyecto', '#FF6B2C'], ['t_meta', 'Mi meta', 'proyecto', '#5BC236'],
  ['t_familia', 'Familia', 'persona', '#FF5C8A'], ['t_revisar', 'Por revisar', 'estado', '#8B97A8'],
];
const MX_SAVE_TYPES = [['emergencia', 'Fondo de emergencia'], ['meta', 'Una meta'], ['negocio', 'Para mi negocio'], ['colchon', 'Colchón libre'], ['retiro', 'Retiro'], ['reinversion', 'Reinversión']];
const MX_CURS = ['MXN', 'USD', 'CNY'];

/* Datos propios de FinanzasMX, creados al primer uso (así no hay que migrar nada) */
function mx() {
  const d = S.data;
  if (!Array.isArray(d.tags)) d.tags = MX_TAGS_DEFAULT.map(([id, name, group, color]) => ({ id, name, group, color }));
  else if (!d.tagsVivid) { d.tags.forEach(t => { const n = MX_TAGS_DEFAULT.find(x => x[0] === t.id); if (n) t.color = n[3]; }); d.tagsVivid = 1; }
  if (!d.mx) d.mx = { ant: 150, fx: { USD: 17.5, CNY: 2.4 }, retiro: { monthly: 1500, years: 30, rate: 10, inflation: 4 }, extra: 1000 };
  return d.mx;
}
const mxTag = id => (S.data.tags || []).find(t => t.id === id);
const mxMoney = n => money0(n);
const mxBar = (v, max, color) => `<div class="mx-bar"><i style="width:${max > 0 ? Math.max(3, Math.min(100, v / max * 100)) : 0}%;background:${color || 'var(--berry)'}"></i></div>`;
const mxPh = (eyebrow, title, text, acts = '') => `<div class="ph"><div><div class="eyebrow">${eyebrow}</div><h1 class="squig">${title}</h1><p>${text}</p></div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
const mxEmpty = (t, s) => `<div class="card"><div class="empty"><b>${t}</b><p>${s}</p></div></div>`;

/* ---------- Cálculos ---------- */

/* Disponible real = lo que hay en cuentas hoy, menos los pagos que ya vienen este mes.
   El ahorro apartado ya salió de las cuentas cuando lo registraste, así que no se resta dos veces. */
function mxAvailable(ym) {
  const s = monthSummary(ym);
  const cuentas = sum(S.data.accounts, a => accountNow(a, ym));
  const real = cuentas - s.comprometido;
  return { cuentas, comprometido: s.comprometido, real, items: s.compItems, s };
}

/* Gasto hormiga: gastos chicos que se repiten (monto + frecuencia). No cuenta lo fijo ni lo recurrente. */
function mxAnts(ym) {
  const T = mx().ant;
  const norm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 2).join(' ');
  const gs = S.data.transactions.filter(t => t.type === 'gasto' && inMonth(t, ym) && t.amount > 0 && t.amount <= T && !t.recurringId && !t.fixed);
  const groups = {};
  gs.forEach(t => { const k = norm(t.desc) || t.categoryId || 'otros'; (groups[k] = groups[k] || { name: t.desc || 'Sin nombre', items: [], cat: t.categoryId }).items.push(t); });
  const list = Object.values(groups).filter(g => g.items.length >= 3 || (g.items.length === 2 && sum(g.items) >= T * 1.5))
    .map(g => { const total = sum(g.items); return { name: g.name, count: g.items.length, total, avg: total / g.items.length, cat: g.cat }; })
    .sort((a, b) => b.total - a.total);
  return { list, total: sum(list, x => x.total), count: sum(list, x => x.count), threshold: T };
}

/* Deudas y tarjetas como una sola lista para comparar rutas */
function mxDebtItems(ym) {
  const d = S.data; const items = [];
  d.debts.forEach(x => { const i = debtInfo(x, ym); if (i.pending > 0) items.push({ id: x.id, name: x.name, bal: i.pending, rate: x.rate || 0, min: Math.max(x.monthly || 0, Math.min(i.pending, 100)), kind: 'deuda' }); });
  d.cards.forEach(c => { const m = cardMonth(c, ym); if (m.bal > 0) items.push({ id: c.id, name: c.name, bal: m.bal, rate: c.rate || 0, min: Math.max(m.minPay || 0, Math.min(m.bal, 200)), kind: 'tarjeta' }); });
  return items;
}
/* Simula mes a mes: se pagan los mínimos y todo lo demás va a la deuda que toca según la ruta; al liquidar una, su pago pasa a la siguiente */
function mxSimulate(items, strategy, extra) {
  const st = items.map(x => ({ ...x })); const budget = sum(st, x => x.min) + extra;
  let month = 0, interest = 0; const series = [sum(st, x => x.bal)]; const order = []; const pays = [];
  const rank = live => {
    const byRate = [...live].sort((a, b) => b.rate - a.rate), byBal = [...live].sort((a, b) => a.bal - b.bal);
    if (strategy === 'avalancha') return byRate;
    if (strategy === 'bola') return byBal;
    return [...live].sort((a, b) => (byRate.indexOf(a) + byBal.indexOf(a)) - (byRate.indexOf(b) + byBal.indexOf(b)) || b.rate - a.rate);
  };
  while (st.some(x => x.bal > 0.5) && month < 600) {
    month++;
    st.forEach(x => { if (x.bal > 0) { const i = x.bal * x.rate / 100 / 12; x.bal += i; interest += i; } });
    let left = budget;
    st.forEach(x => { if (x.bal > 0) { const p = Math.min(x.bal, x.min); x.bal -= p; left -= p; } });
    for (const x of rank(st.filter(y => y.bal > 0.5))) { if (left <= 0) break; const p = Math.min(x.bal, left); x.bal -= p; left -= p; }
    pays.push(budget - Math.max(0, left));
    st.forEach(x => { if (x.bal <= 0.5 && !x.done) { x.done = month; order.push({ name: x.name, month }); } });
    series.push(sum(st, x => Math.max(0, x.bal)));
  }
  return { months: month, interest, series, order, pays, stuck: month >= 600, budget };
}
const MX_ROUTES = [['avalancha', 'Avalancha', 'la de mayor tasa primero', '#2F6BFF'], ['bola', 'Bola de nieve', 'la más chica primero', '#FF9F1C'], ['mixta', 'Mixta', 'un poco de cada una', '#18B66A']];

/* Retiro: interés compuesto mensual con aportación fija */
function mxRetiro(r) {
  const m = r.rate / 100 / 12; const n = Math.round(r.years * 12);
  const fv = m ? r.monthly * ((Math.pow(1 + m, n) - 1) / m) : r.monthly * n;
  const real = fv / Math.pow(1 + r.inflation / 100, r.years);
  const put = r.monthly * n;
  return { fv, real, put, gain: fv - put };
}
function mxAvgSpend(ym) { const ms = [0, 1, 2].map(i => monthSummary(addMonths(ym, -i)).gastosTotal).filter(v => v > 0); return ms.length ? sum(ms, x => x) / ms.length : 0; }
function mxSavingsByType() {
  const out = {}; MX_SAVE_TYPES.forEach(([k]) => { out[k] = { total: 0, count: 0, last: '' }; }); out.sin = { total: 0, count: 0, last: '' };
  S.data.transactions.filter(t => t.type === 'ahorro').forEach(t => { const o = out[t.savingType] || out.sin; o.total += t.amount; o.count++; if (t.date > o.last) o.last = t.date; });
  return out;
}
/* Patrón de la semana: en qué día de la semana se gasta más (pistas, no regaños) */
function mxWeekday(ym) {
  const names = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']; const tot = Array(7).fill(0); const cnt = Array(7).fill(0);
  S.data.transactions.filter(t => t.type === 'gasto' && t.date >= addMonths(ym, -2) + '-01' && t.date <= monthEnd(ym)).forEach(t => { const [y, m, d] = t.date.split('-').map(Number); const w = new Date(y, m - 1, d).getDay(); tot[w] += t.amount; cnt[w]++; });
  const all = sum(tot, x => x); if (!all) return null;
  const top = tot.indexOf(Math.max(...tot)); return { name: names[top], pct: tot[top] / all * 100 };
}

/* ---------- Inicio: tres niveles ---------- */
function mxLevels(ym) {
  const a = mxAvailable(ym); const s = a.s; const ants = mxAnts(ym);
  const ahorroTot = savingsTotal(); const comprometidoPct = s.ingresos ? Math.min(999, (s.comprometido + s.pagosTarjeta + s.pagosDeuda) / s.ingresos * 100) : 0;
  const items = mxDebtItems(ym); const ins = [];
  if (ants.total > 0) ins.push({ ic: 'scissors', t: `Tus gastos chicos y repetidos suman ${mxMoney(ants.total)} este mes`, s: `Si los bajas a la mitad, son unos ${mxMoney(ants.total / 2 * 12)} al año para ti.`, href: '#hormiga' });
  if (items.length) { const base = mxSimulate(items, 'avalancha', 0), plus = mxSimulate(items, 'avalancha', mx().extra); if (!base.stuck && base.months > plus.months) ins.push({ ic: 'target', t: `Con ${mxMoney(mx().extra)} extra al mes sales de deudas ${base.months - plus.months} mes${base.months - plus.months === 1 ? '' : 'es'} antes`, s: `Pagarías unos ${mxMoney(base.interest - plus.interest)} menos de intereses. Pruébalo en Ruta de deudas.`, href: '#ruta' }); }
  const wd = mxWeekday(ym); if (wd && wd.pct > 22) ins.push({ ic: 'cal', t: `Tu día de más gasto suele ser el ${wd.name}`, s: `Ahí se va cerca del ${Math.round(wd.pct)}% de lo que gastas. Saberlo ya te da ventaja.`, href: '#gastos' });
  if (!ins.length) ins.push({ ic: 'sparkle', t: 'Todo en calma', s: 'Cuando haya algo útil que decirte, aparece aquí.', href: '' });
  const real = a.real;
  return `
  <section class="mx-l1 card">
    <div class="mx-l1-main"><div class="eyebrow">Disponible real</div><div class="big num${real < 0 ? ' neg' : ''}">${money2(real)}</div>
      <p>${real >= 0 ? 'Es lo que de verdad puedes usar: lo que hay en tus cuentas menos los pagos que ya vienen este mes.' : 'Los pagos que vienen superan lo que hay en cuentas ahora; puedes ajustar fechas o mover dinero.'}</p></div>
    <div class="mx-l1-calc"><div><span>En cuentas hoy</span><b class="num">${money2(a.cuentas)}</b></div><div><span>− Pagos por venir</span><b class="num">${money2(a.comprometido)}</b></div><div class="eq"><span>= Disponible real</span><b class="num">${money2(real)}</b></div></div>
  </section>
  <section class="stats g4 mx-l2">
    <div class="stat"><div class="lb"><i></i>Deuda total</div><div class="v num">${money0(s.deudasTotal + s.tarjetasTotal)}</div><div class="s">${items.length ? `${items.length} cuenta${items.length === 1 ? '' : 's'} · <a href="#ruta">ver ruta</a>` : 'Sin deudas registradas'}</div></div>
    <div class="stat pos"><div class="lb"><i></i>Ahorro total</div><div class="v num">${money0(ahorroTot)}</div><div class="s"><a href="#ahorro">por tipo y retiro</a></div></div>
    <div class="stat"><div class="lb"><i></i>Gasto hormiga</div><div class="v num">${money0(ants.total)}</div><div class="s">${ants.count} compra${ants.count === 1 ? '' : 's'} chica${ants.count === 1 ? '' : 's'} · <a href="#hormiga">ver</a></div></div>
    <div class="stat"><div class="lb"><i></i>Ingreso comprometido</div><div class="v num">${s.ingresos ? pct(comprometidoPct) : '—'}</div><div class="s">${s.ingresos ? 'en pagos de deudas, tarjetas y pendientes' : 'registra un ingreso para verlo'}</div></div>
  </section>
  <section class="mx-l3">${ins.slice(0, 3).map(i => `<${i.href ? `a href="${i.href}"` : 'div'} class="mx-ins">${icon(i.ic)}<div><b>${i.t}</b><span>${i.s}</span></div></${i.href ? 'a' : 'div'}>`).join('')}</section>`;
}

/* ---------- Etiquetas ---------- */
function mxTxTags(t) {
  const out = [];
  (t.tagIds || []).forEach(id => { const g = mxTag(id); if (g) out.push(`<span class="tag mx-tag" style="--c:${col(g.color)}">${esc(g.name)}</span>`); });
  if (t.cur && t.cur !== 'MXN' && t.amountOrig) out.push(`<span class="tag">${Number(t.amountOrig).toLocaleString('es-MX')} ${t.cur}</span>`);
  return out.join(' ');
}
function mxTxFields(v) {
  mx(); const on = new Set(v.tagIds || []); const cur = v.cur || 'MXN';
  return `
    <div class="f mx-cur" data-f="mxcur"><label>Moneda</label>${F.seg('cur', MX_CURS.map(c => [c, c]), cur)}<div class="mx-fx" ${cur === 'MXN' ? 'hidden' : ''}>${F.num('fx', 'Tipo de cambio del día (pesos por 1)', v.fx || mx().fx[cur] || '', '17.50')}</div></div>
    <div class="f" data-f="mxsave" hidden>${F.sel('savingType', '¿Para qué es este ahorro?', MX_SAVE_TYPES, v.savingType || 'meta')}</div>
    <div class="f mx-tags" data-f="mxtags"><label>Etiquetas <small>(opcional)</small></label><div class="mx-chips">${S.data.tags.map(t => `<button type="button" class="mx-chip${on.has(t.id) ? ' on' : ''}" data-tag="${t.id}" style="--c:${col(t.color)}">${esc(t.name)}</button>`).join('')}</div><input type="hidden" name="tagIds" value="${[...on].join(',')}"></div>`;
}
function mxBindTxFields(form) {
  const type = () => (form.querySelector('[name=type]:checked') || {}).value;
  const sync = () => {
    const ty = type(); const gi = ty === 'gasto' || ty === 'ingreso';
    form.querySelector('[data-f=mxcur]').hidden = !gi; form.querySelector('[data-f=mxsave]').hidden = ty !== 'ahorro';
    const c = (form.querySelector('[name=cur]:checked') || {}).value || 'MXN'; const fx = form.querySelector('.mx-fx'); fx.hidden = c === 'MXN';
    const inp = form.querySelector('[name=fx]'); if (c !== 'MXN' && (!inp.value || inp.dataset.cur !== c)) { inp.value = mx().fx[c] || ''; inp.dataset.cur = c; }
  };
  form.addEventListener('change', e => { if (['type', 'cur'].includes(e.target.name)) sync(); });
  form.querySelector('.mx-chips').addEventListener('click', e => {
    const b = e.target.closest('.mx-chip'); if (!b) return; b.classList.toggle('on');
    form.querySelector('[name=tagIds]').value = [...form.querySelectorAll('.mx-chip.on')].map(x => x.dataset.tag).join(',');
  });
  sync();
}
function mxAmountShown(v) { return v.cur && v.cur !== 'MXN' && v.amountOrig ? v.amountOrig : v.amount; }
/* Al guardar: etiquetas a lista, y si es otra moneda se guarda el original y el equivalente en pesos */
function mxTxSave(o) {
  o.tagIds = String(o.tagIds || '').split(',').filter(Boolean);
  if (o.type !== 'ahorro') o.savingType = null;
  const cur = ['gasto', 'ingreso'].includes(o.type) ? (o.cur || 'MXN') : 'MXN';
  if (cur !== 'MXN') { const fx = Number(o.fx) > 0 ? Number(o.fx) : (mx().fx[cur] || 1); o.amountOrig = o.amount; o.amount = Math.round(o.amount * fx * 100) / 100; o.cur = cur; o.fx = fx; }
  else { o.cur = null; o.fx = null; o.amountOrig = null; }
}
function formTag(g) {
  const isNew = !g; const v = g || { name: '', group: 'contexto', color: CAT_COLORS[Math.floor(Math.random() * 16)] };
  openDrawer({ title: isNew ? 'Nueva etiqueta' : 'Editar etiqueta', eyebrow: 'Etiquetas',
    body: `${F.text('name', 'Nombre', v.name, 'Ej. Viaje a Oaxaca', 'required maxlength="24"')}${F.sel('group', 'Tipo', Object.entries(MX_TAG_GROUPS), v.group)}${F.colors('color', v.color)}`,
    onSave: o => { if (!o.name) { toast('Escribe un nombre'); return; } mx(); if (isNew) S.data.tags.push({ id: uid(), name: o.name, group: o.group, color: o.color }); else Object.assign(g, { name: o.name, group: o.group, color: o.color }); saveData(); closeDrawer(); render(); },
    onDelete: isNew ? null : () => confirmBox('¿Quitar esta etiqueta?', 'Los movimientos se quedan; solo pierden esta etiqueta.', () => { S.data.tags = S.data.tags.filter(x => x.id !== g.id); S.data.transactions.forEach(t => { if (t.tagIds) t.tagIds = t.tagIds.filter(x => x !== g.id); }); saveData(); closeDrawer(); render(); }, 'Quitar') });
}
function viewEtiquetas() {
  mx(); const ym = S.month; const gs = S.data.transactions.filter(t => t.type === 'gasto' && inMonth(t, ym));
  const rows = S.data.tags.map(g => { const x = gs.filter(t => (t.tagIds || []).includes(g.id)); return { g, total: sum(x), n: x.length }; });
  const max = Math.max(1, ...rows.map(r => r.total));
  const groups = Object.entries(MX_TAG_GROUPS).map(([k, name]) => { const r = rows.filter(x => x.g.group === k); if (!r.length) return '';
    return `<div class="card"><div class="ch"><h2>${name}</h2></div>${r.map(({ g, total, n }) => `<button class="row click mx-trow" data-tag-edit="${g.id}"><span class="mx-dot" style="background:${col(g.color)}"></span><div class="tx"><b>${esc(g.name)}</b><span>${n ? `${n} gasto${n === 1 ? '' : 's'} en ${MESES[Number(ym.slice(5)) - 1]}` : 'Sin gastos este mes'}</span></div><div class="am">${n ? mxMoney(total) : ''}</div>${mxBar(total, max, col(g.color))}</button>`).join('')}</div>`; }).join('');
  return `${mxPh('Para entender el porqué', 'Etiquetas', 'Una categoría dice en qué gastaste; una etiqueta dice por qué o para quién. Ponles las que quieras al registrar un movimiento.', `<button class="btn primary" data-tag-new>${icon('plus')}<span>Nueva etiqueta</span></button>`)}<section class="mx-grid">${groups}</section>`;
}
function bindEtiquetas(root) {
  root.querySelector('[data-tag-new]').addEventListener('click', () => formTag());
  root.querySelectorAll('[data-tag-edit]').forEach(b => b.addEventListener('click', () => formTag(mxTag(b.dataset.tagEdit))));
}

/* ---------- Gasto hormiga ---------- */
function viewHormiga() {
  const ym = S.month; const a = mxAnts(ym); const max = Math.max(1, ...a.list.map(x => x.total)); const mes = MESES[Number(ym.slice(5)) - 1];
  return `${mxPh('Pequeños gastos, grandes sumas', 'Gasto hormiga', 'Son las compras chicas que se repiten. No tienen nada de malo: solo conviene verlas juntas para decidir cuáles te dan gusto de verdad.')}
  <section class="stats g3">
    <div class="stat"><div class="lb"><i></i>En ${mes}</div><div class="v num">${money0(a.total)}</div><div class="s">${a.count} compra${a.count === 1 ? '' : 's'} chica${a.count === 1 ? '' : 's'} que se repiten</div></div>
    <div class="stat pos"><div class="lb"><i></i>Al año, a este ritmo</div><div class="v num">${money0(a.total * 12)}</div><div class="s">si todo sigue igual</div></div>
    <div class="stat"><div class="lb"><i></i>Si bajas a la mitad</div><div class="v num">${money0(a.total / 2 * 12)}</div><div class="s">más para ti cada año</div></div>
  </section>
  <section class="card"><div class="ch"><h2>¿Qué cuenta como hormiga?</h2></div>
    <p class="mx-note">Compras de hasta <b>${money0(a.threshold)}</b> que se repiten 3 veces o más en el mes (o 2 que ya suman bastante). Los gastos fijos y recurrentes no cuentan. Puedes cambiar el tope:</p>
    <div class="mx-inline"><input class="inp" type="text" inputmode="numeric" data-money="int" autocomplete="off" value="${a.threshold}" data-ant aria-label="Tope en pesos"><span>pesos por compra</span></div></section>
  ${a.list.length ? `<section class="card"><div class="ch"><h2>Lo que más se repite</h2></div>${a.list.map(x => { const c = cat(x.cat); return `<div class="row"><div class="tx"><b>${esc(x.name)}</b><span>${x.count} veces · promedio ${money0(x.avg)}${c ? ` · ${esc(c.name)}` : ''}</span></div><div class="am">${money0(x.total)}</div>${mxBar(x.total, max, c ? col(c.color) : '')}</div>`; }).join('')}</section>`
    : mxEmpty('Sin hormigas este mes', 'No hay compras chicas que se repitan. Si registras más movimientos, aquí se verán juntas.')}`;
}
function bindHormiga(root) {
  const i = root.querySelector('[data-ant]'); if (i) i.addEventListener('change', () => { const v = Math.max(20, Number(i.value) || 150); mx().ant = v; saveData(); render(); });
}

/* ---------- Ruta de deudas ---------- */
function mxRouteResults(ym, extra) {
  const items = mxDebtItems(ym); const base = mxSimulate(items, 'avalancha', 0);
  const res = MX_ROUTES.map(([k, name, sub, color]) => ({ k, name, sub, color, ...mxSimulate(items, k, extra) }));
  const best = [...res].sort((a, b) => a.interest - b.interest)[0];
  const first = [...res].sort((a, b) => (a.order[0] ? a.order[0].month : 999) - (b.order[0] ? b.order[0].month : 999))[0];
  const L = Math.max(...res.map(r => r.series.length), 2); const step = Math.max(1, Math.ceil(L / 12));
  const idx = []; for (let i = 0; i < L; i += step) idx.push(i); if (idx[idx.length - 1] !== L - 1) idx.push(L - 1);
  const labels = idx.map(i => i === 0 ? 'Hoy' : monthShort(addMonths(thisMonth(), i)));
  const series = res.map(r => ({ name: r.name, color: col(r.color), values: idx.map(i => r.series[Math.min(i, r.series.length - 1)] || 0) }));
  const stuck = res.some(r => r.stuck);
  return `
  <section class="mx-routes">${res.map(r => `<div class="card mx-route${r === best ? ' best' : ''}"><div class="eyebrow">${r.name}</div><div class="big num">${r.stuck ? '—' : `${r.months} mes${r.months === 1 ? '' : 'es'}`}</div><p>${r.sub}</p>
    <dl><dt>Libre en</dt><dd>${r.stuck ? 'no alcanza aún' : monthLabel(addMonths(thisMonth(), r.months))}</dd><dt>Intereses</dt><dd>${mxMoney(r.interest)}</dd><dt>Ahorro vs. solo mínimos</dt><dd>${base.stuck || r.stuck ? '—' : mxMoney(Math.max(0, base.interest - r.interest))}</dd></dl>
    ${r === best ? '<span class="tag good">Menos intereses</span>' : r === first ? '<span class="tag plum">Primera deuda liquidada antes</span>' : ''}</div>`).join('')}</section>
  ${stuck ? `<p class="mx-note">Con los pagos mínimos actuales, alguna deuda crece más de lo que baja. Con un poco más al mes cambia la película; mueve el control de arriba y mira.</p>` : ''}
  <section class="card chartc"><div class="ch"><h2>Lo que debes mes a mes</h2><span class="ch-sub">${mxMoney(extra)} extra al mes</span></div>${linesSVG(labels, series, { h: 240 })}
    <div class="mx-legend">${series.map(s => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join('')}</div></section>
  <section class="card"><div class="ch"><h2>Orden en el que se liquidan</h2><span class="ch-sub">${best.name}</span></div>${best.order.length ? best.order.map((o, i) => `<div class="row"><span class="mx-dot" style="background:var(--berry)"></span><div class="tx"><b>${i + 1}. ${esc(o.name)}</b><span>${monthLabel(addMonths(thisMonth(), o.month))}</span></div></div>`).join('') : '<p class="mx-note">Aún no hay deudas que liquidar en este plan.</p>'}</section>`;
}
function viewRuta() {
  const ym = S.month; const items = mxDebtItems(ym); const extra = mx().extra;
  if (!items.length) return `${mxPh('Salir de deudas, a tu ritmo', 'Ruta de deudas', 'Aquí comparas tres caminos para liquidar tus deudas y tarjetas.')}${mxEmpty('No hay deudas ni saldo en tarjetas', 'Cuando registres una deuda o una tarjeta con saldo, aquí verás qué ruta te conviene.')}`;
  return `${mxPh('Salir de deudas, a tu ritmo', 'Ruta de deudas', 'Tres caminos con la misma cantidad de dinero al mes. Mueve el control para ver cuánto cambia si apartas un poco más.')}
  <section class="card mx-sim"><div class="ch"><h2>¿Y si pago algo extra cada mes?</h2></div>
    <div class="mx-slider"><input type="range" min="0" max="10000" step="100" value="${extra}" data-extra aria-label="Pago extra al mes"><b class="num" data-extra-v>${mxMoney(extra)}</b></div>
    <p class="mx-note">Tus pagos mínimos suman <b>${mxMoney(sum(items, x => x.min))}</b> al mes entre ${items.length} deuda${items.length === 1 ? '' : 's'}. Lo extra se suma a eso y va primero a la que toca según cada ruta.</p></section>
  <div data-routes>${mxRouteResults(ym, extra)}</div>`;
}
function bindRuta(root) {
  const r = root.querySelector('[data-extra]'); if (!r) return;
  r.addEventListener('input', () => { const v = Number(r.value) || 0; mx().extra = v; root.querySelector('[data-extra-v]').textContent = mxMoney(v); root.querySelector('[data-routes]').innerHTML = mxRouteResults(S.month, v); });
  r.addEventListener('change', () => saveData());
}

/* ---------- Ahorro por tipos + retiro ---------- */
function retiroHTML() {
  const r = mx().retiro; const o = mxRetiro(r); const avg = mxAvgSpend(S.month); const years = avg ? o.real / (avg * 12) : 0;
  return `<div class="stats g3"><div class="stat pos"><div class="lb"><i></i>Tendrías en ${r.years} años</div><div class="v num">${money0(o.fv)}</div><div class="s">${money0(o.put)} aportados + ${money0(o.gain)} de rendimiento</div></div>
    <div class="stat"><div class="lb"><i></i>En pesos de hoy</div><div class="v num">${money0(o.real)}</div><div class="s">ya descontando una inflación de ${r.inflation}% anual</div></div>
    <div class="stat"><div class="lb"><i></i>Vivir sin trabajar</div><div class="v num">${avg ? `${years.toFixed(1)} años` : '—'}</div><div class="s">${avg ? `con tus gastos de hoy (${money0(avg)} al mes)` : 'registra gastos para calcularlo'}</div></div></div>`;
}
function viewAhorro() {
  const by = mxSavingsByType(); const tot = sum(Object.values(by), x => x.total); const avg = mxAvgSpend(S.month); const r = mx().retiro;
  const emer = by.emergencia.total; const meses = avg ? emer / avg : 0;
  const ing = monthSummary(S.month).ingresos; const sug = ing ? [ing * .05, ing * .1] : null;
  return `${mxPh('Construir con calma', 'Ahorro', 'Cada peso apartado tiene un para qué. Al registrar un ahorro eliges el tipo y aquí se ordena solo.', `<button class="btn primary" data-save-new>${icon('piggy')}<span>Apartar dinero</span></button>`)}
  <section class="stats g3"><div class="stat pos"><div class="lb"><i></i>Ahorro total</div><div class="v num">${money0(tot)}</div><div class="s">${tot ? 'entre todos los tipos' : 'aún sin ahorro registrado'}</div></div>
    <div class="stat"><div class="lb"><i></i>Fondo de emergencia</div><div class="v num">${money0(emer)}</div><div class="s">${avg ? `cubre ${meses.toFixed(1)} mes${meses.toFixed(1) === '1.0' ? '' : 'es'} de tus gastos · meta sana: 3 a 6` : 'registra gastos para medirlo'}</div></div>
    <div class="stat"><div class="lb"><i></i>Retiro</div><div class="v num">${money0(by.retiro.total)}</div><div class="s">${sug ? `sugerido: ${money0(sug[0])} a ${money0(sug[1])} al mes (5 a 10%)` : 'sugerido: 5 a 10% de tu ingreso'}</div></div></section>
  <section class="mx-grid">${[...MX_SAVE_TYPES, ['sin', 'Sin tipo']].map(([k, n]) => { const x = by[k]; if (k === 'sin' && !x.count) return ''; return `<div class="card"><div class="ch"><h2>${n}</h2></div><div class="big num sm">${money0(x.total)}</div><p class="mx-note">${x.count ? `${x.count} aportación${x.count === 1 ? '' : 'es'} · última ${dateLabel(x.last)}` : 'Sin aportaciones todavía'}</p>${mxBar(x.total, tot, 'var(--berry)')}</div>`; }).join('')}</section>
  <section class="card"><div class="ch"><h2>Simulador de retiro</h2><span class="ch-sub">interés compuesto</span></div>
    <div class="mx-fields">${F.num('rm', 'Aportación al mes', r.monthly, '1500', 'data-ret="monthly" min="0"')}${F.num('ry', 'Años', r.years, '30', 'data-ret="years" min="1" max="60"')}${F.num('rr', 'Rendimiento anual (%)', r.rate, '10', 'data-ret="rate" step="0.5"')}${F.num('ri', 'Inflación anual (%)', r.inflation, '4', 'data-ret="inflation" step="0.5"')}</div>
    <div data-ret-out>${retiroHTML()}</div>
    <p class="mx-note">Es una proyección con un rendimiento constante; la vida real sube y baja. Sirve para ver el efecto de empezar hoy y de constancia, no como promesa.</p></section>`;
}
function bindAhorro(root) {
  root.querySelector('[data-save-new]').addEventListener('click', () => formTx(null, { type: 'ahorro' }));
  root.querySelectorAll('[data-ret]').forEach(i => i.addEventListener('input', () => { mx().retiro[i.dataset.ret] = Number(i.value) || 0; root.querySelector('[data-ret-out]').innerHTML = retiroHTML(); }));
  root.querySelectorAll('[data-ret]').forEach(i => i.addEventListener('change', () => saveData()));
}

/* ---------- Importar / exportar y monedas ---------- */
function mxParseCSV(text) {
  const rows = []; let row = [], cur = '', q = false; const t = text.replace(/^﻿/, '');
  const sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x.trim() !== '')) rows.push(row); row = []; } else cur += c; }
  row.push(cur); if (row.some(x => x.trim() !== '')) rows.push(row); return rows;
}
const mxNum = s => { const n = parseFloat(String(s ?? '').replace(/[$\s]/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.')); return isNaN(n) ? NaN : n; };
const mxKey = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
function mxImport(text) {
  const rows = mxParseCSV(text); if (rows.length < 2) return { ok: 0, bad: 0, msg: 'El archivo no tiene filas' };
  const head = rows[0].map(mxKey); const col_ = (...n) => head.findIndex(h => n.includes(h));
  const iF = col_('fecha', 'date'), iT = col_('tipo', 'type'), iM = col_('monto', 'importe', 'amount'), iC = col_('moneda', 'currency'), iK = col_('categoria', 'category'), iD = col_('descripcion', 'concepto', 'description'), iA = col_('cuenta', 'account'), iG = col_('etiquetas', 'tags');
  if (iF < 0 || iM < 0) return { ok: 0, bad: 0, msg: 'Faltan las columnas fecha y monto. Descarga la plantilla para ver el formato.' };
  mx(); const d = S.data; let ok = 0, bad = 0;
  rows.slice(1).forEach(r => {
    const date = String(r[iF] || '').trim().slice(0, 10); const amt = mxNum(r[iM]); const type = /ingres|income/i.test(r[iT] || '') ? 'ingreso' : 'gasto';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !(amt > 0)) { bad++; return; }
    const kind = type; const cn = mxKey(r[iK]); const c = d.categories.find(x => x.kind === kind && mxKey(x.name) === cn);
    const acc = d.accounts.find(a => mxKey(a.name) === mxKey(r[iA])) || mainAccount() || d.accounts[0]; if (!acc) { bad++; return; }
    const cur = MX_CURS.includes(String(r[iC] || '').toUpperCase().trim()) ? String(r[iC]).toUpperCase().trim() : 'MXN';
    const o = { id: uid(), type, date, desc: (r[iD] || '').trim() || 'Sin descripción', categoryId: c ? c.id : (type === 'ingreso' ? 'otros_ing' : 'otros'), accountId: acc.id, method: acc.type === 'efectivo' ? 'efectivo' : 'debito', fixed: false, amount: amt, imported: true };
    if (cur !== 'MXN') { const fx = mx().fx[cur] || 1; o.amountOrig = amt; o.amount = Math.round(amt * fx * 100) / 100; o.cur = cur; o.fx = fx; }
    const names = String(r[iG] || '').split('|').map(x => x.trim()).filter(Boolean);
    o.tagIds = names.map(n => { let g = d.tags.find(x => mxKey(x.name) === mxKey(n)); if (!g) { g = { id: uid(), name: n, group: 'contexto', color: CAT_COLORS[d.tags.length % 16] }; d.tags.push(g); } return g.id; });
    d.transactions.push(o); ok++;
  });
  return { ok, bad, msg: '' };
}
function mxDownload(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
const mxCsvCell = v => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function viewImportar() {
  mx(); const fx = mx().fx;
  return `${mxPh('Tus datos, a tu manera', 'Importar, exportar y monedas', 'Trae tu Excel como CSV, guarda una copia cuando quieras y ajusta los tipos de cambio.')}
  <section class="card"><div class="ch"><h2>Importar desde CSV</h2></div>
    <p class="mx-note">Columnas: <b>fecha</b> (2026-03-15), <b>tipo</b> (gasto o ingreso), <b>monto</b>, <b>moneda</b> (MXN, USD o CNY), <b>categoria</b>, <b>descripcion</b>, <b>cuenta</b> y <b>etiquetas</b> (varias separadas con |). Solo fecha y monto son obligatorias.</p>
    <div class="acts"><button class="btn" data-tpl>${icon('download')}<span>Descargar plantilla</span></button><label class="btn primary mx-file">${icon('upload')}<span>Elegir archivo CSV</span><input type="file" accept=".csv,text/csv" data-csv hidden></label></div>
    <p class="mx-note" data-csv-msg aria-live="polite"></p></section>
  <section class="card"><div class="ch"><h2>Exportar</h2></div><p class="mx-note">Una copia de todos tus movimientos en CSV, para Excel o para respaldo.</p><div class="acts"><button class="btn" data-exp>${icon('download')}<span>Exportar movimientos</span></button></div></section>
  <section class="card"><div class="ch"><h2>Tipos de cambio</h2><span class="ch-sub">pesos por 1 unidad</span></div>
    <p class="mx-note">Se usan al registrar un gasto o ingreso en otra moneda; en cada movimiento puedes poner el del día. Se guarda lo original y su equivalente en pesos.</p>
    <div class="mx-fields">${F.num('fxu', 'Dólar (USD)', fx.USD, '17.50', 'data-fx="USD" min="0"')}${F.num('fxc', 'Yuan (CNY)', fx.CNY, '2.40', 'data-fx="CNY" min="0"')}</div></section>`;
}
function bindImportar(root) {
  root.querySelector('[data-tpl]').addEventListener('click', () => mxDownload('plantilla-bello-finanzas.csv', 'fecha,tipo,monto,moneda,categoria,descripcion,cuenta,etiquetas\n2026-03-15,gasto,189.50,MXN,Alimentación,Tacos,Efectivo,Salidas|Me da gusto\n2026-03-16,ingreso,300,USD,Negocio / freelance,Pago de cliente,,Mi negocio\n'));
  root.querySelector('[data-exp]').addEventListener('click', () => { const rows = ['fecha,tipo,monto,moneda,categoria,descripcion,cuenta,etiquetas']; [...S.data.transactions].sort((a, b) => a.date.localeCompare(b.date)).forEach(t => rows.push([t.date, TYPES[t.type] || t.type, t.cur && t.cur !== 'MXN' ? t.amountOrig : t.amount, t.cur || 'MXN', (cat(t.categoryId) || {}).name || '', t.desc, accountName(t.accountId), (t.tagIds || []).map(i => (mxTag(i) || {}).name).filter(Boolean).join('|')].map(mxCsvCell).join(','))); mxDownload('movimientos-bello-finanzas.csv', rows.join('\n')); });
  root.querySelector('[data-csv]').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { const r = mxImport(String(rd.result)); const m = root.querySelector('[data-csv-msg]'); if (r.msg) { m.textContent = r.msg; return; } saveData(); m.textContent = `Listo: ${r.ok} movimiento${r.ok === 1 ? '' : 's'} importado${r.ok === 1 ? '' : 's'}${r.bad ? ` · ${r.bad} fila${r.bad === 1 ? '' : 's'} sin poder leerse (revisa fecha y monto)` : ''}.`; toast(`${r.ok} movimientos importados`); }; rd.readAsText(f); });
  root.querySelectorAll('[data-fx]').forEach(i => i.addEventListener('change', () => { mx().fx[i.dataset.fx] = Number(i.value) || mx().fx[i.dataset.fx]; saveData(); }));
}

VIEWS.hormiga = { title: 'Gasto hormiga', icon: 'scissors', fn: viewHormiga, bind: bindHormiga };
VIEWS.ruta = { title: 'Ruta de deudas', icon: 'target', fn: viewRuta, bind: bindRuta };
VIEWS.ahorro = { title: 'Ahorro', icon: 'piggy', fn: viewAhorro, bind: bindAhorro };
VIEWS.etiquetas = { title: 'Etiquetas', icon: 'flag', fn: viewEtiquetas, bind: bindEtiquetas };
VIEWS.importar = { title: 'Importar y monedas', icon: 'upload', fn: viewImportar, bind: bindImportar };

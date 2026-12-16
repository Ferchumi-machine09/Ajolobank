/* ===== Bello Finanzas · FinanzasMX, segunda tanda: Flujo de dinero (Sankey), Skyline de gastos y Proyección ===== */

const MXV = { fijos: '#2F6BFF', variables: '#FF9F1C', deudas: '#F0444A', ahorro: '#18B66A', queda: '#10B3C9', cuentas: '#8B97A8' };
const MX_RANGES = [[1, 'Este mes'], [3, '3 meses'], [6, '6 meses'], [12, 'Un año']];
const mxSeg = (attr, cur, opts) => `<div class="mx-seg" role="group">${opts.map(([v, l]) => `<button type="button" class="${String(v) === String(cur) ? 'on' : ''}" ${attr}="${v}">${l}</button>`).join('')}</div>`;
const mxCut = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

/* ---------- Flujo de dinero ---------- */
function mxFlowData(range) {
  const d = S.data; const months = []; for (let i = 0; i < range; i++) months.push(addMonths(S.month, -i));
  const inM = t => months.includes(t.date.slice(0, 7));
  const T = d.transactions.filter(inM);
  const inc = {}; T.filter(t => t.type === 'ingreso' && !isCardTx(t)).forEach(t => { const k = t.categoryId || 'otros'; inc[k] = (inc[k] || 0) + t.amount; });
  const fx = {}, vr = {};
  T.filter(t => t.type === 'gasto' && isCash(t)).forEach(t => { const k = t.categoryId || 'otros'; const o = t.fixed ? fx : vr; o[k] = (o[k] || 0) + t.amount; });
  const pTar = sum(T.filter(t => t.type === 'pago_tarjeta')), pDeu = sum(T.filter(t => t.type === 'pago_deuda')), ahorro = sum(T.filter(t => t.type === 'ahorro'));
  const income = sum(Object.values(inc), x => x), spend = sum(Object.values(fx), x => x) + sum(Object.values(vr), x => x) + pTar + pDeu + ahorro;
  const total = Math.max(income, spend);
  /* Fuentes: las 4 de mayor ingreso + "Otros ingresos" + lo que salió de cuentas */
  const incList = Object.entries(inc).sort((a, b) => b[1] - a[1]);
  const sources = incList.slice(0, 4).map(([k, v]) => ({ id: 's_' + k, label: cat(k).name, value: v, color: col(cat(k).color) }));
  const rest = sum(incList.slice(4), x => x[1]); if (rest > 0) sources.push({ id: 's_otros', label: 'Otros ingresos', value: rest, color: col(OTHERS_COLOR) });
  if (spend > income) sources.push({ id: 's_cuentas', label: 'Desde tus cuentas', value: spend - income, color: MXV.cuentas });
  /* Bloques y destinos */
  const top = (o, bucket, name) => { const l = Object.entries(o).sort((a, b) => b[1] - a[1]); const out = l.slice(0, 4).map(([k, v]) => ({ id: bucket + '_' + k, label: cat(k).name, value: v, bucket, color: col(cat(k).color) })); const r = sum(l.slice(4), x => x[1]); if (r > 0) out.push({ id: bucket + '_resto', label: 'Otros ' + name, value: r, bucket, color: col(OTHERS_COLOR) }); return out; };
  const dest = [
    ...top(fx, 'fijos', 'fijos'), ...top(vr, 'variables', 'variables'),
    ...(pTar > 0 ? [{ id: 'deudas_tar', label: 'Pagos de tarjeta', value: pTar, bucket: 'deudas', color: '#FF6B7A' }] : []),
    ...(pDeu > 0 ? [{ id: 'deudas_deu', label: 'Pagos de deudas', value: pDeu, bucket: 'deudas', color: '#E5484D' }] : []),
    ...(ahorro > 0 ? [{ id: 'ahorro_a', label: 'Ahorro', value: ahorro, bucket: 'ahorro', color: MXV.ahorro }] : []),
    ...(income > spend ? [{ id: 'queda_q', label: 'Conservado en cuentas', value: income - spend, bucket: 'queda', color: MXV.queda }] : []),
  ];
  const BK = [['fijos', 'Gastos fijos'], ['variables', 'Gastos variables'], ['deudas', 'Pago de deudas'], ['ahorro', 'Ahorro'], ['queda', 'Conservado']];
  const buckets = BK.map(([id, label]) => ({ id: 'b_' + id, label, color: MXV[id], value: sum(dest.filter(x => x.bucket === id), x => x.value), key: id })).filter(b => b.value > 0);
  return { income, spend, total, sources, buckets, dest, months };
}

function mxSankeySVG(f) {
  const W = 760, H = 400, nw = 14, X = [176, 380, 590], GAP = 9;
  const cols = [f.sources, f.buckets, f.dest]; const col0 = f.sources.length ? f.sources : [];
  const k = (H - 20 - GAP * (Math.max(...cols.map(c => c.length)) - 1)) / f.total;
  const pos = {};
  cols.forEach((c, ci) => { const tot = sum(c, n => n.value) * k + GAP * (c.length - 1); let y = (H - tot) / 2; c.forEach(n => { const h = Math.max(4, n.value * k); pos[n.id] = { x: X[ci], y, h, n, ci }; y += h + GAP; }); });
  const links = [];
  f.sources.forEach(s => f.buckets.forEach(b => { const v = s.value * b.value / f.total; if (v > 0.5) links.push({ a: s.id, b: b.id, v, color: s.color }); }));
  f.dest.forEach(x => links.push({ a: 'b_' + x.bucket, b: x.id, v: x.value, color: x.color }));
  const out = {}, inn = {}; const order = id => Object.keys(pos).indexOf(id);
  links.sort((p, q) => order(p.a) - order(q.a) || order(p.b) - order(q.b));
  links.forEach(l => { l.sy = pos[l.a].y + (out[l.a] || 0); out[l.a] = (out[l.a] || 0) + l.v * k; });
  [...links].sort((p, q) => order(p.b) - order(q.b) || order(p.a) - order(q.a)).forEach(l => { l.ty = pos[l.b].y + (inn[l.b] || 0); inn[l.b] = (inn[l.b] || 0) + l.v * k; });
  const lk = links.map(l => { const w = Math.max(1.5, l.v * k), x0 = pos[l.a].x + nw, x1 = pos[l.b].x, mx_ = (x0 + x1) / 2; const y0 = l.sy + w / 2, y1 = l.ty + w / 2;
    return `<path class="lk" data-f="${l.a}" data-t="${l.b}" d="M${x0},${y0.toFixed(1)} C${mx_},${y0.toFixed(1)} ${mx_},${y1.toFixed(1)} ${x1},${y1.toFixed(1)}" stroke="${l.color}" stroke-width="${w.toFixed(1)}" fill="none" data-tip="<b>${esc(pos[l.a].n.label)} → ${esc(pos[l.b].n.label)}</b>${money0(l.v)} · ${pct(l.v / f.total * 100)}"></path>`; }).join('');
  const nd = Object.values(pos).map(p => { const n = p.n; const left = p.ci === 0, mid = p.ci === 1;
    const tx = left ? p.x - 8 : p.x + nw + 8; const anc = left ? 'end' : 'start'; const cy = p.y + p.h / 2;
    const lab = `<text class="nl" x="${tx}" y="${cy - 1}" text-anchor="${anc}">${esc(mxCut(n.label, mid ? 18 : 20))}</text><text class="nv" x="${tx}" y="${cy + 13}" text-anchor="${anc}">${money0(n.value)}</text>`;
    return `<g class="nd" data-id="${n.id}" data-tip="<b>${esc(n.label)}</b>${money0(n.value)} · ${pct(n.value / f.total * 100)}"><rect x="${p.x}" y="${p.y.toFixed(1)}" width="${nw}" height="${p.h.toFixed(1)}" rx="4" fill="${n.color}"></rect>${lab}</g>`; }).join('');
  return `<div class="mx-scroll"><svg class="mx-sk-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Flujo de dinero: de dónde entra y a dónde va">${lk}${nd}</svg></div>`;
}

function viewFlujo() {
  const m = mx(); const range = m.flowRange || 1; const f = mxFlowData(range);
  const head = mxPh('A dónde se va tu dinero', 'Flujo de dinero', 'De izquierda a derecha: de dónde entra, en qué bloque cae y en qué se convierte. Pasa el cursor (o toca) para seguir un camino.', mxSeg('data-rng', range, MX_RANGES));
  if (f.total <= 0) return head + mxEmpty('Aún no hay movimientos en este periodo', 'Registra ingresos y gastos, o elige otro periodo, y aquí verás el recorrido de tu dinero.');
  const kept = f.income - f.spend;
  const rank = f.dest.filter(x => x.bucket === 'fijos' || x.bucket === 'variables').sort((a, b) => b.value - a.value).slice(0, 5); const rmax = Math.max(1, ...rank.map(x => x.value));
  const sk = `<section class="card mx-sk"><div class="ch"><h2>El recorrido</h2><span class="ch-sub">${range === 1 ? monthLabel(S.month) : `${monthShort(addMonths(S.month, -(range - 1)))} a ${monthShort(S.month)}`}</span></div>${mxSankeySVG(f)}</section>`;
  const kp = `<div class="mx-kp">
    <div class="t" style="--c:#18B66A"><div class="lb">Entró</div><div class="v num">${money0(f.income)}</div><div class="s">${f.sources.filter(x => x.id !== 's_cuentas').length} fuente${f.sources.length === 1 ? '' : 's'} de ingreso</div></div>
    <div class="t" style="--c:#FF9F1C"><div class="lb">Salió</div><div class="v num">${money0(f.spend)}</div><div class="s">gastos, pagos y ahorro</div></div>
    <div class="t" style="--c:${kept >= 0 ? '#10B3C9' : '#F0444A'}"><div class="lb">${kept >= 0 ? 'Conservado' : 'Salió de tus cuentas'}</div><div class="v num">${money0(Math.abs(kept))}</div><div class="s">${kept >= 0 ? pct(f.income ? kept / f.income * 100 : 0) + ' de lo que entró' : 'de lo que ya tenías'}</div></div></div>`;
  const rk = rank.length ? `<section class="card"><div class="ch"><h2>Donde más se va</h2></div>${rank.map(x => `<div class="row"><span class="mx-dot" style="background:${x.color}"></span><div class="tx"><b>${esc(x.label)}</b><span>${x.bucket === 'fijos' ? 'Fijo' : 'Variable'} · ${pct(x.value / f.spend * 100)}</span></div><div class="am num">${money0(x.value)}</div></div>`).join('')}</section>` : '';
  return `${head}<div class="mx-two">${sk}<div class="mx-col">${kp}${rk}</div></div>`;
}
function bindFlujo(root) {
  root.querySelectorAll('[data-rng]').forEach(b => b.addEventListener('click', () => { mx().flowRange = Number(b.dataset.rng); saveData(); render(); }));
  const box = root.querySelector('.mx-sk'); if (!box) return;
  box.querySelectorAll('.nd').forEach(g => {
    const on = () => { box.classList.add('hl'); box.querySelectorAll('.lk').forEach(l => l.classList.toggle('on', l.dataset.f === g.dataset.id || l.dataset.t === g.dataset.id)); };
    const off = () => { box.classList.remove('hl'); box.querySelectorAll('.lk.on').forEach(l => l.classList.remove('on')); };
    g.addEventListener('mouseenter', on); g.addEventListener('mouseleave', off); g.addEventListener('touchstart', on, { passive: true });
  });
}

/* ---------- Skyline de gastos diarios ---------- */
function mxDaily(ym) {
  const n = daysIn(ym); const days = Array.from({ length: n }, (_, i) => ({ d: i + 1, v: 0, c: 0 }));
  S.data.transactions.filter(t => t.type === 'gasto' && inMonth(t, ym)).forEach(t => { const x = days[Number(t.date.slice(8, 10)) - 1]; if (x) { x.v += t.amount; x.c++; } });
  return days;
}
const MX_HEAT = [[77, 208, 225], [47, 107, 255], [160, 75, 224], [255, 92, 138]];
function mxHeat(t) { const p = Math.max(0, Math.min(1, t)) * (MX_HEAT.length - 1); const i = Math.min(MX_HEAT.length - 2, Math.floor(p)); const f = p - i; const c = MX_HEAT[i].map((a, j) => Math.round(a + (MX_HEAT[i + 1][j] - a) * f)); return c; }
const mxRGB = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const MX_DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function mxSkylineSVG(days, ym) {
  const [y, mo] = ym.split('-').map(Number); const off = (new Date(y, mo - 1, 1).getDay() + 6) % 7; const rows = Math.ceil((off + days.length) / 7);
  const tw = 66, th = 33, hmax = 150, pad = 18; const max = Math.max(1, ...days.map(x => x.v));
  const W = (7 + rows) * tw / 2 + pad * 2, H = (7 + rows) * th / 2 + hmax + pad * 2 + 6; const ox = (rows - 1) * tw / 2 + tw / 2 + pad, oy = hmax + pad;
  const P = (c, r, h = 0) => [ox + (c - r) * tw / 2, oy + (c + r) * th / 2 - h];
  const pts = a => a.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
  const cells = days.map((x, i) => ({ ...x, c: (off + i) % 7, r: Math.floor((off + i) / 7), cnt: x.c })).sort((a, b) => (a.r + a.c) - (b.r + b.c) || a.r - b.r);
  const g = cells.map(x => {
    const gw = tw / 2 - 2, gh = th / 2 - 1; const [cx, cy] = P(x.c + .5, x.r + .5);
    const ground = `<polygon points="${pts([[cx, cy - gh], [cx + gw, cy], [cx, cy + gh], [cx - gw, cy]])}" fill="var(--surface-3)" opacity=".7"/>`;
    const date = new Date(y, mo - 1, x.d); const tip = `<b>${MX_DIAS[(date.getDay() + 6) % 7]} ${x.d} de ${MESES[mo - 1]}</b>${x.v ? `${money0(x.v)} · ${x.cnt} movimiento${x.cnt === 1 ? '' : 's'}` : 'Sin gastos'}`;
    if (!x.v) return `<g data-tip="${tip}">${ground}<text class="skd" x="${cx}" y="${cy + 3}" text-anchor="middle">${x.d}</text></g>`;
    const h = Math.max(5, x.v / max * hmax), c = mxHeat(x.v / max); const hw = gw, hh = gh;
    const top = [[cx, cy - hh - h], [cx + hw, cy - h], [cx, cy + hh - h], [cx - hw, cy - h]];
    const left = [[cx - hw, cy - h], [cx, cy + hh - h], [cx, cy + hh], [cx - hw, cy]];
    const right = [[cx + hw, cy - h], [cx, cy + hh - h], [cx, cy + hh], [cx + hw, cy]];
    return `<g class="bar" data-tip="${tip}">${ground}<polygon points="${pts(left)}" fill="${mxRGB(c, .72)}"/><polygon points="${pts(right)}" fill="${mxRGB(c, .55)}"/><polygon points="${pts(top)}" fill="${mxRGB(c, 1)}"/><text class="skd on" x="${cx}" y="${cy - h + 3}" text-anchor="middle">${x.d}</text></g>`;
  }).join('');
  return `<div class="mx-scroll"><svg class="mx-sky-svg" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" role="img" aria-label="Gastos de cada día del mes en barras">${g}</svg></div>`;
}
function mxHeatCal(days, ym) {
  const [y, mo] = ym.split('-').map(Number); const off = (new Date(y, mo - 1, 1).getDay() + 6) % 7; const max = Math.max(1, ...days.map(x => x.v));
  const cells = [...Array(off).fill('<i class="e"></i>'), ...days.map(x => { const c = mxHeat(x.v / max); const date = new Date(y, mo - 1, x.d);
    return x.v ? `<i style="background:${mxRGB(c)};color:#fff" data-tip="<b>${x.d} de ${MESES[mo - 1]}</b>${money0(x.v)} · ${x.c} movimiento${x.c === 1 ? '' : 's'}"><b>${x.d}</b><span>${kfmt(x.v)}</span></i>` : `<i class="z" data-tip="<b>${x.d} de ${MESES[mo - 1]}</b>Sin gastos"><b>${x.d}</b></i>`; })].join('');
  return `<div class="mx-cal"><div class="wd">${MX_DIAS.map(d => `<span>${d}</span>`).join('')}</div><div class="gr">${cells}</div></div>`;
}
function viewSkyline() {
  const ym = S.month; const days = mxDaily(ym); const total = sum(days, x => x.v); const withSpend = days.filter(x => x.v > 0);
  const isNow = ym === thisMonth(); const elapsed = isNow ? Number(todayISO().slice(8)) : days.length; const avg = total / Math.max(1, elapsed);
  const mode = mx().skyMode || '3d'; const head = mxPh('Cada día, de un vistazo', 'Skyline de gastos', 'Cada barra es un día del mes: entre más alta y más rosa, más se gastó. Es solo para ver el patrón, sin juicios.', mxSeg('data-sky', mode, [['3d', 'Skyline'], ['mapa', 'Mapa']]));
  if (!total) return head + mxEmpty('Sin gastos en ' + MESES[Number(ym.slice(5)) - 1], 'Cuando registres gastos de este mes, cada día aparecerá como una barra.');
  const topd = [...withSpend].sort((a, b) => b.v - a.v).slice(0, 5); const tmax = topd[0].v;
  const free = days.slice(0, elapsed).filter(x => !x.v).length;
  const kp = `<div class="mx-kp">
    <div class="t" style="--c:#2F6BFF"><div class="lb">Gastado en el mes</div><div class="v num">${money0(total)}</div><div class="s">${withSpend.length} día${withSpend.length === 1 ? '' : 's'} con gastos</div></div>
    <div class="t" style="--c:#FF9F1C"><div class="lb">Promedio al día</div><div class="v num">${money0(avg)}</div><div class="s">${isNow ? `en ${elapsed} días` : 'en el mes'}</div></div>
    <div class="t" style="--c:#18B66A"><div class="lb">Días sin gastar</div><div class="v num">${free}</div><div class="s">${free === 1 ? 'un respiro' : 'respiros'} para tu bolsillo</div></div></div>`;
  const main = `<section class="card mx-sky-card"><div class="ch"><h2>${mode === '3d' ? 'Tu mes en barras' : 'Mapa de calor'}</h2><span class="ch-sub">${monthLabel(ym)}</span></div>${mode === '3d' ? mxSkylineSVG(days, ym) : mxHeatCal(days, ym)}
    <div class="mx-scale"><span>Poco</span><i></i><span>Mucho</span></div></section>`;
  const top5 = `<section class="card"><div class="ch"><h2>Los 5 días con más movimiento</h2></div>${topd.map(x => { const date = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5)) - 1, x.d); const c = mxHeat(x.v / tmax);
    return `<div class="row"><span class="mx-dot" style="background:${mxRGB(c)}"></span><div class="tx"><b>${MX_DIAS[(date.getDay() + 6) % 7]} ${x.d} de ${MESES[Number(ym.slice(5)) - 1]}</b><span>${x.c} movimiento${x.c === 1 ? '' : 's'}</span></div><div class="am num">${money0(x.v)}</div></div>`; }).join('')}</section>`;
  return `${head}<div class="mx-two">${main}<div class="mx-col">${kp}${top5}</div></div>`;
}
function bindSkyline(root) {
  root.querySelectorAll('[data-sky]').forEach(b => b.addEventListener('click', () => { mx().skyMode = b.dataset.sky; saveData(); render(); }));
}

/* ---------- Proyección con simulador ---------- */
const MX_PH = 12;
function mxProjBase() {
  const d = S.data; const now = thisMonth(); const ms = [0, 1, 2].map(i => addMonths(now, -i));
  const per = ms.map(ym => { const T = d.transactions.filter(t => inMonth(t, ym)); const g = T.filter(t => t.type === 'gasto' && isCash(t));
    return { inc: sum(T.filter(t => t.type === 'ingreso' && !isCardTx(t))), fx: sum(g.filter(t => t.fixed)), vr: sum(g.filter(t => !t.fixed)), sv: sum(T.filter(t => t.type === 'ahorro')), has: T.length > 0 }; }).filter(x => x.has);
  const avg = k => per.length ? sum(per, x => x[k]) / per.length : 0;
  const start = sum(d.accounts, a => accountNow(a, now));
  return { inc: avg('inc'), fx: avg('fx'), vr: avg('vr'), sv: avg('sv'), start, n: per.length };
}
function mxProject(b, p) {
  const items = mxDebtItems(thisMonth()); const sim = mxSimulate(items, 'avalancha', p.extra); const base = mxSimulate(items, 'avalancha', 0);
  const inc = b.inc * (1 + p.income / 100), vr = b.vr * (1 - p.cut / 100);
  const bal = [b.start + p.start]; const debt = [sum(items, x => x.bal)];
  for (let m = 1; m <= MX_PH; m++) { const pay = sim.pays[m - 1] || 0; bal.push(bal[m - 1] + inc - b.fx - vr - b.sv - pay); debt.push(sim.series[Math.min(m, sim.series.length - 1)] || 0); }
  return { bal, debt, sim, base, items, inc, vr };
}
function mxProjSVG(labels, series) {
  const W = 640, H = 250, pl = 50, pr = 14, pt = 16, pb = 28; const iw = W - pl - pr, ih = H - pt - pb;
  const all = series.flatMap(s => s.values); let hi = Math.max(1, ...all), lo = Math.min(0, ...all);
  const step = nice(Math.max(hi, -lo) / 2) ; hi = Math.ceil(hi / step) * step; lo = Math.floor(lo / step) * step; if (hi === lo) hi = lo + step;
  const n = labels.length, x = i => pl + i / (n - 1) * iw, y = v => pt + ih - (v - lo) / (hi - lo) * ih;
  const ticks = []; for (let t = lo; t <= hi + 1; t += step) ticks.push(t);
  const grid = ticks.map(t => `<line x1="${pl}" x2="${W - pr}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" ${t === 0 ? 'class="z"' : ''}/>`).join('');
  const yl = ticks.map(t => `<text x="${pl - 8}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${t < 0 ? '−' : ''}${kfmt(Math.abs(t))}</text>`).join('');
  const xl = labels.map((l, i) => i % 2 === 0 || i === n - 1 ? `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>` : '').join('');
  const lines = series.map(s => { const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.dash ? 2 : 2.8}" ${s.dash ? 'stroke-dasharray="6 5" opacity=".7"' : ''} stroke-linejoin="round" stroke-linecap="round"/>${s.dash ? '' : s.values.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${i === n - 1 ? 4.5 : 2.6}" fill="${v < 0 ? '#FF6B7A' : s.color}"/>`).join('')}`; }).join('');
  const hits = labels.map((l, i) => `<rect x="${(x(i) - iw / (2 * (n - 1))).toFixed(1)}" y="${pt}" width="${(iw / (n - 1)).toFixed(1)}" height="${ih}" fill="transparent" data-tip="<b>${esc(l)}</b>${series.map(s => `${esc(s.name)}: ${money0(s.values[i])}`).join('<br>')}"/>`).join('');
  return `<div class="chart mx-proj"><svg viewBox="0 0 ${W} ${H}"><g class="grid">${grid}</g>${yl}${xl}${lines}${hits}</svg><div class="mx-legend">${series.map(s => `<span><i style="background:${s.color}${s.dash ? ';opacity:.6' : ''}"></i>${esc(s.name)}</span>`).join('')}</div></div>`;
}
function mxProjBasis() {
  const b = mxProjBase(); const p = mx().proj;
  return `<div class="ch"><h2>En qué se basa</h2></div><p class="mx-note">Promedio de tus últimos ${Math.max(1, b.n)} mes${b.n === 1 ? '' : 'es'} con movimientos: entran <b>${money0(b.inc)}</b> al mes, salen <b>${money0(b.fx)}</b> de gastos fijos y <b>${money0(b.vr)}</b> de variables${b.sv ? `, y apartas <b>${money0(b.sv)}</b>` : ''}. Los pagos de deuda salen de la ruta avalancha con tus mínimos${p.extra ? ` más ${money0(p.extra)} extra` : ''}. Es una estimación para decidir con calma, no una promesa.</p>`;
}
function mxProjBody() {
  const b = mxProjBase(); const p = mx().proj; const R = mxProject(b, p); const B = mxProject(b, { income: 0, cut: 0, extra: 0, start: 0 });
  const touched = p.income || p.cut || p.extra || p.start;
  const labels = Array.from({ length: MX_PH + 1 }, (_, i) => i === 0 ? 'Hoy' : monthShort(addMonths(thisMonth(), i)));
  const min = Math.min(...R.bal), minI = R.bal.indexOf(min), fin = R.bal[MX_PH];
  const free = R.sim.stuck ? null : R.sim.months, minPay = sum(R.items, x => x.min), load = R.inc ? minPay / R.inc * 100 : 0;
  const tight = min < 0;
  const note = b.n === 0 ? 'Aún no hay movimientos en los últimos meses, así que la proyección parte de cero. Registra algunos y se afinará sola.'
    : tight ? `Si todo sigue así, en ${monthLabel(addMonths(thisMonth(), minI))} el saldo queda justo. Es información, no un regaño: mueve los controles y mira qué lo suaviza.`
    : `Con este ritmo, tu saldo se mantiene a flote durante los próximos ${MX_PH} meses.`;
  const series = [{ name: touched ? 'Con tus cambios' : 'Tu saldo', color: '#2F6BFF', values: R.bal }]; if (touched) series.unshift({ name: 'Sin cambios', color: '#8B97A8', values: B.bal, dash: true });
  const dseries = [{ name: touched ? 'Con tus cambios' : 'Lo que debes', color: '#F0444A', values: R.debt }]; if (touched && p.extra) dseries.unshift({ name: 'Sin cambios', color: '#8B97A8', values: B.debt, dash: true });
  return `
  <section class="mx-kp4">
    <div class="stat ${tight ? '' : 'pos'}"><div class="lb"><i></i>Saldo más bajo</div><div class="v num">${money0(min)}</div><div class="s">${minI === 0 ? 'hoy' : monthShort(addMonths(thisMonth(), minI))}</div></div>
    <div class="stat"><div class="lb"><i></i>Saldo en ${MX_PH} meses</div><div class="v num">${money0(fin)}</div><div class="s">${fin >= R.bal[0] ? 'más que hoy' : 'menos que hoy'}</div></div>
    <div class="stat pos"><div class="lb"><i></i>Libre de deudas</div><div class="v num">${R.items.length ? (free == null ? '—' : monthShort(addMonths(thisMonth(), free))) : 'Ya'}</div><div class="s">${R.items.length ? (free == null ? 'con más al mes se logra' : `${free} mes${free === 1 ? '' : 'es'}`) : 'no hay deudas registradas'}</div></div>
    <div class="stat"><div class="lb"><i></i>Peso de la deuda</div><div class="v num">${R.items.length ? pct(load) : '0%'}</div><div class="s">del ingreso va a pagos mínimos</div></div>
  </section>
  <p class="mx-note">${note}</p>
  <section class="card chartc ${touched ? 'sim' : ''}"><div class="ch"><h2>Saldo en cuentas mes a mes</h2>${touched ? '<span class="mx-badge">SIMULACIÓN</span>' : ''}</div>${mxProjSVG(labels, series)}</section>
  ${R.items.length ? `<section class="card chartc ${touched && p.extra ? 'sim' : ''}"><div class="ch"><h2>Deuda restante</h2>${touched && p.extra ? '<span class="mx-badge">SIMULACIÓN</span>' : ''}</div>${mxProjSVG(labels, dseries)}</section>` : ''}`;
}
function viewProyeccion() {
  const p = mx().proj || (mx().proj = { income: 0, cut: 0, extra: 0, start: 0 });
  const sl = (k, label, min, max, step, fmt) => `<div class="mx-ctl"><label>${label}</label><div class="mx-slider"><input type="range" min="${min}" max="${max}" step="${step}" value="${p[k]}" data-p="${k}" aria-label="${label}"><b class="num" data-pv="${k}">${fmt(p[k])}</b></div></div>`;
  const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
  return `${mxPh('Mirar hacia adelante, con calma', 'Proyección', `Cómo podrían verse tus próximos ${MX_PH} meses y qué cambia si mueves algo. Es un simulador: no toca tus datos.`, '<button class="btn" type="button" data-preset>Volver a lo real</button>')}
  <div class="mx-two pj">
    <div class="mx-col">
      <section class="card mx-sim"><div class="ch"><h2>Simulador</h2></div><div class="mx-ctls">
        ${sl('income', 'Mi ingreso cambia', -30, 50, 1, v => sg(v) + '%')}
        ${sl('cut', 'Recorto gasto variable', 0, 60, 1, v => v + '%')}
        ${sl('extra', 'Pago extra a deudas', 0, 10000, 100, v => money0(v))}
        ${sl('start', 'Ajuste a mi saldo de hoy', -20000, 20000, 500, v => (v > 0 ? '+' : v < 0 ? '−' : '') + money0(Math.abs(v)))}
      </div></section>
      <section class="card" data-basis>${mxProjBasis()}</section>
    </div>
    <div class="mx-col" data-proj>${mxProjBody()}</div>
  </div>`;
}
function bindProyeccion(root) {
  const p = mx().proj; const fmt = { income: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%', cut: v => v + '%', extra: v => money0(v), start: v => (v > 0 ? '+' : v < 0 ? '−' : '') + money0(Math.abs(v)) };
  const redo = () => { const pr = root.querySelector('[data-proj]'); pr.innerHTML = mxProjBody(); bindTips(pr); root.querySelector('[data-basis]').innerHTML = mxProjBasis(); };
  root.querySelectorAll('[data-p]').forEach(r => { r.addEventListener('input', () => { const k = r.dataset.p, v = Number(r.value) || 0; p[k] = v; root.querySelector(`[data-pv="${k}"]`).textContent = fmt[k](v); redo(); }); r.addEventListener('change', () => saveData()); });
  const rs = root.querySelector('[data-preset]'); if (rs) rs.addEventListener('click', () => { Object.assign(p, { income: 0, cut: 0, extra: 0, start: 0 }); saveData(); render(); });
}

VIEWS.flujo = { title: 'Flujo de dinero', icon: 'swap', fn: viewFlujo, bind: bindFlujo };
VIEWS.skyline = { title: 'Skyline de gastos', icon: 'grid', fn: viewSkyline, bind: bindSkyline };
VIEWS.proyeccion = { title: 'Proyección', icon: 'trend', fn: viewProyeccion, bind: bindProyeccion };

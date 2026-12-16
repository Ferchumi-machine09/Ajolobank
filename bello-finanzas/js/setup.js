/* ===== Cuestionario de arranque: te pregunta lo básico y llena cuentas, ingresos, tarjetas, deudas, préstamos, gastos fijos, compras a meses, presupuesto y meta ===== */
const WZ = { open: false, i: 0, steps: [], d: null, partial: false, autoDone: false, bmax: 10000 };
const WZ_ALL = ['intro', 'objetivo', 'cuentas', 'ingresos', 'tarjetas', 'deudas', 'prestamos', 'fijos', 'calibracion', 'presupuesto', 'meta', 'listo'];
const WZ_BANKS = ['BBVA', 'Banorte', 'Santander', 'HSBC', 'Nu', 'Mercado Pago', 'Ualá', 'Fondeadora', 'Efectivo'];
const WZ_FIXED = [['Renta', 'vivienda'], ['Luz', 'servicios'], ['Agua', 'servicios'], ['Gas', 'servicios'], ['Internet', 'servicios'], ['Celular', 'servicios'], ['Netflix', 'suscripciones'], ['Spotify', 'suscripciones'], ['Gimnasio', 'salud'], ['Seguro', 'salud'], ['Colegiatura', 'educacion']];
const WZ_PCT = { vivienda: 30, alimentacion: 15, transporte: 8, servicios: 6, suscripciones: 2, salud: 4, entretenimiento: 5, compras: 6, cuidado: 3, educacion: 0, viajes: 0, mascotas: 0 };
const WZ_EYEBROW = { objetivo: 'Tu objetivo', cuentas: 'Tus cuentas', ingresos: 'Tus ingresos', tarjetas: 'Tarjetas de crédito', deudas: 'Deudas', prestamos: 'Préstamos y créditos', fijos: 'Gastos fijos', calibracion: 'Calibración 50/30/20', presupuesto: 'Tu presupuesto', meta: 'Meta de ahorro', listo: 'Último paso' };
const WZ_GOALS = [['Controlar gastos diarios', 'Evita fugas hormiga y mantén claridad en tu semana.', '🧭'], ['Salir de deudas', 'Prioriza pagos y libera flujo de efectivo mes a mes.', '🎯'], ['Ahorrar para metas', 'Construye fondo de emergencia, viajes o proyectos.', '🌱'], ['Invertir y crecer', 'Haz que tu excedente trabaje a mediano y largo plazo.', '📈']];
const WZ_NEEDS = { vivienda: 30, alimentacion: 15, transporte: 8, servicios: 6, salud: 4, educacion: 2 };
const WZ_WANTS = { entretenimiento: 5, compras: 6, suscripciones: 2, cuidado: 3 };
const wzRatios = n => { const needs = Math.max(20, Math.min(80, Number(n) || 50)); const rem = 100 - needs; const wants = Math.max(5, Math.round(rem * .6)); const savings = Math.max(5, 100 - needs - wants); return { needs, wants: 100 - needs - savings, savings }; };
const wzBrand = () => (document.title || '').replace(/\s*[·|—–-]\s*.*$/, '').trim() || 'Mis finanzas';
const WZ_FREQ = [['mensual', 'Cada mes'], ['quincenal', 'Cada quincena'], ['semanal', 'Cada semana'], ['bimestral', 'Cada 2 meses']];
const WZ_FACTOR = { mensual: 1, quincenal: 2, semanal: 52 / 12, bimestral: .5 };
/* grupos de filas por paso, y campos de cada grupo (m: dinero/entero, sel: lista) */
const WZ_GROUPS = { cuentas: ['cuentas'], tarjetas: ['tarjetas'], deudas: ['deudas'], prestamos: ['prestamos'], fijos: ['fijos', 'meses'] };
const WZ_FIELDS = {
  cuentas: [{ k: 'name', l: 'Nombre de la cuenta', ph: 'Ej. BBVA, Nu, Efectivo', w: 2 }, { k: 'opening', l: '¿Cuánto tiene hoy?', ph: '0', m: 'dec' }],
  tarjetas: [{ k: 'name', l: 'Nombre', ph: 'Ej. BBVA Azul', w: 2 }, { k: 'limit', l: 'Límite', ph: '20000', m: 'dec' }, { k: 'opening', l: 'Lo que debes hoy', ph: '0', m: 'dec' }, { k: 'cutDay', l: 'Día de corte', ph: '15', m: 'int' }, { k: 'payDay', l: 'Día de pago', ph: '5', m: 'int' }],
  deudas: [{ k: 'name', l: 'A quién le debes', ph: 'Ej. Mamá, un amigo…', w: 2 }, { k: 'initial', l: 'Cuánto falta pagar', ph: '18000', m: 'dec' }, { k: 'pay', l: 'Cuánto pagas cada vez', ph: '1000', m: 'dec' }, { k: 'freq', l: '¿Cada cuánto?', sel: 'freq' }, { k: 'day', l: 'Día (opcional)', ph: '15', m: 'int' }],
  prestamos: [{ k: 'name', l: 'Préstamo o crédito', ph: 'Ej. Crédito del auto, Nómina', w: 2 }, { k: 'original', l: 'Monto que pediste', ph: '100000', m: 'dec' }, { k: 'rate', l: 'Tasa de interés anual (%)', ph: '18', m: 'dec' }, { k: 'monthly', l: 'Pago al mes', ph: '4200', m: 'dec' }, { k: 'final', l: 'Monto final a pagar', ph: 'Lo calculo', m: 'dec' }, { k: 'initial', l: 'Cuánto falta hoy (opcional)', ph: 'Todo', m: 'dec' }, { k: 'day', l: 'Día de pago (opcional)', ph: '15', m: 'int' }],
  fijos: [{ k: 'name', l: 'Qué es', ph: 'Ej. Renta', w: 2 }, { k: 'amount', l: 'Monto al mes', ph: '0', m: 'dec' }, { k: 'day', l: 'Día de cobro', ph: '1', m: 'int' }, { k: 'cat', l: 'Categoría', sel: 'cat' }],
  meses: [{ k: 'name', l: 'Qué compraste', ph: 'Ej. Laptop, celular', w: 2 }, { k: 'perMonth', l: 'Cada mensualidad', ph: '1500', m: 'dec' }, { k: 'months', l: 'Mensualidades', ph: '12', m: 'int' }, { k: 'total', l: 'O el total', ph: 'Lo calculo', m: 'dec' }, { k: 'paid', l: 'Ya pagadas (opcional)', ph: '0', m: 'int' }, { k: 'card', l: 'Con qué tarjeta', sel: 'card' }],
};
const WZ_BLANK = { cuentas: { name: '', opening: '' }, tarjetas: { name: '', limit: '', opening: '', cutDay: '', payDay: '' }, deudas: { name: '', initial: '', pay: '', freq: 'mensual', day: '' }, prestamos: { name: '', original: '', rate: '', monthly: '', final: '', initial: '', day: '' }, fijos: { name: '', amount: '', day: '', cat: 'servicios' }, meses: { name: '', perMonth: '', months: '', total: '', paid: '', card: '' } };
const wzNum = v => { const n = typeof moneyNum === 'function' ? moneyNum(v) : parseFloat(v); return n > 0 ? n : 0; };
const wzMonthly = inc => { const a = inc ? wzNum(inc.amt) : 0; if (!a) return 0; return inc.freq === 'quincenal' ? a * 2 : inc.freq === 'semanal' ? Math.round(a * 52 / 12) : a; };
/* ¿la fila está completa? (se ignora lo vacío; si tiene algo, debe tener lo mínimo) */
const wzOk = {
  cuentas: r => !!r.name,
  tarjetas: r => !!r.name && wzNum(r.limit) > 0,
  deudas: r => !!r.name && wzNum(r.initial) > 0,
  prestamos: r => !!r.name && wzNum(r.original) > 0,
  fijos: r => !!r.name && wzNum(r.amount) > 0,
  meses: r => !!r.name && wzNum(r.months) > 0 && (wzNum(r.perMonth) > 0 || wzNum(r.total) > 0),
};
const wzMsg = { cuentas: 'A cada cuenta ponle nombre', tarjetas: 'A cada tarjeta ponle nombre y límite', deudas: 'A cada deuda ponle a quién y cuánto falta', prestamos: 'A cada préstamo ponle nombre y el monto que pediste', fijos: 'A cada gasto ponle nombre y monto', meses: 'A cada compra a meses ponle qué es, cuántas mensualidades y el monto' };
const wzAny = r => Object.entries(r).some(([k, v]) => !['cat', 'freq', 'card'].includes(k) && v);
/* préstamo: cuántos meses y cuánto pagas en total */
function wzLoan(r) {
  const P = wzNum(r.original), M = wzNum(r.monthly), fin = wzNum(r.final), i = wzNum(r.rate) / 1200;
  if (fin && M) return { n: Math.ceil(fin / M), total: fin };
  if (!P || !M) return null;
  if (i > 0) { if (M <= P * i) return { bad: true }; const n = Math.ceil(-Math.log(1 - i * P / M) / Math.log(1 + i)); return { n, total: Math.round(n * M) }; }
  const n = Math.ceil(P / M); return { n, total: Math.round(n * M) };
}

const wzSeenKey = () => (typeof DB_KEY !== 'undefined' ? DB_KEY : 'app') + '.setupseen';
const wzBanksKey = () => (typeof DB_KEY !== 'undefined' ? DB_KEY : 'app') + '.setupbanks';
function wzSeen() { try { return localStorage.getItem(wzSeenKey()) === '1'; } catch (e) { return false; } }
function wzMarkSeen() { try { localStorage.setItem(wzSeenKey(), '1'); } catch (e) {} }
function wzLoadBanks() { try { const a = JSON.parse(localStorage.getItem(wzBanksKey()) || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch (e) { return []; } }
function wzSaveBanks(a) { try { localStorage.setItem(wzBanksKey(), JSON.stringify(a)); } catch (e) {} }
function setupEmpty() { const D = S.data; return !D.demo && !D.accounts.length && !D.cards.length && !D.debts.length && !D.recurring.length && !D.transactions.length && !Object.keys(D.budgets || {}).length; }
function setupNeeded() { return setupEmpty() && !S.data.setupDone && !S.data.setupSkipped && !wzSeen(); }

function setupOpen(only) {
  WZ.partial = !!only; WZ.steps = only ? [only] : WZ_ALL.slice(); WZ.i = 0;
  WZ.d = { name: '', goal: '', cal: { base: '', needs: 50 }, ingresos: { freq: 'quincenal', amt: '', day: '' }, presupuesto: {}, extra: [], meta: '', banks: wzLoadBanks() };
  Object.keys(WZ_BLANK).forEach(k => { WZ.d[k] = [{ ...WZ_BLANK[k] }]; });
  WZ.open = true; wzPaint(true);
}
function setupClose(force) {
  const go = () => { const v = document.querySelector('.wz-veil'); if (v) v.remove(); document.removeEventListener('keydown', wzKey); WZ.open = false; document.documentElement.classList.remove('wz-on'); };
  if (force || !wzDirty()) return go();
  confirmBox('¿Salir del cuestionario?', 'Lo que llevas escrito todavía no se guardó.', go, 'Salir');
}
function wzDirty() {
  wzCollect(); const d = WZ.d;
  return Object.keys(WZ_BLANK).some(g => d[g].some(wzAny)) || d.ingresos.amt || d.meta || d.extra.some(x => x.name || x.amt);
}
function wzKey(e) { if (e.key === 'Escape') { e.preventDefault(); setupClose(); } }

/* ---- pintar ---- */
function wzSelHTML(f, r) {
  let opts;
  if (f.sel === 'cat') opts = S.data.categories.filter(c => c.kind === 'gasto').map(c => [c.id, c.name]);
  else if (f.sel === 'freq') opts = WZ_FREQ;
  else { const names = [...WZ.d.tarjetas.filter(wzOk.tarjetas).map(t => t.name), ...S.data.cards.map(c => c.name)].filter((n, i, a) => a.indexOf(n) === i); opts = names.length ? names.map(n => [n, n]) : [['', 'Primero agrega una tarjeta']]; }
  const cur = r[f.k] || (opts[0] || [])[0] || '';
  return `<label class="wz-f"><span>${f.l}</span><select class="sel" data-k="${f.k}">${opts.map(([k, t]) => `<option value="${esc(k)}"${k === cur ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
}
function wzRows(g) {
  return WZ.d[g].map((r, i) => `<div class="wz-row g-${g}" data-g="${g}" data-i="${i}">${WZ_FIELDS[g].map(f => f.sel ? wzSelHTML(f, r)
    : `<label class="wz-f${f.w === 2 ? ' wide' : ''}"><span>${f.l}</span><input class="inp" data-k="${f.k}" ${f.m ? `type="text" inputmode="${f.m === 'int' ? 'numeric' : 'decimal'}" data-money="${f.m}" ` : 'type="text" '}autocomplete="off" placeholder="${esc(f.ph || '')}" value="${esc(r[f.k] ?? '')}"></label>`).join('')}${g === 'prestamos' ? '<small class="wz-calc" data-calc></small>' : ''}<button type="button" class="wz-x" data-del aria-label="Quitar">${icon('x')}</button></div>`).join('');
}
function wzBud(id, name, val, extra) {
  const v = wzNum(val); const p = WZ.bmax ? Math.min(100, v / WZ.bmax * 100) : 0;
  return `<div class="wz-bud" data-g="${extra ? 'extra' : 'cat'}" data-id="${id}"><div class="wz-bud-top">${extra ? `<input class="inp wz-xn" data-xn type="text" autocomplete="off" maxlength="40" placeholder="Nombre, ej. Café, Regalos" value="${esc(name)}">` : `<span>${esc(name)}</span>`}<span class="wz-bud-in"><i>$</i><input class="inp" type="text" inputmode="decimal" data-money="dec" autocomplete="off" data-bv placeholder="0" value="${esc(val)}"></span>${extra ? `<button type="button" class="wz-x in" data-delx aria-label="Quitar">${icon('x')}</button>` : ''}</div>
    <input type="range" class="wz-range" data-br min="0" max="${WZ.bmax}" step="50" value="${v}" style="--p:${p}%" aria-label="${esc(name || 'Monto')}"></div>`;
}
function wzBody(step) {
  const d = WZ.d;
  if (step === 'intro') return `<div class="wz-welcome"><span class="wz-badge"><i></i>Primer inicio · Calibración 50/30/20</span>
    <h1>Organiza tu dinero con <em>${esc(wzBrand())}</em></h1>
    <p>Responde unas preguntas cortas, más o menos <b>2 minutos</b>, y yo lleno por ti tus cuentas, ingresos, tarjetas, deudas, préstamos, gastos fijos y presupuesto. Lo que no tengas, lo saltas.</p>
    <label class="wz-f wz-name"><span>¿Cómo te gustaría que te llamemos?</span><input class="inp" type="text" data-name maxlength="30" autocomplete="off" placeholder="Tu nombre" value="${esc(d.name)}"></label>
    <div class="wz-cta"><button type="button" class="wz-btn primary big" data-next>Comenzar configuración →</button>${WZ.partial ? '' : '<button type="button" class="wz-btn ghost" data-later>Ahora no</button>'}</div></div>`;
  if (step === 'objetivo') return `<h2>¿Qué quieres priorizar hoy?</h2><p>Elige el enfoque que guiará tus metas iniciales.</p>
    <div class="wz-tiles">${WZ_GOALS.map(([t, dsc, ic]) => `<button type="button" class="wz-tile${d.goal === t ? ' on' : ''}" data-goal="${esc(t)}" aria-pressed="${d.goal === t}"><span class="ic">${ic}</span><span><b>${t}</b><small>${dsc}</small></span></button>`).join('')}</div>`;
  if (step === 'cuentas') { const all = [...WZ_BANKS, ...d.banks.filter(b => !WZ_BANKS.some(x => fold(x) === fold(b)))]; const has = n => d.cuentas.some(r => fold(r.name) === fold(n));
    return `<h2>¿Dónde tienes tu dinero?</h2><p>1) Toca los lugares donde tienes dinero, o agrega el tuyo. 2) Abajo pon cuánto hay en cada cuenta.</p>
    <div class="wz-chips">${all.map(n => `<button type="button" class="wz-chip${has(n) ? ' on' : ''}" data-chip="${esc(n)}" aria-pressed="${has(n)}">${has(n) ? '✓' : '+'} ${esc(n)}</button>`).join('')}</div>
    <div class="wz-newopt"><input class="inp" type="text" data-newopt maxlength="30" autocomplete="off" placeholder="Otro banco, app o lugar…"><button type="button" class="btn secondary sm" data-addopt>${icon('plus')}Agregar opción</button></div>
    <div class="wz-sub">Tus cuentas</div><div class="wz-rows">${wzRows('cuentas')}</div><button type="button" class="btn quiet sm" data-add data-g="cuentas">${icon('plus')}Otra cuenta</button>`; }
  if (step === 'ingresos') { const i = d.ingresos; return `<h2>¿Cuánto te pagan?</h2><p>Con esto calculo cuánto te queda libre en cada quincena. Si no es fijo, pon un promedio o salta este paso.</p>
    <div class="wz-row one"><label class="wz-f"><span>¿Cada cuándo te pagan?</span><select class="sel" data-in="freq"><option value="quincenal"${i.freq === 'quincenal' ? ' selected' : ''}>Cada quincena (15 y 30)</option><option value="mensual"${i.freq === 'mensual' ? ' selected' : ''}>Una vez al mes</option><option value="semanal"${i.freq === 'semanal' ? ' selected' : ''}>Cada semana</option></select></label>
    <label class="wz-f"><span>¿Cuánto es cada pago?</span><input class="inp" type="text" inputmode="decimal" data-money="dec" autocomplete="off" data-in="amt" placeholder="0" value="${esc(i.amt)}"></label>
    <label class="wz-f" data-dayf${i.freq === 'mensual' ? '' : ' hidden'}><span>¿Qué día del mes?</span><input class="inp" type="text" inputmode="numeric" data-money="int" autocomplete="off" data-in="day" placeholder="30" value="${esc(i.day)}"></label></div>
    <p class="wz-note" data-inote></p>`; }
  if (step === 'tarjetas') return `<h2>¿Tienes tarjetas de crédito?</h2><p>Si no tienes, toca <b>Siguiente</b>. “Lo que debes hoy” es el saldo que marca tu app.</p>
    <div class="wz-rows">${wzRows('tarjetas')}</div><button type="button" class="btn secondary sm" data-add data-g="tarjetas">${icon('plus')}Agregar tarjeta</button>`;
  if (step === 'deudas') return `<h2>¿Le debes dinero a alguien?</h2><p>A familiares, amigos o a quien sea. Los préstamos y créditos con intereses van en el siguiente paso, y las tarjetas ya las pusiste. Si no debes nada, sigue.</p>
    <div class="wz-rows">${wzRows('deudas')}</div><button type="button" class="btn secondary sm" data-add data-g="deudas">${icon('plus')}Agregar deuda</button>`;
  if (step === 'prestamos') return `<h2>¿Tienes préstamos o créditos?</h2><p>Del banco, del auto, de la casa, de nómina… Dime la tasa, cuánto pagas al mes y el monto final: si no sabes alguno, lo calculo.</p>
    <div class="wz-rows">${wzRows('prestamos')}</div><button type="button" class="btn secondary sm" data-add data-g="prestamos">${icon('plus')}Agregar préstamo o crédito</button>`;
  if (step === 'fijos') return `<h2>¿Qué pagas todos los meses?</h2><p>Toca lo que aplique y pon el monto. Cada uno se agrega solo cada mes.</p>
    <div class="wz-chips">${WZ_FIXED.map(([n]) => { const on = d.fijos.some(r => fold(r.name) === fold(n)); return `<button type="button" class="wz-chip${on ? ' on' : ''}" data-chip="${esc(n)}" aria-pressed="${on}">${on ? '✓' : '+'} ${esc(n)}</button>`; }).join('')}</div>
    <div class="wz-rows">${wzRows('fijos')}</div><button type="button" class="btn quiet sm" data-add data-g="fijos">${icon('plus')}Otro gasto fijo</button>
    <div class="wz-sub">¿Debes alguna compra a meses?</div><p>Pon cuántas mensualidades son y de cuánto es cada una, o el total. Si ya llevas algunas pagadas, anótalas.</p>
    <div class="wz-rows">${wzRows('meses')}</div><button type="button" class="btn secondary sm" data-add data-g="meses">${icon('plus')}Agregar compra a meses</button>`;
  if (step === 'calibracion') { const c = d.cal; const r = wzRatios(c.needs); const base = wzNum(c.base); const mx = Math.max(30000, Math.ceil(base * 1.5 / 5000) * 5000); const money = v => money0(Math.round(base * v / 100));
    return `<h2>Ingreso o gasto base mensual</h2><p>Ajusta tu base y distribuyo tus cubetas en tiempo real. Con esto te lleno el presupuesto y la meta de ahorro.</p>
    <div class="wz-panel"><div class="wz-panel-top"><span>Base mensual</span><span class="wz-bud-in"><i>$</i><input class="inp" type="text" inputmode="decimal" data-money="dec" autocomplete="off" data-cal-base placeholder="0" value="${esc(c.base)}"></span></div>
    <input type="range" class="wz-range" data-cal-baser min="0" max="${mx}" step="500" value="${base}" style="--p:${Math.min(100, base / mx * 100)}%" aria-label="Base mensual"></div>
    <div class="wz-panel"><div class="wz-panel-top"><span>Ajustar proporción de Necesidades</span><span class="wz-mono" data-cal-lab>${r.needs}% / ${r.wants}% / ${r.savings}%</span></div>
    <input type="range" class="wz-range" data-cal-needs min="20" max="80" step="5" value="${r.needs}" style="--p:${(r.needs - 20) / 60 * 100}%" aria-label="Proporción de necesidades">
    <div class="wz-three"><div><small data-cal-tn>Necesidades (${r.needs}%)</small><b data-cal-n>${money(r.needs)}</b></div><div><small data-cal-tw>Deseos (${r.wants}%)</small><b class="t" data-cal-w>${money(r.wants)}</b></div><div class="g"><small data-cal-ts>Ahorro / Deuda (${r.savings}%)</small><b data-cal-s>${money(r.savings)}</b></div></div></div>
    <div class="wz-sugg"><button type="button" class="wz-btn ghost sm" data-preset>Usar 50/30/20</button><small class="wz-note" data-calnote>${base ? '' : 'Pon tu base mensual o dime cuánto te pagan en el paso de ingresos.'}</small></div>`; }
  if (step === 'presupuesto') { const cats = S.data.categories.filter(c => c.kind === 'gasto' && c.id !== 'otros');
    return `<h2>¿Cuánto quieres gastar al mes en cada cosa?</h2><p>Mueve la barra o escribe el monto. Lo que ya pusiste como gasto fijo aparece sumado. Si no sabes, usa la sugerencia.</p>
    <div class="wz-sugg"><button type="button" class="btn secondary sm" data-suggest>${icon('sparkle')}Sugerir según lo que me pagan</button><small class="wz-note" data-snote></small></div>
    <div class="wz-buds">${cats.map(c => wzBud(c.id, c.name, d.presupuesto[c.id] || '', false)).join('')}${d.extra.map((x, i) => wzBud('x' + i, x.name, x.amt, true)).join('')}</div>
    <button type="button" class="btn quiet sm" data-addcat>${icon('plus')}Agregar otra categoría</button>
    <div class="wz-total"><span data-bpct>Total al mes</span><b class="num" data-btotal>${money0(0)}</b></div>`; }
  if (step === 'meta') return `<h2>¿Cuánto quieres ahorrar al mes?</h2><p>Una meta sencilla. Se aparta antes de gastar. Muchas personas empiezan con el 10% de lo que ganan.</p>
    <div class="wz-row one"><label class="wz-f"><span>Meta de ahorro mensual</span><input class="inp" type="text" inputmode="decimal" data-money="dec" autocomplete="off" data-meta placeholder="0" value="${esc(d.meta)}"></label></div>
    <div class="wz-sugg"><button type="button" class="btn secondary sm" data-meta10>${icon('sparkle')}Poner el 10% de lo que me pagan</button><small class="wz-note" data-mnote></small></div>`;
  if (step === 'listo') { const c = wzSummary(); return `<h2>Todo listo para guardar</h2><p>Esto es lo que voy a agregar:</p>
    <ul class="wz-sum">${c.map(([l, n]) => `<li class="${n ? '' : 'off'}"><span>${l}</span><b>${n || '—'}</b></li>`).join('')}</ul><p class="wz-note">Después puedes editar cualquier cosa en su sección.</p>`; }
  return '';
}
function wzSummary() {
  wzCollect(); const d = WZ.d; const n = g => d[g].filter(wzOk[g]).length;
  const nb = Object.values(d.presupuesto).filter(v => wzNum(v) > 0).length + d.extra.filter(x => x.name && wzNum(x.amt) > 0).length;
  return [['Objetivo', d.goal || 0], ['Cuentas', n('cuentas')], ['Ingreso', wzMonthly(d.ingresos) ? money0(wzMonthly(d.ingresos)) + ' al mes' : 0], ['Tarjetas', n('tarjetas')], ['Deudas', n('deudas')], ['Préstamos y créditos', n('prestamos')], ['Gastos fijos', n('fijos')], ['Compras a meses', n('meses')], ['Presupuesto', nb ? nb + ' categorías' : 0], ['Meta de ahorro', wzNum(d.meta) ? money0(wzNum(d.meta)) : 0]];
}
function wzPaint(first) {
  let veil = document.querySelector('.wz-veil');
  if (!veil) { veil = document.createElement('div'); veil.className = 'wz-veil'; document.body.appendChild(veil); document.addEventListener('keydown', wzKey); document.documentElement.classList.add('wz-on'); veil.addEventListener('click', wzClick); veil.addEventListener('input', wzInput); veil.addEventListener('change', wzInput); veil.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-newopt]')) { e.preventDefault(); wzAddOpt(); } }); }
  const step = WZ.steps[WZ.i]; const total = WZ.steps.length; const last = WZ.i === total - 1;
  const d = WZ.d;
  if (step === 'presupuesto') {
    if (!Object.keys(d.presupuesto).length) d.presupuesto = {};
    if (!Object.values(d.presupuesto).some(v => wzNum(v) > 0)) d.fijos.filter(wzOk.fijos).forEach(r => { d.presupuesto[r.cat] = String((wzNum(d.presupuesto[r.cat]) || 0) + wzNum(r.amount)); });
    const mx = Math.max(5000, Math.ceil(wzMonthly(d.ingresos) * .5 / 1000) * 1000, ...Object.values(d.presupuesto).map(v => Math.ceil(wzNum(v) * 1.3 / 1000) * 1000), ...d.extra.map(x => Math.ceil(wzNum(x.amt) * 1.3 / 1000) * 1000));
    WZ.bmax = mx;
  }
  if (step === 'calibracion' && !d.cal.base) d.cal.base = String(wzMonthly(d.ingresos) || '');
  const real = WZ.steps.filter(x => x !== 'intro'); const idx = real.indexOf(step) + 1; const n = real.length; const pctDone = step === 'intro' ? 0 : Math.round(idx / n * 100);
  const eb = WZ_EYEBROW[step];
  veil.innerHTML = `<div class="wz-glow" aria-hidden="true"></div>
    <header class="wz-head"><div class="wz-brand"><i>${esc(wzBrand().charAt(0).toUpperCase())}</i><div><b>${esc(wzBrand())}</b><small>Finanzas personales</small></div></div>
      <div class="wz-pill">${step === 'intro' ? '<i class="dot"></i>Bienvenida' : `<b>Paso ${idx} de ${n}</b><span>·</span>${pctDone}%`}</div>
      <button type="button" class="wz-btn ghost sm" data-close>Salir</button></header>
    <main class="wz-main"><section class="wz${step === 'intro' ? ' is-intro' : ''}" role="dialog" aria-modal="true" aria-label="Cuestionario de arranque">
      ${step === 'intro' ? '' : `<div class="wz-top"><div class="wz-prog-l"><span>Configuración inicial</span><b>${pctDone}%</b></div><div class="wz-prog" role="progressbar" aria-valuenow="${pctDone}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.max(4, pctDone)}%"></i></div></div>`}
      <div class="wz-body" data-step="${step}">${eb && step !== 'intro' ? `<span class="wz-eyebrow">${WZ.partial ? '' : `Paso ${idx} · `}${eb}</span>` : ''}${wzBody(step)}</div>
      ${step === 'intro' ? '' : `<div class="wz-foot">${WZ.i > 0 ? `<button type="button" class="wz-btn ghost" data-back>← Atrás</button>` : (WZ.partial ? '' : `<button type="button" class="wz-btn ghost" data-later>Ahora no</button>`)}
        <span class="sp"></span>${!last && step !== 'cuentas' ? `<button type="button" class="wz-btn ghost" data-skip>Saltar</button>` : ''}
        <button type="button" class="wz-btn primary" data-next>${last ? (WZ.partial ? 'Guardar ✓' : 'Guardar y abrir mi inicio ✓') : 'Continuar →'}</button></div>`}
    </section></main>`;
  if (!first) { const m = veil.querySelector('.wz-main'); if (m) m.scrollTop = 0; }
  wzLive(); const f = veil.querySelector('.wz-body input[type=text]'); if (f && innerWidth > 800 && !['presupuesto', 'calibracion'].includes(step)) f.focus();
}
function wzLive() {
  const veil = document.querySelector('.wz-veil'); if (!veil) return; const d = WZ.d;
  const n = veil.querySelector('[data-inote]'); if (n) { const m = wzMonthly(d.ingresos); n.textContent = m ? `Eso es cerca de ${money0(m)} al mes.` : ''; }
  const t = veil.querySelector('[data-btotal]'); if (t) {
    const tot = Object.values(d.presupuesto).reduce((a, v) => a + wzNum(v), 0) + d.extra.reduce((a, x) => a + wzNum(x.amt), 0); t.textContent = money0(tot);
    const inc = wzMonthly(d.ingresos); const lab = veil.querySelector('[data-bpct]'); if (lab) lab.textContent = inc ? `Total al mes · ${Math.round(tot / inc * 100)}% de lo que te pagan` : 'Total al mes';
  }
  const cn = veil.querySelector('[data-cal-n]'); if (cn) { const r = wzRatios(d.cal.needs), base = wzNum(d.cal.base); const mm = v => money0(Math.round(base * v / 100)); const set = (q, t) => { const e = veil.querySelector(q); if (e) e.textContent = t; };
    set('[data-cal-n]', mm(r.needs)); set('[data-cal-w]', mm(r.wants)); set('[data-cal-s]', mm(r.savings)); set('[data-cal-lab]', `${r.needs}% / ${r.wants}% / ${r.savings}%`); set('[data-cal-tn]', `Necesidades (${r.needs}%)`); set('[data-cal-tw]', `Deseos (${r.wants}%)`); set('[data-cal-ts]', `Ahorro / Deuda (${r.savings}%)`); set('[data-calnote]', base ? '' : 'Pon tu base mensual o dime cuánto te pagan en el paso de ingresos.'); }
  const dayf = veil.querySelector('[data-dayf]'); if (dayf) dayf.hidden = d.ingresos.freq !== 'mensual';
  veil.querySelectorAll('.wz-row.g-prestamos').forEach(row => {
    const r = {}; row.querySelectorAll('[data-k]').forEach(el => { r[el.dataset.k] = el.value; }); const c = wzLoan(r); const el = row.querySelector('[data-calc]'); if (!el) return;
    if (!c) { el.textContent = ''; return; }
    if (c.bad) { el.textContent = 'Ese pago no alcanza ni para cubrir los intereses.'; el.classList.add('bad'); return; }
    el.classList.remove('bad'); const P = wzNum(r.original); const yrs = c.n >= 12 ? ` (${(c.n / 12).toFixed(1).replace('.0', '')} años)` : '';
    el.textContent = `Terminas de pagar en ${c.n} meses${yrs} · pagas ${money0(c.total)} en total${P && c.total > P ? ` (${money0(c.total - P)} de intereses)` : ''}.`;
  });
}
function wzCollect() {
  const veil = document.querySelector('.wz-veil'); if (!veil || !WZ.d) return; const step = WZ.steps[WZ.i]; const d = WZ.d;
  (WZ_GROUPS[step] || []).forEach(g => { d[g] = [...veil.querySelectorAll(`.wz-row[data-g="${g}"]`)].map(row => { const o = {}; row.querySelectorAll('[data-k]').forEach(el => { o[el.dataset.k] = el.value.trim(); }); return o; }); });
  if (step === 'ingresos') veil.querySelectorAll('[data-in]').forEach(el => { d.ingresos[el.dataset.in] = el.value.trim(); });
  if (step === 'presupuesto') { d.presupuesto = {}; d.extra = []; veil.querySelectorAll('.wz-bud').forEach(b => { const v = b.querySelector('[data-bv]').value.trim(); if (b.dataset.g === 'extra') d.extra.push({ name: b.querySelector('[data-xn]').value.trim(), amt: v }); else d.presupuesto[b.dataset.id] = v; }); }
  if (step === 'meta') { const m = veil.querySelector('[data-meta]'); if (m) d.meta = m.value.trim(); }
  if (step === 'intro') { const m = veil.querySelector('[data-name]'); if (m) d.name = m.value.trim(); }
  if (step === 'calibracion') { const b = veil.querySelector('[data-cal-base]'), r = veil.querySelector('[data-cal-needs]'); if (b) d.cal.base = b.value.trim(); if (r) d.cal.needs = +r.value; }
}
function wzInput(e) {
  const t = e.target; const bud = t.closest && t.closest('.wz-bud');
  if (bud) {
    const num = bud.querySelector('[data-bv]'), rg = bud.querySelector('[data-br]');
    if (t === rg) num.value = rg.value === '0' ? '' : rg.value;
    else if (t === num) { const v = wzNum(num.value); if (v > +rg.max) rg.max = Math.ceil(v / 1000) * 1000; rg.value = v; }
    rg.style.setProperty('--p', (+rg.max > 0 ? rg.value / rg.max * 100 : 0) + '%');
  }
  if (t.matches && t.matches('[data-cal-baser]')) { const b = document.querySelector('[data-cal-base]'); if (b) b.value = t.value === '0' ? '' : t.value; }
  if (t.matches && t.matches('[data-cal-base]')) { const r = document.querySelector('[data-cal-baser]'); if (r) { const v = wzNum(t.value); if (v > +r.max) r.max = Math.ceil(v / 5000) * 5000; r.value = v; } }
  if (t.matches && t.matches('[data-cal-needs],[data-cal-base],[data-cal-baser]')) document.querySelectorAll('[data-cal-needs],[data-cal-baser]').forEach(r => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'));
  wzCollect(); wzLive();
}
function wzAddOpt() {
  const inp = document.querySelector('[data-newopt]'); if (!inp) return; const name = inp.value.trim().replace(/\s+/g, ' '); if (!name) { toast('Escribe el nombre del banco, app o lugar'); return; }
  const d = WZ.d; if (![...WZ_BANKS, ...d.banks].some(b => fold(b) === fold(name))) { d.banks.push(name); wzSaveBanks(d.banks); }
  if (!d.cuentas.some(r => fold(r.name) === fold(name))) { const empty = d.cuentas.find(r => !r.name && !r.opening); if (empty) empty.name = name; else d.cuentas.push({ ...WZ_BLANK.cuentas, name }); }
  wzPaint(); const l = [...document.querySelectorAll('.wz-row.g-cuentas')].find(r => r.querySelector('[data-k=name]').value === name); const t = l && l.querySelectorAll('input')[1]; if (t) { t.focus(); t.scrollIntoView({ block: 'nearest' }); }
}

function wzClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const step = WZ.steps[WZ.i]; wzCollect(); const d = WZ.d;
  if (b.matches('[data-close]')) return setupClose();
  if (b.matches('[data-later]')) { S.data.setupSkipped = true; saveData(); setupClose(true); render(); return; }
  if (b.matches('[data-back]')) { WZ.i = Math.max(0, WZ.i - 1); return wzPaint(); }
  if (b.matches('[data-skip]')) { (WZ_GROUPS[step] || []).forEach(g => { d[g] = [{ ...WZ_BLANK[g] }]; }); if (step === 'ingresos') d.ingresos = { freq: 'quincenal', amt: '', day: '' }; if (step === 'presupuesto') { d.presupuesto = {}; d.extra = []; } if (step === 'meta') d.meta = ''; if (step === 'objetivo') d.goal = ''; if (step === 'calibracion') d.cal = { base: '', needs: 50 }; return wzNext(true); }
  if (b.matches('[data-next]')) return wzNext(false);
  if (b.matches('[data-goal]')) { d.goal = d.goal === b.dataset.goal ? '' : b.dataset.goal; return wzPaint(); }
  if (b.matches('[data-preset]')) { d.cal.needs = 50; wzPaint(); return; }
  if (b.matches('[data-addopt]')) return wzAddOpt();
  if (b.matches('[data-add]')) { const g = b.dataset.g; d[g].push({ ...WZ_BLANK[g] }); wzPaint(); const rows = document.querySelectorAll(`.wz-row[data-g="${g}"]`); const l = rows[rows.length - 1]; if (l) { const i = l.querySelector('input'); if (i) i.focus(); l.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } return; }
  if (b.matches('[data-del]')) { const row = b.closest('.wz-row'); const g = row.dataset.g; d[g].splice(+row.dataset.i, 1); if (!d[g].length) d[g].push({ ...WZ_BLANK[g] }); return wzPaint(); }
  if (b.matches('[data-chip]')) {
    const name = b.dataset.chip; const g = step === 'cuentas' ? 'cuentas' : 'fijos'; const rows = d[g]; const at = rows.findIndex(r => fold(r.name) === fold(name));
    if (at >= 0) { rows.splice(at, 1); if (!rows.length) rows.push({ ...WZ_BLANK[g] }); return wzPaint(); }
    const row = g === 'cuentas' ? { ...WZ_BLANK.cuentas, name } : { ...WZ_BLANK.fijos, name, cat: (WZ_FIXED.find(x => x[0] === name) || [])[1] || 'servicios' };
    const empty = rows.find(r => !r.name && !wzAny(r)); if (empty) Object.assign(empty, row); else rows.push(row);
    wzPaint(); const l = [...document.querySelectorAll(`.wz-row[data-g="${g}"]`)].find(r => r.querySelector('[data-k=name]').value === name); const t = l && l.querySelectorAll('input')[1]; if (t) { t.focus(); t.scrollIntoView({ block: 'nearest' }); } return;
  }
  if (b.matches('[data-addcat]')) { d.extra.push({ name: '', amt: '' }); wzPaint(); const xs = document.querySelectorAll('[data-xn]'); const l = xs[xs.length - 1]; if (l) { l.focus(); l.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } return; }
  if (b.matches('[data-delx]')) { const bud = b.closest('.wz-bud'); const i = [...document.querySelectorAll('.wz-bud[data-g="extra"]')].indexOf(bud); d.extra.splice(i, 1); return wzPaint(); }
  if (b.matches('[data-suggest]')) {
    const m = wzMonthly(d.ingresos); const n = document.querySelector('[data-snote]');
    if (!m) { if (n) n.textContent = 'Primero dime cuánto te pagan (paso de ingresos).'; toast('Primero dime cuánto te pagan'); return; }
    Object.entries(WZ_PCT).forEach(([id, p]) => { const sug = Math.round(m * p / 100 / 50) * 50; const fx = d.fijos.filter(wzOk.fijos).filter(r => r.cat === id).reduce((a, r) => a + wzNum(r.amount), 0); const v = Math.max(sug, fx); d.presupuesto[id] = v > 0 ? String(v) : ''; });
    wzPaint(); const n2 = document.querySelector('[data-snote]'); if (n2) n2.textContent = 'Es una guía: ajusta lo que quieras.'; return;
  }
  if (b.matches('[data-meta10]')) { const m = wzMonthly(d.ingresos); const n = document.querySelector('[data-mnote]'); if (!m) { if (n) n.textContent = 'Primero dime cuánto te pagan (paso de ingresos).'; return; } d.meta = String(Math.round(m * .1 / 50) * 50); wzPaint(); return; }
}
function wzNext(skipped) {
  const step = WZ.steps[WZ.i]; const d = WZ.d;
  if (!skipped) for (const g of (WZ_GROUPS[step] || [])) { if (d[g].some(r => wzAny(r) && !wzOk[g](r))) { toast(wzMsg[g]); return; } }
  if (!skipped && step === 'presupuesto' && d.extra.some(x => (x.name || x.amt) && !(x.name && wzNum(x.amt) > 0))) { toast('A cada categoría nueva ponle nombre y monto'); return; }
  if (step === 'ingresos' && !skipped && d.ingresos.amt && d.ingresos.freq === 'mensual' && !(+d.ingresos.day >= 1 && +d.ingresos.day <= 31)) { toast('Dime qué día del mes te pagan'); return; }
  if (step === 'calibracion' && !skipped) wzApplyCal();
  if (WZ.i >= WZ.steps.length - 1) return wzCommit();
  WZ.i++; wzPaint();
}

/* 50/30/20: reparte la base en necesidades y deseos, y el resto va a la meta de ahorro */
function wzApplyCal() {
  const d = WZ.d; const base = wzNum(d.cal.base); if (!base) return; const r = wzRatios(d.cal.needs);
  const dist = (map, total) => { const ids = Object.keys(map); const sm = ids.reduce((a, id) => a + map[id], 0); ids.forEach(id => { const v = Math.round(total * map[id] / sm / 50) * 50; const fx = d.fijos.filter(wzOk.fijos).filter(x => x.cat === id).reduce((a, x) => a + wzNum(x.amount), 0); const m = Math.max(v, fx); d.presupuesto[id] = m > 0 ? String(m) : ''; }); };
  dist(WZ_NEEDS, base * r.needs / 100); dist(WZ_WANTS, base * r.wants / 100);
  d.meta = String(Math.round(base * r.savings / 100 / 50) * 50);
}

/* ---- guardar ---- */
function wzCommit() {
  const D = S.data, d = WZ.d; const made = []; const warn = [];
  const ok = g => d[g].filter(wzOk[g]);
  const dayOf = (v, def) => { const n = Math.round(+v); return n >= 1 && n <= 31 ? n : def; };
  let nA = 0; ok('cuentas').forEach(r => { if (D.accounts.some(a => fold(a.name) === fold(r.name))) return; D.accounts.push({ id: uid(), name: r.name, type: /efectivo/i.test(r.name) ? 'efectivo' : 'debito', institution: /efectivo/i.test(r.name) ? '' : r.name, opening: wzNum(r.opening) }); nA++; });
  if (D.accounts.length && !byId(D.accounts, D.mainAccountId)) { const m = typeof mainAccount === 'function' ? mainAccount() : D.accounts[0]; if (m) D.mainAccountId = m.id; }
  if (nA) made.push(`${nA} cuenta${nA > 1 ? 's' : ''}`);
  const inc = d.ingresos; const m = wzMonthly(inc);
  if (m) { const a = wzNum(inc.amt); let q; if (inc.freq === 'quincenal') q = [a, a]; else if (inc.freq === 'semanal') q = [Math.round(a * 52 / 24), Math.round(a * 52 / 24)]; else q = (+inc.day <= 15) ? [a, 0] : [0, a]; qState().income = q; made.push('tu ingreso'); }
  let nT = 0; const newCards = new Set();
  ok('tarjetas').forEach(r => { if (D.cards.some(c => fold(c.name) === fold(r.name))) return; D.cards.push({ id: uid(), name: r.name, institution: '', limit: wzNum(r.limit), opening: wzNum(r.opening), cutDay: dayOf(r.cutDay, 15), payDay: dayOf(r.payDay, 5), minPct: 5, rate: null, noInterest: null, color: CAT_COLORS[(D.cards.length * 3 + 1) % CAT_COLORS.length] }); newCards.add(fold(r.name)); nT++; });
  if (nT) made.push(`${nT} tarjeta${nT > 1 ? 's' : ''}`);
  let nD = 0; ok('deudas').forEach(r => { if (D.debts.some(x => fold(x.name) === fold(r.name))) return; const ini = wzNum(r.initial); const pay = wzNum(r.pay); const monthly = pay ? Math.round(pay * (WZ_FACTOR[r.freq] || 1)) : null;
    D.debts.push({ id: uid(), name: r.name, creditor: r.name, original: ini, initial: ini, monthly, payment: pay || null, freq: r.freq || 'mensual', payDay: dayOf(r.day, 15), rate: null, start: thisMonth() }); nD++; });
  if (nD) made.push(`${nD} deuda${nD > 1 ? 's' : ''}`);
  let nP = 0; ok('prestamos').forEach(r => { if (D.debts.some(x => fold(x.name) === fold(r.name))) return; const orig = wzNum(r.original); const ini = wzNum(r.initial) || orig; const c = wzLoan(r); const fin = wzNum(r.final) || (c && !c.bad ? c.total : null);
    D.debts.push({ id: uid(), name: r.name, creditor: '', kind: 'prestamo', original: orig, initial: ini, monthly: wzNum(r.monthly) || null, payDay: dayOf(r.day, 15), rate: wzNum(r.rate) || null, finalTotal: fin, start: thisMonth() }); nP++; });
  if (nP) made.push(`${nP} préstamo${nP > 1 ? 's' : ''} o crédito${nP > 1 ? 's' : ''}`);
  const needAcc = ok('fijos').length;
  if (needAcc) {
    if (!D.accounts.length) { D.accounts.push({ id: uid(), name: 'Efectivo', type: 'efectivo', institution: '', opening: 0 }); D.mainAccountId = D.accounts[0].id; made.push('una cuenta de Efectivo'); }
    const acc = (typeof mainAccount === 'function' && mainAccount()) || D.accounts[0]; let nF = 0;
    ok('fijos').forEach(r => { if (D.recurring.some(x => fold(x.name) === fold(r.name))) return; D.recurring.push({ id: uid(), name: r.name, amount: wzNum(r.amount), freq: 'mensual', day: dayOf(r.day, 1), categoryId: r.cat || 'servicios', method: acc.type === 'efectivo' ? 'efectivo' : 'debito', accountId: acc.id, start: thisMonth(), active: true }); nF++; });
    if (nF) made.push(`${nF} gasto${nF > 1 ? 's' : ''} fijo${nF > 1 ? 's' : ''}`);
  }
  let nM = 0, lost = 0; ok('meses').forEach(r => {
    const card = D.cards.find(c => fold(c.name) === fold(r.card)); if (!card) { lost++; return; }
    const months = Math.round(wzNum(r.months)); const total = wzNum(r.total) || Math.round(wzNum(r.perMonth) * months * 100) / 100; const paid = Math.min(months - 1, Math.round(wzNum(r.paid)));
    if (D.installments.some(x => fold(x.desc) === fold(r.name) && x.cardId === card.id)) return;
    const ins = { id: uid(), desc: r.name, total, months, start: addMonths(thisMonth(), -paid), cardId: card.id, categoryId: 'compras' };
    D.installments.push(ins); nM++;
    if (newCards.has(fold(card.name))) card.opening = (card.opening || 0) - installmentInfo(ins, thisMonth()).chargedToDate; /* el saldo que escribiste ya las incluye: no se cuentan doble */
  });
  if (nM) made.push(`${nM} compra${nM > 1 ? 's' : ''} a meses`);
  if (lost) warn.push(`${lost} compra${lost > 1 ? 's' : ''} a meses sin tarjeta (agrégala y vuelve a intentarlo)`);
  let nB = 0; Object.entries(d.presupuesto).forEach(([id, v]) => { if (wzNum(v) > 0 && byId(D.categories, id)) { D.budgets[id] = wzNum(v); nB++; } });
  d.extra.filter(x => x.name && wzNum(x.amt) > 0).forEach(x => {
    let c = D.categories.find(k => k.kind === 'gasto' && fold(k.name) === fold(x.name));
    if (!c) { c = { id: uid(), name: x.name, icon: 'dots', color: CAT_COLORS[(D.categories.length * 5 + 2) % CAT_COLORS.length], kind: 'gasto' }; D.categories.push(c); }
    D.budgets[c.id] = wzNum(x.amt); nB++;
  });
  if (nB) made.push(`presupuesto de ${nB} categorías`);
  if (wzNum(d.meta) > 0) { D.savingsGoal = wzNum(d.meta); made.push('tu meta de ahorro'); }
  if (d.name) D.userName = d.name; if (d.goal) { D.goal = d.goal; made.push('tu objetivo'); }
  if (!WZ.partial || made.length) D.setupDone = true;
  saveData(); setupClose(true);
  if (typeof render === 'function') { if (!WZ.partial) location.hash = '#inicio'; render(); }
  toast((made.length ? `Listo: ${made.join(', ')}` : 'No agregué nada. Puedes volver cuando quieras.') + (warn.length ? ` · ${warn.join('; ')}` : ''));
}

/* ---- botón en Ajustes y arranque automático (solo la primera vez) ---- */
const SETUP_ACTIONS = { 'setup': () => setupOpen() };
(function () {
  const v = typeof VIEWS !== 'undefined' && VIEWS.ajustes; if (!v) return; const o = v.fn;
  v.fn = function () { return `<div class="card soft wz-hint"><div><b>Cuestionario de arranque</b><small>Vuelve a pasar por las preguntas para agregar cuentas, tarjetas, deudas, préstamos y presupuesto.</small></div><button class="btn secondary sm" data-act="setup">${icon('sparkle')}Abrir</button></div>` + o.apply(this, arguments); };
})();
function setupAuto() { if (WZ.autoDone || S.locked) return; WZ.autoDone = true; if (setupNeeded()) setTimeout(() => { if (setupNeeded() && !WZ.open && !S.locked) { wzMarkSeen(); setupOpen(); } }, 350); }

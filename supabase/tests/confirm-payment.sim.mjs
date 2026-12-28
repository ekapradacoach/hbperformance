// ============================================================================
// Simulación de confirm-payment junto con process-payment (los DOS códigos reales). MP y Supabase en memoria.
// Datos ficticios (@example.test). Correr antes de deployar cualquiera de las dos:
//   node supabase/tests/confirm-payment.sim.mjs
// Sale con código 1 si algún caso falla.
// ============================================================================
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const fns = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'functions');
const now = Date.now(), MIN = 6e4, H = 36e5;
const iso = ms => new Date(now + ms).toISOString();
const uuid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
let db, mp, calls, fail;

function table(name) {
  const s = { f: [], op: 'select', one: false, head: false, limit: null, order: null, ret: false };
  const like = (v, p) => String(v ?? '').toLowerCase() === p.replace(/\\(.)/g, '$1').toLowerCase();
  const run = () => {
    if (fail && fail(name, s.op)) return { data: null, error: { message: 'falla simulada' } };
    const rows = db[name] || (db[name] = []);
    const hit = x => s.f.every(f => f(x));
    if (s.op === 'insert' || s.op === 'upsert') {
      if (s.op === 'upsert' && s.v.mp_payment_id && rows.some(x => x.mp_payment_id === s.v.mp_payment_id)) return { data: [], error: null };
      rows.push({ created_at: iso(0), ...s.v }); return { data: [s.v], error: null };
    }
    if (s.op === 'update') { const h = rows.filter(hit); h.forEach(x => Object.assign(x, s.v)); return { data: h, error: null }; }
    if (s.op === 'delete') { db[name] = rows.filter(x => !hit(x)); return { data: null, error: null }; }
    let out = rows.filter(hit);
    if (s.head) return { data: null, count: out.length, error: null };
    if (s.order) out = [...out].sort((a, b) => (a[s.order] < b[s.order] ? 1 : -1));
    if (s.limit) out = out.slice(0, s.limit);
    if (s.one) return { data: out[0] ?? null, error: null };
    return { data: out, error: null };
  };
  const b = {
    select(_, o) { if (o?.head) s.head = true; return b; },
    insert(v) { s.op = 'insert'; s.v = v; return b; }, upsert(v) { s.op = 'upsert'; s.v = v; return b; },
    update(v) { s.op = 'update'; s.v = v; return b; }, delete() { s.op = 'delete'; return b; },
    eq(k, v) { s.f.push(x => x[k] === v); return b; }, is(k, v) { s.f.push(x => (x[k] ?? null) === v); return b; },
    in(k, v) { s.f.push(x => v.includes(x[k])); return b; }, gte(k, v) { s.f.push(x => x[k] >= v); return b; },
    ilike(k, v) { s.f.push(x => like(x[k], v)); return b; },
    order(k) { s.order = k; return b; }, limit(n) { s.limit = n; return b; },
    maybeSingle() { s.one = true; return b; }, then(a, c) { return Promise.resolve(run()).then(a, c); },
  };
  return b;
}
const user = e => String(e).split('@')[0];
globalThis.__createClient = () => ({
  from: table,
  auth: { admin: { inviteUserByEmail: async e => { calls.push('invita:' + user(e)); return { data: { user: { id: 'u-' + user(e) } }, error: null }; }, listUsers: async () => ({ data: { users: [] }, error: null }), deleteUser: async () => ({ error: null }) } },
});
const handlers = {};
let loading;
globalThis.Deno = { serve: h => { handlers[loading] = h; }, env: { get: k => ({ SUPABASE_URL: 'http://sb', SERVICE_ROLE_KEY: 'srv', MP_ACCESS_TOKEN: 'tok', RESEND_API_KEY: 'r' })[k] } };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status });
globalThis.fetch = async (u, o = {}) => {
  u = String(u);
  if (u === 'http://sb/functions/v1/process-payment') { calls.push('process-payment'); return handlers['process-payment'](new Request(u, { method: 'POST', body: o.body })); }
  if (u.includes('resend')) { calls.push('mail'); return json({}); }
  let m;
  if ((m = u.match(/authorized_payments\/search\?preapproval_id=(.+)$/))) return mp.searchDown ? json({}, 500) : json({ results: Object.entries(mp.invoices).filter(([, i]) => i.preapproval_id === m[1]).map(([id, i]) => ({ id, ...i })) });
  if ((m = u.match(/authorized_payments\/(.+)$/))) return mp.invoices[m[1]] ? json({ id: m[1], ...mp.invoices[m[1]] }) : json({}, 404);
  if ((m = u.match(/\/v1\/payments\/(.+)$/))) return mp.payments[m[1]] ? json(mp.payments[m[1]]) : json({}, 404);
  if ((m = u.match(/\/preapproval\/(.+)$/))) {
    if (o.method === 'PUT') { calls.push('MP-cancela:' + m[1]); return json({}); }
    if (mp.down) return json({}, 500);
    return mp.subs[m[1]] ? json({ id: m[1], ...mp.subs[m[1]] }) : json({}, 404);
  }
  throw new Error('fetch inesperado: ' + u);
};

const form = (n, name, min, extra = {}) => ({ id: uuid(n), full_name: name, email: name + '@example.test', phone: null, program: 'crossfit', is_trial: false, created_at: iso(-min * MIN), trial_claimed_by: null, ...extra });
const prof = (name, extra = {}) => ({ id: 'u-' + name, email: name + '@example.test', full_name: name, role: 'athlete', program: 'hybrid', subscription_status: 'active', mp_subscription_id: null, access_from: null, ...extra });
// Una compra en MP: la cuenta que paga tiene OTRO mail (otracuenta@mp.test)
const buy = (sub, o = {}) => ({
  subs: { [sub]: { status: 'authorized', preapproval_plan_id: 'plan-c', date_created: iso(-1 * MIN), ...o.sub } },
  invoices: o.noCharge ? {} : { ['i-' + sub]: { preapproval_id: sub, status: 'processed', payment: { id: 'p-' + sub, status: o.charge || 'approved' } } },
  payments: { ['p-' + sub]: { id: 'p-' + sub, status: 'approved', payer: { email: 'otracuenta@mp.test' }, transaction_amount: 22500, date_approved: iso(0), transaction_details: { net_received_amount: 21000 } } },
});
const hook = sub => ({ fn: 'process-payment', body: { type: 'subscription_authorized_payment', data: { id: 'i-' + sub } } });
const back = (sub, p) => ({ fn: 'confirm-payment', body: { preapproval_id: sub, ...(typeof p === 'number' ? { pending_id: uuid(p) } : { email: p }) } });

// steps: pedidos en orden; el último define `last` · people: { nombre: [programa, suscripción] } · forms: formularios que quedan
const cases = [
  ['Caso real de Erika: dos formularios seguidos y otra cuenta de MP. El aviso no alcanza, al volver se activa',
    { forms: [form(1, 'vieja', 2), form(2, 'nueva', 1.5)], mp: buy('s1'), steps: [hook('s1'), back('s1', 2)], last: { ok: true }, people: { nueva: ['crossfit', 's1'] }, left: ['vieja'], payments: ['p-s1:22500:crossfit'] }],
  ['Alumna de Hybrid (cuenta manual) compra con el mismo mail: pasa a HBrox',
    { profiles: [prof('ana', { custom_price: 1 })], forms: [form(1, 'ana', 3), form(2, 'otra', 2)], mp: buy('s1'), steps: [hook('s1'), back('s1', 1)], last: { ok: true }, people: { ana: ['crossfit', 's1'] }, left: ['otra'], payments: ['p-s1:22500:crossfit'] }],
  ['Vuelve en otro navegador: escribe el mail del formulario (con mayúsculas)',
    { forms: [form(1, 'ana', 3), form(2, 'otra', 2)], mp: buy('s1'), steps: [hook('s1'), back('s1', ' ANA@example.test ')], last: { ok: true }, people: { ana: ['crossfit', 's1'] }, left: ['otra'], payments: ['p-s1:22500:crossfit'] }],
  ['Dos personas compran a la vez y vuelven cruzadas: cada una con lo suyo',
    { forms: [form(1, 'ana', 3), form(2, 'beto', 2)], mp: (() => { const a = buy('s1'), b = buy('s2'); return { subs: { ...a.subs, ...b.subs }, invoices: { ...a.invoices, ...b.invoices }, payments: { ...a.payments, ...b.payments } }; })(),
      steps: [hook('s1'), hook('s2'), back('s2', 2), back('s1', 1)], last: { ok: true }, people: { beto: ['crossfit', 's2'], ana: ['crossfit', 's1'] }, left: [], payments: ['p-s2:22500:crossfit', 'p-s1:22500:crossfit'] }],
  ['Vuelve antes que el aviso de MP: se activa y el aviso después no duplica',
    { forms: [form(1, 'ana', 3), form(2, 'otra', 2)], mp: buy('s1'), steps: [back('s1', 1), hook('s1'), hook('s1')], last: { ok: true, status: 'renewal' }, people: { ana: ['crossfit', 's1'] }, left: ['otra'], payments: ['p-s1:22500:crossfit'] }],
  ['El aviso ya la había dado de alta: solo confirma',
    { forms: [form(1, 'ana', 3)], mp: buy('s1'), steps: [hook('s1'), back('s1', 1)], last: { ok: true }, people: { ana: ['crossfit', 's1'] }, left: [], payments: ['p-s1:22500:crossfit'] }],
  ['Recarga la página: no duplica nada',
    { forms: [form(1, 'ana', 3), form(2, 'otra', 2)], mp: buy('s1'), steps: [back('s1', 1), back('s1', 1), back('s1', 'ana@example.test')], last: { ok: true }, people: { ana: ['crossfit', 's1'] }, left: ['otra'], payments: ['p-s1:22500:crossfit'] }],
  ['El cobro todavía no aparece: reintenta, y el próximo aviso de MP la da de alta',
    { forms: [form(1, 'ana', 3), form(2, 'otra', 2)], mp: buy('s1', { noCharge: true }), steps: [back('s1', 1), () => { mp.invoices = buy('s1').invoices; }, hook('s1')], first: { ok: false, retry: true }, people: { ana: ['crossfit', 's1'] }, left: ['otra'], payments: ['p-s1:22500:crossfit'] }],
  ['Formulario ya anotado para otra compra: no se usa para esta',
    { forms: [form(1, 'ana', 3, { trial_claimed_by: 's9' })], mp: buy('s1'), steps: [back('s1', 1)], last: { ok: false }, people: {}, left: ['ana'], payments: [] }],
  ['Un formulario anotado para otra compra tampoco se toma por recencia',
    { forms: [form(1, 'ana', 3, { trial_claimed_by: 's9' })], mp: buy('s1'), steps: [hook('s1')], last: { ok: false, status: 'manual_required' }, people: {}, left: ['ana'], payments: [] }],
  ['Mail que no está en ningún formulario',
    { forms: [form(1, 'ana', 3), form(2, 'otra', 2)], mp: buy('s1'), steps: [back('s1', 'nadie@example.test')], last: { ok: false }, people: {}, left: ['ana', 'otra'], payments: [] }],
  ['Alta hecha con el formulario de otra persona: no dice que está todo bien',
    { profiles: [prof('otra', { program: 'crossfit', mp_subscription_id: 's1' })], forms: [form(1, 'ana', 3)], mp: buy('s1'), steps: [back('s1', 1)], last: { ok: false }, people: { otra: ['crossfit', 's1'] }, left: ['ana'], payments: [] }],
  ['Formulario de otro programa', { forms: [form(1, 'ana', 3, { program: 'hybrid' })], mp: buy('s1'), steps: [back('s1', 'ana@example.test')], last: { ok: false }, people: {}, left: ['ana'], payments: [] }],
  ['Formulario de la semana de prueba: no se usa', { forms: [form(1, 'ana', 3, { is_trial: true })], mp: buy('s1'), steps: [back('s1', 'ana@example.test')], last: { ok: false }, people: {}, left: ['ana'], payments: [] }],
  ['Plan de la semana de prueba: no pasa por acá', { forms: [form(1, 'ana', 3)], mp: buy('s1', { sub: { preapproval_plan_id: 'plan-t' } }), steps: [back('s1', 1)], last: { ok: false }, people: {}, left: ['ana'], payments: [] }],
  ['Suscripción anterior al formulario (no es de esta compra)', { forms: [form(1, 'ana', 3)], mp: buy('s1', { sub: { date_created: iso(-2 * H) } }), steps: [back('s1', 1)], last: { ok: false }, people: {}, left: ['ana'], payments: [] }],
  ['Formulario de hace más de un día', { forms: [form(1, 'ana', 60 * 26)], mp: buy('s1'), steps: [back('s1', 1)], last: { ok: false }, people: {}, left: ['ana'], payments: [] }],
  ['Suscripción cancelada', { forms: [form(1, 'ana', 3)], mp: buy('s1', { sub: { status: 'cancelled' } }), steps: [back('s1', 1)], last: { ok: false }, people: {}, left: ['ana'], payments: [] }],
  ['Suscripción inventada', { forms: [form(1, 'ana', 3)], mp: buy('s1'), steps: [back('s-falsa', 1)], last: { ok: false }, people: {}, left: ['ana'], payments: [] }],
  ['Cobro rechazado: no da el alta', { forms: [form(1, 'ana', 3)], mp: buy('s1', { charge: 'rejected' }), steps: [back('s1', 1)], last: { ok: false, retry: true }, people: {}, left: ['ana'], payments: [] }],
  ['MP caído: reintenta', { forms: [form(1, 'ana', 3)], mp: { ...buy('s1'), down: true }, steps: [back('s1', 1)], last: { ok: false, retry: true }, people: {}, left: ['ana'], payments: [] }],
  ['La base falla al anotar: reintenta', { forms: [form(1, 'ana', 3)], mp: buy('s1'), fail: (t, op) => t === 'pending_subscriptions' && op === 'update', steps: [back('s1', 1)], last: { ok: false, retry: true }, people: {}, left: ['ana'], payments: [] }],
  ['La base falla al guardar el perfil: reintenta y no pierde el formulario', { profiles: [prof('ana')], forms: [form(1, 'ana', 3)], mp: buy('s1'), fail: (t, op) => t === 'profiles' && op === 'update', steps: [back('s1', 1)], last: { ok: false, retry: true }, people: { ana: ['hybrid', null] }, left: ['ana'], payments: [] }],
  ['Demasiados pedidos de la misma IP', { forms: [form(1, 'ana', 3)], attempts: 40, mp: buy('s1'), steps: [back('s1', 1)], last: { ok: false }, people: {}, left: ['ana'], payments: [] }],
  ['Datos con formato inválido', { forms: [form(1, 'ana', 3)], mp: buy('s1'), steps: [{ fn: 'confirm-payment', body: { preapproval_id: 's1', pending_id: 'x' } }], last: { ok: false }, people: {}, left: ['ana'], payments: [] }],
  ['Sin volver de MP, un solo formulario: el aviso alcanza (como siempre)', { forms: [form(1, 'ana', 3)], mp: buy('s1'), steps: [hook('s1')], last: { ok: true }, people: { ana: ['crossfit', 's1'] }, left: [], payments: ['p-s1:22500:crossfit'] }],
];

const tmp = mkdtempSync(path.join(tmpdir(), 'cp-'));
const log = console.log; let bad = 0;
try {
  const names = ['process-payment', 'confirm-payment'];
  for (const n of names) writeFileSync(path.join(tmp, n + '.ts'), readFileSync(path.join(fns, n, 'index.ts'), 'utf8').replace(/^import \{ createClient \} from .*$/m, 'const createClient = globalThis.__createClient'));
  execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['-y', 'esbuild@0.24.0', ...names.map(n => path.join(tmp, n + '.ts')), '--format=esm', '--log-level=warning', '--out-extension:.js=.mjs', '--outdir=' + tmp], { stdio: 'inherit', shell: process.platform === 'win32' });
  for (const n of names) { loading = n; await import(pathToFileURL(path.join(tmp, n + '.mjs')).href); }
  console.log = console.warn = console.error = () => {};
  for (const [name, c] of cases) {
    db = { profiles: c.profiles || [], pending_subscriptions: c.forms, payments: [], trial_attempts: [], trial_reviews: [], mp_webhook_log: [],
      site_config: [{ key: 'mp_plan_crossfit', value: 'plan-c' }, { key: 'mp_plan_hybrid', value: 'https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_plan_id=plan-h' }, { key: 'mp_trial_plan_crossfit', value: 'plan-t' }] };
    mp = c.mp; calls = []; fail = c.fail;
    const send = async s => { const r = await handlers[s.fn](new Request('http://x/', { method: 'POST', headers: { 'x-forwarded-for': '1.1.1.1' }, body: JSON.stringify(s.body) })); return { ...(await r.json()) }; };
    if (c.attempts) { await send(back('s-falsa', 1)); const h = db.trial_attempts[0].ip_hash; for (let i = 0; i < c.attempts; i++) db.trial_attempts.push({ ip_hash: h, created_at: iso(0) }); }
    const outs = [];
    for (const s of c.steps) { if (typeof s === 'function') s(); else outs.push(await send(s)); }
    const got = {
      people: Object.fromEntries(db.profiles.map(p => [user(p.email), [p.program, p.mp_subscription_id]])),
      left: db.pending_subscriptions.map(p => user(p.email)).sort(),
      payments: db.payments.map(p => `${p.mp_payment_id}:${p.amount}:${p.program}`),
    };
    const want = { people: c.people, left: c.left, payments: c.payments };
    if (c.last) { got.last = outs.at(-1); want.last = c.last; }
    if (c.first) { got.first = outs[0]; want.first = c.first; }
    const d = Object.keys(want).filter(k => JSON.stringify(got[k]) !== JSON.stringify(want[k]));
    if (d.length) { bad++; log('FALLA ', name); d.forEach(k => log('        ', k, 'esperado', JSON.stringify(want[k]), 'obtenido', JSON.stringify(got[k]))); } else log('ok    ', name);
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
log(`\n${cases.length - bad} de ${cases.length} casos OK`);
process.exit(bad ? 1 : 0);

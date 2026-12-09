// ============================================================================
// Simulación contra el código REAL de ebook-checkout y ebook-webhook (ebook "12 semanas en casa").
// No usa la red ni la base: Supabase, Mercado Pago y Resend están simulados en memoria. Datos ficticios (@example.test).
//
// Correr desde la raíz del repo, ANTES de cada deploy de ebook-checkout o ebook-webhook:
//   node supabase/tests/ebook.sim.mjs
//
// Sale con código 1 si algún caso falla. Demuestra la lógica de las funciones, NO cómo se comportan MP o Resend en real.
// ============================================================================
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const fnDir = name => path.join(here, '..', 'functions', name, 'index.ts');
const ORDER_ID = '11111111-2222-4333-8444-555555555555';

// ---- Supabase en memoria ----
let db, sim;
function table(name) {
  const s = { filters: [], op: 'select' };
  const run = () => {
    if (sim.fail?.[name + ':' + s.op]) return { data: null, count: null, error: { message: 'falla simulada' } };
    const rows = db[name] || (db[name] = []);
    const match = x => s.filters.every(f => f(x));
    if (s.op === 'insert') {
      const value = { id: sim.nextId || ORDER_ID, created_at: new Date().toISOString(), status: 'pending', mp_payment_id: null, email_sent_at: null, ...s.value };
      rows.push(value);
      return { data: s.one ? { id: value.id } : [value], error: null };
    }
    if (s.op === 'update') { rows.filter(match).forEach(x => Object.assign(x, s.value)); return { data: null, error: null }; }
    const out = rows.filter(match);
    if (s.head) return { data: null, count: out.length, error: null };
    if (s.one) return { data: out[0] ?? null, error: null };
    return { data: out, error: null };
  };
  const b = {
    select(_c, o) { if (o?.head) s.head = true; return b; },
    insert(v) { s.op = 'insert'; s.value = v; return b; },
    update(v) { s.op = 'update'; s.value = v; return b; },
    eq(k, v) { s.filters.push(x => x[k] === v); return b; },
    gte(k, v) { s.filters.push(x => x[k] >= v); return b; },
    maybeSingle() { s.one = true; return b; },
    single() { s.one = true; return b; },
    then(ok, ko) { return Promise.resolve(run()).then(ok, ko); },
  };
  return b;
}
const client = {
  from: table,
  storage: { from: () => ({ createSignedUrl: async () => sim.fail?.signedUrl
    ? { data: null, error: { message: 'sin archivo' } }
    : { data: { signedUrl: 'https://sim.supabase/ebooks/12-semanas-en-casa.pdf?token=t' }, error: null } }) },
};

// ---- MP y Resend simulados ----
async function fakeFetch(url, init = {}) {
  const u = String(url);
  sim.calls.push(u);
  const reply = (status, body) => new Response(JSON.stringify(body), { status });
  if (u === 'https://api.mercadopago.com/checkout/preferences') {
    sim.preference = JSON.parse(init.body);
    if (sim.fail?.preference) return reply(400, { message: 'bad' });
    return reply(201, { id: 'pref-1', init_point: 'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-1' });
  }
  const m = u.match(/^https:\/\/api\.mercadopago\.com\/v1\/payments\/(\d+)$/);
  if (m) {
    if (sim.fail?.mpPayment) return reply(500, {});
    const p = sim.payments[m[1]];
    return p ? reply(200, { id: Number(m[1]), ...p }) : reply(404, {});
  }
  if (u === 'https://api.resend.com/emails') {
    const payload = JSON.parse(init.body);
    if (sim.fail?.resend === 'always' || (sim.fail?.resend === 'attachment' && payload.attachments)) return reply(422, { message: 'rechazado' });
    sim.mails.push(payload);
    return reply(200, { id: 'mail-1' });
  }
  throw new Error('fetch inesperado: ' + u);
}

async function load(name, file) {
  const tmp = mkdtempSync(path.join(tmpdir(), 'ebook-sim-'));
  try {
    const code = readFileSync(file, 'utf8').replace(/^import \{ createClient \} from .*$/m, 'const createClient = () => globalThis.__client');
    const ts = path.join(tmp, 'index.ts'), js = path.join(tmp, name + '.mjs');
    writeFileSync(ts, code);
    const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    execFileSync(npx, ['-y', 'esbuild@0.24.0', ts, '--loader:.ts=ts', '--format=esm', '--log-level=warning', '--outfile=' + js], { stdio: 'inherit', shell: process.platform === 'win32' });
    await import(pathToFileURL(js).href);
    return globalThis.__handler;
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

const ENV = { SUPABASE_URL: 'https://sim.supabase.co', SERVICE_ROLE_KEY: 'k', MP_ACCESS_TOKEN: 'mp', RESEND_API_KEY: 're', EBOOK_GROUP_URL: 'https://chat.whatsapp.com/grupo-simulado' };
globalThis.__client = client;
globalThis.fetch = fakeFetch;
globalThis.Deno = { env: { get: k => (sim?.env ?? ENV)[k] }, serve: h => { globalThis.__handler = h; } };

const log = console.log;
console.log = console.warn = console.error = () => {};
const checkout = await load('checkout', fnDir('ebook-checkout'));
const webhook = await load('webhook', fnDir('ebook-webhook'));

const order = (extra = {}) => ({ id: ORDER_ID, product: '12-semanas', full_name: 'Lucia <b>Prueba</b>', email: 'lucia@example.test', amount: 15000, status: 'pending', mp_payment_id: null, email_sent_at: null, created_at: new Date().toISOString(), ...extra });
const paid = (extra = {}) => ({ status: 'approved', external_reference: ORDER_ID, transaction_amount: 15000, currency_id: 'ARS', ...extra });
const post = (h, body, query = '') => h(new Request('http://sim/' + query, { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
const notice = id => ({ type: 'payment', action: 'payment.updated', data: { id: String(id) } });
const form = (extra = {}) => ({ full_name: '  Lucia   Prueba ', email: ' LUCIA@Example.TEST ', ...extra });

const cases = [
  // ---- ebook-checkout ----
  { name: 'Checkout: crea la orden y la preferencia con el precio, la referencia y el aviso', fn: 'checkout', body: form({ utm_source: 'instagram', utm_campaign: 'x'.repeat(150), status: 'paid', amount: 1 }),
    check: (r, d) => r.ok === true && r.init_point.startsWith('https://www.mercadopago.com.ar/')
      && d.ebook_orders.length === 1 && d.ebook_orders[0].email === 'lucia@example.test' && d.ebook_orders[0].full_name === 'Lucia Prueba'
      && d.ebook_orders[0].amount === 15000 && d.ebook_orders[0].status === 'pending' && d.ebook_orders[0].utm_campaign.length === 100
      && d.ebook_orders[0].mp_preference_id === 'pref-1'
      && sim.preference.items[0].unit_price === 15000 && sim.preference.items[0].currency_id === 'ARS'
      && sim.preference.external_reference === ORDER_ID
      && sim.preference.notification_url === 'https://sim.supabase.co/functions/v1/ebook-webhook?source_news=webhooks' },
  { name: 'Checkout: mail inválido no crea nada', fn: 'checkout', body: form({ email: 'lucia@' }), check: (r, d) => r.ok === false && d.ebook_orders.length === 0 && !sim.preference },
  { name: 'Checkout: nombre vacío', fn: 'checkout', body: form({ full_name: '  ' }), check: (r, d) => r.ok === false && d.ebook_orders.length === 0 },
  { name: 'Checkout: mail que no es texto', fn: 'checkout', body: form({ email: { $ne: 1 } }), check: (r, d) => r.ok === false && d.ebook_orders.length === 0 },
  { name: 'Checkout: cuerpo que no es JSON', fn: 'checkout', body: 'hola', check: (r, d) => r.ok === false && d.ebook_orders.length === 0 },
  { name: 'Checkout: MP rechaza la preferencia → error, sin link', fn: 'checkout', fail: { preference: true }, body: form(), check: r => r.ok === false && !r.init_point },
  { name: 'Checkout: falla guardar la orden → no llama a MP', fn: 'checkout', fail: { 'ebook_orders:insert': true }, body: form(), check: r => r.ok === false && !sim.preference },
  { name: 'Checkout: límite por hora', fn: 'checkout', orders: Array.from({ length: 200 }, (_, i) => order({ id: 'o' + i })), body: form(), check: (r, d) => r.ok === false && d.ebook_orders.length === 200 },

  // ---- ebook-webhook ----
  { name: 'Webhook: pago aprobado → orden pagada y un mail con adjunto, link y grupo', fn: 'webhook', orders: [order()], payments: { 123: paid() }, body: notice(123),
    status: 200, check: (r, d) => r.result === 'enviado' && d.ebook_orders[0].status === 'paid' && d.ebook_orders[0].mp_payment_id === '123'
      && d.ebook_orders[0].email_sent_at && sim.mails.length === 1 && sim.mails[0].to[0] === 'lucia@example.test'
      && sim.mails[0].attachments?.length === 1 && sim.mails[0].html.includes('https://chat.whatsapp.com/grupo-simulado')
      && sim.mails[0].html.includes('Lucia') && !sim.mails[0].html.includes('<b>Prueba') },
  { name: 'Webhook: aviso repetido del mismo pago → no reenvía', fn: 'webhook', orders: [order({ status: 'paid', mp_payment_id: '123', email_sent_at: 'ya' })], payments: { 123: paid() }, body: notice(123),
    status: 200, check: r => r.result === 'mail_ya_enviado' && sim.mails.length === 0 },
  { name: 'Webhook: formato viejo (?topic=payment&id=)', fn: 'webhook', orders: [order()], payments: { 123: paid() }, body: '', query: '?topic=payment&id=123',
    status: 200, check: r => r.result === 'enviado' && sim.mails.length === 1 },
  { name: 'Webhook: pago pendiente → no manda nada', fn: 'webhook', orders: [order()], payments: { 123: paid({ status: 'pending' }) }, body: notice(123),
    status: 200, check: (r, d) => r.result === 'no_aprobado' && d.ebook_orders[0].status === 'pending' && sim.mails.length === 0 },
  { name: 'Webhook: monto menor → no manda nada', fn: 'webhook', orders: [order()], payments: { 123: paid({ transaction_amount: 100 }) }, body: notice(123),
    status: 200, check: (r, d) => r.result === 'monto_distinto' && d.ebook_orders[0].status === 'pending' && sim.mails.length === 0 },
  { name: 'Webhook: otra moneda → no manda nada', fn: 'webhook', orders: [order()], payments: { 123: paid({ currency_id: 'USD' }) }, body: notice(123),
    status: 200, check: r => r.result === 'monto_distinto' && sim.mails.length === 0 },
  { name: 'Webhook: pago de una suscripción (sin referencia de orden) → se ignora', fn: 'webhook', orders: [order()], payments: { 123: paid({ external_reference: null }) }, body: notice(123),
    status: 200, check: r => r.result === 'no_es_del_ebook' && sim.mails.length === 0 },
  { name: 'Webhook: referencia que no es una orden', fn: 'webhook', orders: [order()], payments: { 123: paid({ external_reference: '99999999-2222-4333-8444-555555555555' }) }, body: notice(123),
    status: 200, check: r => r.result === 'orden_inexistente' && sim.mails.length === 0 },
  { name: 'Webhook: segundo pago para una orden ya pagada → no reenvía', fn: 'webhook', orders: [order({ status: 'paid', mp_payment_id: '123', email_sent_at: 'ya' })], payments: { 456: paid() }, body: notice(456),
    status: 200, check: r => r.result === 'orden_ya_pagada_con_otro_pago' && sim.mails.length === 0 },
  { name: 'Webhook: aviso que no es de pago', fn: 'webhook', body: { type: 'merchant_order', data: { id: '9' } }, status: 200, check: r => r.result === 'ignorado' && sim.calls.length === 0 },
  { name: 'Webhook: id raro no llega a MP', fn: 'webhook', body: { type: 'payment', data: { id: '../x' } }, status: 200, check: r => r.result === 'ignorado' && sim.calls.length === 0 },
  { name: 'Webhook: MP no responde → 500 para que reintente', fn: 'webhook', orders: [order()], fail: { mpPayment: true }, body: notice(123),
    status: 500, check: (r, d) => d.ebook_orders[0].status === 'pending' && sim.mails.length === 0 },
  { name: 'Webhook: Resend rechaza el adjunto → manda solo con el link', fn: 'webhook', orders: [order()], payments: { 123: paid() }, fail: { resend: 'attachment' }, body: notice(123),
    status: 200, check: (r, d) => r.result === 'enviado' && sim.mails.length === 1 && !sim.mails[0].attachments && d.ebook_orders[0].email_sent_at },
  { name: 'Webhook: Resend falla → 500, orden pagada sin mail y con el error guardado', fn: 'webhook', orders: [order()], payments: { 123: paid() }, fail: { resend: 'always' }, body: notice(123),
    status: 500, check: (r, d) => d.ebook_orders[0].status === 'paid' && !d.ebook_orders[0].email_sent_at && d.ebook_orders[0].email_error },
  { name: 'Webhook: reintento después de un mail fallido → ahora lo manda', fn: 'webhook', orders: [order({ status: 'paid', mp_payment_id: '123', email_error: 'x' })], payments: { 123: paid() }, body: notice(123),
    status: 200, check: (r, d) => r.result === 'enviado' && sim.mails.length === 1 && d.ebook_orders[0].email_error === null },
  { name: 'Webhook: falta el PDF en Storage → 500, sin mail', fn: 'webhook', orders: [order()], payments: { 123: paid() }, fail: { signedUrl: true }, body: notice(123),
    status: 500, check: (r, d) => sim.mails.length === 0 && d.ebook_orders[0].email_error },
  { name: 'Webhook: sin link del grupo configurado → manda igual, sin el bloque del grupo', fn: 'webhook', env: { ...ENV, EBOOK_GROUP_URL: undefined }, orders: [order()], payments: { 123: paid() }, body: notice(123),
    status: 200, check: r => r.result === 'enviado' && !sim.mails[0].html.includes('Unirme al grupo') },
];

let failed = 0;
for (const c of cases) {
  db = { ebook_orders: (c.orders || []).map(o => ({ ...o })) };
  sim = { calls: [], mails: [], payments: c.payments || {}, fail: c.fail, env: c.env, preference: null };
  let ok = false, detail = '';
  try {
    const res = await post(c.fn === 'checkout' ? checkout : webhook, c.body, c.query || '');
    const body = await res.json();
    ok = (c.status === undefined || res.status === c.status) && !!c.check(body, db);
    if (!ok) detail = `status ${res.status} ${JSON.stringify(body)}`;
  } catch (e) { detail = e.message; }
  if (!ok) failed++;
  log(`${ok ? '✅' : '❌'} ${c.name}${ok ? '' : '  → ' + detail}`);
}
log(failed ? `\n${failed} caso(s) fallaron.` : `\nTodos los casos pasaron (${cases.length}).`);
process.exit(failed ? 1 : 0);

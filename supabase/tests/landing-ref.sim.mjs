// ============================================================================
// Simulación del código de venta (?ref=V123) en las landings, con el código REAL de las páginas.
// Toma los bloques HB-REF (leer el ref del link) y HB-REF-INSERT (guardar el pending) de fuerza-corredores.html,
// hybrid.html, hbrox.html y prueba.html, y los corre con el navegador y Supabase simulados. Datos ficticios.
//
// Correr desde la raíz del repo:  node supabase/tests/landing-ref.sim.mjs
// Sale con código 1 si algún caso falla.
// ============================================================================
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LANDINGS = ['fuerza-corredores.html', 'hybrid.html', 'hbrox.html'];
const block = (src, tag) => {
  const m = src.match(new RegExp(`/\\* ${tag} \\*/([\\s\\S]*?)/\\* /${tag} \\*/`));
  return m ? m[1] : null;
};

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log('  ok  ', name); } else { fail++; console.log('  FALLA', name, extra ?? ''); } };

function runRef(code, search, stored) {
  const store = new Map(stored ? [['hb_ref', stored]] : []);
  const ctx = {
    location: { search }, URLSearchParams,
    sessionStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
  };
  vm.createContext(ctx);
  vm.runInContext(code + '\n;globalThis.__ref = HB_REF;', ctx);
  return { ref: ctx.__ref, stored: store.get('hb_ref') ?? null };
}
function runRefNoStorage(code, search) {
  const ctx = { location: { search }, URLSearchParams, get sessionStorage() { throw new Error('bloqueado'); } };
  vm.createContext(ctx);
  vm.runInContext(code + '\n;globalThis.__ref = HB_REF;', ctx);
  return ctx.__ref;
}

// Supabase simulado: `reject(row)` decide si un insert falla (ej. columna inexistente).
function fakeClient(reject) {
  const calls = [];
  return { calls, from: t => ({ insert: async row => { calls.push({ t, row }); return reject(row) ? { error: { message: 'falla simulada' } } : { error: null }; } }) };
}
async function runInsert(code, row, utm, ref, reject) {
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(code + '\n;globalThis.__fn = hbInsertPending;', ctx);
  const client = fakeClient(reject);
  const res = await ctx.__fn(client, row, utm, ref);
  return { res, calls: client.calls };
}

const pages = Object.fromEntries([...LANDINGS, 'prueba.html'].map(f => [f, readFileSync(path.join(root, f), 'utf8')]));
const refBlocks = Object.fromEntries(Object.entries(pages).map(([f, s]) => [f, block(s, 'HB-REF')]));
const insBlocks = Object.fromEntries(LANDINGS.map(f => [f, block(pages[f], 'HB-REF-INSERT')]));

console.log('Validación del mail del formulario (bloque HB-MAIL)');
{
  const mails = LANDINGS.map(f => block(pages[f], 'HB-MAIL'));
  ok('El bloque HB-MAIL está y es igual en las 3 landings', mails.every(Boolean) && new Set(mails.map(s => s.replace(/\r/g, ''))).size === 1);
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(mails[0] + '\n;globalThis.v = m => { const c = hbCleanEmail(m); return hbValidEmail(c) ? c : null; };', ctx);
  for (const [m, want] of [['ana@example.test', 'ana@example.test'], ['Ana.Perez+hbrox@Example.com.ar', 'Ana.Perez+hbrox@Example.com.ar'], ["o'neil_1-2@mail-x.co", "o'neil_1-2@mail-x.co"],
    [' ana@example.test ', 'ana@example.test'], ['ana@\u200Bexample.test', 'ana@example.test'], ['\uFEFFana@example.test', 'ana@example.test'], ['ana @example.test', 'ana@example.test']]) ok('acepta ' + JSON.stringify(m), ctx.v(m) === want, ctx.v(m));
  for (const m of ['', 'ana', 'ana@example', 'ana@example.test.', 'ana@example,com.ar', 'ana@example..test', 'ana..p@example.test', '.ana@example.test', 'ana.@example.test', 'aná@example.test', 'ana@exámple.test', 'ana@@example.test', 'ana@example.test,', '<ana@example.test>', 'ana@-example.test', 'ana@example.t']) ok('rechaza ' + JSON.stringify(m), ctx.v(m) === null, ctx.v(m));
  for (const f of LANDINGS) ok(f + ': submitPay usa la validación nueva', /var email = hbCleanEmail\(/.test(pages[f]) && /if \(!hbValidEmail\(email\)\)/.test(pages[f]));
}

console.log('Bloques en las páginas');
for (const f of Object.keys(pages)) ok(`${f}: tiene el bloque HB-REF`, !!refBlocks[f]);
for (const f of LANDINGS) ok(`${f}: tiene el bloque HB-REF-INSERT`, !!insBlocks[f]);
ok('El bloque HB-REF es igual en las 4 páginas', new Set(Object.values(refBlocks).map(s => s?.replace(/\r/g, ''))).size === 1);
ok('El bloque HB-REF-INSERT es igual en las 3 landings', new Set(Object.values(insBlocks).map(s => s?.replace(/\r/g, ''))).size === 1);
for (const f of LANDINGS) {
  const s = pages[f];
  ok(`${f}: submitPay guarda el pending con hbInsertPending(sb, row, HB_UTM, HB_REF)`, /var res = await hbInsertPending\(sb, row, HB_UTM, HB_REF\);/.test(s));
  ok(`${f}: no queda otro insert directo a pending_subscriptions`, (s.match(/from\('pending_subscriptions'\)\.insert/g) || []).length === 1);
}
ok('prueba.html: manda ref a start-trial solo si hay', /Object\.assign\(\{ program: programId \}, formData, HB_UTM, HB_REF \? \{ ref: HB_REF \} : \{\}\)/.test(pages['prueba.html']));
ok('prueba.html: sigue sin insertar el pending desde el navegador', !/pending_subscriptions/.test(pages['prueba.html']));

const R = refBlocks['fuerza-corredores.html'];
const I = insBlocks['fuerza-corredores.html'];
console.log('\nLeer el ref del link');
const cases = [
  ['?ref=V123', null, 'V123', 'V123'],
  ['?utm_source=whatsapp&ref=V12345678', null, 'V12345678', 'V12345678'],
  ['?ref=v123', null, 'V123', 'V123'],
  ['?ref=%20V123%20', null, 'V123', 'V123'],
  ['?ref=V12', null, null, null],
  ['?ref=V123456789', null, null, null],
  ['?ref=X123', null, null, null],
  ['?ref=V12a', null, null, null],
  ["?ref=V123'--", null, null, null],
  ['?ref=V123%3Cscript%3E', null, null, null],
  ['', null, null, null],
  ['', 'V555', 'V555', 'V555'],
  ['?ref=V999', 'V555', 'V999', 'V999'],
  ['?ref=malo', 'V555', 'V555', 'V555'],
  ['', 'manipulado', null, 'manipulado'],
];
for (const [search, stored, want, wantStored] of cases) {
  const r = runRef(R, search, stored);
  ok(`link ${JSON.stringify(search)} guardado ${JSON.stringify(stored)} → ${want}`, r.ref === want && r.stored === wantStored, JSON.stringify(r));
}
ok('Sin sessionStorage (bloqueado): no rompe y no usa ref', runRefNoStorage(R, '?ref=V123') === null);

console.log('\nGuardar el pending');
const row = { full_name: 'Ana Prueba', email: 'ana@example.test', phone: null, program: 'corredores' };
const utm = { utm_source: 'whatsapp' };
{
  const { res, calls } = await runInsert(I, row, {}, null, () => false);
  ok('Sin ref ni UTMs: un solo insert, igual que antes', calls.length === 1 && JSON.stringify(calls[0].row) === JSON.stringify(row) && !res.error);
}
{
  const { calls } = await runInsert(I, row, utm, null, () => false);
  ok('Con UTMs sin ref: un insert con UTMs, sin sales_ref', calls.length === 1 && calls[0].row.utm_source === 'whatsapp' && !('sales_ref' in calls[0].row));
}
{
  const { calls } = await runInsert(I, row, utm, 'V123', () => false);
  ok('Con ref y UTMs: un insert con los dos', calls.length === 1 && calls[0].row.sales_ref === 'V123' && calls[0].row.utm_source === 'whatsapp' && calls[0].t === 'pending_subscriptions');
}
{
  const { res, calls } = await runInsert(I, row, utm, 'V123', r => 'sales_ref' in r);
  ok('Columna sales_ref sin crear: reintenta con UTMs y sigue', calls.length === 2 && calls[1].row.utm_source === 'whatsapp' && !('sales_ref' in calls[1].row) && !res.error);
}
{
  const { res, calls } = await runInsert(I, row, {}, 'V123', r => 'sales_ref' in r);
  ok('Columna sales_ref sin crear y sin UTMs: reintenta solo con los datos', calls.length === 2 && JSON.stringify(calls[1].row) === JSON.stringify(row) && !res.error);
}
{
  const { res, calls } = await runInsert(I, row, utm, 'V123', r => 'sales_ref' in r || 'utm_source' in r);
  ok('Sin columnas de UTMs ni de ref: termina con los datos solos', calls.length === 3 && JSON.stringify(calls[2].row) === JSON.stringify(row) && !res.error);
}
{
  const { res, calls } = await runInsert(I, row, utm, null, r => 'utm_source' in r);
  ok('Sin ref y sin columnas de UTMs: igual que antes (2 intentos)', calls.length === 2 && JSON.stringify(calls[1].row) === JSON.stringify(row) && !res.error);
}
{
  const { res, calls } = await runInsert(I, row, utm, 'V123', () => true);
  ok('Todo falla: devuelve el error (la página lo muestra) tras 3 intentos', calls.length === 3 && !!res.error);
}
{
  const r0 = { ...row };
  await runInsert(I, row, utm, 'V123', () => false);
  ok('No modifica el objeto row original', JSON.stringify(r0) === JSON.stringify(row));
}

console.log(`\n${pass} de ${pass + fail} OK`);
process.exit(fail ? 1 : 0);

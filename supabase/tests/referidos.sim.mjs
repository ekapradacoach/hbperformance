// ============================================================================
// Referidos de HBrox de punta a punta, SIN pago real: los códigos reales de process-payment y confirm-payment corren
// contra PGlite (Postgres en memoria) con el SQL real 20261228_referidos.sql. MP está simulado. Datos ficticios.
//   node supabase/tests/referidos.sim.mjs <carpeta con node_modules/@electric-sql/pglite>
// ============================================================================
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
if (!process.argv[2]) { console.error('Falta la carpeta de PGlite'); process.exit(2); }
const { PGlite } = await import(pathToFileURL(createRequire(path.join(path.resolve(process.argv[2]), 'x.js')).resolve('@electric-sql/pglite')).href);
const mig = f => readFileSync(path.join(here, '..', 'migrations', f), 'utf8');
const MIG = mig('20261228_referidos.sql'), RB = mig('20261228_referidos_ROLLBACK.sql');
const out = console.log; let pass = 0, bad = 0;
const check = (n, c, x = '') => { c ? pass++ : bad++; out(c ? '  ok  ' : '  FALLA', n, c ? '' : JSON.stringify(x)); };

const db = new PGlite({ parsers: { 1082: v => v, 1700: v => Number(v) } });
const q = async (s, p) => (await db.query(s, p)).rows;
const as = async (role, uid, s, p) => {
  await db.exec(`set role ${role}; select set_config('test.uid','${uid || ''}',false);`);
  try { return { rows: await q(s, p) }; } catch (e) { return { error: e.message }; } finally { await db.exec('reset role'); }
};
const U = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
await db.exec(`
create role anon; create role authenticated; create role service_role bypassrls; create schema auth;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
create table profiles (id uuid primary key, email text, full_name text, phone text, role text, program text, subscription_status text, mp_subscription_id text,
  subscription_start date, subscription_end date, access_from date, custom_price numeric, payment_failed_at timestamptz, payment_grace_until timestamptz, payment_failed_attempt text,
  trial_status text, trial_ends_at timestamptz);
create function get_my_role() returns text language sql stable security definer set search_path=public as $$ select role from profiles where id=auth.uid() $$;
create table payments (id uuid primary key default gen_random_uuid(), athlete_id uuid references profiles(id) on delete set null, program text, amount numeric, net_amount numeric,
  paid_at date, type text, method text, manual_channel text, created_by uuid, mp_payment_id text unique, prev_subscription_end date);
create table pending_subscriptions (id uuid primary key default gen_random_uuid(), full_name text not null, email text not null, phone text, program text not null,
  utm_source text, is_trial boolean not null default false, trial_claimed_by text, trial_claimed_at timestamptz, created_at timestamptz default now());
alter table pending_subscriptions enable row level security;
create policy ins on pending_subscriptions for insert with check (true);
create policy adm on pending_subscriptions for select using (get_my_role()='admin');
create table site_config (key text primary key, value text);
create table trial_attempts (id uuid primary key default gen_random_uuid(), ip_hash text, created_at timestamptz default now());
create table trial_reviews (id uuid primary key default gen_random_uuid(), created_at timestamptz default now());
create table mp_webhook_log (id bigserial, event_type text, action text, resource_id text, preapproval_id text, payment_id text, charge_status text, invoice_status text, subscription_status text, http_status int, result text, reason text);
insert into site_config values ('mp_plan_crossfit','plan-c'),('mp_plan_hybrid','plan-h');
insert into profiles (id,email,role) values ('${U(9)}','admin@example.test','admin');`);
await db.exec(mig('20261126_ventas_ref.sql'));

// ---- Supabase-js mínimo sobre PGlite (clave de servicio) ----
const norm = r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v instanceof Date ? v.toISOString() : v]));
function from(t) {
  const s = { op: 'select', cols: '*', w: [], p: [], tail: '' };
  const P = v => { s.p.push(v); return '$' + s.p.length; };
  const run = async () => {
    try {
      const where = () => (s.w.length ? ' where ' + s.w.join(' and ') : '');
      let sql;
      if (s.op === 'select') sql = `select ${s.head ? 'count(*)::int n' : s.cols} from ${t}${where()}${s.head ? '' : s.tail}`;
      else if (s.op === 'delete') sql = `delete from ${t}${where()} returning *`;
      else if (s.op === 'update') { const set = Object.entries(s.v).map(([k, v]) => `${k}=${P(v)}`).join(','); sql = `update ${t} set ${set}${where()} returning *`; }
      else { const k = Object.keys(s.v); sql = `insert into ${t} (${k}) values (${k.map(x => P(s.v[x]))})${s.op === 'upsert' ? ` on conflict (${s.conf}) do nothing` : ''} returning *`; }
      const rows = (await q(sql, s.p)).map(norm);
      if (s.head) return { data: null, count: rows[0].n, error: null };
      return { data: s.one ? rows[0] ?? null : rows, error: null };
    } catch (e) { return { data: null, error: { message: e.message } }; }
  };
  const b = {
    select(c, o) { if (s.op === 'select') s.cols = c || '*'; if (o?.head) s.head = true; return b; },
    insert(v) { s.op = 'insert'; s.v = v; return b; }, upsert(v, o) { s.op = 'upsert'; s.v = v; s.conf = o.onConflict; return b; },
    update(v) { s.op = 'update'; s.v = v; return b; }, delete() { s.op = 'delete'; return b; },
    eq(k, v) { s.w.push(`${k}=${P(v)}`); return b; }, is(k) { s.w.push(`${k} is null`); return b; }, in(k, v) { s.w.push(`${k}::text=any(${P(v)}::text[])`); return b; },
    gte(k, v) { s.w.push(`${k}>=${P(v)}`); return b; }, ilike(k, v) { s.w.push(`${k} ilike ${P(v)}`); return b; },
    order(k, o) { s.tail = ` order by ${k} ${o?.ascending === false ? 'desc' : 'asc'}` + s.tail; return b; }, limit(n) { s.tail += ` limit ${n}`; return b; },
    maybeSingle() { s.one = true; return b; }, then(a, c) { return run().then(a, c); },
  };
  return b;
}
const ids = {}; let nextId = 100;
globalThis.__createClient = () => ({ from, auth: { admin: { inviteUserByEmail: async e => ({ data: { user: { id: ids[e] ??= U(nextId++) } }, error: null }), deleteUser: async () => ({ error: null }), listUsers: async () => ({ data: { users: [] }, error: null }) } } });
const handlers = {}; let loading, mp = { subs: {}, inv: {}, pay: {} };
globalThis.Deno = { serve: h => { handlers[loading] = h; }, env: { get: k => ({ SUPABASE_URL: 'http://sb', SERVICE_ROLE_KEY: 'srv', MP_ACCESS_TOKEN: 'tok', RESEND_API_KEY: 'r' })[k] } };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status });
globalThis.fetch = async (u, o = {}) => {
  u = String(u); let m;
  if (u === 'http://sb/functions/v1/process-payment') return handlers['process-payment'](new Request(u, { method: 'POST', body: o.body }));
  if (u.includes('resend')) return json({});
  if ((m = u.match(/authorized_payments\/search\?preapproval_id=(.+)$/))) return json({ results: Object.entries(mp.inv).filter(([, i]) => i.preapproval_id === m[1]).map(([id, i]) => ({ id, ...i })) });
  if ((m = u.match(/authorized_payments\/(.+)$/))) return mp.inv[m[1]] ? json({ id: m[1], ...mp.inv[m[1]] }) : json({}, 404);
  if ((m = u.match(/\/v1\/payments\/(.+)$/))) return mp.pay[m[1]] ? json(mp.pay[m[1]]) : json({}, 404);
  if ((m = u.match(/\/preapproval\/(.+)$/))) return o.method === 'PUT' ? json({}) : mp.subs[m[1]] ? json({ id: m[1], ...mp.subs[m[1]] }) : json({}, 404);
  throw new Error('fetch inesperado ' + u);
};
const charge = (sub, n, net = 21000) => { const p = `p-${sub}-${n}`; mp.inv[`i-${sub}-${n}`] = { preapproval_id: sub, status: 'processed', payment: { id: p, status: 'approved' } }; mp.pay[p] = { id: p, status: 'approved', payer: { email: 'otracuenta@mp.test' }, transaction_amount: 22500, date_approved: new Date().toISOString(), transaction_details: { net_received_amount: net } }; };
const buy = sub => { mp.subs[sub] = { status: 'authorized', preapproval_plan_id: 'plan-c', date_created: new Date().toISOString(), payer_email: 'otracuenta@mp.test' }; charge(sub, 1); };
const call = async (fn, body) => { const r = await handlers[fn](new Request('http://sb/' + fn, { method: 'POST', body: JSON.stringify(body) })); return { http: r.status, ...(await r.json()) }; };
const hook = (sub, n = 1) => call('process-payment', { type: 'subscription_authorized_payment', data: { id: `i-${sub}-${n}` } });
const back = (sub, id) => call('confirm-payment', { preapproval_id: sub, pending_id: id });

// ---- La página real: funciones del formulario de hbrox.html ----
const page = readFileSync(path.join(here, '..', '..', 'hbrox.html'), 'utf8').replace(/\r/g, '');
const blk = n => { const m = page.match(new RegExp(`/\\* ${n} \\*/([\\s\\S]*?)/\\* /${n} \\*/`)); return m ? m[1] : ''; };
const ctx = { URLSearchParams, location: { search: '' } }; vm.createContext(ctx);
vm.runInContext(blk('HB-REF-INSERT') + blk('HB-REFERIDO') + ';globalThis.api={savePending:hbSavePending,linkSlug:hbLinkSlug,stored:hbStoredAmb,store:hbStoreAmb};', ctx);
const anon = { from: t => ({ insert: async r => { const k = Object.keys(r); const x = await as('anon', '', `insert into ${t} (${k}) values (${k.map((_, i) => '$' + (i + 1))})`, k.map(c => r[c])); return { error: x.error ? { message: x.error } : null }; } }) };
let formN = 500;
const form = async (name, by, extra = {}, utm = {}, ref = null) => { const row = { full_name: name, email: name + '@example.test', phone: null, program: 'crossfit', id: U(formN++), ...extra }; const id = row.id; const res = await ctx.api.savePending(anon, row, utm, ref, by); return { id, error: res.error, row }; };
const refOf = async name => (await q(`select r.referred_by, a.slug amb, r.mp_subscription_id sub from referrals r join profiles p on p.id=r.athlete_id left join ambassadors a on a.id=r.ambassador_id where p.email=$1`, [name + '@example.test']))[0];

const tmp = mkdtempSync(path.join(tmpdir(), 'rf-'));
try {
  const names = ['process-payment', 'confirm-payment'];
  for (const n of names) writeFileSync(path.join(tmp, n + '.ts'), readFileSync(path.join(here, '..', 'functions', n, 'index.ts'), 'utf8').replace(/^import \{ createClient \} from .*$/m, 'const createClient = globalThis.__createClient'));
  execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['-y', 'esbuild@0.24.0', ...names.map(n => path.join(tmp, n + '.ts')), '--format=esm', '--log-level=warning', '--out-extension:.js=.mjs', '--outdir=' + tmp], { stdio: 'inherit', shell: process.platform === 'win32' });
  for (const n of names) { loading = n; await import(pathToFileURL(path.join(tmp, n + '.mjs')).href); }
  console.log = console.warn = console.error = () => {};

  out('Página publicada antes de correr el SQL');
  const early = await form('antes', 'sofi', {}, { utm_source: 'x' }, 'V123');
  check('el formulario se guarda igual, con UTM, código del bot e id', !early.error && early.row.id === early.id && (await q(`select utm_source u, sales_ref s from pending_subscriptions where id=$1`, [early.id]))[0]?.s === 'V123', early);
  buy('s0'); await back('s0', early.id);
  check('y el alta se hace como siempre', (await q(`select 1 from profiles where email='antes@example.test' and subscription_status='active'`)).length === 1);

  out('SQL');
  for (const v of [1, 2]) { await db.exec(MIG); check(`corre (vez ${v})`, true); }
  await as('authenticated', U(9), `insert into ambassadors (display_name,slug,instagram) values ('Sofi Prueba','sofi','@sofi'),('Leo Prueba','leo',null)`);
  await as('authenticated', U(9), `insert into ambassadors (display_name,slug,active) values ('Baja Prueba','baja',false)`);
  check('el admin carga embajadores', (await q('select 1 from ambassadors')).length === 3);
  for (const s of ['Sofi', 'v123', 'erika', 'otro', 'a', 'so fi', 'sofi']) check(`slug rechazado: ${s}`, !!(await as('authenticated', U(9), `insert into ambassadors (display_name,slug) values ('X',$1)`, [s])).error);
  const pub = await as('anon', '', 'select * from embajadores_activos()');
  check('la página ve solo slug y nombre de los activos', JSON.stringify(pub.rows) === JSON.stringify([{ slug: 'leo', nombre: 'Leo Prueba' }, { slug: 'sofi', nombre: 'Sofi Prueba' }]), pub);
  for (const t of ['ambassadors', 'referrals']) check(`un visitante no lee ${t}`, !!(await as('anon', '', `select * from ${t}`)).error);
  check('un alumno no ve ni carga embajadores', (await as('authenticated', ids['antes@example.test'], 'select * from ambassadors')).rows?.length === 0 && !!(await as('authenticated', ids['antes@example.test'], `insert into ambassadors (display_name,slug) values ('X','xx')`)).error);
  check('nadie escribe referrals desde el navegador', !!(await as('authenticated', U(9), `insert into referrals (program,referred_by) values ('crossfit','sofi')`)).error);

  out('Compra completa con process-payment y confirm-payment reales');
  const ana = await form('ana', 'sofi', {}, { utm_source: 'ig' });
  check('el formulario guarda referred_by', (await q('select referred_by r from pending_subscriptions where id=$1', [ana.id]))[0].r === 'sofi');
  buy('s1'); const r1 = await back('s1', ana.id);
  check('pagó con otra cuenta de MP, volvió a la página: alta hecha', r1.ok === true, r1);
  check('queda referida por Sofi, con su suscripción', JSON.stringify(await refOf('ana')) === JSON.stringify({ referred_by: 'sofi', amb: 'sofi', sub: 's1' }), await refOf('ana'));
  charge('s1', 2, 20000); await hook('s1', 2); await hook('s1', 2);
  const pays = (await q(`select count(*)::int n, sum(p.net_amount)::int neto from payments p join referrals r on r.athlete_id=p.athlete_id where r.referred_by='sofi'`))[0];
  check('la renovación se une al referido: 2 meses, neto 41.000, sin duplicar', pays.n === 2 && pays.neto === 41000, pays);
  await form('beto', 'instagram'); buy('s2'); await hook('s2');
  check('sin volver a la página (solo el aviso de MP): opción fija guardada', (await refOf('beto'))?.referred_by === 'instagram' && (await refOf('beto')).amb === null, await refOf('beto'));
  const c1 = await form('caro', 'leo'); await form('caro', 'sofi'); buy('s3'); await back('s3', c1.id);
  check('dos formularios: vale el que quedó unido a la compra', (await refOf('caro'))?.referred_by === 'leo', await refOf('caro'));
  await form('dani', 'leo'); await db.exec(`update pending_subscriptions set created_at=created_at-interval '2 minutes' where email='dani@example.test'`); await form('dani', 'sofi'); buy('s4'); await hook('s4');
  check('dos formularios sin volver: vale el último', (await refOf('dani'))?.referred_by === 'sofi', await refOf('dani'));
  const a2 = await form('ana', 'leo'); buy('s5'); await back('s5', a2.id);
  check('se vuelve a suscribir y elige a otro: sigue siendo de Sofi', (await refOf('ana')).referred_by === 'sofi');
  await form('eva', 'inventado'); buy('s6'); await hook('s6');
  check('slug inventado: alta normal, sin embajador', (await refOf('eva'))?.amb === null && (await q(`select 1 from profiles where email='eva@example.test'`)).length === 1);
  const f = await form('fede', 'sofi', {}, {}, 'V777'); buy('s7'); await back('s7', f.id);
  check('código del bot y embajador conviven', (await refOf('fede'))?.referred_by === 'sofi' && (await q(`select ref from sales_refs where athlete_id=$1`, [ids['fede@example.test']]))[0]?.ref === 'V777');

  out('Que nunca moleste');
  await form('antes', 'leo', { program: 'hybrid' }); await db.exec(`delete from pending_subscriptions where email='antes@example.test'`);
  check('formulario abandonado borrado a mano: no inventa un referido', !(await refOf('antes')));
  await db.exec('alter table referrals rename to referrals_x');
  const g = await form('gabi', 'sofi'); buy('s8'); const r8 = await back('s8', g.id);
  check('si falla el referido, el alta y el pago salen igual', r8.ok === true && (await q(`select 1 from payments where mp_payment_id='p-s8-1'`)).length === 1 && (await q(`select 1 from pending_subscriptions where email='gabi@example.test'`)).length === 0, r8);
  await db.exec('alter table referrals_x rename to referrals');
  const badSlug = await form('hugo', 'NO VALE'); check('valor con formato inválido: el formulario se guarda igual', !badSlug.error && (await q(`select referred_by r from pending_subscriptions where email='hugo@example.test'`))[0]?.r === null, badSlug);
  await db.exec(`delete from profiles where email='ana@example.test'`);
  check('eliminar un alumno conserva la fila del referido', (await q(`select 1 from referrals where mp_subscription_id='s1' and athlete_id is null`)).length === 1);
  check('no se puede borrar un embajador con referidos (se desactiva)', !!(await as('authenticated', U(9), `delete from ambassadors where slug='sofi'`)).error);
  check('ningún aviso terminó en error', (await q(`select 1 from mp_webhook_log where result='error'`)).length === 0);

  out('Link ?ref= de la página');
  const mem = (init) => { const m = new Map(init ? [['hb_amb', init]] : []); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; };
  for (const [s, want] of [['?ref=sofi', 'sofi'], ['?ref=SOFI', 'sofi'], ['?utm_source=ig&ref=ana-paz', 'ana-paz'], ['?ref=erika', 'erika'], ['?ref=V123', null], ['?ref=v12345678', null], ['?ref=<b>', null], ['?ref=a', null], ['', null]]) check(`${s || '(sin ref)'} → ${want}`, ctx.api.linkSlug(s) === want, ctx.api.linkSlug(s));
  const st = mem(), D = 864e5; ctx.api.store(st, 'sofi', 0);
  check('se recuerda 30 días', ctx.api.stored(st, 29 * D) === 'sofi');
  check('a los 30 días se borra', ctx.api.stored(st, 30 * D) === null && st.getItem('hb_amb') === null);
  check('dato guardado roto: no rompe', ctx.api.stored(mem('{x'), 0) === null);

  out('Rollback');
  for (const v of [1, 2]) { await db.exec(RB); check(`corre (vez ${v})`, true); }
  const z = await form('zoe', 'sofi'); buy('s9'); check('después del rollback se sigue vendiendo', !z.error && (await back('s9', z.id)).ok === true);
} finally { rmSync(tmp, { recursive: true, force: true }); }
out(`\n${pass} de ${pass + bad} OK`); process.exit(bad ? 1 : 0);

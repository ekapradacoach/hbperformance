// ============================================================================
// Simulación del SQL 20261126_ventas_ref.sql en PGlite (Postgres en memoria). No usa la base real.
// Datos ficticios (@example.test, códigos V9xx).
//
// Correr desde la raíz del repo (PGlite instalado en cualquier carpeta):
//   node supabase/tests/ventas-ref.sql.sim.mjs <carpeta con node_modules/@electric-sql/pglite>
//   (ej.: mkdir /tmp/pg && cd /tmp/pg && npm i @electric-sql/pglite)
//
// Arma un esquema mínimo parecido al de Supabase (roles anon / authenticated, auth.uid(), get_my_role(), profiles,
// payments y pending_subscriptions con sus policies) y prueba el SQL nuevo. Sale con código 1 si algún caso falla.
// ============================================================================
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const pgDir = process.argv[2];
if (!pgDir) { console.error('Falta la carpeta donde está instalado @electric-sql/pglite'); process.exit(2); }
const req = createRequire(path.join(path.resolve(pgDir), 'x.js'));
const { PGlite } = await import(pathToFileURL(req.resolve('@electric-sql/pglite')).href);

const MIG = readFileSync(path.join(here, '..', 'migrations', '20261126_ventas_ref.sql'), 'utf8');
const ROLLBACK = readFileSync(path.join(here, '..', 'migrations', '20261126_ventas_ref_ROLLBACK.sql'), 'utf8');

const BASE = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create schema auth; grant usage on schema auth to anon, authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant execute on function auth.uid() to public;
create table public.profiles (id uuid primary key, email text, full_name text, role text, program text);
create function public.get_my_role() returns text language sql stable security definer set search_path = public as
  $$ select role from public.profiles where id = auth.uid() $$;
create table public.payments (id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.profiles(id) on delete cascade, program text, amount numeric,
  paid_at date not null, type text, method text, mp_payment_id text unique);
create table public.pending_subscriptions (id uuid primary key default gen_random_uuid(), full_name text, email text,
  phone text, program text, utm_source text, is_trial boolean not null default false, created_at timestamptz default now());
alter table public.pending_subscriptions enable row level security;
create policy "Público crea pending" on public.pending_subscriptions for insert with check (true);
create policy "Pending de prueba solo desde el servidor" on public.pending_subscriptions as restrictive
  for insert to anon, authenticated with check (is_trial = false);
create policy "Admin ve pending" on public.pending_subscriptions for select using (public.get_my_role() = 'admin');
alter table public.payments enable row level security;
create policy payments_admin_all on public.payments for all using (get_my_role() = 'admin') with check (get_my_role() = 'admin');
`;

const A1 = '00000000-0000-4000-8000-000000000001', A2 = '00000000-0000-4000-8000-000000000002';
const A3 = '00000000-0000-4000-8000-000000000003', ADM = '00000000-0000-4000-8000-0000000000ad';
const KEY = 'k'.repeat(40);
const today = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const addDays = (ds, n) => new Date(Date.parse(ds + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

let pass = 0, fail = 0;
async function check(name, fn) {
  try { const r = await fn(); if (r === true) { pass++; console.log('  ok  ', name); } else { fail++; console.log('  FALLA', name, r); } }
  catch (e) { fail++; console.log('  FALLA', name, '→', e.message); }
}
async function throws(db, sql, params, re) {
  try { await db.query(sql, params); return 'no dio error'; } catch (e) { return re.test(e.message) ? true : 'otro error: ' + e.message; }
}
async function as(db, role, uid, fn) {
  await db.exec(`set role ${role}; select set_config('test.uid', '${uid || ''}', false);`);
  try { return await fn(); } finally { await db.exec(`reset role; select set_config('test.uid', '', false);`); }
}
const rows = async (db, sql, p) => (await db.query(sql, p)).rows;
const ventas = (db, d, h, k = KEY) => rows(db, 'select * from public.ventas_por_ref($1, $2, $3)', [k, d, h]);

const db = new PGlite();
await db.exec(BASE);
await db.exec(`insert into public.profiles values
  ('${ADM}', 'admin@example.test', 'Admin', 'admin', null)`);
// Un pending de antes de correr el SQL (sin columna): tiene que seguir igual.
await db.exec(`insert into public.pending_subscriptions (full_name, email, program) values ('Viejo', 'viejo@example.test', 'hybrid')`);

console.log('SQL de ventas con código (PGlite)');
await check('El SQL corre', async () => { await db.exec(MIG); return true; });
await check('Correrlo dos veces no falla ni duplica', async () => { await db.exec(MIG); return true; });
await check('El pending viejo sigue con sales_ref vacío', async () =>
  (await rows(db, `select sales_ref from public.pending_subscriptions where email = 'viejo@example.test'`))[0].sales_ref === null);
await db.exec(`insert into public.sales_ref_keys (key_hash) values (encode(sha256(convert_to('${KEY}', 'UTF8')), 'hex'))`);

// --- La landing (anon) ---
await check('Anon crea pending con ref válido', async () => as(db, 'anon', null, async () => {
  await db.query(`insert into public.pending_subscriptions (full_name, email, program, sales_ref) values ('Ana', 'ana@example.test', 'corredores', 'V123')`);
  return true; }));
await check('Anon crea pending sin ref (como hoy)', async () => as(db, 'anon', null, async () => {
  await db.query(`insert into public.pending_subscriptions (full_name, email, program) values ('Beto', 'beto@example.test', 'hybrid')`);
  return true; }));
for (const bad of ['V12', 'v123', 'X123', 'V123456789', 'V12a', ' V123', "V123'--"]) {
  await check(`Ref con formato inválido rechazado: ${JSON.stringify(bad)}`, () => as(db, 'anon', null, () =>
    throws(db, `insert into public.pending_subscriptions (full_name, email, program, sales_ref) values ('X', 'x@example.test', 'hybrid', $1)`, [bad], /pending_sales_ref_formato/)));
}
await check('Anon no lee sales_refs', () => as(db, 'anon', null, () => throws(db, 'select * from public.sales_refs', [], /permission denied/)));
await check('Anon no escribe sales_refs', () => as(db, 'anon', null, () =>
  throws(db, `insert into public.sales_refs (athlete_id, ref, kind) values ('${ADM}', 'V999', 'alta')`, [], /permission denied/)));
await check('Anon no lee sales_ref_keys', () => as(db, 'anon', null, () => throws(db, 'select * from public.sales_ref_keys', [], /permission denied/)));
await check('Anon no puede llamar al trigger a mano', () => as(db, 'anon', null, () => throws(db, 'select public.guardar_ref_venta()', [], /permission denied|trigger/)));

// --- Alta paga (process-payment): primero el perfil, después borra el pending ---
await check('Alta paga con código: queda una fila alta', async () => {
  await db.exec(`insert into public.profiles values ('${A1}', 'Ana@Example.test', 'Ana', 'athlete', 'corredores')`);
  await db.exec(`delete from public.pending_subscriptions where lower(email) = 'ana@example.test'`);
  const r = await rows(db, `select ref, program, kind, linked_day::text d from public.sales_refs where athlete_id = '${A1}'`);
  return (r.length === 1 && r[0].ref === 'V123' && r[0].program === 'corredores' && r[0].kind === 'alta' && r[0].d === today) || r;
});
await check('Alta sin código: no anota nada', async () => {
  await db.exec(`insert into public.profiles values ('${A2}', 'beto@example.test', 'Beto', 'athlete', 'hybrid')`);
  await db.exec(`delete from public.pending_subscriptions where email = 'beto@example.test'`);
  return (await rows(db, `select 1 from public.sales_refs where athlete_id = '${A2}'`)).length === 0;
});
await check('Dos pendings del mismo mail con el mismo código borrados juntos: una sola fila', async () => {
  await db.exec(`insert into public.profiles values ('${A3}', 'caro@example.test', 'Caro', 'athlete', 'hybrid');
    insert into public.pending_subscriptions (full_name, email, program, sales_ref) values
      ('Caro', 'caro@example.test', 'hybrid', 'V456'), ('Caro', 'caro@example.test', 'hybrid', 'V456'), ('Caro', 'caro@example.test', 'hybrid', null);
    delete from public.pending_subscriptions where email = 'caro@example.test';`);
  return (await rows(db, `select 1 from public.sales_refs where athlete_id = '${A3}'`)).length === 1;
});
await check('Pending borrado sin perfil (no hubo alta): no anota y el borrado pasa', async () => {
  await db.exec(`insert into public.pending_subscriptions (full_name, email, program, sales_ref) values ('Nadie', 'nadie@example.test', 'hybrid', 'V777');
    delete from public.pending_subscriptions where email = 'nadie@example.test';`);
  const left = await rows(db, `select 1 from public.pending_subscriptions where email = 'nadie@example.test'`);
  return left.length === 0 && (await rows(db, `select 1 from public.sales_refs where ref = 'V777'`)).length === 0;
});
await check('Mail en dos perfiles: no adivina y el borrado pasa', async () => {
  await db.exec(`insert into public.profiles values (gen_random_uuid(), 'doble@example.test', 'D1', 'athlete', 'hybrid'), (gen_random_uuid(), 'DOBLE@example.test', 'D2', 'athlete', 'hybrid');
    insert into public.pending_subscriptions (full_name, email, program, sales_ref) values ('D', 'doble@example.test', 'hybrid', 'V778');
    delete from public.pending_subscriptions where email = 'doble@example.test';`);
  return (await rows(db, `select 1 from public.sales_refs where ref = 'V778'`)).length === 0
    && (await rows(db, `select 1 from public.pending_subscriptions where email = 'doble@example.test'`)).length === 0;
});
await check('Perfil de admin con ese mail: no anota', async () => {
  await db.exec(`insert into public.pending_subscriptions (full_name, email, program, sales_ref) values ('A', 'admin@example.test', 'hybrid', 'V779');
    delete from public.pending_subscriptions where email = 'admin@example.test';`);
  return (await rows(db, `select 1 from public.sales_refs where ref = 'V779'`)).length === 0;
});
await check('Si anotar falla, el borrado del pending igual pasa', async () => {
  const E = '00000000-0000-4000-8000-0000000000e1';
  await db.exec(`insert into public.profiles values ('${E}', 'falla@example.test', 'F', 'athlete', 'hybrid');
    alter table public.sales_refs add constraint test_falla check (ref <> 'V880');
    insert into public.pending_subscriptions (full_name, email, program, sales_ref) values ('F', 'falla@example.test', 'hybrid', 'V880');
    delete from public.pending_subscriptions where email = 'falla@example.test';
    alter table public.sales_refs drop constraint test_falla;`);
  return (await rows(db, `select 1 from public.pending_subscriptions where email = 'falla@example.test'`)).length === 0
    && (await rows(db, `select 1 from public.sales_refs where athlete_id = '${E}'`)).length === 0;
});

// --- Prueba (confirm-trial / trial-admin, service_role) ---
const T1 = '00000000-0000-4000-8000-0000000000b1';
await check('Alta de prueba con código: queda una fila prueba', async () => {
  await db.exec(`insert into public.pending_subscriptions (full_name, email, program, is_trial, sales_ref) values ('Dani', 'dani@example.test', 'hybrid', true, 'V321');
    insert into public.profiles values ('${T1}', 'dani@example.test', 'Dani', 'athlete', 'hybrid');
    set role service_role; delete from public.pending_subscriptions where email = 'dani@example.test'; reset role;`);
  const r = await rows(db, `select kind, ref from public.sales_refs where athlete_id = '${T1}'`);
  return (r.length === 1 && r[0].kind === 'prueba' && r[0].ref === 'V321') || r;
});

// --- Cobros ---
await db.exec(`insert into public.payments (athlete_id, program, amount, paid_at, type, method, mp_payment_id) values
  ('${A1}', 'corredores', 40000, '${today}', 'alta_nueva', 'mp', 'sim-1'),
  ('${A1}', 'corredores', 40000, '${addDays(today, -40)}', 'renovacion_automatica', 'mp', 'sim-0'),
  ('${A1}', 'corredores', 40000, '${today}', 'renovacion_manual', 'manual', null),
  ('${A2}', 'hybrid', 45000, '${today}', 'alta_nueva', 'mp', 'sim-2'),
  ('${T1}', 'hybrid', 45000, '${addDays(today, 7)}', 'renovacion_automatica', 'mp', 'sim-3')`);

await check('Consulta: alta + cobro del día, sin manuales, sin cobros de antes del código, sin altas sin código', async () => {
  const r = await ventas(db, today, today);
  const got = r.map(x => `${x.ref}|${x.programa}|${x.tipo}`).sort().join(',');
  const want = ['V123|corredores|alta', 'V123|corredores|cobro', 'V321|hybrid|prueba', 'V456|hybrid|alta'].sort().join(',');
  return got === want || got;
});
await check('Consulta: solo las columnas ref, programa, fecha y tipo', async () => {
  const res = await db.query('select * from public.ventas_por_ref($1, $2, $3)', [KEY, today, today]);
  return res.fields.map(f => f.name).join(',') === 'ref,programa,fecha,tipo' || res.fields.map(f => f.name);
});
await check('Consulta: el cobro de la prueba a los 7 días cuenta con su código', async () => {
  const r = await ventas(db, addDays(today, 1), addDays(today, 10));
  return (r.length === 1 && r[0].ref === 'V321' && r[0].tipo === 'cobro') || r;
});
await check('Consulta: un cobro de antes del día del código no se atribuye', async () => {
  const r = await ventas(db, addDays(today, -45), addDays(today, -1));
  return r.length === 0 || r;
});
await check('Consulta: el anon puede llamarla con la clave', () => as(db, 'anon', null, async () => (await ventas(db, today, today)).length === 4));
await check('Clave incorrecta: error', () => as(db, 'anon', null, () => throws(db, 'select * from public.ventas_por_ref($1, $2, $3)', ['x'.repeat(40), today, today], /clave inválida/)));
await check('Clave corta o vacía: error', () => as(db, 'anon', null, () => throws(db, 'select * from public.ventas_por_ref($1, $2, $3)', ['', today, today], /clave inválida/)));
await check('Clave nula: error', () => throws(db, 'select * from public.ventas_por_ref(null, $1, $2)', [today, today], /clave inválida/));
await check('Rango de más de 93 días: error', () => throws(db, 'select * from public.ventas_por_ref($1, $2, $3)', [KEY, addDays(today, -93), today], /rango inválido/));
await check('Rango de 93 días justos: pasa', async () => Array.isArray(await ventas(db, addDays(today, -92), today)));
await check('Hasta antes que desde: error', () => throws(db, 'select * from public.ventas_por_ref($1, $2, $3)', [KEY, today, addDays(today, -1)], /rango inválido/));
await check('Fechas nulas: error', () => throws(db, 'select * from public.ventas_por_ref($1, null, null)', [KEY], /rango inválido/));
await check('Es VOLATILE (PostgREST no la deja llamar por GET)', async () =>
  (await rows(db, `select provolatile from pg_proc where proname = 'ventas_por_ref'`))[0].provolatile === 'v');

// --- Admin y alumnos ---
await check('El admin lee sales_refs', () => as(db, 'authenticated', ADM, async () => (await rows(db, 'select * from public.sales_refs')).length === 3));
await check('Un alumno no ve sales_refs', () => as(db, 'authenticated', A1, async () => (await rows(db, 'select * from public.sales_refs')).length === 0));
await check('Un alumno no escribe sales_refs', () => as(db, 'authenticated', A1, () =>
  throws(db, `insert into public.sales_refs (athlete_id, ref, kind) values ('${A1}', 'V999', 'alta')`, [], /permission denied/)));
await check('Nadie logueado lee las claves', () => as(db, 'authenticated', ADM, () => throws(db, 'select * from public.sales_ref_keys', [], /permission denied/)));

// --- Borrar un perfil sigue funcionando ---
await check('Borrar un perfil con código borra sus filas y no falla', async () => {
  await db.exec(`delete from public.profiles where id = '${A3}'`);
  return (await rows(db, `select 1 from public.sales_refs where athlete_id = '${A3}'`)).length === 0;
});

// --- Rollback ---
await check('Rollback corre dos veces', async () => { await db.exec(ROLLBACK); await db.exec(ROLLBACK); return true; });
await check('Después del rollback: pendings y pagos intactos, sin columna ni tablas', async () => {
  const col = await rows(db, `select 1 from information_schema.columns where table_name = 'pending_subscriptions' and column_name = 'sales_ref'`);
  const tabs = await rows(db, `select 1 from information_schema.tables where table_name in ('sales_refs', 'sales_ref_keys')`);
  const pays = await rows(db, 'select 1 from public.payments');
  const pend = await rows(db, `select 1 from public.pending_subscriptions where email = 'viejo@example.test'`);
  return (col.length === 0 && tabs.length === 0 && pays.length === 5 && pend.length === 1) || { col, tabs, pays: pays.length };
});
await check('Después del rollback, anon crea pendings como antes', () => as(db, 'anon', null, async () => {
  await db.query(`insert into public.pending_subscriptions (full_name, email, program) values ('Eli', 'eli@example.test', 'hybrid')`); return true; }));
await check('Volver a crear después del rollback', async () => { await db.exec(MIG); return true; });

console.log(`\n${pass} de ${pass + fail} OK`);
process.exit(fail ? 1 : 0);

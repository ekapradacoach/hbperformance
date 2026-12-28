// Simulación de 20261228_planificacion_borrador.sql en PGlite (Postgres en memoria), junto con 20261019_access_from.sql.
//   node supabase/tests/planificacion-borrador.sql.sim.mjs <carpeta con node_modules/@electric-sql/pglite>
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
if (!process.argv[2]) { console.error('Falta la carpeta de PGlite'); process.exit(2); }
const { PGlite } = await import(pathToFileURL(createRequire(path.join(path.resolve(process.argv[2]), 'x.js')).resolve('@electric-sql/pglite')).href);
const mig = f => readFileSync(path.join(here, '..', 'migrations', f), 'utf8');
const MIG = mig('20261228_planificacion_borrador.sql'), RB = mig('20261228_planificacion_borrador_ROLLBACK.sql');
const db = new PGlite(); let ok = 0, bad = 0;
const check = (n, c, x = '') => { c ? ok++ : bad++; console.log(c ? 'ok    ' : 'FALLA ', n, c ? '' : x); };
const U = n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const as = async (role, uid, sql) => {
  await db.exec(`set role ${role}; select set_config('jwt.uid','${uid || ''}',false);`);
  try { return { rows: (await db.query(sql)).rows }; } catch (e) { return { error: e.message }; } finally { await db.exec('reset role'); }
};
await db.exec(`
create role anon; create role authenticated; create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('jwt.uid',true),'')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
create table profiles (id uuid primary key, role text, program text);
create function get_my_role() returns text language sql stable security definer set search_path=public as $$ select role from profiles where id=auth.uid() $$;
create table planning_days (id uuid primary key default gen_random_uuid(), program_slug text, date date, athlete_id uuid);
create table planning_blocks (id uuid primary key default gen_random_uuid(), day_id uuid references planning_days on delete cascade, title text);
create table exercise_links (id uuid primary key default gen_random_uuid(), block_id uuid references planning_blocks on delete cascade, name text);
alter table profiles enable row level security; create policy p on profiles for select using (id=auth.uid());
alter table planning_days enable row level security; alter table planning_blocks enable row level security; alter table exercise_links enable row level security;
create policy adm on planning_days for all using (get_my_role()='admin') with check (get_my_role()='admin');
create policy adm on planning_blocks for all using (get_my_role()='admin') with check (get_my_role()='admin');
create policy adm on exercise_links for all using (get_my_role()='admin') with check (get_my_role()='admin');
create policy ath on planning_days for select using (exists (select 1 from profiles p where p.id=auth.uid() and ((athlete_id is null and p.program=program_slug) or athlete_id=p.id)));
create policy ath on planning_blocks for select using (exists (select 1 from planning_days d where d.id=day_id));
create policy ath on exercise_links for select using (exists (select 1 from planning_blocks b where b.id=block_id));
grant select,insert,update,delete on all tables in schema public to anon, authenticated;
insert into profiles values ('${U(9)}','admin',null),('${U(1)}','athlete','crossfit'),('${U(2)}','athlete','asesoria-erika');
insert into planning_days values ('${U(11)}','crossfit','2026-12-28',null),('${U(12)}','asesoria-erika','2026-12-28','${U(2)}');
insert into planning_blocks values ('${U(21)}','${U(11)}','viejo'),('${U(22)}','${U(12)}','viejo');
insert into exercise_links values ('${U(31)}','${U(21)}','x');`);
await db.exec(mig('20261019_access_from.sql'));
for (const v of [1, 2]) { await db.exec(MIG); check(`el SQL corre (vez ${v})`, true); }
const n = async (uid, t, role = 'authenticated') => { const r = await as(role, uid, `select count(*)::int n from ${t}`); return r.error ?? r.rows[0].n; };
check('lo que ya estaba cargado sigue publicado', (await db.query('select bool_and(published) b from planning_days')).rows[0].b === true);
check('alumno ve lo de siempre (día, bloque, ejercicio)', String([await n(U(1), 'planning_days'), await n(U(1), 'planning_blocks'), await n(U(1), 'exercise_links')]) === '1,1,1');
const ins = await as('authenticated', U(9), `insert into planning_days (id,program_slug,date,published) values ('${U(13)}','crossfit','2027-01-04',false) returning published`);
check('admin crea un borrador y lo recibe de vuelta', ins.rows?.[0]?.published === false, ins.error);
await as('authenticated', U(9), `insert into planning_blocks values ('${U(23)}','${U(13)}','secreto')`);
await as('authenticated', U(9), `insert into exercise_links values ('${U(33)}','${U(23)}','secreto')`);
check('admin ve todo', String([await n(U(9), 'planning_days'), await n(U(9), 'planning_blocks'), await n(U(9), 'exercise_links')]) === '3,3,2');
check('alumno NO ve el borrador, ni sus bloques, ni sus ejercicios', String([await n(U(1), 'planning_days'), await n(U(1), 'planning_blocks'), await n(U(1), 'exercise_links')]) === '1,1,1');
check('tampoco pidiéndolos por id', (await as('authenticated', U(1), `select 1 from planning_blocks where id='${U(23)}'`)).rows.length === 0 && (await as('authenticated', U(1), `select 1 from exercise_links where id='${U(33)}'`)).rows.length === 0);
await as('authenticated', U(1), `update planning_days set published=true where id='${U(13)}'`);
check('el alumno no puede publicarlo', (await db.query(`select published p from planning_days where id='${U(13)}'`)).rows[0].p === false);
check('otra asesoría/programa sigue sin ver lo ajeno', await n(U(2), 'planning_days') === 1);
check('sin sesión no ve nada', await n('', 'planning_days', 'anon') === 0);
const pub = await as('authenticated', U(9), `update planning_days set published=true where program_slug='crossfit' and date between '2027-01-04' and '2027-01-10' returning id`);
check('admin publica la semana', pub.rows?.length === 1, pub.error);
check('publicado: el alumno ve día, bloque y ejercicio', String([await n(U(1), 'planning_days'), await n(U(1), 'planning_blocks'), await n(U(1), 'exercise_links')]) === '2,2,2');
await as('authenticated', U(9), `update planning_days set published=false where id='${U(13)}'`);
check('volver a borrador lo esconde', await n(U(1), 'planning_days') === 1);
await db.exec(`update profiles set access_from='2027-01-01' where id='${U(1)}'`);
check('la ventana de acceso sigue valiendo', await n(U(1), 'planning_days') === 0);
await db.exec(`update planning_days set published=true where id='${U(13)}'`);
check('ventana + publicado: ve solo lo nuevo', await n(U(1), 'planning_days') === 1);
await db.exec(`update planning_days set published=false where id='${U(13)}'`); await db.exec(MIG);
check('volver a correr el SQL no publica los borradores', (await db.query('select count(*)::int n from planning_days where not published')).rows[0].n === 1);
for (const v of [1, 2]) { await db.exec(RB); check(`el rollback corre (vez ${v}) y todo vuelve a verse`, await n(U(1), 'planning_blocks') === 1); }
console.log(`\n${ok} de ${ok + bad} OK`); process.exit(bad ? 1 : 0);

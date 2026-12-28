// ============================================================================
// Edge Function: confirm-payment   (2026-12-28)
// ----------------------------------------------------------------------------
// Une una suscripción PAGA de Mercado Pago con el formulario de quien la compró, sin depender del mail de su cuenta
// de MP. La llama pago-exitoso.html al volver de MP:
//  · { preapproval_id, pending_id }  → el id del formulario quedó guardado en ese navegador.
//  · { preapproval_id, email }       → volvió en otro navegador: escribe el mail que puso en el formulario.
//
// NO da el alta ni registra cobros: anota en el formulario qué suscripción le corresponde (pending_subscriptions.
// trial_claimed_by, columna que ya existe) y le vuelve a pasar el cobro a process-payment, que hace el alta de siempre.
// Si el cobro todavía no aparece, la anotación queda y el próximo aviso de MP la usa.
//
// Verifica en MP: suscripción authorized, de un plan pago del sitio, y creada después del formulario (hasta 24 horas).
// La semana de prueba no pasa por acá: es de confirm-trial.
//
// Respuesta pública, siempre 200 y sin decir si un mail existe: { ok: true } o { ok: false, retry?: true }.
// Los logs no llevan mails.
//
// Secretos (ya existen): SUPABASE_URL, SERVICE_ROLE_KEY, MP_ACCESS_TOKEN.
// Deploy: verify_jwt = OFF (la página de regreso no tiene sesión).
// Simulación: supabase/tests/confirm-payment.sim.mjs
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://hbperformance.fit',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const MP_API = 'https://api.mercadopago.com'
const PROGRAMS = ['crossfit', 'hybrid', 'corredores']
const HOUR_MS = 60 * 60 * 1000
const WINDOW_MS = 24 * HOUR_MS
const SKEW_MS = 5 * 60 * 1000   // diferencia de reloj tolerada entre MP y la base
const LIMIT_PUBLIC = 40         // pedidos por hora por IP (la página reintenta hasta 6 veces)
const LIMIT_EMAIL = 15          // pedidos por hora por IP que prueban un mail

type Result = { kind: 'ok' | 'stop' | 'wait', reason: string }
const ok = (reason: string): Result => ({ kind: 'ok', reason })
const stop = (reason: string): Result => ({ kind: 'stop', reason })   // reintentar no cambia nada
const wait = (reason: string): Result => ({ kind: 'wait', reason })   // conviene reintentar

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    if (req.method !== 'POST') return respond(stop('metodo'))
    const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SERVICE_ROLE_KEY') ?? '')

    const body = await req.json().catch(() => null)
    const preapprovalId = typeof body?.preapproval_id === 'string' ? body.preapproval_id.trim() : ''
    const pendingId = typeof body?.pending_id === 'string' ? body.pending_id.trim() : ''
    const email = typeof body?.email === 'string' ? normEmail(body.email) : ''
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(preapprovalId)) return respond(stop('datos'))
    if (pendingId && !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(pendingId)) return respond(stop('datos'))
    if (!pendingId && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return respond(stop('datos'))

    if (await overLimit(admin, req, 'pago', LIMIT_PUBLIC)) return respond(stop('limite_ip'))
    if (!pendingId && await overLimit(admin, req, 'pago-mail', LIMIT_EMAIL)) return respond(stop('limite_mail'))

    return respond(await confirmPayment(admin, preapprovalId, pendingId, email))
  } catch (err) {
    console.error('confirm-payment: error inesperado:', (err as Error)?.message ?? err)
    return respond(wait('inesperado'))
  }
})

function respond(r: Result) {
  console.log('confirm-payment:', r.kind, r.reason)
  const body = r.kind === 'ok' ? { ok: true } : r.kind === 'wait' ? { ok: false, retry: true } : { ok: false }
  return new Response(JSON.stringify(body), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

async function confirmPayment(admin: any, preapprovalId: string, pendingId: string, email: string): Promise<Result> {
  const auth = { headers: { 'Authorization': `Bearer ${Deno.env.get('MP_ACCESS_TOKEN')}` } }

  // La suscripción se consulta en MP: no se confía en lo que manda el navegador.
  const subRes = await fetch(`${MP_API}/preapproval/${preapprovalId}`, auth)
  if (subRes.status === 404) return stop('suscripcion_inexistente')
  if (!subRes.ok) return wait('mp_suscripcion')
  const sub = await subRes.json()

  const plans = await loadPaidPlans(admin)
  if (!plans) return wait('plan_lectura')
  const program = plans[String(sub?.preapproval_plan_id ?? '')]
  if (!program) return stop('no_es_plan_pago')

  // --- Formulario de la persona ---
  const found = await findPending(admin, program, pendingId, email)
  if (found.error) return wait('formulario_lectura')
  const pending = found.pending

  // --- ¿Ya está vinculada? (el aviso de MP pudo llegar antes que la persona) ---
  const linked = await findLinked(admin, preapprovalId)
  if (linked.error) return wait('vinculo_lectura')
  if (linked.email) {
    const mine = pending ? normEmail(pending.email) : email
    // Se dio de alta con el formulario de otra persona: no se toca, lo tiene que resolver Erika.
    if (mine && mine !== linked.email) {
      console.error('REVISAR ALTA CRUZADA: la suscripción quedó en un perfil de otro mail | preapproval:', preapprovalId)
      return stop('vinculada_a_otro_mail')
    }
    return ok('ya_vinculada')
  }

  if (sub.status === 'pending') return wait('suscripcion_sin_autorizar')
  if (sub.status !== 'authorized') return stop('estado_' + String(sub.status).slice(0, 30))

  // Por id puede estar terminando el alta en este momento (el formulario se borra al final): vale reintentar.
  if (!pending) return pendingId ? wait('formulario_no_encontrado') : stop('mail_no_coincide')

  const created = Date.parse(sub.date_created), formAt = Date.parse(pending.created_at)
  if (isNaN(created) || isNaN(formAt) || created < formAt - SKEW_MS || created - formAt > WINDOW_MS) return stop('fuera_de_ventana')

  // --- Anotar la suscripción en el formulario (uno solo la puede tomar) ---
  if (pending.trial_claimed_by && pending.trial_claimed_by !== preapprovalId) return stop('formulario_usado')
  if (!pending.trial_claimed_by) {
    const { data: claimed, error } = await admin
      .from('pending_subscriptions')
      .update({ trial_claimed_by: preapprovalId, trial_claimed_at: new Date().toISOString() })
      .eq('id', pending.id).is('trial_claimed_by', null).select('id')
    if (error || !claimed || claimed.length !== 1) return wait('anotar')
  }

  // --- Volver a pasarle el cobro a process-payment: ahora sabe de quién es ---
  const search = await fetch(`${MP_API}/authorized_payments/search?preapproval_id=${encodeURIComponent(preapprovalId)}`, auth)
  if (!search.ok) return wait('mp_cuotas')
  const paid = ((await search.json())?.results ?? []).find((i: any) => i?.payment?.status === 'approved')
  if (!paid) return wait('cobro_sin_aparecer')

  const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/process-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'subscription_authorized_payment', action: 'confirm-payment', data: { id: String(paid.id) } }),
  })
  await res.body?.cancel?.()

  const after = await findLinked(admin, preapprovalId)
  if (after.email) return ok('alta_hecha')
  console.error('confirm-payment: process-payment no dio el alta:', res.status, '| preapproval:', preapprovalId)
  return wait('alta_pendiente')
}

async function findPending(admin: any, program: string, pendingId: string, email: string): Promise<{ pending?: any, error?: boolean }> {
  const base = () => admin.from('pending_subscriptions')
    .select('id, email, created_at, trial_claimed_by').eq('is_trial', false).eq('program', program)
  if (pendingId) {
    const { data, error } = await base().eq('id', pendingId).limit(1)
    return error ? { error: true } : { pending: data?.[0] }
  }
  const { data, error } = await base().ilike('email', escapeLike(email)).order('created_at', { ascending: false }).limit(20)
  if (error) return { error: true }
  return { pending: (data ?? []).find((p: any) => normEmail(p.email) === email) }
}

async function findLinked(admin: any, preapprovalId: string): Promise<{ email?: string, error?: boolean }> {
  const { data, error } = await admin.from('profiles').select('email').eq('mp_subscription_id', preapprovalId).limit(1)
  if (error) return { error: true }
  return data && data.length ? { email: normEmail(data[0].email) || '-' } : {}
}

// id del plan pago → programa. En site_config el plan puede estar como id o como dirección del checkout.
async function loadPaidPlans(admin: any): Promise<Record<string, string> | null> {
  const { data, error } = await admin.from('site_config').select('key, value').in('key', PROGRAMS.map((p) => `mp_plan_${p}`))
  if (error) return null
  const out: Record<string, string> = {}
  for (const row of data ?? []) {
    const v = String(row.value ?? '').trim()
    const id = v.match(/preapproval_plan_id=([A-Za-z0-9_-]+)/)?.[1] ?? (/^[A-Za-z0-9_-]{1,80}$/.test(v) ? v : null)
    if (id) out[id] = row.key.replace('mp_plan_', '')
  }
  return out
}

// Mismo límite por hora que la semana de prueba (tabla trial_attempts, IP con hash). Si no se puede comprobar, no pasa.
async function overLimit(admin: any, req: Request, scope: string, limit: number): Promise<boolean> {
  const ip = req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'desconocida'
  const bytes = new TextEncoder().encode(`${Deno.env.get('SERVICE_ROLE_KEY') ?? ''}|${scope}|${ip}`)
  const ipHash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map((b) => b.toString(16).padStart(2, '0')).join('')
  const { count, error } = await admin.from('trial_attempts').select('id', { count: 'exact', head: true })
    .eq('ip_hash', ipHash).gte('created_at', new Date(Date.now() - HOUR_MS).toISOString())
  if (error || (count ?? 0) >= limit) return true
  const { error: insertErr } = await admin.from('trial_attempts').insert({ ip_hash: ipHash })
  return !!insertErr
}

function normEmail(e: unknown): string { return String(e ?? '').trim().toLowerCase() }
function escapeLike(s: string): string { return s.replace(/[\\%_]/g, (c) => '\\' + c) }

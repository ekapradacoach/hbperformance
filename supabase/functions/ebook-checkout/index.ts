// ============================================================================
// Edge Function: ebook-checkout   (ebook "12 semanas en casa", 2026-12-02)
// ----------------------------------------------------------------------------
// Recibe el formulario de 12-semanas.html { full_name, email, utm_* }, crea la orden en ebook_orders (pending) y una
// preferencia de Checkout Pro de Mercado Pago (pago único, no suscripción). Devuelve { ok: true, init_point }.
//
// La preferencia lleva external_reference = id de la orden y notification_url = ebook-webhook, que es quien confirma
// el cobro y manda el mail. Este pago no trae id de suscripción: si también le llega a process-payment, lo saltea
// (payment_without_subscription).
//
// El precio vive acá (PRODUCT.price) y en el texto de 12-semanas.html: si cambia, cambiar los dos.
//
// Requiere: 20261202_ebook_orders.sql.
// Secretos (ya existen a nivel proyecto): SUPABASE_URL, SERVICE_ROLE_KEY, MP_ACCESS_TOKEN.
// Deploy: verify_jwt = OFF (endpoint público, el formulario no tiene sesión).
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://hbperformance.fit',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const PRODUCT = { id: '12-semanas', title: '12 semanas en casa — Eka Prada Coach', price: 15000 }
const SITE = 'https://hbperformance.fit'
const MP_API = 'https://api.mercadopago.com'
const GENERIC = { ok: false, error: 'No pudimos iniciar el pago. Probá de nuevo o escribinos por WhatsApp.' }
const LIMIT_PER_HOUR = 200   // órdenes nuevas por hora en total (freno ante abuso; una venta real nunca lo toca)
const UTM_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    if (req.method !== 'POST') return reject('metodo')

    const body = await req.json().catch(() => null)
    const form = parseForm(body)
    if (!form) return reject('datos')

    const MP_TOKEN = Deno.env.get('MP_ACCESS_TOKEN')
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
    if (!MP_TOKEN) return reject('sin_token_mp')

    const admin = createClient(SUPABASE_URL, Deno.env.get('SERVICE_ROLE_KEY') ?? '')

    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    const { count, error: countErr } = await admin
      .from('ebook_orders').select('id', { count: 'exact', head: true }).gte('created_at', since)
    if (countErr) return reject('conteo', countErr)
    if ((count ?? 0) >= LIMIT_PER_HOUR) return reject('limite')

    const { data: order, error: insErr } = await admin
      .from('ebook_orders')
      .insert({ product: PRODUCT.id, full_name: form.full_name, email: form.email, amount: PRODUCT.price, ...form.utm })
      .select('id')
      .single()
    if (insErr || !order?.id) return reject('orden', insErr)

    const pref = {
      items: [{ id: PRODUCT.id, title: PRODUCT.title, quantity: 1, unit_price: PRODUCT.price, currency_id: 'ARS' }],
      payer: { name: form.full_name, email: form.email },
      external_reference: order.id,
      notification_url: `${SUPABASE_URL}/functions/v1/ebook-webhook?source_news=webhooks`,
      back_urls: {
        success: `${SITE}/12-semanas-gracias.html`,
        pending: `${SITE}/12-semanas-gracias.html?estado=pendiente`,
        failure: `${SITE}/12-semanas.html?pago=fallido`,
      },
      auto_return: 'approved',
      statement_descriptor: 'EKA PRADA COACH',
      metadata: { product: PRODUCT.id },
    }
    const res = await fetch(`${MP_API}/checkout/preferences`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${MP_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(pref),
    })
    const mp = await res.json().catch(() => null)
    const initPoint = mp?.init_point
    if (!res.ok || typeof initPoint !== 'string' || !initPoint.startsWith('https://')) {
      return reject('preferencia', { status: res.status, body: mp })
    }

    await admin.from('ebook_orders').update({ mp_preference_id: String(mp.id ?? '') || null }).eq('id', order.id)

    return json({ ok: true, init_point: initPoint })
  } catch (err) {
    return reject('excepcion', err)
  }
})

// Motivo a los logs (sin mail ni nombre) y respuesta genérica.
function reject(reason: string, detail?: unknown) {
  console.error('ebook-checkout rechazado:', reason, detail ? JSON.stringify(detail instanceof Error ? detail.message : detail) : '')
  return json(GENERIC)
}

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function parseForm(body: any) {
  if (!body || typeof body !== 'object') return null
  if (typeof body.full_name !== 'string' || typeof body.email !== 'string') return null
  const full_name = body.full_name.trim().replace(/\s+/g, ' ')
  const email = body.email.trim().toLowerCase()
  if (!full_name || full_name.length > 100) return null
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  const utm: Record<string, string> = {}
  for (const k of UTM_FIELDS) {
    const v = body[k]
    if (typeof v === 'string' && v.trim()) utm[k] = v.trim().slice(0, 100)
  }
  return { full_name, email, utm }
}

// ============================================================================
// Edge Function: ebook-webhook   (ebook "12 semanas en casa", 2026-12-02)
// ----------------------------------------------------------------------------
// Aviso de Mercado Pago para los pagos que crea ebook-checkout (notification_url de la preferencia).
// No confía en el contenido del aviso: con el id consulta el pago en MP con nuestro token, y solo sigue si está
// aprobado, su external_reference es una orden de ebook_orders, el monto alcanza y la moneda es ARS.
//
// Entonces: marca la orden 'paid' (una sola vez, el mp_payment_id es único) y manda por Resend el mail con
// el PDF adjunto, el link de descarga (firmado, 1 año) y el link del grupo de WhatsApp.
//
// Reintentos: si MP no responde o el mail falla, devuelve 5xx y MP vuelve a avisar. Una orden con el mail ya
// enviado no se reenvía. Si el adjunto hace fallar el envío, se reintenta solo con el link.
//
// Requiere: 20261202_ebook_orders.sql y el PDF subido a Storage → ebooks/12-semanas-en-casa.pdf.
// Secretos: SUPABASE_URL, SERVICE_ROLE_KEY, MP_ACCESS_TOKEN, RESEND_API_KEY (ya existen) y EBOOK_GROUP_URL (nuevo:
// el link del grupo de WhatsApp; va como secreto porque el repo es público).
// Deploy: verify_jwt = OFF (lo llama Mercado Pago).
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const MP_API = 'https://api.mercadopago.com'
const PDF_BUCKET = 'ebooks'
const PDF_PATH = '12-semanas-en-casa.pdf'
const PDF_LINK_SECONDS = 365 * 24 * 60 * 60
const FROM = 'Eka Prada Coach <noreply@hbperformance.fit>'
const WHATSAPP_HELP = 'https://wa.me/5491159574043'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url)
    const body = req.method === 'POST' ? await req.json().catch(() => null) : null
    const topic = String(body?.type ?? body?.topic ?? url.searchParams.get('type') ?? url.searchParams.get('topic') ?? '')
    const paymentId = String(body?.data?.id ?? url.searchParams.get('data.id') ?? (topic === 'payment' ? url.searchParams.get('id') ?? '' : ''))
    if (topic !== 'payment' || !/^[0-9]{1,30}$/.test(paymentId)) return done('ignorado', { topic })

    const MP_TOKEN = Deno.env.get('MP_ACCESS_TOKEN')
    if (!MP_TOKEN) return fail('sin_token_mp')

    // --- El pago, según MP ---
    const res = await fetch(`${MP_API}/v1/payments/${paymentId}`, { headers: { 'Authorization': `Bearer ${MP_TOKEN}` } })
    if (!res.ok) return fail('mp_pago', { status: res.status, paymentId })
    const payment = await res.json().catch(() => null)
    if (payment?.status !== 'approved') return done('no_aprobado', { paymentId, status: payment?.status })

    const orderId = String(payment?.external_reference ?? '')
    if (!UUID_RE.test(orderId)) return done('no_es_del_ebook', { paymentId })

    const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SERVICE_ROLE_KEY') ?? '')

    let order = await readOrder(admin, orderId)
    if (order === undefined) return fail('orden_lectura', { orderId })
    if (!order) return done('orden_inexistente', { paymentId, orderId })

    if (payment.currency_id !== 'ARS' || !(Number(payment.transaction_amount) >= Number(order.amount))) {
      return done('monto_distinto', { paymentId, orderId, amount: payment.transaction_amount, currency: payment.currency_id })
    }

    // --- Marcar pagada (una sola vez) ---
    if (order.status === 'pending') {
      const { error: upErr } = await admin.from('ebook_orders')
        .update({ status: 'paid', mp_payment_id: paymentId, paid_at: new Date().toISOString() })
        .eq('id', orderId).eq('status', 'pending')
      if (upErr) return fail('orden_pagada', { orderId, error: upErr.message })
      order = await readOrder(admin, orderId)
      if (!order) return fail('orden_relectura', { orderId })
    }
    if (order.mp_payment_id !== paymentId) {
      // Otro pago aprobado para una orden que ya estaba pagada (doble pago): no se reenvía, queda en los logs.
      return done('orden_ya_pagada_con_otro_pago', { paymentId, orderId })
    }
    if (order.email_sent_at) return done('mail_ya_enviado', { orderId })

    // --- Mail ---
    const groupUrl = Deno.env.get('EBOOK_GROUP_URL') ?? ''
    const { data: signed, error: signErr } = await admin.storage.from(PDF_BUCKET).createSignedUrl(PDF_PATH, PDF_LINK_SECONDS)
    if (signErr || !signed?.signedUrl) {
      await saveEmailError(admin, orderId, 'pdf: ' + (signErr?.message ?? 'sin link'))
      return fail('pdf_link', { orderId, error: signErr?.message })
    }

    const sent = await sendEbookMail(order, signed.signedUrl, groupUrl)
    if (!sent.ok) {
      await saveEmailError(admin, orderId, sent.error)
      return fail('mail', { orderId, error: sent.error })
    }
    await admin.from('ebook_orders').update({ email_sent_at: new Date().toISOString(), email_error: null }).eq('id', orderId)
    return done('enviado', { orderId, attachment: sent.attachment })
  } catch (err) {
    return fail('excepcion', { error: (err as Error).message })
  }
})

// undefined = no se pudo leer; null = no existe.
async function readOrder(admin: any, id: string) {
  const { data, error } = await admin.from('ebook_orders')
    .select('id, full_name, email, amount, status, mp_payment_id, email_sent_at').eq('id', id).maybeSingle()
  if (error) return undefined
  return data ?? null
}

async function saveEmailError(admin: any, id: string, error: string) {
  await admin.from('ebook_orders').update({ email_error: String(error).slice(0, 300) }).eq('id', id)
}

async function sendEbookMail(order: any, pdfUrl: string, groupUrl: string): Promise<{ ok: boolean, error: string, attachment?: boolean }> {
  const key = Deno.env.get('RESEND_API_KEY')
  if (!key) return { ok: false, error: 'RESEND_API_KEY no configurada' }
  const base = {
    from: FROM,
    to: [order.email],
    subject: 'Tu plan 12 semanas en casa 💪',
    html: mailHtml(String(order.full_name ?? ''), pdfUrl, groupUrl),
  }
  const post = (payload: unknown) => fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const withPdf = await post({ ...base, attachments: [{ filename: '12-semanas-en-casa.pdf', path: pdfUrl }] })
  if (withPdf.ok) return { ok: true, error: '', attachment: true }
  const firstErr = `${withPdf.status} ${(await withPdf.text().catch(() => '')).slice(0, 200)}`
  const linkOnly = await post(base)
  if (linkOnly.ok) return { ok: true, error: '', attachment: false }
  return { ok: false, error: `con adjunto: ${firstErr} | solo link: ${linkOnly.status} ${(await linkOnly.text().catch(() => '')).slice(0, 200)}` }
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

function mailHtml(fullName: string, pdfUrl: string, groupUrl: string) {
  const first = esc(fullName.split(' ')[0] || '')
  const btn = (href: string, text: string, bg: string) =>
    `<a href="${esc(href)}" style="display:inline-block;background:${bg};color:#ffffff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:999px;font-size:16px">${text}</a>`
  const group = groupUrl
    ? `<h2 style="font-size:20px;margin:32px 0 8px;color:#0a1726">Sumate al 12 Semanas Club</h2>
       <p style="margin:0 0 16px">Es el grupo de WhatsApp para compartir avances, dudas y motivación con las demás.</p>
       <p style="margin:0 0 8px">${btn(groupUrl, 'Unirme al grupo', '#0a1726')}</p>`
    : ''
  return `<!doctype html><html><body style="margin:0;background:#faf7f2;font-family:Arial,Helvetica,sans-serif;color:#0a1726;line-height:1.55">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px">
    <p style="color:#fa5246;font-weight:700;letter-spacing:1px;font-size:13px;margin:0 0 8px">EKA PRADA COACH</p>
    <h1 style="font-size:28px;margin:0 0 16px">¡Hola${first ? ' ' + first : ''}! Ya tenés tu plan 🎉</h1>
    <p style="margin:0 0 16px">Gracias por sumarte a <b>12 semanas en casa</b>. Te dejamos el PDF adjunto en este mail y también en este botón:</p>
    <p style="margin:0 0 8px">${btn(pdfUrl, 'Descargar el plan', '#fa5246')}</p>
    <p style="font-size:13px;color:#666666;margin:0 0 8px">El link de descarga funciona durante 1 año: guardá el PDF en tu celu o compu.</p>
    ${group}
    <div style="background:#ffe6e3;border-radius:16px;padding:16px 20px;margin:32px 0 0">
      <p style="margin:0 0 6px;font-weight:700;color:#fa5246">⚠️ ¿No se abren los videos?</p>
      <p style="margin:0">Si abrís el PDF desde el mail o WhatsApp, a veces los ▶ no funcionan. Descargalo y abrilo con <b>Adobe Acrobat Reader</b> (gratis en Play Store, App Store y compu).</p>
    </div>
    <p style="margin:32px 0 0">Arrancá por la página 3, "Cómo usar el plan". ¿Dudas? <a href="${WHATSAPP_HELP}" style="color:#fa5246">Escribinos por WhatsApp</a>.</p>
    <p style="margin:24px 0 0">¡A entrenar! 💪<br>Eka</p>
  </div></body></html>`
}

function done(result: string, detail: Record<string, unknown> = {}) {
  console.log('ebook-webhook:', result, JSON.stringify(detail))
  return new Response(JSON.stringify({ ok: true, result }), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

function fail(result: string, detail: Record<string, unknown> = {}) {
  console.error('ebook-webhook ERROR:', result, JSON.stringify(detail))
  return new Response(JSON.stringify({ ok: false, result }), { status: 500, headers: { 'Content-Type': 'application/json' } })
}

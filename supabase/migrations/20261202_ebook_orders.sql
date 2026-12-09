-- ============================================================================
-- Ventas del ebook "12 semanas en casa" (2026-12-02)
-- ----------------------------------------------------------------------------
-- Una fila por persona que completa el formulario de 12-semanas.html. La crea la función ebook-checkout
-- (status 'pending') y la marca 'paid' la función ebook-webhook cuando Mercado Pago confirma el cobro; ahí se manda
-- el mail con el PDF y el link del grupo (email_sent_at).
--
-- Las funciones usan la clave de servicio: el público no lee ni escribe esta tabla. Solo el admin la lee.
-- No toca profiles, pending_subscriptions ni process-payment.
--
-- Después de correr esto: Storage → crear el bucket privado "ebooks" (lo crea la última parte de este archivo) y
-- subir el PDF con el nombre 12-semanas-en-casa.pdf.
-- ============================================================================

create table if not exists public.ebook_orders (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  product        text not null,
  full_name      text not null,
  email          text not null,
  amount         numeric(12,2) not null,
  status         text not null default 'pending' check (status in ('pending', 'paid')),
  mp_preference_id text,
  mp_payment_id  text unique,
  paid_at        timestamptz,
  email_sent_at  timestamptz,
  email_error    text,
  utm_source     text,
  utm_medium     text,
  utm_campaign   text,
  utm_content    text
);

create index if not exists ebook_orders_created_at_idx on public.ebook_orders (created_at desc);

alter table public.ebook_orders enable row level security;

drop policy if exists "Admin lee ventas del ebook" on public.ebook_orders;
create policy "Admin lee ventas del ebook" on public.ebook_orders
  for select
  using (public.get_my_role() = 'admin');

-- Bucket privado para el PDF (el mail lleva un link firmado que dura 1 año).
insert into storage.buckets (id, name, public)
values ('ebooks', 'ebooks', false)
on conflict (id) do nothing;

-- Consulta útil (SQL Editor):
-- select created_at, status, full_name, email, amount, paid_at, email_sent_at, email_error, utm_source, utm_campaign
-- from ebook_orders order by created_at desc limit 50;

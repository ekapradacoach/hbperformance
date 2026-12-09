-- Deshace 20261202_ebook_orders.sql. ⚠️ Borra el registro de ventas del ebook: exportalo antes si hay ventas.
-- El bucket "ebooks" no se borra desde acá (Storage no deja borrar un bucket con archivos): borralo a mano si hace falta.
drop table if exists public.ebook_orders;

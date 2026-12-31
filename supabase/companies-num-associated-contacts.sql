-- Corrección de «Número de contactos asociados» (num_associated_contacts) — 30-dic-2026
--
-- Motivo: la propiedad migrada de HubSpot quedó vacía (NULL) en las 15 559 empresas, así que la app la
-- decoraba con números de muestra falsos y la columna no ordenaba (pedido del usuario, 30-dic-2026).
-- Este UPDATE escribe el conteo real de contactos vivos por empresa en extra->num_associated_contacts,
-- para que las fichas y las exportaciones muestren el dato verdadero. La lista lo calcula en vivo vía
-- companies_list_v (contact_count_live), así que ahí siempre está al día; este valor corrige los demás
-- contextos. No borra nada: solo rellena una propiedad que estaba vacía.
-- Se aplica con: node scripts/apply-migration.mjs supabase/companies-num-associated-contacts.sql

-- Empresas con al menos un contacto vivo: el conteo real.
UPDATE public.companies c
SET extra = jsonb_set(COALESCE(c.extra, '{}'::jsonb), '{num_associated_contacts}', to_jsonb(cc.n), true)
FROM (
  SELECT company_id, count(*)::int AS n
  FROM public.contacts
  WHERE deleted_at IS NULL AND company_id IS NOT NULL
  GROUP BY company_id
) cc
WHERE c.id = cc.company_id;

-- Empresas sin contactos: 0 (así ninguna fila viva queda sin el dato).
UPDATE public.companies
SET extra = jsonb_set(COALESCE(extra, '{}'::jsonb), '{num_associated_contacts}', '0'::jsonb, true)
WHERE deleted_at IS NULL
  AND NOT (COALESCE(extra, '{}'::jsonb) ? 'num_associated_contacts');

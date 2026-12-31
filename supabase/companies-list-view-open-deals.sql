-- companies_list_v suma conteos de negocios — 30-dic-2026
--
-- Motivo: la columna «Negocios abiertos» de la lista de Empresas se calculaba en la app filtrando los
-- 51 741 negocios en memoria; al ordenar por ella caía en la carga completa y la pantalla se quedaba gris
-- (pedido del usuario, 30-dic-2026). La vista suma dos conteos vivos por empresa:
--   deal_count_live  — negocios vivos (para «Número de negocios asociados», num_associated_deals)
--   open_deals_live  — negocios vivos no cerrados (stage fuera de won/lost, igual que la columna)
-- Como en la versión anterior: CREATE OR REPLACE añade las columnas al final; security_invoker mantiene
-- la RLS de quien consulta; solo lectura. Se aplica con:
--   node scripts/apply-migration.mjs supabase/companies-list-view-open-deals.sql

CREATE OR REPLACE VIEW public.companies_list_v
WITH (security_invoker = true) AS
SELECT c.*,
  COALESCE(cc.n, 0)::int AS contact_count_live,
  COALESCE(dc.n, 0)::int AS deal_count_live,
  COALESCE(oc.n, 0)::int AS open_deals_live
FROM public.companies c
LEFT JOIN (
  SELECT company_id, count(*) AS n
  FROM public.contacts
  WHERE deleted_at IS NULL AND company_id IS NOT NULL
  GROUP BY company_id
) cc ON cc.company_id = c.id
LEFT JOIN (
  SELECT company_id, count(*) AS n
  FROM public.deals
  WHERE deleted_at IS NULL AND company_id IS NOT NULL
  GROUP BY company_id
) dc ON dc.company_id = c.id
LEFT JOIN (
  SELECT company_id, count(*) AS n
  FROM public.deals
  WHERE deleted_at IS NULL AND company_id IS NOT NULL AND stage NOT IN ('won', 'lost')
  GROUP BY company_id
) oc ON oc.company_id = c.id;

GRANT SELECT ON public.companies_list_v TO anon, authenticated, service_role;

-- Corrección de datos: las propiedades migradas num_associated_deals y hs_num_open_deals quedaron vacías
-- en las 15 559 empresas (la app mostraba números de muestra falsos). Se rellenan con el conteo real;
-- la lista las calcula en vivo vía la vista. No borra nada.
UPDATE public.companies c
SET extra = jsonb_set(
      jsonb_set(COALESCE(c.extra, '{}'::jsonb), '{num_associated_deals}', to_jsonb(d.n), true),
      '{hs_num_open_deals}', to_jsonb(d.open_n), true)
FROM (
  SELECT company_id,
    count(*)::int AS n,
    count(*) FILTER (WHERE stage NOT IN ('won', 'lost'))::int AS open_n
  FROM public.deals
  WHERE deleted_at IS NULL AND company_id IS NOT NULL
  GROUP BY company_id
) d
WHERE c.id = d.company_id;

-- Empresas sin negocios: 0 en ambas propiedades.
UPDATE public.companies
SET extra = jsonb_set(COALESCE(extra, '{}'::jsonb), '{num_associated_deals}', '0'::jsonb, true)
WHERE deleted_at IS NULL
  AND NOT (COALESCE(extra, '{}'::jsonb) ? 'num_associated_deals');

UPDATE public.companies
SET extra = jsonb_set(COALESCE(extra, '{}'::jsonb), '{hs_num_open_deals}', '0'::jsonb, true)
WHERE deleted_at IS NULL
  AND NOT (COALESCE(extra, '{}'::jsonb) ? 'hs_num_open_deals');

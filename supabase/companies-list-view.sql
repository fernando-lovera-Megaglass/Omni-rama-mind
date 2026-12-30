-- Vista companies_list_v — 30-dic-2026
--
-- Motivo: la lista de Empresas no ordenaba por «Número de contactos asociados» — el conteo se calculaba
-- en la app filtrando todos los contactos en memoria, así que al ordenar caía en la carga completa de las
-- 39 370 filas y nunca reordenaba (pedido del usuario, 30-dic-2026).
-- La vista expone la tabla companies más contact_count_live (contactos vivos cuya empresa principal es la
-- fila), así la lista puede ordenar y paginar en la base como cualquier otra columna.
-- Medido sobre el proyecto xysgvxnieigpaxtmxiui: ordenar por el conteo con GROUP BY + LEFT JOIN tarda
-- ~117 ms (frente a 1 271 ms de una subconsulta por empresa); de ahí la forma del JOIN.
--
-- security_invoker = true: la RLS de contacts/companies se aplica con los derechos de quien consulta,
-- igual que al leer las tablas directamente. Solo lectura; las fichas y los loaders por id siguen yendo a
-- la tabla. Se aplica con: node scripts/apply-migration.mjs supabase/companies-list-view.sql

CREATE OR REPLACE VIEW public.companies_list_v
WITH (security_invoker = true) AS
SELECT c.*, COALESCE(cc.n, 0)::int AS contact_count_live
FROM public.companies c
LEFT JOIN (
  SELECT company_id, count(*) AS n
  FROM public.contacts
  WHERE deleted_at IS NULL AND company_id IS NOT NULL
  GROUP BY company_id
) cc ON cc.company_id = c.id;

GRANT SELECT ON public.companies_list_v TO anon, authenticated, service_role;

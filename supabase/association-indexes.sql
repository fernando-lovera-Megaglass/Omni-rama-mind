-- Omni CRM · Índices para leer los registros asociados de UNA ficha sin descargar las tablas completas
-- Aplicar con: migracion_hubspot/.venv python migracion_hubspot/aplicar_indices_asociaciones.py --produccion --aplicar
--
-- POR QUÉ (medido el 2026-12-23 en producción): la ficha ahora pide solo su registro y los asociados
--   (public.record_neighborhood, supabase/record-neighborhood.sql), p. ej. «negocios de este contacto» =
--   contact_id = X  OR  extra->'assoc_contacts' @> '[X]'. Sin índice, la parte de extra recorre los 51 mil negocios
--   (3.7–4.7 s; contactos de una empresa 3–4 s). La función los usa y responde en ~0.08 s (la ficha más pesada,
--   un contacto con 1,521 negocios, 0.98 s).
--   Nota: con filtros de PostgREST bajo RLS estos índices NO se usan (-> y @> no son «leakproof»); por eso la
--   consulta va dentro de la función.
-- QUÉ HACE: solo crea índices (no toca datos, tablas ni columnas). Tamaño medido en la copia local con los datos
--   reales: ~4.3 MB en total con 74 mil tareas (hoy, con tareas vacías, ~2.5 MB).
-- CÓMO VOLVER ATRÁS: drop index de cada uno (nombres abajo).

-- contactos ← empresa
create index if not exists contacts_company_live_idx          on public.contacts (company_id) where deleted_at is null;
create index if not exists contacts_assoc_companies_gin       on public.contacts using gin ((extra->'assoc_companies') jsonb_path_ops) where deleted_at is null;

-- empresas secundarias ← empresa matriz
create index if not exists companies_parent_live_idx          on public.companies (parent_company_id) where deleted_at is null;

-- negocios ← contacto / empresa / ticket  (contact_id y company_id ya tienen índice)
create index if not exists deals_assoc_contacts_gin           on public.deals using gin ((extra->'assoc_contacts') jsonb_path_ops) where deleted_at is null;
create index if not exists deals_assoc_companies_gin          on public.deals using gin ((extra->'assoc_companies') jsonb_path_ops) where deleted_at is null;
create index if not exists deals_assoc_tickets_gin            on public.deals using gin ((extra->'assoc_tickets') jsonb_path_ops) where deleted_at is null;

-- tickets ← contacto / empresa / negocio
create index if not exists tickets_contact_live_idx           on public.tickets (contact_id) where deleted_at is null;
create index if not exists tickets_company_extra_idx          on public.tickets ((extra->>'companyId')) where deleted_at is null;
create index if not exists tickets_assoc_contacts_gin         on public.tickets using gin ((extra->'assoc_contacts') jsonb_path_ops) where deleted_at is null;
create index if not exists tickets_assoc_companies_gin        on public.tickets using gin ((extra->'assoc_companies') jsonb_path_ops) where deleted_at is null;
create index if not exists tickets_assoc_deals_gin            on public.tickets using gin ((extra->'assoc_deals') jsonb_path_ops) where deleted_at is null;

-- tareas ← contacto / empresa / negocio / ticket  (tasks no tiene deleted_at)
create index if not exists tasks_contact_idx                  on public.tasks (contact_id);
create index if not exists tasks_company_extra_idx            on public.tasks ((extra->>'companyId'));
create index if not exists tasks_deal_extra_idx               on public.tasks ((extra->>'dealId'));
create index if not exists tasks_ticket_extra_idx             on public.tasks ((extra->>'ticketId'));
create index if not exists tasks_assoc_contacts_gin           on public.tasks using gin ((extra->'assoc_contacts') jsonb_path_ops);
create index if not exists tasks_assoc_companies_gin          on public.tasks using gin ((extra->'assoc_companies') jsonb_path_ops);
create index if not exists tasks_assoc_deals_gin              on public.tasks using gin ((extra->'assoc_deals') jsonb_path_ops);
create index if not exists tasks_assoc_tickets_gin            on public.tasks using gin ((extra->'assoc_tickets') jsonb_path_ops);

-- Estadísticas al día: sin ellas Postgres no estima bien los índices de expresión y sigue recorriendo la tabla.
analyze public.contacts;
analyze public.companies;
analyze public.deals;
analyze public.tickets;
analyze public.tasks;

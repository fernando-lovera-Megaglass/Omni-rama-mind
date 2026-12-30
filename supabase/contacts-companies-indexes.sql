-- Índices de las listas de Contactos y Empresas — 30-dic-2026
--
-- Motivo (medido sobre el proyecto xysgvxnieigpaxtmxiui, 30-dic-2026, tras la migración de HubSpot):
-- ordenar la lista por «Última actividad» hacía Seq Scan + Sort completo de la tabla — 10,11 s en
-- contacts (39 370 vivos) y 5,71 s en companies (15 559 vivos), medidos con EXPLAIN ANALYZE.
-- El orden por defecto (created DESC, id) y el conteo ya iban por índice (contacts_created_live_idx /
-- companies_created_live_idx) y la búsqueda por contacts_search_trgm / companies_search_trgm.
--
-- Estos índices parciales (solo filas vivas, mismo predicado) cubren:
--   · *_last_activity_live_idx — orden/filtro por «Último contacto» (DESC, como en la app) con desempate id.
--   · contacts_owner_live_idx / companies_owner_live_idx — vistas «Mis contactos» / «Mis empresas»,
--     «Sin asignar» y el filtro por propietario.
--   · contacts_status_live_idx / contacts_lifecycle_live_idx / companies_lifecycle_live_idx — filtros
--     de columna (estado del lead, etapa del ciclo de vida) y las columnas del tablero por ciclo de vida.
--
-- Aditivos e idempotentes: no tocan datos ni bloquean escrituras más allá de la creación (sub-segundo
-- con el volumen actual). Se aplican con: node scripts/apply-migration.mjs supabase/contacts-companies-indexes.sql

CREATE INDEX IF NOT EXISTS contacts_last_activity_live_idx
  ON public.contacts USING btree (last_activity DESC NULLS LAST, id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS contacts_owner_live_idx
  ON public.contacts USING btree (owner) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS contacts_status_live_idx
  ON public.contacts USING btree (status) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS contacts_lifecycle_live_idx
  ON public.contacts USING btree (lifecycle) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS companies_last_activity_live_idx
  ON public.companies USING btree (last_activity DESC NULLS LAST, id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS companies_owner_live_idx
  ON public.companies USING btree (owner) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS companies_lifecycle_live_idx
  ON public.companies USING btree (lifecycle) WHERE deleted_at IS NULL;

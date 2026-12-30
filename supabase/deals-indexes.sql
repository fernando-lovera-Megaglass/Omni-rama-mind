-- Índices de la lista de Negocios — 30-dic-2026
--
-- Motivo (medido sobre el proyecto xysgvxnieigpaxtmxiui, 30-dic-2026): con 51 741 negocios vivos la
-- consulta de página de la lista (orden por defecto: fecha de cierre ascendente) hacía Seq Scan + Sort
-- completo de la tabla: 4,17 s por página (EXPLAIN ANALYZE). El conteo exacto ya iba por índice
-- (207 ms, deals_created_live_idx).
--
-- Estos índices parciales (solo filas vivas, mismo predicado que deals_created_live_idx) cubren:
--   · deals_close_date_live_idx  — orden por defecto de la lista: ORDER BY close_date ASC NULLS LAST, id
--     (idéntico al que construye src/server-list.js), así la página sale del recorrido del índice.
--   · deals_last_activity_live_idx — orden/filtro por «Último contacto» (DESC, como en la app).
--   · deals_stage_live_idx / deals_owner_live_idx / deals_pipeline_live_idx — filtros rápidos de las
--     vistas («Ganados», «Mis negocios»…), filtros de columna y el selector de pipeline.
--
-- Aditivos e idempotentes: no tocan datos ni bloquean escrituras más allá de la creación (sub-segundo
-- con el volumen actual). Se aplican con: node scripts/apply-migration.mjs supabase/deals-indexes.sql

CREATE INDEX IF NOT EXISTS deals_close_date_live_idx
  ON public.deals USING btree (close_date ASC NULLS LAST, id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS deals_last_activity_live_idx
  ON public.deals USING btree (last_activity DESC NULLS LAST, id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS deals_stage_live_idx
  ON public.deals USING btree (stage) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS deals_owner_live_idx
  ON public.deals USING btree (owner) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS deals_pipeline_live_idx
  ON public.deals USING btree (pipeline) WHERE deleted_at IS NULL;

-- Omni CRM · public.record_neighborhood(tipo, id): una ficha y sus registros asociados en UNA llamada
-- Requiere supabase/association-indexes.sql. Aplicar con scripts/aplicar_indices_asociaciones.py (aplica ambos).
--
-- POR QUÉ: la ficha descargaba las 5 tablas completas (~100 MB con los datos de HubSpot) antes de pintarse. Ahora
--   pide solo su registro y los asociados. Hacerlo con filtros de PostgREST no sirve: bajo RLS los operadores de
--   jsonb (->, @>) no son «leakproof» y Postgres no puede usar los índices de expresión (recorre la tabla, ~4 s).
--   Esta función comprueba el MISMO permiso que las políticas «team access» (public.is_team_member()) y, ya dentro,
--   consulta con índices (< 50 ms).
--
-- SEGURIDAD: security definer con search_path fijo; si quien llama no es miembro activo del equipo devuelve error
--   (igual que hoy no vería nada). Solo `authenticated` puede ejecutarla (anon y public revocados). Solo lee.
--
-- QUÉ DEVUELVE: {"contacts":[…], "companies":[…], "deals":[…], "tickets":[…], "tasks":[…]} con las filas tal cual
--   (mismas columnas que select *), sin registros en la papelera salvo el propio registro pedido.
--   Las reglas de asociación son las que usa src/record.js para pintar la ficha:
--   · contacto: empresas (company_id, assoc_companies, contact_companies); negocios/tickets/tareas (contact_id o
--     assoc_contacts).
--   · empresa: contactos (company_id, assoc_companies, contact_companies); matriz y secundarias; negocios
--     (company_id, assoc_companies); tickets (companyId, assoc_companies o de sus contactos); tareas.
--   · negocio: contactos y empresas (columna + assoc_*); tickets (assoc_tickets del negocio o assoc_deals del
--     ticket); tareas (dealId o assoc_deals).
--   · ticket: contactos y empresas (columna/companyId + assoc_*); negocios (assoc_deals del ticket o assoc_tickets
--     del negocio); tareas (ticketId o assoc_tickets).
--   · tarea: contactos, empresas, negocios y tickets (contactId/companyId/dealId/ticketId + assoc_*).
-- CÓMO VOLVER ATRÁS: drop function public.record_neighborhood(text, bigint); la app vuelve sola a la carga completa.

create or replace function public._ids_of(j jsonb) returns bigint[]
language sql immutable as $$
  select coalesce(array_agg(distinct v::bigint), '{}')
  from jsonb_array_elements_text(case when jsonb_typeof(j) = 'array' then j else '[]'::jsonb end) as e(v)
  where v ~ '^[0-9]{1,18}$'
$$;

create or replace function public.record_neighborhood(p_type text, p_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r jsonb;                       -- el registro pedido
  ids_contacts bigint[] := '{}';
  ids_companies bigint[] := '{}';
  ids_deals bigint[] := '{}';
  ids_tickets bigint[] := '{}';
  ids_tasks bigint[] := '{}';
  xj jsonb := jsonb_build_array(p_id);
  xs jsonb := jsonb_build_array(p_id::text);
  num text := p_id::text;
begin
  if not public.is_team_member() then
    raise exception 'sin acceso' using errcode = '42501';
  end if;
  if p_type not in ('contacts', 'companies', 'deals', 'tickets', 'tasks') then
    raise exception 'tipo no válido: %', p_type using errcode = '22023';
  end if;

  execute format('select to_jsonb(t) from public.%I t where t.id = $1', p_type) into r using p_id;
  if r is null then
    return jsonb_build_object('contacts', '[]'::jsonb, 'companies', '[]'::jsonb, 'deals', '[]'::jsonb, 'tickets', '[]'::jsonb, 'tasks', '[]'::jsonb);
  end if;

  if p_type = 'contacts' then
    ids_contacts := array[p_id];
    ids_companies := array(select unnest(_ids_of(r->'extra'->'assoc_companies'))
                           union select (r->>'company_id')::bigint where r->>'company_id' ~ '^[0-9]+$'
                           union select company_id from contact_companies where contact_id = p_id);
    ids_deals := array(select id from deals where deleted_at is null and (contact_id = p_id or extra->'assoc_contacts' @> xj or extra->'assoc_contacts' @> xs));
    ids_tickets := array(select id from tickets where deleted_at is null and (contact_id = p_id or extra->'assoc_contacts' @> xj or extra->'assoc_contacts' @> xs));
    ids_tasks := array(select id from tasks where contact_id = p_id or extra->'assoc_contacts' @> xj or extra->'assoc_contacts' @> xs);

  elsif p_type = 'companies' then
    ids_companies := array(select p_id
                           union select (r->>'parent_company_id')::bigint where r->>'parent_company_id' ~ '^[0-9]+$'
                           union select id from companies where deleted_at is null and parent_company_id = p_id);
    ids_contacts := array(select id from contacts where deleted_at is null and (company_id = p_id or extra->'assoc_companies' @> xj or extra->'assoc_companies' @> xs)
                          union select contact_id from contact_companies where company_id = p_id);
    ids_deals := array(select id from deals where deleted_at is null and (company_id = p_id or extra->'assoc_companies' @> xj or extra->'assoc_companies' @> xs));
    ids_tickets := array(select id from tickets where deleted_at is null and (extra->>'companyId' = num or extra->'assoc_companies' @> xj or extra->'assoc_companies' @> xs)
                         union select id from tickets where deleted_at is null and contact_id = any(ids_contacts));
    ids_tasks := array(select id from tasks where extra->>'companyId' = num or extra->'assoc_companies' @> xj or extra->'assoc_companies' @> xs);

  elsif p_type = 'deals' then
    ids_deals := array[p_id];
    ids_contacts := array(select unnest(_ids_of(r->'extra'->'assoc_contacts'))
                          union select (r->>'contact_id')::bigint where r->>'contact_id' ~ '^[0-9]+$');
    ids_companies := array(select unnest(_ids_of(r->'extra'->'assoc_companies'))
                           union select (r->>'company_id')::bigint where r->>'company_id' ~ '^[0-9]+$');
    ids_tickets := array(select unnest(_ids_of(r->'extra'->'assoc_tickets'))
                         union select id from tickets where deleted_at is null and (extra->'assoc_deals' @> xj or extra->'assoc_deals' @> xs));
    ids_tasks := array(select id from tasks where extra->>'dealId' = num or extra->'assoc_deals' @> xj or extra->'assoc_deals' @> xs);

  elsif p_type = 'tickets' then
    ids_tickets := array[p_id];
    ids_contacts := array(select unnest(_ids_of(r->'extra'->'assoc_contacts'))
                          union select (r->>'contact_id')::bigint where r->>'contact_id' ~ '^[0-9]+$');
    ids_companies := array(select unnest(_ids_of(r->'extra'->'assoc_companies'))
                           union select (r->'extra'->>'companyId')::bigint where r->'extra'->>'companyId' ~ '^[0-9]+$');
    ids_deals := array(select unnest(_ids_of(r->'extra'->'assoc_deals'))
                       union select id from deals where deleted_at is null and (extra->'assoc_tickets' @> xj or extra->'assoc_tickets' @> xs));
    ids_tasks := array(select id from tasks where extra->>'ticketId' = num or extra->'assoc_tickets' @> xj or extra->'assoc_tickets' @> xs);

  else -- tasks
    ids_tasks := array[p_id];
    ids_contacts := array(select unnest(_ids_of(r->'extra'->'assoc_contacts'))
                          union select (r->>'contact_id')::bigint where r->>'contact_id' ~ '^[0-9]+$');
    ids_companies := array(select unnest(_ids_of(r->'extra'->'assoc_companies'))
                           union select (r->'extra'->>'companyId')::bigint where r->'extra'->>'companyId' ~ '^[0-9]+$');
    ids_deals := array(select unnest(_ids_of(r->'extra'->'assoc_deals'))
                       union select (r->'extra'->>'dealId')::bigint where r->'extra'->>'dealId' ~ '^[0-9]+$');
    ids_tickets := array(select unnest(_ids_of(r->'extra'->'assoc_tickets'))
                         union select (r->'extra'->>'ticketId')::bigint where r->'extra'->>'ticketId' ~ '^[0-9]+$');
  end if;

  return jsonb_build_object(
    'contacts',  (select coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]') from contacts t  where t.id = any(ids_contacts)  and (t.deleted_at is null or (p_type = 'contacts'  and t.id = p_id))),
    'companies', (select coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]') from companies t where t.id = any(ids_companies) and (t.deleted_at is null or (p_type = 'companies' and t.id = p_id))),
    'deals',     (select coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]') from deals t     where t.id = any(ids_deals)     and (t.deleted_at is null or (p_type = 'deals'     and t.id = p_id))),
    'tickets',   (select coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]') from tickets t   where t.id = any(ids_tickets)   and (t.deleted_at is null or (p_type = 'tickets'   and t.id = p_id))),
    'tasks',     (select coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]') from tasks t     where t.id = any(ids_tasks))
  );
end;
$$;

revoke all on function public.record_neighborhood(text, bigint) from public, anon;
grant execute on function public.record_neighborhood(text, bigint) to authenticated;
revoke all on function public._ids_of(jsonb) from public, anon;
grant execute on function public._ids_of(jsonb) to authenticated;

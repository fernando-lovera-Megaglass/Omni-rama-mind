-- Omni CRM · public.search_records(tipo, texto, límite, exacto): ids de los registros cuyo nombre / correo / dominio
-- contienen el texto (o lo igualan, exacto = true), ordenados por nombre, usando los índices trigram ya aplicados
-- (contacts_search_trgm, companies_search_trgm, deals_search_trgm, tickets_search_trgm).
-- Aplicar con: node scripts/aplicar-search-records.mjs --ensayo | --aplicar  (API de gestión; solo crea la función).
--
-- POR QUÉ (medido el 2026-12-29 en producción, docs/evidencia/user-arquitectura-fase-2/): desde la API (PostgREST,
--   rol authenticated bajo RLS) `name ILIKE '%mar%'` recorre la tabla entera aunque exista el índice trigram, porque
--   el operador ILIKE (texticlike) no es «leakproof» y Postgres no lo evalúa antes de la política de seguridad:
--   negocios 7,4 s y 6 939 bloques, empresas 2,0 s, contactos 0,1–3,5 s según la caché. Dentro de una función
--   security definer el plan usa el índice: negocios 0,3 s (sin ORDER BY, 2 ms), contactos 0,03 s.
-- SEGURIDAD: comprueba el MISMO permiso que las políticas «team access» (public.is_team_member()); si quien llama no
--   es miembro activo devuelve error (igual que hoy no vería nada). Solo `authenticated` puede ejecutarla. Solo lee.
-- QUÉ DEVUELVE: los ids (bigint), hasta `p_limit` (1–50), sin registros en la papelera. La app los pide después por
--   clave primaria. Con `p_exact = true` compara el texto completo (sin comodines; para «posibles duplicados»).
-- CÓMO VOLVER ATRÁS: drop function public.search_records(text, text, integer, boolean); la app vuelve sola a los
--   filtros de PostgREST (más lentos, mismo resultado).

create or replace function public.search_records(p_type text, p_q text, p_limit integer default 8, p_exact boolean default false)
returns setof bigint
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  pat text;
  lim integer := least(greatest(coalesce(p_limit, 8), 1), 50);
begin
  if not public.is_team_member() then
    raise exception 'sin acceso' using errcode = '42501';
  end if;
  if p_type not in ('contacts', 'companies', 'deals', 'tickets') then
    raise exception 'tipo no válido: %', p_type using errcode = '22023';
  end if;
  if length(trim(coalesce(p_q, ''))) = 0 then
    return;
  end if;
  -- El texto como patrón LIKE literal: \ % _ escapados; con comodines a los lados salvo en modo exacto.
  pat := replace(replace(replace(trim(p_q), '\', '\\'), '%', '\%'), '_', '\_');
  if not p_exact then
    pat := '%' || pat || '%';
  end if;
  if p_type = 'contacts' then
    return query select c.id from contacts c where c.deleted_at is null and (c.name ilike pat or c.email ilike pat) order by c.name, c.id limit lim;
  elsif p_type = 'companies' then
    return query select c.id from companies c where c.deleted_at is null and (c.name ilike pat or c.domain ilike pat) order by c.name, c.id limit lim;
  elsif p_type = 'deals' then
    return query select d.id from deals d where d.deleted_at is null and d.name ilike pat order by d.name, d.id limit lim;
  else
    return query select t.id from tickets t where t.deleted_at is null and t.name ilike pat order by t.name, t.id limit lim;
  end if;
end;
$$;

revoke all on function public.search_records(text, text, integer, boolean) from public, anon;
grant execute on function public.search_records(text, text, integer, boolean) to authenticated;

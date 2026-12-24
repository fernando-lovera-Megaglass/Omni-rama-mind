-- Omni CRM · public.my_owner_label(): el nombre de propietario (como viene de HubSpot) de quien está conectado
-- Aplicar con scripts/aplicar_my_owner_label.py (ensayo por defecto; --aplicar confirma).
--
-- POR QUÉ: las vistas «Mis contactos / Mis empresas / Mis negocios / Mis tickets» filtraban por un nombre fijo de
--   prueba («Fernando L.»). Los registros traídos de HubSpot guardan en `owner` el nombre del propietario de
--   HubSpot («Fernando Lovera», «Orlando Genaro Flores»…), que está en public.hubspot_owner_map (correo → label).
--   La app no puede leer esa tabla (RLS sin políticas para authenticated); esta función le da SOLO la fila de quien
--   llama, por el correo de su registro en public.team_members (el mismo que usa public.is_team_member()).
--
-- SEGURIDAD: security definer con search_path fijo; si quien llama no es miembro activo del equipo devuelve null.
--   Solo `authenticated` puede ejecutarla (anon y public revocados). Solo lee; no cambia tablas ni datos.
-- QUÉ DEVUELVE: el label del propietario de HubSpot (no archivado primero) cuyo correo es el de la sesión, o null.
-- CÓMO VOLVER ATRÁS: drop function public.my_owner_label(); la app vuelve a usar el nombre del perfil.

create or replace function public.my_owner_label() returns text
language sql stable security definer set search_path = public as $$
  select m.label
  from public.team_members t
  join public.hubspot_owner_map m on lower(m.email) = lower(t.email)
  where t.user_id = auth.uid() and t.active
    and coalesce(m.label, '') <> ''
  order by m.archived nulls last, m.updated_at desc nulls last
  limit 1
$$;

revoke all on function public.my_owner_label() from public, anon;
grant execute on function public.my_owner_label() to authenticated;

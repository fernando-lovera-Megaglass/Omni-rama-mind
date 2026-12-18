-- Omni CRM · Formularios (Marketing › Formularios)
-- Aplicar pegando este archivo en el SQL Editor de Supabase (o: node scripts/apply-migration.mjs supabase/forms.sql).
-- Solo CREA tablas y funciones nuevas: no modifica ni borra nada existente. Idempotente.
-- Hecho por: Orlando Genaro Flores (18-dic-2026).
--
-- forms: un formulario por fila (campos y opciones en jsonb).
-- form_submissions: cada envío, con los valores y el contacto que creó o actualizó.
-- form_views: visualizaciones por formulario y día (para «Analizar»).
--
-- La página pública del formulario (/f/?id=…) la abre cualquier visitante sin sesión. No lee las tablas: usa tres
-- funciones SECURITY DEFINER que solo exponen lo necesario de un formulario PUBLICADO:
--   public_form(id)   → nombre, campos y opciones;
--   form_view(id)     → suma una visualización del día;
--   submit_form(id, valores, pagina) → guarda el envío y crea (o completa) el contacto por su correo, con una
--                       actividad en su cronología. Así sigue funcionando cuando se aplique supabase/rls_team.sql.

create table if not exists public.forms (
  id uuid primary key default gen_random_uuid(),
  nombre text not null default '',
  tipo text not null default 'incrustado' check (tipo in ('incrustado', 'independiente')),
  estado text not null default 'borrador' check (estado in ('borrador', 'publicado', 'archivado')),
  carpeta text not null default '',
  campos jsonb not null default '[]'::jsonb,
  opciones jsonb not null default '{}'::jsonb,
  created_by text not null default '',
  updated_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  publicado_at timestamptz
);
create index if not exists forms_estado_idx on public.forms (estado, updated_at desc);

create table if not exists public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.forms (id) on delete cascade,
  valores jsonb not null default '{}'::jsonb,
  contact_id bigint,
  contacto_nuevo boolean not null default false,
  pagina text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists form_submissions_form_idx on public.form_submissions (form_id, created_at desc);

create table if not exists public.form_views (
  form_id uuid not null references public.forms (id) on delete cascade,
  dia date not null,
  n integer not null default 0,
  primary key (form_id, dia)
);

-- Misma seguridad que el resto de tablas de la app (supabase/marketing-emails.sql).
do $$
declare t text;
begin
  foreach t in array array['forms', 'form_submissions', 'form_views'] loop
    execute format('alter table public.%I enable row level security', t);
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'anon full access') then
      execute format('create policy "anon full access" on public.%I for all to anon using (true) with check (true)', t);
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'authenticated full access') then
      execute format('create policy "authenticated full access" on public.%I for all to authenticated using (true) with check (true)', t);
    end if;
  end loop;
end $$;

-- ---------- funciones de la página pública ----------
create or replace function public.public_form(p_id uuid)
returns jsonb language sql security definer set search_path = public stable as $$
  select jsonb_build_object('id', f.id, 'nombre', f.nombre, 'campos', f.campos, 'opciones', f.opciones)
  from public.forms f where f.id = p_id and f.estado = 'publicado';
$$;

create or replace function public.form_view(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.forms where id = p_id and estado = 'publicado') then return; end if;
  insert into public.form_views (form_id, dia, n) values (p_id, current_date, 1)
  on conflict (form_id, dia) do update set n = public.form_views.n + 1;
end $$;

create or replace function public.submit_form(p_id uuid, p_valores jsonb, p_pagina text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  f public.forms;
  v_email text := lower(trim(coalesce(p_valores ->> 'email', '')));
  v_first text := left(trim(coalesce(p_valores ->> 'firstname', '')), 200);
  v_last text := left(trim(coalesce(p_valores ->> 'lastname', '')), 200);
  v_contact bigint;
  v_nuevo boolean := false;
  v_sub uuid;
  k text;
begin
  select * into f from public.forms where id = p_id and estado = 'publicado';
  if not found then raise exception 'Formulario no disponible'; end if;
  -- Solo se guardan los campos que tiene el formulario, y con un tamaño razonable.
  p_valores := coalesce((select jsonb_object_agg(e.key, left(e.value, 4000)) from jsonb_each_text(coalesce(p_valores, '{}'::jsonb)) e
    where e.key in (select c ->> 'key' from jsonb_array_elements(f.campos) c)), '{}'::jsonb);
  if v_email <> '' and v_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and coalesce((f.opciones ->> 'crearContacto')::boolean, true) then
    select id into v_contact from public.contacts where lower(email) = v_email and deleted_at is null order by id limit 1;
    if v_contact is null then
      lock table public.contacts in share row exclusive mode;
      select coalesce(max(id), 0) + 1 into v_contact from public.contacts;
      insert into public.contacts (id, first, last, name, email, phone, company, job_title, city, country, lifecycle, source, created)
      values (v_contact, v_first, v_last, trim(v_first || ' ' || v_last), v_email,
        left(coalesce(p_valores ->> 'phone', ''), 60), left(coalesce(p_valores ->> 'company', ''), 200),
        left(coalesce(p_valores ->> 'jobtitle', ''), 200), left(coalesce(p_valores ->> 'city', ''), 120),
        left(coalesce(p_valores ->> 'country', ''), 120), coalesce(nullif(f.opciones ->> 'lifecycle', ''), 'Lead'), 'Formulario', now());
      v_nuevo := true;
    else
      -- Un contacto que ya existe solo se completa: no se pisa lo que ya tiene.
      update public.contacts set
        first = case when coalesce(first, '') = '' then v_first else first end,
        last = case when coalesce(last, '') = '' then v_last else last end,
        name = case when coalesce(name, '') = '' then trim(v_first || ' ' || v_last) else name end,
        phone = case when coalesce(phone, '') = '' then left(coalesce(p_valores ->> 'phone', ''), 60) else phone end,
        company = case when coalesce(company, '') = '' then left(coalesce(p_valores ->> 'company', ''), 200) else company end,
        job_title = case when coalesce(job_title, '') = '' then left(coalesce(p_valores ->> 'jobtitle', ''), 200) else job_title end,
        city = case when coalesce(city, '') = '' then left(coalesce(p_valores ->> 'city', ''), 120) else city end,
        country = case when coalesce(country, '') = '' then left(coalesce(p_valores ->> 'country', ''), 120) else country end
      where id = v_contact;
    end if;
  end if;
  insert into public.form_submissions (form_id, valores, contact_id, contacto_nuevo, pagina)
  values (p_id, p_valores, v_contact, v_nuevo, left(coalesce(p_pagina, ''), 500)) returning id into v_sub;
  if v_contact is not null then
    insert into public.activities (type, record_type, record_id, text, who, occurred_at, extra)
    values ('system', 'contacts', v_contact, 'Envió el formulario «' || f.nombre || '»', 'Formularios', now(),
      jsonb_build_object('formId', p_id, 'submissionId', v_sub, 'valores', p_valores));
  end if;
  return jsonb_build_object('ok', true, 'gracias', coalesce(f.opciones ->> 'gracias', ''), 'redirect', coalesce(f.opciones ->> 'redirect', ''));
end $$;

grant execute on function public.public_form(uuid) to anon, authenticated;
grant execute on function public.form_view(uuid) to anon, authenticated;
grant execute on function public.submit_form(uuid, jsonb, text) to anon, authenticated;

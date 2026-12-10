-- ===== Extensiones =====
create extension if not exists postgis with schema extensions;

-- ===== Perfiles y roles =====
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'citizen' check (role in ('citizen','authority')),
  display_name text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1), 'Ciudadano'))
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_authority()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'authority');
$$;

-- ===== Reportes =====
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  title text not null check (char_length(title) between 3 and 120),
  description text check (char_length(description) <= 1000),
  category text not null check (category in
    ('vivienda','edificio_publico','escuela','hospital','puente','via','muro_contencion','alcantarillado','deslizamiento','otro')),
  property_type text not null check (property_type in ('publico','privado')),
  urgency smallint not null check (urgency between 1 and 5),
  status text not null default 'abierto' check (status in ('abierto','en_revision','resuelto')),
  lat double precision not null check (lat between -5.1 and 1.6),
  lng double precision not null check (lng between -92.1 and -75.1),
  location extensions.geography(Point, 4326),
  province text,
  canton text,
  address_hint text,
  reporter_name text,
  photo_urls text[] not null default '{}',
  confirmations_count int not null default 0,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id),
  resolution_note text,
  resolution_photo_url text
);

create index if not exists reports_location_idx on public.reports using gist (location);
create index if not exists reports_status_idx on public.reports (status);
create index if not exists reports_created_idx on public.reports (created_at desc);

create or replace function public.set_report_location()
returns trigger language plpgsql set search_path = public, extensions as $$
begin
  new.location := ST_SetSRID(ST_MakePoint(new.lng, new.lat), 4326)::geography;
  return new;
end; $$;

drop trigger if exists trg_report_location on public.reports;
create trigger trg_report_location before insert or update of lat, lng on public.reports
for each row execute function public.set_report_location();

-- Anti-spam: máximo 10 reportes por usuario por hora
create or replace function public.limit_reports()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null and (
    select count(*) from public.reports
    where user_id = new.user_id and created_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Límite de reportes alcanzado. Intenta más tarde.';
  end if;
  return new;
end; $$;

drop trigger if exists trg_limit_reports on public.reports;
create trigger trg_limit_reports before insert on public.reports
for each row execute function public.limit_reports();

-- ===== Confirmaciones "Yo también lo vi" =====
create table if not exists public.report_confirmations (
  report_id uuid references public.reports(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (report_id, user_id)
);

create or replace function public.bump_confirmations()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.reports set confirmations_count = confirmations_count + 1 where id = new.report_id;
  return new;
end; $$;

drop trigger if exists trg_bump_confirmations on public.report_confirmations;
create trigger trg_bump_confirmations after insert on public.report_confirmations
for each row execute function public.bump_confirmations();

-- ===== Score de riesgo =====
create or replace function public.report_weight(p_urgency int, p_conf int, p_created timestamptz, p_status text)
returns double precision language sql stable as $$
  select case when p_status = 'resuelto' then 0::float8
  else p_urgency::float8
       * (1 + ln(1 + greatest(p_conf, 0)::float8))
       * exp(-ln(2::float8) * (extract(epoch from (now() - p_created))::float8 / 86400.0) / 7.0)
  end;
$$;

-- Puntos para el heatmap
create or replace function public.get_heatmap_points()
returns table (lat double precision, lng double precision, weight double precision)
language sql stable set search_path = public, extensions as $$
  select r.lat, r.lng, public.report_weight(r.urgency, r.confirmations_count, r.created_at, r.status)
  from public.reports r where r.status <> 'resuelto';
$$;

-- Zonas de riesgo (grilla de ~2 km), para el ranking de la autoridad
create or replace function public.get_risk_zones(cell_deg double precision default 0.02, max_zones int default 25)
returns table (
  zone_lat double precision, zone_lng double precision, risk_score double precision,
  report_count bigint, critical_count bigint, max_urgency int,
  canton text, province text, cover_photo text, report_ids uuid[]
)
language sql stable set search_path = public, extensions as $$
  with s as (
    select r.*,
      public.report_weight(r.urgency, r.confirmations_count, r.created_at, r.status) as w,
      ST_SnapToGrid(r.location::geometry, cell_deg) as cell
    from public.reports r
    where r.status <> 'resuelto'
  )
  select
    ST_Y(cell), ST_X(cell), sum(w), count(*),
    count(*) filter (where urgency >= 4), max(urgency)::int,
    mode() within group (order by canton),
    mode() within group (order by province),
    (array_agg(photo_urls[1] order by w desc) filter (where cardinality(photo_urls) > 0))[1],
    (array_agg(id order by w desc))[1:15]
  from s
  group by cell
  order by sum(w) desc
  limit max_zones;
$$;

-- Reportes cerca de un punto tocado en el heatmap (abiertos primero por peso; resueltos al final)
create or replace function public.get_reports_near(p_lat double precision, p_lng double precision,
  p_radius_m double precision default 2500, p_limit int default 15)
returns setof public.reports
language sql stable set search_path = public, extensions as $$
  select r.* from public.reports r
  where ST_DWithin(r.location, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography, p_radius_m)
  order by (r.status = 'resuelto'),
           public.report_weight(r.urgency, r.confirmations_count, r.created_at, r.status) desc,
           r.created_at desc
  limit p_limit;
$$;

-- ===== RLS =====
alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.report_confirmations enable row level security;

drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_authority());
-- (sin políticas de update: nadie se auto-asciende a autoridad)

drop policy if exists "reports public read" on public.reports;
create policy "reports public read" on public.reports for select to anon, authenticated using (true);

drop policy if exists "reports citizen insert" on public.reports;
create policy "reports citizen insert" on public.reports for insert to authenticated
  with check (user_id = auth.uid() and status = 'abierto' and resolved_at is null
              and confirmations_count = 0 and resolution_photo_url is null);

drop policy if exists "reports authority update" on public.reports;
create policy "reports authority update" on public.reports for update to authenticated
  using (public.is_authority()) with check (public.is_authority());

drop policy if exists "confirm read" on public.report_confirmations;
create policy "confirm read" on public.report_confirmations for select to anon, authenticated using (true);

drop policy if exists "confirm insert" on public.report_confirmations;
create policy "confirm insert" on public.report_confirmations for insert to authenticated
  with check (user_id = auth.uid()
    and not exists (select 1 from public.reports r where r.id = report_id and r.user_id = auth.uid()));

-- ===== Storage =====
insert into storage.buckets (id, name, public) values
  ('report-photos','report-photos', true),
  ('resolution-photos','resolution-photos', true)
on conflict (id) do nothing;

drop policy if exists "photos public read" on storage.objects;
create policy "photos public read" on storage.objects for select
  using (bucket_id in ('report-photos','resolution-photos'));

drop policy if exists "citizen upload own folder" on storage.objects;
create policy "citizen upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'report-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "authority upload resolution" on storage.objects;
create policy "authority upload resolution" on storage.objects for insert to authenticated
  with check (bucket_id = 'resolution-photos' and public.is_authority());

-- ===== Realtime =====
do $$ begin
  alter publication supabase_realtime add table public.reports;
exception when duplicate_object then null; end $$;

-- ===== Data API (proyectos Supabase desde mayo 2026) =====
-- Las tablas nuevas de public ya no quedan expuestas solas. Sin estos GRANT,
-- supabase-js responde 42501 permission denied aunque el RLS esté bien.
grant usage on schema public to anon, authenticated, service_role;

grant select on table public.profiles to authenticated, service_role;

grant select on table public.reports to anon, authenticated, service_role;
grant insert, update on table public.reports to authenticated;
grant select, insert, update, delete on table public.reports to service_role;

grant select on table public.report_confirmations to anon, authenticated, service_role;
grant insert on table public.report_confirmations to authenticated;
grant select, insert, update, delete on table public.report_confirmations to service_role;

grant execute on function public.get_heatmap_points() to anon, authenticated, service_role;
grant execute on function public.is_authority() to anon, authenticated, service_role;
grant execute on function public.report_weight(int, int, timestamptz, text) to anon, authenticated, service_role;
grant execute on function public.get_reports_near(double precision, double precision, double precision, int) to anon, authenticated, service_role;
grant execute on function public.get_risk_zones(double precision, int) to authenticated, service_role;

notify pgrst, 'reload schema';

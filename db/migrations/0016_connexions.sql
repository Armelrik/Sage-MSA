-- Statistiques de connexion : fréquentation anonyme du site et connexions aux comptes.

-- 1. Visites : une ligne par page vue. Le visiteur est un nombre tiré au hasard par le
--    navigateur et renouvelé chaque jour : on compte des visiteurs uniques par jour sans
--    pouvoir suivre quelqu'un d'un jour à l'autre. Ni adresse IP, ni compte, ni cookie.
create table if not exists site_visits (
  id bigint generated always as identity primary key,
  day date not null default current_date,
  visitor text not null check (visitor ~ '^[0-9a-f]{16}$'),
  path text not null check (length(path) between 1 and 200),
  device text not null check (device in ('mobile', 'tablette', 'ordinateur', 'application')),
  source text not null default 'direct' check (length(source) <= 100),
  created_at timestamptz not null default now()
);
create index if not exists site_visits_day on site_visits (day);
alter table site_visits enable row level security;  -- aucune politique : écriture et lecture par les fonctions
revoke all on site_visits from sage_app;

create or replace function record_visit(p_visitor text, p_path text, p_device text, p_source text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into site_visits (visitor, path, device, source) values (p_visitor, p_path, p_device, coalesce(nullif(p_source, ''), 'direct'));
  -- Conservation : 13 mois.
  if random() < 0.001 then delete from site_visits where day < current_date - 400; end if;
end $$;

-- 2. Connexions aux comptes : qui s'est connecté, quand, depuis le site ou l'application.
create table if not exists login_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references users(id) on delete cascade,
  via text not null check (via in ('site', 'application', 'inscription')),
  at timestamptz not null default now()
);
create index if not exists login_events_at on login_events (at desc);
create index if not exists login_events_user on login_events (user_id, at desc);
alter table login_events enable row level security;
revoke all on login_events from sage_app;

create or replace function record_login(p_user uuid, p_via text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into login_events (user_id, via) values (p_user, p_via);
  if random() < 0.001 then delete from login_events where at < now() - interval '400 days'; end if;
end $$;

-- 3. Tableau de bord. Chiffres agrégés pour dashboard.view ; la liste nominative des
--    dernières connexions seulement pour users.manage (gestion des comptes).
create or replace function connection_stats(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  d int := greatest(1, least(p_days, 365));
  since date := current_date - (d - 1);
  res jsonb;
begin
  if not has_perm('dashboard.view') then raise exception 'Accès réservé aux équipes MSA' using errcode = '42501'; end if;
  select jsonb_build_object(
    'days', d,
    'visits', jsonb_build_object(
      'pages', (select count(*) from site_visits where day >= since),
      'visitors', (select count(*) from (select distinct day, visitor from site_visits where day >= since) x),
      'today', (select count(distinct visitor) from site_visits where day = current_date),
      'daily', coalesce((select jsonb_agg(jsonb_build_object('day', g::date, 'visitors', coalesce(v.visitors, 0), 'pages', coalesce(v.pages, 0)) order by g)
        from generate_series(since, current_date, interval '1 day') g
        left join (select day, count(distinct visitor) visitors, count(*) pages from site_visits where day >= since group by day) v on v.day = g::date), '[]'),
      'top_pages', coalesce((select jsonb_agg(jsonb_build_object('name', path, 'n', n) order by n desc) from
        (select path, count(*) n from site_visits where day >= since group by path order by n desc limit 12) x), '[]'),
      'devices', coalesce((select jsonb_agg(jsonb_build_object('name', device, 'n', n) order by n desc) from
        (select device, count(distinct (day, visitor)) n from site_visits where day >= since group by device) x), '[]'),
      'sources', coalesce((select jsonb_agg(jsonb_build_object('name', source, 'n', n) order by n desc) from
        (select source, count(distinct (day, visitor)) n from site_visits where day >= since group by source order by n desc limit 10) x), '[]')
    ),
    'logins', jsonb_build_object(
      'total', (select count(*) from login_events where at >= since and via <> 'inscription'),
      'members', (select count(distinct user_id) from login_events where at >= since),
      'registrations', (select count(*) from login_events where at >= since and via = 'inscription'),
      'failed_24h', (select count(*) from auth_failures where key like 'e:%' and at > now() - interval '1 day'),
      'via', coalesce((select jsonb_agg(jsonb_build_object('name', via, 'n', n) order by n desc) from
        (select via, count(*) n from login_events where at >= since group by via) x), '[]'),
      'daily', coalesce((select jsonb_agg(jsonb_build_object('day', g::date, 'n', coalesce(l.n, 0)) order by g)
        from generate_series(since, current_date, interval '1 day') g
        left join (select at::date as d, count(*) n from login_events where at >= since group by 1) l on l.d = g::date), '[]'),
      'recent', case when has_perm('users.manage') then coalesce((select jsonb_agg(r order by r->>'at' desc) from (
        select jsonb_build_object('id', u.id, 'name', coalesce(nullif(p.display_name, ''), split_part(u.email, '@', 1)), 'email', u.email, 'via', l.via, 'at', l.at,
          'count', (select count(*) from login_events l2 where l2.user_id = u.id and l2.at >= since)) r
        from (select distinct on (user_id) user_id, via, at from login_events where at >= since order by user_id, at desc) l
        join users u on u.id = l.user_id left join user_profiles p on p.user_id = u.id order by l.at desc limit 50) x), '[]') else null end
    )
  ) into res;
  return res;
end $$;

revoke all on function record_visit(text, text, text, text), record_login(uuid, text), connection_stats(int) from public;
grant execute on function record_visit(text, text, text, text), record_login(uuid, text), connection_stats(int) to sage_app;

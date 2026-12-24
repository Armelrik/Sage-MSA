-- Sage MSA — sujets de prière, prédications audio, inscriptions aux programmes, dons.

-- ===========================================================================
-- 1. Sujets de prière partagés entre membres
-- ===========================================================================
insert into permissions (code, label) values ('prayer.moderate', 'Modérer les sujets de prière')
on conflict (code) do nothing;
insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r, permissions p where r.code = 'comite' and p.code = 'prayer.moderate'
on conflict do nothing;

create table if not exists prayer_requests (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references users(id) on delete cascade,
  author_name text not null,                 -- nom affiché, figé à la publication (« Anonyme » si demandé)
  is_anonymous boolean not null default false,
  church_id uuid references churches(id) on delete set null,
  category text not null default 'autre'
    check (category in ('sante','famille','travail','finances','etudes','spirituel','delivrance','autre')),
  body text not null check (char_length(body) between 10 and 1000),
  status text not null default 'publie' check (status in ('publie','masque')),
  answered_at timestamptz,                   -- « Prière exaucée » (par l'auteur)
  answer_note text check (answer_note is null or char_length(answer_note) <= 1000),
  prayer_count int not null default 0,
  report_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists prayer_requests_feed on prayer_requests (status, created_at desc);
create index if not exists prayer_requests_author on prayer_requests (author_id);

-- « Je prie pour toi » : une fois par jour et par personne.
create table if not exists prayer_intercessions (
  request_id uuid not null references prayer_requests(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  day date not null default current_date,
  created_at timestamptz not null default now(),
  primary key (request_id, user_id, day)
);

create table if not exists prayer_reports (
  request_id uuid not null references prayer_requests(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  primary key (request_id, user_id)
);

alter table prayer_requests enable row level security;
alter table prayer_intercessions enable row level security;
alter table prayer_reports enable row level security;

-- Lecture réservée aux membres connectés ; les sujets masqués ne restent visibles que pour leur auteur et la modération.
drop policy if exists prayer_read on prayer_requests;
create policy prayer_read on prayer_requests for select using (
  app_uid() is not null and (status = 'publie' or author_id = app_uid() or has_perm('prayer.moderate')));
drop policy if exists prayer_insert on prayer_requests;
create policy prayer_insert on prayer_requests for insert with check (author_id = app_uid() and status = 'publie');
drop policy if exists prayer_update on prayer_requests;
create policy prayer_update on prayer_requests for update
  using (author_id = app_uid() or has_perm('prayer.moderate'))
  with check (author_id = app_uid() or has_perm('prayer.moderate'));
drop policy if exists prayer_delete on prayer_requests;
create policy prayer_delete on prayer_requests for delete using (author_id = app_uid() or has_perm('prayer.moderate'));

drop policy if exists intercession_own on prayer_intercessions;
create policy intercession_own on prayer_intercessions for all using (user_id = app_uid()) with check (user_id = app_uid());
drop policy if exists report_own on prayer_reports;
create policy report_own on prayer_reports for all
  using (user_id = app_uid() or has_perm('prayer.moderate')) with check (user_id = app_uid());

grant select, insert, update, delete on prayer_requests to sage_app;
grant select, insert, delete on prayer_intercessions, prayer_reports to sage_app;

-- L'auteur ne peut pas modifier lui-même les compteurs ni démasquer un sujet masqué par la modération.
create or replace function prayer_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if current_setting('app.prayer_system', true) = '1' then return new; end if;
  if not has_perm('prayer.moderate') then
    new.prayer_count := old.prayer_count;
    new.report_count := old.report_count;
    new.author_id := old.author_id;
    new.author_name := old.author_name;
    if old.status = 'masque' then new.status := 'masque'; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists prayer_guard on prayer_requests;
create trigger prayer_guard before update on prayer_requests for each row execute function prayer_guard();

insert into notification_types (code, label, default_enabled) values
  ('priere', 'On prie pour mes sujets de prière', true),
  ('rappel_programme', 'Rappels des programmes auxquels je participe', true)
on conflict (code) do nothing;

-- Compteurs et notification à l'auteur (une par jour au plus).
create or replace function on_intercession() returns trigger language plpgsql security definer set search_path = public as $$
declare r prayer_requests;
begin
  perform set_config('app.prayer_system', '1', true);
  update prayer_requests set prayer_count = prayer_count + 1 where id = new.request_id returning * into r;
  perform set_config('app.prayer_system', '', true);
  if r.author_id <> new.user_id then
    insert into notifications (user_id, type_code, title, body, href, dedupe_key)
    select r.author_id, 'priere', 'On prie pour vous 🙏',
           'Des membres du réseau prient pour votre sujet de prière.', '/priere/' || r.id, 'priere:' || r.id || ':' || new.day
    where exists (select 1 from user_notification_preferences p where p.user_id = r.author_id and p.type_code = 'priere' and p.in_app)
       or not exists (select 1 from user_notification_preferences p where p.user_id = r.author_id and p.type_code = 'priere')
    on conflict (user_id, dedupe_key) do nothing;
  end if;
  return null;
end $$;
drop trigger if exists intercession_count on prayer_intercessions;
create trigger intercession_count after insert on prayer_intercessions for each row execute function on_intercession();

-- 3 signalements : le sujet est masqué en attendant la modération.
create or replace function on_prayer_report() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform set_config('app.prayer_system', '1', true);
  update prayer_requests set report_count = report_count + 1,
         status = case when report_count + 1 >= 3 then 'masque' else status end
   where id = new.request_id;
  perform set_config('app.prayer_system', '', true);
  return null;
end $$;
drop trigger if exists prayer_report_count on prayer_reports;
create trigger prayer_report_count after insert on prayer_reports for each row execute function on_prayer_report();

-- ===========================================================================
-- 2. Prédications audio : un fichier MP3 (ou autre) hébergé en https
-- ===========================================================================
alter table video_clips add column if not exists audio_url text;
alter table video_clips drop constraint if exists video_clips_audio_url_check;
alter table video_clips add constraint video_clips_audio_url_check check (audio_url is null or audio_url ~ '^(https://|/api/media/)');

-- ===========================================================================
-- 3. Inscriptions aux programmes
-- ===========================================================================
alter table events add column if not exists registration_open boolean not null default false;
alter table events add column if not exists capacity int check (capacity is null or capacity > 0);
alter table events add column if not exists max_seats smallint not null default 5 check (max_seats between 1 and 20);

create table if not exists event_registrations (
  event_id uuid not null references events(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  seats smallint not null default 1 check (seats between 1 and 20),
  name text not null,                        -- figé à l'inscription, pour la liste des inscrits
  phone text check (phone is null or char_length(phone) <= 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
alter table event_registrations enable row level security;
drop policy if exists registration_read on event_registrations;
create policy registration_read on event_registrations for select using (user_id = app_uid() or has_perm('events.manage'));
drop policy if exists registration_write on event_registrations;
create policy registration_write on event_registrations for insert with check (user_id = app_uid());
drop policy if exists registration_update on event_registrations;
create policy registration_update on event_registrations for update using (user_id = app_uid()) with check (user_id = app_uid());
drop policy if exists registration_delete on event_registrations;
create policy registration_delete on event_registrations for delete using (user_id = app_uid() or has_perm('events.manage'));
grant select, insert, update, delete on event_registrations to sage_app;

-- Places réservées (lisible par tous, sans révéler qui est inscrit).
create or replace function event_seats_taken(p_event uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(seats), 0)::int from event_registrations where event_id = p_event
$$;
grant execute on function event_seats_taken(uuid) to sage_app;

-- Contrôles à l'inscription : ouverte, programme pas encore terminé, places disponibles.
create or replace function registration_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare e events; taken int;
begin
  select * into e from events where id = new.event_id;
  if not e.registration_open or e.status in ('termine','annule') or coalesce(e.ends_at, e.starts_at) < now() then
    raise exception 'Les inscriptions sont fermées pour ce programme.';
  end if;
  if new.seats > e.max_seats then
    raise exception 'Au plus % place(s) par inscription.', e.max_seats;
  end if;
  if e.capacity is not null then
    perform pg_advisory_xact_lock(hashtext(new.event_id::text));
    select coalesce(sum(seats), 0) into taken from event_registrations
     where event_id = new.event_id and user_id <> new.user_id;
    if taken + new.seats > e.capacity then
      raise exception 'Complet : il reste % place(s).', greatest(e.capacity - taken, 0);
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists registration_guard on event_registrations;
create trigger registration_guard before insert or update on event_registrations for each row execute function registration_guard();

-- Rappels : la veille et le jour même, pour les inscrits (appelé par la tâche quotidienne).
create or replace function create_event_reminders(p_day date) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into notifications (user_id, type_code, title, body, href, dedupe_key)
  select r.user_id, 'rappel_programme',
         case when (e.starts_at at time zone 'Africa/Abidjan')::date = p_day then 'Aujourd''hui : ' else 'Demain : ' end || e.name,
         'À ' || to_char(e.starts_at at time zone 'Africa/Abidjan', 'HH24"h"MI') || coalesce(nullif(' · ' || e.venue, ' · '), '') || ', ' || e.city,
         '/programmes/' || e.slug,
         'rappel:' || e.id || ':' || ((e.starts_at at time zone 'Africa/Abidjan')::date - p_day)
  from event_registrations r
  join events e on e.id = r.event_id and e.status not in ('termine','annule')
  where (e.starts_at at time zone 'Africa/Abidjan')::date in (p_day, p_day + 1)
    and not exists (select 1 from user_notification_preferences p
                     where p.user_id = r.user_id and p.type_code = 'rappel_programme' and not p.in_app)
  on conflict (user_id, dedupe_key) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function create_event_reminders(date) from public;

-- Les rappels partent aussi en push dès que l'inscrit a un appareil enregistré
-- (préférence créée à l'inscription si elle n'existe pas encore).
create or replace function registration_default_pref() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into user_notification_preferences (user_id, type_code, church_id, in_app, push, email)
  select new.user_id, 'rappel_programme', null, true, true, false
  where not exists (select 1 from user_notification_preferences p where p.user_id = new.user_id and p.type_code = 'rappel_programme');
  return null;
end $$;
drop trigger if exists registration_default_pref on event_registrations;
create trigger registration_default_pref after insert on event_registrations for each row execute function registration_default_pref();

-- ===========================================================================
-- 4. Réglages du site (dons)
-- ===========================================================================
create table if not exists site_settings (
  key text primary key,
  value jsonb not null default '{}',
  updated_by uuid references users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table site_settings enable row level security;
drop policy if exists settings_read on site_settings;
create policy settings_read on site_settings for select using (true);
drop policy if exists settings_write on site_settings;
create policy settings_write on site_settings for all using (has_perm('platform.configure')) with check (has_perm('platform.configure'));
grant select, insert, update, delete on site_settings to sage_app;


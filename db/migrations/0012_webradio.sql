-- Webradio MSA : une grille de pistes audio (prédications, louange, enseignements,
-- prières) diffusée en boucle. Tout le monde entend la même chose au même moment :
-- la position est calculée à partir de l'heure de début de la grille.

insert into permissions (code, label) values ('radio.manage', 'Programmer la webradio')
on conflict (code) do nothing;
insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r, permissions p
where r.code in ('media', 'comite') and p.code = 'radio.manage'
on conflict do nothing;

create table if not exists radio_settings (
  id boolean primary key default true check (id),
  name text not null default 'Radio MSA' check (length(name) between 1 and 80),
  tagline text not null default '' check (length(tagline) <= 200),
  on_air boolean not null default false,
  -- Début de la boucle : déplacé à chaque changement de grille pour que la piste en cours continue.
  epoch timestamptz not null default now(),
  updated_by uuid references users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into radio_settings (id) values (true) on conflict do nothing;

create table if not exists radio_tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 200),
  artist text not null default '' check (length(artist) <= 120),
  kind text not null default 'predication' check (kind in ('predication', 'louange', 'enseignement', 'priere', 'temoignage', 'annonce')),
  audio_url text not null check (audio_url ~ '^(https://\S+|/api/media/[0-9a-f-]{36})$'),
  duration_seconds int not null check (duration_seconds between 5 and 6 * 3600),
  clip_id uuid references video_clips(id) on delete set null,
  position int not null default 0,
  active boolean not null default true,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists radio_tracks_order on radio_tracks (position, created_at) where active;
drop trigger if exists radio_tracks_updated_at on radio_tracks;
create trigger radio_tracks_updated_at before update on radio_tracks for each row execute function set_updated_at();

alter table radio_settings enable row level security;
alter table radio_tracks enable row level security;
drop policy if exists radio_settings_read on radio_settings;
create policy radio_settings_read on radio_settings for select using (true);
drop policy if exists radio_settings_write on radio_settings;
create policy radio_settings_write on radio_settings for update using (has_perm('radio.manage')) with check (has_perm('radio.manage'));
-- Le public ne voit que la grille diffusée (pistes actives, antenne ouverte).
drop policy if exists radio_tracks_read on radio_tracks;
create policy radio_tracks_read on radio_tracks for select
  using (has_perm('radio.manage') or (active and exists (select 1 from radio_settings s where s.on_air)));
drop policy if exists radio_tracks_write on radio_tracks;
create policy radio_tracks_write on radio_tracks for all using (has_perm('radio.manage')) with check (has_perm('radio.manage'));
grant select, update on radio_settings to sage_app;
grant select, insert, update, delete on radio_tracks to sage_app;

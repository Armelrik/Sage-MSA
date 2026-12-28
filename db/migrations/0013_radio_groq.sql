-- Webradio : analyse des pistes par Groq (nom, balises, extrait transcrit) et
-- programmation automatique par thème ou par série.

alter table radio_tracks add column if not exists theme text check (theme is null or length(theme) <= 60);
alter table radio_tracks add column if not exists series text check (series is null or length(series) <= 120);
alter table radio_tracks add column if not exists series_part int check (series_part is null or series_part between 1 and 999);
alter table radio_tracks add column if not exists summary text check (summary is null or length(summary) <= 600);
alter table radio_tracks add column if not exists excerpt text check (excerpt is null or length(excerpt) <= 6000);
alter table radio_tracks add column if not exists ai_status text not null default 'aucune' check (ai_status in ('aucune', 'analysee', 'erreur'));
alter table radio_tracks add column if not exists ai_at timestamptz;
create unique index if not exists radio_tracks_url on radio_tracks (audio_url);

alter table radio_settings add column if not exists program_mode text not null default 'manuel' check (program_mode in ('manuel', 'theme', 'serie'));

-- Longs fichiers audio stockés dans Neon, découpés en morceaux de 3 Mo (une
-- requête Vercel reste sous 4,5 Mo, à l'envoi comme à l'écoute).
alter table media_assets drop constraint if exists media_assets_size_bytes_check;
alter table media_assets add constraint media_assets_size_bytes_check
  check (size_bytes is null or size_bytes <= 5 * 1024 * 1024 or (kind = 'audio' and size_bytes <= 300 * 1024 * 1024));
alter table media_assets add column if not exists chunked boolean not null default false;
alter table media_assets add column if not exists complete boolean not null default true;

create table if not exists media_chunks (
  media_id uuid not null references media_assets(id) on delete cascade,
  n int not null check (n between 0 and 199),
  data bytea not null check (length(data) between 1 and 3 * 1024 * 1024),
  primary key (media_id, n)
);
-- Pas de compression (l'audio est déjà compressé) : lecture partielle plus rapide.
alter table media_chunks alter column data set storage external;
alter table media_chunks enable row level security;
drop policy if exists media_chunks_read on media_chunks;
create policy media_chunks_read on media_chunks for select
  using (exists (select 1 from media_assets m where m.id = media_id and (m.complete or m.uploaded_by = app_uid())));
drop policy if exists media_chunks_write on media_chunks;
create policy media_chunks_write on media_chunks for insert
  with check (has_perm('radio.manage') and exists (select 1 from media_assets m where m.id = media_id and m.uploaded_by = app_uid() and m.chunked and not m.complete));
drop policy if exists media_chunks_retry on media_chunks;
create policy media_chunks_retry on media_chunks for delete
  using (exists (select 1 from media_assets m where m.id = media_id and m.uploaded_by = app_uid() and not m.complete));
grant select, insert, delete on media_chunks to sage_app;

-- Le programmateur de la radio peut déposer des fichiers publics, et clore son envoi.
drop policy if exists media_owner_insert on media_assets;
create policy media_owner_insert on media_assets for insert with check (
  uploaded_by = app_uid()
  and (is_private or has_perm('media.manage') or has_perm('events.manage') or has_perm('magazine.manage') or has_perm('news.write') or has_perm('radio.manage')));
drop policy if exists media_upload_finish on media_assets;
create policy media_upload_finish on media_assets for update
  using (uploaded_by = app_uid() and chunked and not complete)
  with check (uploaded_by = app_uid() and chunked);

-- Sage MSA — schéma PostgreSQL (Neon)
-- Identifiants UUID, horodatage created_at / updated_at sur toutes les tables.

create extension if not exists pgcrypto;
create extension if not exists unaccent;
create extension if not exists pg_trgm;

create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------------------
-- Utilisateurs et sécurité
-- ---------------------------------------------------------------------------
create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  password_hash text not null,
  email_verified_at timestamptz,
  disabled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table churches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  country text not null,
  city text not null,
  description text not null default '',
  logo_url text,
  leader text,
  public_contact text,
  is_main boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table user_profiles (
  user_id uuid primary key references users(id) on delete cascade,
  display_name text not null,
  phone text,
  church_id uuid references churches(id) on delete set null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table roles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,           -- super_admin, comite, media, editorial, contributeur
  label text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,           -- testimony.publish, news.publish…
  label text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table role_permissions (
  role_id uuid not null references roles(id) on delete cascade,
  permission_id uuid not null references permissions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

create table user_roles (
  user_id uuid not null references users(id) on delete cascade,
  role_id uuid not null references roles(id) on delete cascade,
  editorial_level text check (editorial_level in ('redacteur','editeur','responsable')),
  granted_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

create table user_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('web_push','fcm','apns')),
  endpoint text not null,
  keys jsonb,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references users(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id uuid,
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on audit_logs (entity, entity_id);

-- ---------------------------------------------------------------------------
-- Réseau MSA : programmes, sessions, intervenants
-- ---------------------------------------------------------------------------
create table speakers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  role text not null default '',
  photo_url text,
  bio text not null default '',
  ministry text not null default '',
  organization text,
  country text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create type event_type as enum ('culte','veillee','convention','conference','seminaire','retraite','service_prophetique','invitation_exterieure','autre');
create type event_status as enum ('annonce','en_cours','termine','annule');

create table events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  series text,
  theme text,
  type event_type not null,
  description text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz,
  country text not null,
  city text not null,
  venue text not null default '',
  church_id uuid references churches(id) on delete set null, -- facultatif : programmes extérieurs
  poster_url text,
  status event_status not null default 'annonce',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create index on events (starts_at desc);
create index on events (church_id);

create table event_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  label text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table event_organizers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  church_id uuid references churches(id),
  external_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (church_id is not null or external_name is not null)
);

create table event_speakers (
  event_id uuid not null references events(id) on delete cascade,
  speaker_id uuid not null references speakers(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, speaker_id)
);

-- ---------------------------------------------------------------------------
-- Bible : référentiel canonique indépendant des traductions
-- ---------------------------------------------------------------------------
create table bible_books (
  id smallint primary key,             -- ordre canonique 1..66
  osis text not null unique,
  slug text not null unique,
  name_fr text not null,
  abbr_fr text not null,
  testament text not null check (testament in ('AT','NT')),
  chapters smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table bible_versions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  language text not null default 'fr',
  license text not null,
  licensed boolean not null default false,   -- n'est affichée que si la licence est obtenue
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Un verset canonique = (livre, chapitre, verset). Le texte est par traduction.
create table bible_verses (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references bible_versions(id) on delete cascade,
  book_id smallint not null references bible_books(id),
  chapter smallint not null,
  verse smallint not null,
  text text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, book_id, chapter, verse)
);
create index bible_verses_fts on bible_verses using gin (to_tsvector('french', text));

-- Type commun pour les associations de versets (référence canonique + plage)
create type verse_association as enum ('predication','service_prophetique','personnel','priere','a_posteriori','autre');

-- ---------------------------------------------------------------------------
-- Témoignages
-- ---------------------------------------------------------------------------
create type testimony_status as enum ('brouillon','soumis','en_verification','complement_demande','en_attente_decision','valide','publie','rejete','archive');
create type testimony_qualification as enum ('soumis','verifie','documente','publie');

create table categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  position int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table testimonies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text not null default '',
  story jsonb not null default '{}',   -- { situation, circonstances, deroulement, resultat } ou paragraphes
  contributor_id uuid references users(id) on delete set null,
  contributor_name text not null,
  contributor_email text not null,
  contributor_phone text,
  public_name text not null,
  is_anonymous boolean not null default false,
  church_id uuid references churches(id) on delete set null,
  event_id uuid references events(id) on delete set null,
  speaker_id uuid references speakers(id) on delete set null,
  event_date date,
  event_place text,
  result_date date,
  status testimony_status not null default 'brouillon',
  qualification testimony_qualification not null default 'soumis',
  is_sensitive boolean not null default false, -- santé / situation personnelle : protection renforcée
  submitted_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on testimonies (status, published_at desc);
create index on testimonies (church_id);
create index on testimonies (event_id);
create index testimonies_search on testimonies using gin (to_tsvector('french', title || ' ' || summary));

create table testimony_categories (
  testimony_id uuid not null references testimonies(id) on delete cascade,
  category_id uuid not null references categories(id) on delete cascade,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (testimony_id, category_id)
);

create table moderation_history (
  id uuid primary key default gen_random_uuid(),
  testimony_id uuid not null references testimonies(id) on delete cascade,
  actor_id uuid references users(id) on delete set null,
  from_status testimony_status,
  to_status testimony_status not null,
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table consent_records (
  id uuid primary key default gen_random_uuid(),
  testimony_id uuid not null references testimonies(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  publication boolean not null,
  media_usage boolean not null,
  public_name_choice text not null,
  privacy_policy_version text not null,
  ip_hash text,
  user_agent text,
  withdrawn_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table media_assets (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('image','video','audio','document')),
  url text not null,
  storage_key text,
  is_private boolean not null default true,  -- justificatifs : jamais publics par défaut
  is_medical_proof boolean not null default false,
  uploaded_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not (is_medical_proof and not is_private))
);

create table testimony_media (
  testimony_id uuid not null references testimonies(id) on delete cascade,
  media_id uuid not null references media_assets(id) on delete cascade,
  caption text,
  created_at timestamptz not null default now(),
  primary key (testimony_id, media_id)
);

create table testimony_verses (
  id uuid primary key default gen_random_uuid(),
  testimony_id uuid not null references testimonies(id) on delete cascade,
  book_id smallint not null references bible_books(id),
  chapter smallint not null,
  verse_start smallint not null,
  verse_end smallint,
  version_id uuid references bible_versions(id),
  association verse_association not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (verse_end is null or verse_end >= verse_start)
);
create index on testimony_verses (book_id, chapter);

-- ---------------------------------------------------------------------------
-- Médias : vidéos sources et extraits
-- ---------------------------------------------------------------------------
create table video_sources (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  platform text not null check (platform in ('youtube','facebook','hosted','autre')),
  title text,
  duration_seconds int,
  hosted_media_id uuid references media_assets(id),
  event_id uuid references events(id) on delete set null,
  session_id uuid references event_sessions(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table video_clips (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  source_id uuid not null references video_sources(id) on delete cascade,
  title text not null,
  description text not null default '',
  kind text not null,
  start_seconds int not null default 0 check (start_seconds >= 0),
  end_seconds int,
  duration_seconds int generated always as (end_seconds - start_seconds) stored,
  is_full_video boolean not null default false,
  cover_url text,
  speaker_id uuid references speakers(id) on delete set null,
  church_id uuid references churches(id) on delete set null,
  event_id uuid references events(id) on delete set null,
  recorded_on date,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_seconds is null or end_seconds > start_seconds)
);

create table testimony_clip_relations (
  testimony_id uuid not null references testimonies(id) on delete cascade,
  clip_id uuid not null references video_clips(id) on delete cascade,
  proposed_by_contributor boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (testimony_id, clip_id)
);

create table sermon_verses (
  id uuid primary key default gen_random_uuid(),
  clip_id uuid not null references video_clips(id) on delete cascade,
  book_id smallint not null references bible_books(id),
  chapter smallint not null,
  verse_start smallint not null,
  verse_end smallint,
  at_seconds int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on sermon_verses (book_id, chapter);

create table event_media (
  event_id uuid not null references events(id) on delete cascade,
  media_id uuid not null references media_assets(id) on delete cascade,
  role text not null default 'photo' check (role in ('affiche','photo','video')),
  created_at timestamptz not null default now(),
  primary key (event_id, media_id)
);

-- ---------------------------------------------------------------------------
-- Méditation (données privées par défaut)
-- ---------------------------------------------------------------------------
create table user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  book_id smallint not null references bible_books(id),
  chapter smallint not null,
  verse smallint not null,
  body text not null,
  highlight_color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table user_meditations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  meditated_on date not null default current_date,
  mode text not null default 'soap' check (mode in ('soap','libre')),
  passages jsonb not null default '[]',
  scripture text,
  observation text,
  application text,
  prayer text,
  free_text text,
  resolutions text,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table user_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  book_id smallint not null references bible_books(id),
  chapter smallint not null,
  verse smallint,
  label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table memorization_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table memorization_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references memorization_lists(id) on delete cascade,
  book_id smallint not null references bible_books(id),
  chapter smallint not null,
  verse_start smallint not null,
  verse_end smallint,
  version_id uuid references bible_versions(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create type mastery_level as enum ('nouveau','apprentissage','a_reviser','maitrise');

create table memorization_progress (
  item_id uuid primary key references memorization_list_items(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  ease numeric(4,2) not null default 2.5,
  interval_days int not null default 0,
  repetitions int not null default 0,
  lapses int not null default 0,
  level mastery_level not null default 'nouveau',
  due_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on memorization_progress (user_id, due_at);

create table reading_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  owner_id uuid references users(id) on delete cascade, -- null = plan officiel
  total_days int not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table reading_plan_days (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references reading_plans(id) on delete cascade,
  day int not null,
  readings jsonb not null,  -- [{book, chapter, verseStart?, verseEnd?}]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (plan_id, day)
);

create table user_reading_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  plan_id uuid not null references reading_plans(id) on delete cascade,
  started_on date not null default current_date,
  completed_days int[] not null default '{}',
  reminders boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, plan_id)
);

-- ---------------------------------------------------------------------------
-- News MSA et BDM Magazine
-- ---------------------------------------------------------------------------
create table news_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create type news_status as enum ('brouillon','programme','publie','archive');

create table news_articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  body text not null default '',
  image_url text,
  category_id uuid references news_categories(id),
  author_id uuid references users(id) on delete set null,
  author_label text not null default 'Équipe éditoriale MSA',
  church_id uuid references churches(id) on delete set null,
  event_id uuid references events(id) on delete set null,
  status news_status not null default 'brouillon',
  featured boolean not null default false,
  scheduled_for timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on news_articles (status, published_at desc);

create table news_media (
  article_id uuid not null references news_articles(id) on delete cascade,
  media_id uuid not null references media_assets(id) on delete cascade,
  position int not null default 0,
  created_at timestamptz not null default now(),
  primary key (article_id, media_id)
);

create table magazine_publications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  issue_label text not null,
  published_on date not null,
  description text not null default '',
  cover_url text,
  external_url text not null,
  source text not null default 'manuel' check (source in ('manuel','rss','api')),
  external_guid text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------
create table notification_types (
  code text primary key,     -- temoignage, extrait, news, programme, bdm, plan_lecture, meditation, memorisation, moderation
  label text not null,
  default_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  type_code text not null references notification_types(code),
  title text not null,
  body text not null default '',
  href text not null default '/',
  dedupe_key text not null,  -- ex. temoignage:<id> — empêche les doublons
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index on notifications (user_id, created_at desc);

create table user_notification_preferences (
  user_id uuid not null references users(id) on delete cascade,
  type_code text not null references notification_types(code),
  church_id uuid references churches(id) on delete cascade, -- null = tout le réseau
  in_app boolean not null default true,
  push boolean not null default false,
  email boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index on user_notification_preferences (user_id, type_code, coalesce(church_id, '00000000-0000-0000-0000-000000000000'));

create table notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references notifications(id) on delete cascade,
  channel text not null check (channel in ('push','email')),
  status text not null default 'en_attente' check (status in ('en_attente','envoye','echec')),
  attempts int not null default 0,
  sent_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (notification_id, channel)
);

-- ---------------------------------------------------------------------------
-- Interactions
-- ---------------------------------------------------------------------------
create table favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  entity text not null check (entity in ('testimony','clip','news','verse','meditation','event')),
  entity_key text not null,  -- uuid ou clé canonique de verset (ex. Mark.5.34)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, entity, entity_key)
);

create table share_events (
  id uuid primary key default gen_random_uuid(),
  entity text not null,
  entity_key text not null,
  channel text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table view_events (
  id uuid primary key default gen_random_uuid(),
  entity text not null,
  entity_key text not null,
  user_id uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on view_events (entity, entity_key);

-- Triggers updated_at sur toutes les tables qui possèdent la colonne
do $$
declare t text;
begin
  for t in select table_name from information_schema.columns
           where table_schema = 'public' and column_name = 'updated_at'
  loop
    execute format('create trigger %I before update on %I for each row execute function set_updated_at()', t || '_updated_at', t);
  end loop;
end $$;

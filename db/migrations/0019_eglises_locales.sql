-- Sage MSA — Espace des églises locales : un responsable, rattaché à une ou plusieurs
-- églises, propose des programmes et des annonces pour son église ; le comité les
-- valide (publication automatique comme programme ou news) ou les refuse avec un mot.

insert into roles (code, label) values ('responsable_eglise', 'Responsable d''église locale') on conflict (code) do nothing;
insert into permissions (code, label) values
  ('church.submit', 'Proposer des programmes et annonces pour son église'),
  ('church.review', 'Valider les propositions des églises locales')
on conflict (code) do nothing;
insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r, permissions p
where (r.code, p.code) in (('responsable_eglise', 'church.submit'), ('responsable_eglise', 'testimony.submit'), ('comite', 'church.review'))
on conflict do nothing;

-- Églises confiées à un responsable.
create table if not exists church_managers (
  user_id uuid not null references users(id) on delete cascade,
  church_id uuid not null references churches(id) on delete cascade,
  granted_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, church_id)
);
alter table church_managers enable row level security;
drop policy if exists cm_read on church_managers;
create policy cm_read on church_managers for select using (user_id = app_uid() or has_perm('users.manage') or has_perm('church.review'));
drop policy if exists cm_write on church_managers;
create policy cm_write on church_managers for all using (has_perm('users.manage')) with check (has_perm('users.manage'));
grant select, insert, update, delete on church_managers to sage_app;

create or replace function manages_church(p_church uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select has_perm('church.submit') and exists (select 1 from church_managers m where m.user_id = app_uid() and m.church_id = p_church)
$$;
grant execute on function manages_church(uuid) to sage_app;

-- Propositions.
create table if not exists church_submissions (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references churches(id) on delete cascade,
  kind text not null check (kind in ('programme', 'annonce')),
  status text not null default 'soumis' check (status in ('soumis', 'publie', 'refuse', 'retire')),
  title text not null check (char_length(title) between 3 and 200),
  subtitle text not null default '' check (char_length(subtitle) <= 300),
  body text not null default '' check (char_length(body) <= 8000),
  event_type event_type,
  starts_at timestamptz,
  ends_at timestamptz,
  venue text not null default '' check (char_length(venue) <= 200),
  city text not null default '' check (char_length(city) <= 100),
  submitted_by uuid references users(id) on delete set null,
  review_note text not null default '' check (char_length(review_note) <= 1000),
  reviewed_by uuid references users(id) on delete set null,
  reviewed_at timestamptz,
  event_id uuid references events(id) on delete set null,
  news_id uuid references news_articles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind <> 'programme' or (starts_at is not null and event_type is not null)),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);
create index if not exists church_submissions_queue on church_submissions (status, created_at desc);
create index if not exists church_submissions_church on church_submissions (church_id, created_at desc);

alter table church_submissions enable row level security;
drop policy if exists cs_read on church_submissions;
create policy cs_read on church_submissions for select using (manages_church(church_id) or has_perm('church.review'));
drop policy if exists cs_insert on church_submissions;
create policy cs_insert on church_submissions for insert with check (manages_church(church_id) and submitted_by = app_uid() and status = 'soumis');
drop policy if exists cs_update on church_submissions;
create policy cs_update on church_submissions for update using (manages_church(church_id)) with check (manages_church(church_id));
drop policy if exists cs_delete on church_submissions;
create policy cs_delete on church_submissions for delete using (manages_church(church_id) and status <> 'publie');
grant select, insert, update, delete on church_submissions to sage_app;

-- Le responsable modifie ou retire sa proposition tant qu'elle attend ; la décision
-- passe uniquement par review_church_submission().
create or replace function church_submission_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if current_setting('app.church_review', true) = '1' then new.updated_at := now(); return new; end if;
  if old.status <> 'soumis' then raise exception 'Cette proposition a déjà été traitée' using errcode = '42501'; end if;
  if new.status not in ('soumis', 'retire') then raise exception 'Seul le comité valide une proposition' using errcode = '42501'; end if;
  new.church_id := old.church_id; new.kind := old.kind; new.submitted_by := old.submitted_by;
  new.review_note := old.review_note; new.reviewed_by := old.reviewed_by; new.reviewed_at := old.reviewed_at;
  new.event_id := old.event_id; new.news_id := old.news_id; new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists church_submission_guard on church_submissions;
create trigger church_submission_guard before update on church_submissions for each row execute function church_submission_guard();

-- Nouvelle proposition : prévenir les personnes qui valident.
create or replace function on_church_submission() returns trigger language plpgsql security definer set search_path = public as $$
declare church_name text;
begin
  select name into church_name from churches where id = new.church_id;
  insert into notifications (user_id, type_code, title, body, href, dedupe_key)
  select distinct ur.user_id, 'moderation', 'Proposition de ' || church_name,
         case new.kind when 'programme' then 'Programme : ' else 'Annonce : ' end || new.title,
         '/admin/eglises-locales', 'eglise:' || new.id
  from user_roles ur join role_permissions rp on rp.role_id = ur.role_id join permissions p on p.id = rp.permission_id
  join users u on u.id = ur.user_id and u.disabled_at is null
  where p.code = 'church.review'
  on conflict (user_id, dedupe_key) do nothing;
  return null;
end $$;
drop trigger if exists church_submission_notify on church_submissions;
create trigger church_submission_notify after insert on church_submissions for each row execute function on_church_submission();

-- Identifiant d'URL lisible à partir d'un titre (accents retirés), rendu unique.
create or replace function slug_from(p_text text, p_suffix text) returns text language sql immutable as $$
  select trim(both '-' from left(regexp_replace(translate(replace(replace(lower(p_text), 'œ', 'oe'), 'æ', 'ae'),
    'àâäáãåçéèêëíìîïñóòôöõúùûüýÿ', 'aaaaaaceeeeiiiinooooouuuuyy'),
    '[^a-z0-9]+', '-', 'g'), 80)) || '-' || p_suffix
$$;

-- Décision du comité : publication (programme annoncé ou news publiée) ou refus.
create or replace function review_church_submission(p_id uuid, p_decision text, p_note text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare s church_submissions; c churches; new_id uuid;
begin
  if not has_perm('church.review') then raise exception 'Action non autorisée' using errcode = '42501'; end if;
  if p_decision not in ('publier', 'refuser') then raise exception 'Décision inconnue' using errcode = '22023'; end if;
  select * into s from church_submissions where id = p_id for update;
  if s.id is null or s.status <> 'soumis' then raise exception 'Cette proposition a déjà été traitée' using errcode = '42501'; end if;
  select * into c from churches where id = s.church_id;
  perform set_config('app.church_review', '1', true);
  if p_decision = 'publier' then
    if s.kind = 'programme' then
      insert into events (slug, name, type, description, starts_at, ends_at, country, city, venue, church_id, status)
      values (slug_from(s.title, left(replace(s.id::text, '-', ''), 6)), s.title, s.event_type, s.body, s.starts_at, s.ends_at,
              c.country, coalesce(nullif(s.city, ''), c.city), s.venue, s.church_id, 'annonce')
      returning id into new_id;
      update church_submissions set status = 'publie', event_id = new_id, reviewed_by = app_uid(), reviewed_at = now(), review_note = coalesce(p_note, '') where id = p_id;
    else
      insert into news_articles (slug, title, subtitle, body, church_id, author_id, author_label, status, published_at)
      values (slug_from(s.title, left(replace(s.id::text, '-', ''), 6)), s.title, s.subtitle, s.body, s.church_id, s.submitted_by, c.name, 'publie', now())
      returning id into new_id;
      update church_submissions set status = 'publie', news_id = new_id, reviewed_by = app_uid(), reviewed_at = now(), review_note = coalesce(p_note, '') where id = p_id;
    end if;
  else
    update church_submissions set status = 'refuse', reviewed_by = app_uid(), reviewed_at = now(), review_note = coalesce(p_note, '') where id = p_id;
  end if;
  perform set_config('app.church_review', '', true);
  if s.submitted_by is not null then
    insert into notifications (user_id, type_code, title, body, href, dedupe_key)
    values (s.submitted_by, 'moderation',
      case when p_decision = 'publier' then 'Votre proposition est publiée' else 'Votre proposition n''a pas été retenue' end,
      s.title || case when coalesce(p_note, '') <> '' then ' — ' || p_note else '' end,
      '/admin/mon-eglise', 'eglise-decision:' || s.id)
    on conflict (user_id, dedupe_key) do nothing;
  end if;
  return new_id;
end $$;
revoke all on function review_church_submission(uuid, text, text) from public;
grant execute on function review_church_submission(uuid, text, text) to sage_app;

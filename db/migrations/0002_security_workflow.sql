-- Sage MSA — sécurité (RLS), workflow des témoignages et notifications
--
-- L'application se connecte à Neon avec le rôle `sage_app` (non propriétaire
-- des tables, donc soumis à la RLS). Chaque requête s'exécute dans une
-- transaction qui positionne `app.user_id` (voir src/lib/db/index.ts).

-- ---------------------------------------------------------------------------
-- Contexte utilisateur et permissions
-- ---------------------------------------------------------------------------
create or replace function app_uid() returns uuid language sql stable as $$
  select nullif(current_setting('app.user_id', true), '')::uuid
$$;

create or replace function has_perm(perm text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from user_roles ur
    join role_permissions rp on rp.role_id = ur.role_id
    join permissions p on p.id = rp.permission_id
    where ur.user_id = app_uid() and p.code = perm
  )
$$;

-- ---------------------------------------------------------------------------
-- Rôles et permissions de référence
-- ---------------------------------------------------------------------------
insert into roles (code, label) values
  ('super_admin','Super administrateur technique'),
  ('comite','Comité MSA'),
  ('media','Responsable média'),
  ('editorial','Équipe éditoriale centrale'),
  ('contributeur','Contributeur')
on conflict (code) do nothing;

insert into permissions (code, label) values
  ('platform.configure','Configurer la plateforme'),
  ('users.manage','Gérer les utilisateurs'),
  ('testimony.submit','Soumettre un témoignage'),
  ('testimony.review','Vérifier un témoignage'),
  ('testimony.decide','Valider ou rejeter un témoignage'),
  ('testimony.publish','Publier un témoignage'),
  ('media.manage','Gérer vidéos et extraits'),
  ('events.manage','Gérer programmes, églises et intervenants'),
  ('news.write','Rédiger une actualité'),
  ('news.edit','Modifier une actualité'),
  ('news.publish','Publier une actualité'),
  ('magazine.manage','Gérer BDM Magazine'),
  ('dashboard.view','Voir le tableau de bord')
on conflict (code) do nothing;

-- Le super administrateur technique n'a PAS de droit éditorial (§16.2).
insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r join permissions p on (r.code, p.code) in (
  ('super_admin','platform.configure'), ('super_admin','users.manage'), ('super_admin','dashboard.view'), ('super_admin','testimony.submit'),
  ('comite','testimony.review'), ('comite','testimony.decide'), ('comite','testimony.publish'), ('comite','dashboard.view'), ('comite','testimony.submit'),
  ('media','media.manage'), ('media','events.manage'), ('media','dashboard.view'), ('media','testimony.submit'),
  ('editorial','news.write'), ('editorial','news.edit'), ('editorial','news.publish'), ('editorial','magazine.manage'), ('editorial','dashboard.view'), ('editorial','testimony.submit'),
  ('contributeur','testimony.submit')
) on conflict do nothing;

insert into notification_types (code, label, default_enabled) values
  ('temoignage','Nouveaux témoignages', true),
  ('extrait','Nouveaux extraits', true),
  ('news','News MSA', true),
  ('programme','Programmes', true),
  ('bdm','BDM Magazine', true),
  ('plan_lecture','Plans de lecture', true),
  ('meditation','Rappels de méditation', false),
  ('memorisation','Rappels de mémorisation', false),
  ('moderation','Suivi de mes soumissions', true)
on conflict (code) do nothing;

insert into news_categories (slug, name) values
  ('actualites','Actualités MSA'), ('annonces','Annonces'), ('vie_des_eglises','Vie des églises'),
  ('evenements','Événements'), ('communiques','Communiqués officiels'), ('enseignements','Enseignements'),
  ('ministere','Informations du ministère'), ('bdm','Publications BDM Magazine')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Workflow des témoignages : transitions autorisées + historisation
-- ---------------------------------------------------------------------------
create or replace function testimony_transition_allowed(from_s testimony_status, to_s testimony_status, is_owner boolean)
returns boolean language sql stable as $$
  select case
    when from_s = to_s then true
    when (from_s, to_s) in (('brouillon','soumis'), ('complement_demande','soumis')) then is_owner
    when (from_s, to_s) in (('soumis','en_verification'), ('en_verification','complement_demande'),
                            ('en_verification','en_attente_decision'), ('en_attente_decision','en_verification'))
      then has_perm('testimony.review')
    when (from_s, to_s) in (('soumis','rejete'), ('en_verification','rejete'), ('en_attente_decision','rejete'),
                            ('en_attente_decision','valide'), ('rejete','archive'))
      then has_perm('testimony.decide')
    when (from_s, to_s) in (('valide','publie'), ('publie','archive'))
      then has_perm('testimony.publish')
    else false
  end
$$;

create or replace function testimonies_guard() returns trigger language plpgsql as $$
begin
  -- Import initial (scripts/seed.ts) : uniquement pour le rôle propriétaire, jamais pour sage_app.
  if current_user <> 'sage_app' and current_setting('app.seeding', true) = 'on' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.status not in ('brouillon','soumis') then
      raise exception 'Un témoignage est créé en brouillon ou soumis (statut demandé : %)', new.status;
    end if;
    if new.status = 'soumis' then new.submitted_at := now(); end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    if not testimony_transition_allowed(old.status, new.status, old.contributor_id = app_uid()) then
      raise exception 'Transition % → % non autorisée pour cet utilisateur', old.status, new.status
        using errcode = '42501';
    end if;
    if new.status = 'soumis' then new.submitted_at := now(); end if;
    if new.status = 'publie' then
      new.published_at := coalesce(old.published_at, now());
      new.qualification := 'publie';
    end if;
    insert into moderation_history (testimony_id, actor_id, from_status, to_status, comment)
    values (new.id, app_uid(), old.status, new.status, nullif(current_setting('app.moderation_comment', true), ''));
  end if;
  return new;
end $$;

create trigger testimonies_guard before insert or update on testimonies
for each row execute function testimonies_guard();

-- ---------------------------------------------------------------------------
-- Notifications déclenchées par les événements métier (§13.5)
-- Doublons évités par la contrainte unique (user_id, dedupe_key).
-- ---------------------------------------------------------------------------
create or replace function notify_subscribers(p_type text, p_title text, p_body text, p_href text, p_key text, p_church uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, type_code, title, body, href, dedupe_key)
  select u.id, p_type, p_title, p_body, p_href, p_key
  from users u
  join notification_types nt on nt.code = p_type
  where u.disabled_at is null
    and (
      -- préférence explicite pour tout le réseau ou pour l'église concernée
      exists (select 1 from user_notification_preferences pr
              where pr.user_id = u.id and pr.type_code = p_type and pr.in_app
                and (pr.church_id is null or pr.church_id = p_church))
      -- aucune préférence enregistrée pour ce type : valeur par défaut
      or (nt.default_enabled and not exists (
              select 1 from user_notification_preferences pr where pr.user_id = u.id and pr.type_code = p_type))
    )
  on conflict (user_id, dedupe_key) do nothing;
end $$;

create or replace function on_testimony_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'publie' and old.status is distinct from 'publie' then
    perform notify_subscribers('temoignage', 'Nouveau témoignage publié', new.title,
      '/temoignages/' || new.slug, 'temoignage:' || new.id, new.church_id);
  end if;
  if new.contributor_id is not null and new.status in ('complement_demande','valide','publie','rejete')
     and new.status is distinct from old.status then
    insert into notifications (user_id, type_code, title, body, href, dedupe_key)
    values (new.contributor_id, 'moderation',
      case new.status when 'complement_demande' then 'Complément d''information demandé'
                      when 'rejete' then 'Votre témoignage n''a pas été retenu'
                      else 'Votre témoignage a été ' || case new.status when 'publie' then 'publié' else 'validé' end end,
      new.title, '/mon-espace', 'moderation:' || new.id || ':' || new.status || ':' || extract(epoch from now())::bigint)
    on conflict do nothing;
  end if;
  return null;
end $$;
create trigger testimony_notify after update of status on testimonies
for each row execute function on_testimony_status();

create or replace function on_news_published() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'publie' and (tg_op = 'INSERT' or old.status is distinct from 'publie') then
    perform notify_subscribers('news', 'Nouvelle actualité MSA', new.title, '/news/' || new.slug, 'news:' || new.id, new.church_id);
  end if;
  return null;
end $$;
create trigger news_notify after insert or update of status on news_articles
for each row execute function on_news_published();

create or replace function on_event_announced() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'annonce' and (tg_op = 'INSERT' or old.status is distinct from 'annonce') then
    perform notify_subscribers('programme', 'Nouveau programme', new.name, '/programmes/' || new.slug, 'programme:' || new.id, new.church_id);
  end if;
  return null;
end $$;
create trigger event_notify after insert or update of status on events
for each row execute function on_event_announced();

create or replace function on_clip_published() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.published and (tg_op = 'INSERT' or not old.published) then
    perform notify_subscribers('extrait', 'Nouvel extrait disponible', new.title, '/extraits/' || new.slug, 'extrait:' || new.id, new.church_id);
  end if;
  return null;
end $$;
create trigger clip_notify after insert or update of published on video_clips
for each row execute function on_clip_published();

create or replace function on_magazine_published() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform notify_subscribers('bdm', 'BDM Magazine', 'Nouvelle édition : ' || new.issue_label, '/bdm', 'bdm:' || new.id, null);
  return null;
end $$;
create trigger magazine_notify after insert on magazine_publications
for each row execute function on_magazine_published();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'sage_app') then
    create role sage_app nologin;
  end if;
end $$;
grant usage on schema public to sage_app;
grant select, insert, update, delete on all tables in schema public to sage_app;
grant execute on all functions in schema public to sage_app;

-- Contenus publics en lecture
alter table testimonies enable row level security;
create policy testimonies_public_read on testimonies for select using (status = 'publie');
create policy testimonies_owner_read on testimonies for select using (contributor_id = app_uid());
create policy testimonies_committee_read on testimonies for select using (has_perm('testimony.review') or has_perm('media.manage'));
create policy testimonies_submit on testimonies for insert with check (has_perm('testimony.submit') and contributor_id = app_uid());
create policy testimonies_owner_update on testimonies for update
  using (contributor_id = app_uid() and status in ('brouillon','complement_demande'))
  with check (contributor_id = app_uid() and status in ('brouillon','complement_demande','soumis'));
create policy testimonies_committee_update on testimonies for update using (has_perm('testimony.review'));
-- Le responsable média peut préparer (associer des extraits) mais pas changer le statut : contrôlé par le trigger.
create policy testimonies_media_update on testimonies for update using (has_perm('media.manage'));

alter table moderation_history enable row level security;
create policy moderation_read on moderation_history for select using (
  has_perm('testimony.review') or exists (select 1 from testimonies t where t.id = testimony_id and t.contributor_id = app_uid()));
create policy moderation_insert on moderation_history for insert with check (true); -- écrit uniquement par le trigger

alter table consent_records enable row level security;
create policy consent_owner on consent_records for all using (user_id = app_uid()) with check (user_id = app_uid());
create policy consent_committee on consent_records for select using (has_perm('testimony.review'));

alter table media_assets enable row level security;
create policy media_public on media_assets for select using (not is_private);
create policy media_owner on media_assets for all using (uploaded_by = app_uid()) with check (uploaded_by = app_uid());
create policy media_committee on media_assets for select using (has_perm('testimony.review'));
create policy media_staff on media_assets for select using (has_perm('media.manage') and not is_medical_proof);
-- Les justificatifs médicaux ne sont visibles que du comité (pas du responsable média)
create policy media_staff_write on media_assets for all using (has_perm('media.manage') and not is_medical_proof)
  with check (has_perm('media.manage') and not is_medical_proof);

alter table news_articles enable row level security;
create policy news_public on news_articles for select using (status = 'publie' and coalesce(published_at, now()) <= now());
create policy news_staff_read on news_articles for select using (has_perm('news.write'));
create policy news_write on news_articles for insert with check (has_perm('news.write') and (status in ('brouillon') or has_perm('news.publish')));
create policy news_edit on news_articles for update using (has_perm('news.edit') or (has_perm('news.write') and author_id = app_uid() and status = 'brouillon'))
  with check (status in ('brouillon') or has_perm('news.publish'));

alter table video_clips enable row level security;
create policy clips_public on video_clips for select using (published);
create policy clips_staff on video_clips for all using (has_perm('media.manage')) with check (has_perm('media.manage'));

-- Données personnelles : strictement privées
do $$
declare t text;
begin
  foreach t in array array['user_notes','user_meditations','user_bookmarks','memorization_lists','memorization_progress',
                           'user_reading_progress','notifications','user_notification_preferences','favorites','user_devices']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for all using (user_id = app_uid()) with check (user_id = app_uid())', t || '_owner', t);
  end loop;
end $$;

alter table memorization_list_items enable row level security;
create policy memo_items_owner on memorization_list_items for all
  using (exists (select 1 from memorization_lists l where l.id = list_id and l.user_id = app_uid()))
  with check (exists (select 1 from memorization_lists l where l.id = list_id and l.user_id = app_uid()));

alter table user_profiles enable row level security;
create policy profiles_owner on user_profiles for all using (user_id = app_uid()) with check (user_id = app_uid());
create policy profiles_admin on user_profiles for select using (has_perm('users.manage'));

alter table users enable row level security;
create policy users_self on users for select using (id = app_uid() or has_perm('users.manage'));

alter table audit_logs enable row level security;
create policy audit_admin on audit_logs for select using (has_perm('users.manage'));
create policy audit_insert on audit_logs for insert with check (true);

-- Le rôle de connexion Neon peut endosser sage_app (SET LOCAL ROLE dans chaque transaction).
grant sage_app to current_user;

-- ---------------------------------------------------------------------------
-- Authentification : fonctions SECURITY DEFINER (appelées avant que
-- app.user_id soit connu ; elles n'exposent que le strict nécessaire).
-- ---------------------------------------------------------------------------
create or replace function auth_lookup(p_email text)
returns table (id uuid, password_hash text, disabled boolean)
language sql stable security definer set search_path = public as $$
  select u.id, u.password_hash, u.disabled_at is not null from users u where u.email = lower(p_email)
$$;

create or replace function auth_register(p_email text, p_hash text, p_name text, p_church uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  insert into users (email, password_hash) values (lower(p_email), p_hash) returning id into uid;
  insert into user_profiles (user_id, display_name, church_id) values (uid, p_name, p_church);
  insert into user_roles (user_id, role_id) select uid, id from roles where code = 'contributeur';
  return uid;
end $$;

create or replace function auth_roles(p_user uuid)
returns table (code text, editorial_level text)
language sql stable security definer set search_path = public as $$
  select r.code, ur.editorial_level from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = p_user
$$;

revoke all on function auth_lookup(text), auth_register(text, text, text, uuid), auth_roles(uuid) from public;
grant execute on function auth_lookup(text), auth_register(text, text, text, uuid), auth_roles(uuid) to sage_app;

-- Les tables créées par de futures migrations héritent des droits de sage_app.
alter default privileges in schema public grant select, insert, update, delete on tables to sage_app;
alter default privileges in schema public grant execute on functions to sage_app;

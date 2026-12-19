-- Sage MSA — phase 3 : stockage des fichiers dans Neon, administration
-- (vidéos, programmes, églises, intervenants, BDM, comptes) et statistiques.

-- ---------------------------------------------------------------------------
-- Fichiers stockés dans Neon (colonne bytea). Les fichiers publics (affiches,
-- photos, couvertures) sont lisibles par tous ; les pièces jointes des
-- témoignages restent privées (comité, et l'auteur).
-- ---------------------------------------------------------------------------
alter table media_assets
  add column if not exists mime text,
  add column if not exists size_bytes int check (size_bytes is null or size_bytes <= 5 * 1024 * 1024),
  add column if not exists filename text,
  add column if not exists data bytea,
  add column if not exists purpose text not null default 'public' check (purpose in ('public','testimony'));
create index if not exists media_assets_uploader on media_assets (uploaded_by, created_at desc);

-- L'auteur d'un fichier le lit et peut le retirer tant qu'il n'est pas joint à un
-- témoignage ; il ne peut ni le modifier ni le rendre public lui-même.
drop policy if exists media_owner on media_assets;
drop policy if exists media_owner_read on media_assets;
drop policy if exists media_owner_insert on media_assets;
drop policy if exists media_owner_delete on media_assets;
create policy media_owner_read on media_assets for select using (uploaded_by = app_uid());
create policy media_owner_insert on media_assets for insert with check (
  uploaded_by = app_uid()
  and (is_private or has_perm('media.manage') or has_perm('events.manage') or has_perm('magazine.manage') or has_perm('news.write')));
create policy media_owner_delete on media_assets for delete using (
  uploaded_by = app_uid() and not exists (select 1 from testimony_media tm where tm.media_id = id));

-- Le comité peut rendre publique une photo (jamais un justificatif médical).
drop policy if exists media_committee_update on media_assets;
create policy media_committee_update on media_assets for update
  using (has_perm('testimony.review') and not is_medical_proof)
  with check (has_perm('testimony.review') and not is_medical_proof);

alter table testimony_media enable row level security;
drop policy if exists testimony_media_owner on testimony_media;
create policy testimony_media_owner on testimony_media for all
  using (exists (select 1 from testimonies t where t.id = testimony_id and t.contributor_id = app_uid()))
  with check (exists (select 1 from testimonies t where t.id = testimony_id and t.contributor_id = app_uid())
              and exists (select 1 from media_assets m where m.id = media_id and m.uploaded_by = app_uid()));
drop policy if exists testimony_media_staff on testimony_media;
create policy testimony_media_staff on testimony_media for select using (has_perm('testimony.review') or has_perm('media.manage'));
drop policy if exists testimony_media_public on testimony_media;
create policy testimony_media_public on testimony_media for select using (
  exists (select 1 from testimonies t where t.id = testimony_id and t.status = 'publie')
  and exists (select 1 from media_assets m where m.id = media_id and not m.is_private));

-- ---------------------------------------------------------------------------
-- Référentiels : lecture publique, écriture réservée au rôle concerné.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['churches','speakers','events','event_sessions','event_organizers','event_speakers',
                           'video_sources','sermon_verses','testimony_clip_relations','magazine_publications','categories','news_categories',
                           'bible_books','bible_versions','bible_verses','notification_types','roles','permissions','role_permissions']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists %I on %I', t || '_read', t);
    execute format('create policy %I on %I for select using (true)', t || '_read', t);
  end loop;
  foreach t in array array['churches','speakers','events','event_sessions','event_organizers','event_speakers']
  loop
    execute format('drop policy if exists %I on %I', t || '_write', t);
    execute format('create policy %I on %I for all using (has_perm(''events.manage'')) with check (has_perm(''events.manage''))', t || '_write', t);
  end loop;
  foreach t in array array['video_sources','sermon_verses','testimony_clip_relations']
  loop
    execute format('drop policy if exists %I on %I', t || '_write', t);
    execute format('create policy %I on %I for all using (has_perm(''media.manage'')) with check (has_perm(''media.manage''))', t || '_write', t);
  end loop;
end $$;
drop policy if exists magazine_publications_write on magazine_publications;
create policy magazine_publications_write on magazine_publications for all
  using (has_perm('magazine.manage')) with check (has_perm('magazine.manage'));

-- ---------------------------------------------------------------------------
-- Comptes et rôles
-- ---------------------------------------------------------------------------
alter table users add column if not exists sessions_valid_after timestamptz;

drop policy if exists users_admin_update on users;
create policy users_admin_update on users for update using (has_perm('users.manage')) with check (has_perm('users.manage'));

alter table user_roles enable row level security;
drop policy if exists user_roles_read on user_roles;
create policy user_roles_read on user_roles for select using (user_id = app_uid() or has_perm('users.manage'));
drop policy if exists user_roles_admin on user_roles;
create policy user_roles_admin on user_roles for all using (has_perm('users.manage')) with check (has_perm('users.manage'));

-- Il doit toujours rester au moins un super administrateur actif.
create or replace function keep_one_super_admin() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from user_roles ur join roles r on r.id = ur.role_id join users u on u.id = ur.user_id
    where r.code = 'super_admin' and u.disabled_at is null
  ) then
    raise exception 'Il doit rester au moins un super administrateur actif.';
  end if;
  return null;
end $$;
drop trigger if exists user_roles_keep_admin on user_roles;
create constraint trigger user_roles_keep_admin after delete on user_roles
  deferrable initially deferred for each row execute function keep_one_super_admin();
drop trigger if exists users_keep_admin on users;
create constraint trigger users_keep_admin after update of disabled_at on users
  deferrable initially deferred for each row execute function keep_one_super_admin();

-- Rafraîchit la session à chaque requête : rôles à jour, compte désactivé ou
-- sessions révoquées (changement de mot de passe, de rôle…).
create or replace function auth_session(p_user uuid)
returns table (disabled boolean, valid_after timestamptz, display_name text, roles jsonb)
language sql stable security definer set search_path = public as $$
  select u.disabled_at is not null, u.sessions_valid_after,
    coalesce(p.display_name, 'Membre'),
    coalesce((select jsonb_agg(jsonb_build_object('code', r.code, 'level', ur.editorial_level))
              from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = u.id), '[]')
  from users u left join user_profiles p on p.user_id = u.id
  where u.id = p_user
$$;
revoke all on function auth_session(uuid) from public;
grant execute on function auth_session(uuid) to sage_app;

-- ---------------------------------------------------------------------------
-- Programme mis en avant sur l'accueil
-- ---------------------------------------------------------------------------
update events set featured = true
where slug = 'pieces-presence-de-dieu-2' and not exists (select 1 from events where featured);

-- ---------------------------------------------------------------------------
-- Statistiques (agrégats uniquement, réservés aux équipes MSA)
-- ---------------------------------------------------------------------------
create index if not exists view_events_created on view_events (created_at desc);

create or replace function admin_stats(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  since timestamptz := now() - make_interval(days => greatest(1, least(p_days, 365)));
  res jsonb;
begin
  if not has_perm('dashboard.view') then
    raise exception 'Accès réservé aux équipes MSA';
  end if;
  select jsonb_build_object(
    'testimonies', jsonb_build_object(
      'by_status', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from testimonies group by status) s), '{}'),
      'submitted', (select count(*) from testimonies where submitted_at >= since),
      'published', (select count(*) from testimonies where status = 'publie' and published_at >= since),
      'avg_days_to_publish', (select round(avg(extract(epoch from (published_at - submitted_at)) / 86400)::numeric, 1)
                              from testimonies where status = 'publie' and submitted_at is not null and published_at >= since),
      'by_church', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'n', x.n) order by x.n desc)
                             from (select church_id, count(*) n from testimonies where status = 'publie' group by church_id) x
                             join churches c on c.id = x.church_id), '[]'),
      'by_category', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'n', x.n) order by x.n desc)
                               from (select tc.category_id, count(*) n from testimony_categories tc
                                     join testimonies t on t.id = tc.testimony_id and t.status = 'publie' group by tc.category_id) x
                               join categories c on c.id = x.category_id), '[]'),
      'monthly', coalesce((select jsonb_agg(jsonb_build_object('month', to_char(m, 'YYYY-MM'),
                              'submitted', (select count(*) from testimonies where date_trunc('month', submitted_at) = m),
                              'published', (select count(*) from testimonies where status = 'publie' and date_trunc('month', published_at) = m))
                              order by m)
                           from generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') m), '[]')
    ),
    'content', jsonb_build_object(
      'clips', (select count(*) from video_clips where published),
      'clips_unlinked', (select count(*) from video_clips c join video_sources s on s.id = c.source_id where s.url like '%VIDEO_ID_A_RENSEIGNER%'),
      'news', (select count(*) from news_articles where status = 'publie'),
      'events_upcoming', (select count(*) from events where coalesce(ends_at, starts_at) >= now() and status <> 'annule'),
      'magazine', (select count(*) from magazine_publications),
      'storage_mb', (select round(coalesce(sum(size_bytes), 0) / 1048576.0, 1) from media_assets)
    ),
    'community', jsonb_build_object(
      'members', (select count(*) from users where disabled_at is null),
      'new_members', (select count(*) from users where created_at >= since),
      'active_members', (select count(distinct user_id) from user_history where viewed_at >= since),
      'push_devices', (select count(*) from user_devices),
      'email_subscribers', (select count(distinct user_id) from user_notification_preferences where email)
    ),
    'audience', jsonb_build_object(
      'views', (select count(*) from view_events where created_at >= since),
      'shares', (select count(*) from share_events where created_at >= since),
      'top', coalesce((select jsonb_agg(jsonb_build_object('entity', entity, 'key', entity_key, 'n', n) order by n desc)
                       from (select entity, entity_key, count(*) n from view_events where created_at >= since
                             group by entity, entity_key order by n desc limit 10) v), '[]')
    ),
    'notifications', jsonb_build_object(
      'created', (select count(*) from notifications where created_at >= since),
      'sent', (select count(*) from notification_deliveries where status = 'envoye' and created_at >= since),
      'failed', (select count(*) from notification_deliveries where status = 'echec' and created_at >= since)
    )
  ) into res;
  return res;
end $$;
revoke all on function admin_stats(int) from public;
grant execute on function admin_stats(int) to sage_app;

-- ---------------------------------------------------------------------------
-- Changement de son propre mot de passe (ferme les autres sessions).
-- ---------------------------------------------------------------------------
create or replace function auth_change_password(p_hash text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if app_uid() is null then raise exception 'non connecté'; end if;
  -- marge de 5 s : la nouvelle session émise juste après reste valide malgré un léger décalage d'horloge
  update users set password_hash = p_hash, sessions_valid_after = date_trunc('second', now()) - interval '5 seconds', updated_at = now() where id = app_uid();
end $$;
revoke all on function auth_change_password(text) from public;
grant execute on function auth_change_password(text) to sage_app;

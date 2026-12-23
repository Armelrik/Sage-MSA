-- Sage MSA — mise en production : limitation des tentatives de connexion et
-- suppression de compte par l'utilisateur (exigée par l'App Store, RGPD).

-- 1. Tentatives de connexion échouées (identifiants hachés, conservés 24 h au plus)
create table if not exists auth_failures (
  key text not null,          -- 'e:' || md5(e-mail) ou 'i:' || md5(adresse IP)
  at timestamptz not null default now()
);
create index if not exists auth_failures_key on auth_failures (key, at desc);
alter table auth_failures enable row level security;   -- aucune politique : accès par les fonctions seulement
revoke all on auth_failures from sage_app;

create or replace function auth_throttled(p_email text, p_ip text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from auth_failures where at < now() - interval '1 day';
  return (select count(*) from auth_failures where key = 'e:' || md5(lower(p_email)) and at > now() - interval '15 minutes') >= 8
      or (p_ip <> '' and (select count(*) from auth_failures where key = 'i:' || md5(p_ip) and at > now() - interval '15 minutes') >= 40);
end $$;

create or replace function auth_record_failure(p_email text, p_ip text) returns void
language sql security definer set search_path = public as $$
  insert into auth_failures (key) values ('e:' || md5(lower(p_email)));
  insert into auth_failures (key) select 'i:' || md5(p_ip) where p_ip <> '';
$$;

create or replace function auth_clear_failures(p_email text) returns void
language sql security definer set search_path = public as $$
  delete from auth_failures where key = 'e:' || md5(lower(p_email));
$$;

revoke all on function auth_throttled(text, text), auth_record_failure(text, text), auth_clear_failures(text) from public;
grant execute on function auth_throttled(text, text), auth_record_failure(text, text), auth_clear_failures(text) to sage_app;

-- 2. Suppression de compte
-- Un compte qui a attribué des rôles peut être supprimé : la trace d'attribution devient anonyme.
alter table user_roles drop constraint if exists user_roles_granted_by_fkey;
alter table user_roles add constraint user_roles_granted_by_fkey foreign key (granted_by) references users(id) on delete set null;

-- Les témoignages non publiés et les fichiers privés sont effacés ; les témoignages déjà
-- publiés (avec consentement) restent, sans les coordonnées de leur auteur.
-- Le dernier super administrateur ne peut pas supprimer son compte (contrôle différé).
create or replace function auth_delete_account() returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := app_uid();
begin
  if uid is null then raise exception 'non connecté'; end if;
  delete from testimonies where contributor_id = uid and status <> 'publie';
  delete from media_assets where uploaded_by = uid and is_private;
  update testimonies set contributor_name = public_name, contributor_email = '', contributor_phone = null, contributor_id = null
   where contributor_id = uid;
  delete from users where id = uid;
end $$;
revoke all on function auth_delete_account() from public;
grant execute on function auth_delete_account() to sage_app;

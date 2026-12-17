-- Tests du workflow, des permissions et de la RLS.
-- À lancer sur une base de test vierge après les migrations :
--   psql "$DATABASE_URL_TEST" -v ON_ERROR_STOP=1 -f db/tests/security_workflow.sql
-- Tout s'exécute dans une transaction annulée à la fin.

begin;

create or replace function pg_temp.expect_error(stmt text, label text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    raise notice 'OK  (refusé) %', label;
    return;
  end;
  raise exception 'ÉCHEC : % aurait dû être refusé', label;
end $$;

create or replace function pg_temp.check(cond boolean, label text) returns void language plpgsql as $$
begin
  if not cond then raise exception 'ÉCHEC : %', label; end if;
  raise notice 'OK  %', label;
end $$;

-- Jeu de données ----------------------------------------------------------
insert into churches (id, slug, name, country, city) values ('00000000-0000-4000-8000-000000000101', 'abidjan', 'MSA Abidjan', 'CI', 'Abidjan');
insert into bible_books (id, osis, slug, name_fr, abbr_fr, testament, chapters) values (41, 'Mark', 'marc', 'Marc', 'Mc', 'NT', 16);
insert into bible_versions (code, name, license, licensed, is_default) values ('lsg', 'Louis Segond 1910', 'Domaine public', true, true);

set local role sage_app;
select set_config('app.user_id', auth_register('membre@test.org', 'x', 'Membre', null)::text, true) is not null;
select auth_register('autre@test.org', 'x', 'Autre', null);
select auth_register('comite@test.org', 'x', 'Comité', null);
select auth_register('media@test.org', 'x', 'Média', null);
select auth_register('redac@test.org', 'x', 'Rédaction', null);
select auth_register('tech@test.org', 'x', 'Technique', null);
reset role;

insert into user_roles (user_id, role_id) select u.id, r.id from users u, roles r where (u.email, r.code) in
  (('comite@test.org','comite'), ('media@test.org','media'), ('redac@test.org','editorial'), ('tech@test.org','super_admin'));

create temp table ids as select
  (select id from users where email = 'membre@test.org') membre,
  (select id from users where email = 'autre@test.org') autre,
  (select id from users where email = 'comite@test.org') comite,
  (select id from users where email = 'media@test.org') media,
  (select id from users where email = 'redac@test.org') redac,
  (select id from users where email = 'tech@test.org') tech;
grant select on ids to sage_app;

-- Soumission ---------------------------------------------------------------
set local role sage_app;
select set_config('app.user_id', (select membre::text from ids), true);

insert into testimonies (id, slug, title, contributor_id, contributor_name, contributor_email, public_name, church_id, status)
values ('00000000-0000-4000-8000-00000000a001', 'test', 'Test', (select membre from ids), 'Membre', 'membre@test.org', 'Membre', '00000000-0000-4000-8000-000000000101', 'soumis');
select pg_temp.check((select submitted_at is not null from testimonies where slug = 'test'), 'un membre soumet un témoignage');

select pg_temp.expect_error($$insert into testimonies (slug, title, contributor_id, contributor_name, contributor_email, public_name, status)
  values ('x', 'x', (select membre from ids), 'M', 'm@t.org', 'M', 'publie')$$, 'un membre ne peut pas créer un témoignage publié');
select pg_temp.expect_error($$insert into testimonies (slug, title, contributor_id, contributor_name, contributor_email, public_name, status)
  values ('y', 'y', (select autre from ids), 'M', 'm@t.org', 'M', 'soumis')$$, 'soumettre au nom d''un autre utilisateur');

insert into testimony_verses (testimony_id, book_id, chapter, verse_start, version_id, association)
values ('00000000-0000-4000-8000-00000000a001', 41, 5, 34, (select id from bible_versions where code = 'lsg'), 'service_prophetique');

-- Visibilité avant publication
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from testimonies) = 0, 'un visiteur ne voit pas un témoignage non publié');
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.check((select count(*) from testimonies) = 0, 'un autre membre ne voit pas la soumission');

-- Seul le comité publie ------------------------------------------------------
select set_config('app.user_id', (select media::text from ids), true);
select pg_temp.expect_error($$update testimonies set status = 'publie' where slug = 'test'$$, 'le responsable média ne publie pas');
select pg_temp.expect_error($$update testimonies set status = 'en_verification' where slug = 'test'$$, 'le responsable média ne modère pas');

select set_config('app.user_id', (select tech::text from ids), true);
update testimonies set status = 'en_verification' where slug = 'test';
select pg_temp.check((select count(*) from moderation_history) = 0, 'le super administrateur technique ne voit/modifie pas le témoignage (RLS)');

select set_config('app.user_id', (select redac::text from ids), true);
update testimonies set status = 'publie' where slug = 'test';
select pg_temp.check((select count(*) from moderation_history) = 0, 'l''équipe éditoriale ne publie pas de témoignage');

select set_config('app.user_id', (select comite::text from ids), true);
select pg_temp.expect_error($$update testimonies set status = 'publie' where slug = 'test'$$, 'transition directe soumis → publié interdite');
select set_config('app.moderation_comment', 'Vérification lancée', true);
update testimonies set status = 'en_verification' where slug = 'test';
update testimonies set status = 'complement_demande' where slug = 'test';

-- le contributeur complète puis renvoie
select set_config('app.user_id', (select membre::text from ids), true);
update testimonies set summary = 'Complété', status = 'soumis' where slug = 'test';

select set_config('app.user_id', (select comite::text from ids), true);
update testimonies set status = 'en_verification' where slug = 'test';
update testimonies set status = 'en_attente_decision' where slug = 'test';
update testimonies set status = 'valide' where slug = 'test';
update testimonies set status = 'publie' where slug = 'test';
select pg_temp.check((select status = 'publie' and published_at is not null and qualification = 'publie' from testimonies where slug = 'test'), 'le comité publie après validation');
select pg_temp.check((select count(*) from moderation_history) = 7, 'toutes les décisions sont historisées (7)');
select pg_temp.check((select count(*) from moderation_history where comment = 'Vérification lancée') >= 1, 'commentaire de modération historisé');

-- Notifications --------------------------------------------------------------
reset role;
select pg_temp.check((select count(*) from notifications where type_code = 'temoignage') = 6, 'notification « nouveau témoignage » pour chaque utilisateur');
select pg_temp.check((select count(*) from notifications where type_code = 'moderation' and user_id = (select membre from ids)) = 3, 'contributeur informé : complément, validation, publication');
-- une republication ne crée pas de doublon
select set_config('app.seeding', 'on', true);
update testimonies set status = 'archive' where slug = 'test';
update testimonies set status = 'publie' where slug = 'test';
select set_config('app.seeding', '', true);
select pg_temp.check((select count(*) from notifications where type_code = 'temoignage') = 6, 'pas de notification en double');

-- préférences : un utilisateur désactive les nouveaux extraits
insert into user_notification_preferences (user_id, type_code, in_app) values ((select autre from ids), 'news', false);

-- Visibilité publique
set local role sage_app;
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from testimonies) = 1, 'un visiteur consulte un témoignage publié sans compte');

-- News MSA ---------------------------------------------------------------------
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$insert into news_articles (slug, title, status) values ('n1', 'News', 'publie')$$, 'un membre / une église locale ne publie pas d''actualité');
select set_config('app.user_id', (select tech::text from ids), true);
select pg_temp.expect_error($$insert into news_articles (slug, title, status) values ('n2', 'News', 'publie')$$, 'le super administrateur ne publie pas d''actualité');
select set_config('app.user_id', (select redac::text from ids), true);
insert into news_articles (slug, title, status, published_at) values ('n3', 'Nouvelle', 'publie', now());
reset role;
select pg_temp.check((select count(*) from notifications where type_code = 'news') = 5, 'notification News respectant les préférences (5 sur 6)');

-- Données privées ----------------------------------------------------------------
set local role sage_app;
select set_config('app.user_id', (select membre::text from ids), true);
insert into user_meditations (user_id, title, observation) values ((select membre from ids), 'Ma méditation', 'privé');
insert into user_notes (user_id, book_id, chapter, verse, body) values ((select membre from ids), 41, 5, 34, 'note privée');
select pg_temp.expect_error($$insert into user_meditations (user_id, title) values ((select autre from ids), 'usurpation')$$, 'écrire dans l''espace d''un autre');
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.check((select count(*) from user_meditations) = 0 and (select count(*) from user_notes) = 0, 'méditations et notes invisibles pour les autres utilisateurs');
select set_config('app.user_id', (select comite::text from ids), true);
select pg_temp.check((select count(*) from user_meditations) = 0, 'méditations invisibles même pour le comité');
select pg_temp.check((select count(*) from notifications) = 2, 'chacun ne voit que ses notifications');

-- Justificatifs sensibles ---------------------------------------------------------
reset role;
insert into media_assets (kind, url, is_private, is_medical_proof, uploaded_by) values ('document', 'blob://certificat', true, true, (select membre from ids));
select pg_temp.expect_error($$insert into media_assets (kind, url, is_private, is_medical_proof) values ('document', 'blob://x', false, true)$$, 'un justificatif médical ne peut pas être public');
set local role sage_app;
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from media_assets) = 0, 'justificatif invisible pour un visiteur');
select set_config('app.user_id', (select media::text from ids), true);
select pg_temp.check((select count(*) from media_assets where is_medical_proof) = 0, 'justificatif médical invisible pour le responsable média');
select set_config('app.user_id', (select comite::text from ids), true);
select pg_temp.check((select count(*) from media_assets where is_medical_proof) = 1, 'justificatif visible pour le comité');

reset role;
rollback;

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

-- Phase 3 : fichiers dans Neon --------------------------------------------------
set local role sage_app;
select set_config('app.user_id', (select membre::text from ids), true);
insert into media_assets (id, kind, url, is_private, uploaded_by, purpose, data, mime, size_bytes)
values ('00000000-0000-4000-8000-00000000f001', 'image', '/api/media/f001', true, (select membre from ids), 'testimony', '\x00', 'image/jpeg', 1);
select pg_temp.expect_error($$insert into media_assets (kind, url, is_private, uploaded_by, purpose) values ('image', '/x', false, (select membre from ids), 'public')$$,
  'un membre ne peut pas envoyer un fichier public');
update media_assets set is_private = false where id = '00000000-0000-4000-8000-00000000f001';
select pg_temp.check((select is_private from media_assets where id = '00000000-0000-4000-8000-00000000f001'), 'un membre ne rend pas sa photo publique');
insert into testimony_media (testimony_id, media_id) values ('00000000-0000-4000-8000-00000000a001', '00000000-0000-4000-8000-00000000f001');
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.check((select count(*) from media_assets where id = '00000000-0000-4000-8000-00000000f001') = 0, 'photo privée invisible pour un autre membre');
select pg_temp.expect_error($$insert into testimony_media (testimony_id, media_id) values ('00000000-0000-4000-8000-00000000a001', '00000000-0000-4000-8000-00000000f001')$$,
  'joindre un fichier au témoignage d''un autre');
select set_config('app.user_id', (select media::text from ids), true);
insert into media_assets (kind, url, is_private, uploaded_by, purpose) values ('image', '/api/media/affiche', false, (select media from ids), 'public');
select pg_temp.check((select count(*) from media_assets where url = '/api/media/affiche') = 1, 'le responsable média envoie une affiche publique');
select set_config('app.user_id', (select comite::text from ids), true);
update media_assets set is_private = false where id = '00000000-0000-4000-8000-00000000f001';
select pg_temp.check(not (select is_private from media_assets where id = '00000000-0000-4000-8000-00000000f001'), 'le comité publie une photo jointe');
update media_assets set is_private = false, is_medical_proof = false where is_medical_proof;
select pg_temp.check((select count(*) from media_assets where is_medical_proof and is_private) = 1, 'le comité ne publie pas un justificatif médical');

-- Phase 3 : référentiels et comptes ---------------------------------------------
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$insert into churches (slug, name, country, city) values ('pirate', 'Pirate', 'CI', 'X')$$, 'un membre ne crée pas d''église');
select pg_temp.expect_error($$insert into user_roles (user_id, role_id) select (select membre from ids), id from roles where code = 'comite'$$, 'un membre ne s''attribue pas de rôle');
select pg_temp.check((select count(*) from users) = 1, 'un membre ne voit que son propre compte');
select set_config('app.user_id', (select media::text from ids), true);
insert into churches (slug, name, country, city) values ('bouake', 'MSA Bouaké', 'CI', 'Bouaké');
select pg_temp.check((select count(*) from churches where slug = 'bouake') = 1, 'le responsable média gère les églises');
select pg_temp.expect_error($$insert into magazine_publications (title, issue_label, published_on, external_url) values ('x', '1', now(), 'https://x')$$, 'le média ne publie pas le BDM');
select set_config('app.user_id', (select redac::text from ids), true);
insert into magazine_publications (title, issue_label, published_on, external_url) values ('BDM', 'N° 1', now(), 'https://example.org/bdm');
select pg_temp.check((select count(*) from magazine_publications) = 1, 'l''équipe éditoriale publie le BDM');
select set_config('app.user_id', (select tech::text from ids), true);
insert into user_roles (user_id, role_id) select (select comite from ids), id from roles where code = 'editorial';
select pg_temp.check((select count(*) from user_roles where user_id = (select comite from ids)) = 3, 'le super admin attribue un rôle');
select pg_temp.check((select count(*) from testimonies where status <> 'publie') = 0, 'le super admin ne voit pas les témoignages non publiés');
savepoint last_admin;
delete from user_roles where user_id = (select tech from ids) and role_id = (select id from roles where code = 'super_admin');
select pg_temp.expect_error($$set constraints all immediate$$, 'retirer le dernier super administrateur');
rollback to savepoint last_admin;
select pg_temp.check((select not disabled and roles::text like '%super_admin%' from auth_session((select tech from ids))), 'auth_session renvoie l''état du compte et ses rôles');
select pg_temp.check((select admin_stats(30) ? 'testimonies'), 'statistiques accessibles au tableau de bord');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$select admin_stats(30)$$, 'statistiques refusées à un membre');

-- Application mobile : jetons de notification Expo ------------------------------
select set_config('app.user_id', (select membre::text from ids), true);
insert into user_devices (user_id, kind, endpoint) values ((select membre from ids), 'expo', 'ExponentPushToken[test-tel]');
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.check((select count(*) from user_devices where endpoint = 'ExponentPushToken[test-tel]') = 0, 'un membre ne voit pas les appareils des autres');
select set_config('app.user_id', '', true);
select release_expo_token('ExponentPushToken[test-tel]');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.check((select count(*) from user_devices where endpoint = 'ExponentPushToken[test-tel]') = 1, 'un visiteur ne retire pas le jeton d''un téléphone');
select set_config('app.user_id', (select autre::text from ids), true);
select release_expo_token('ExponentPushToken[test-tel]');
insert into user_devices (user_id, kind, endpoint) values ((select autre from ids), 'expo', 'ExponentPushToken[test-tel]');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.check((select count(*) from user_devices where endpoint = 'ExponentPushToken[test-tel]') = 0, 'le téléphone passe au dernier compte connecté');

-- Bibliothèque Sophos --------------------------------------------------------------
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$insert into books (slug, title, published) values ('pirate', 'Pirate', true)$$, 'un membre n''ajoute pas de livre');
select set_config('app.user_id', (select media::text from ids), true);
select pg_temp.expect_error($$insert into books (slug, title) values ('media', 'Livre média')$$, 'le responsable média ne gère pas la bibliothèque');
select set_config('app.user_id', (select redac::text from ids), true);
insert into books (slug, title, published) values ('livre-publie', 'Livre publié', true), ('livre-brouillon', 'Livre brouillon', false);
select pg_temp.check((select count(*) from books) = 2, 'l''équipe éditoriale gère la bibliothèque et voit ses brouillons');
select pg_temp.expect_error($$insert into books (slug, title, buy_url) values ('lien', 'Lien', 'http://exemple.org')$$, 'lien d''achat non sécurisé refusé');
insert into media_assets (kind, url, is_private, uploaded_by, purpose) values ('image', '/api/media/couverture', false, (select redac from ids), 'public');
select pg_temp.check((select count(*) from media_assets where url = '/api/media/couverture') = 1, 'l''équipe éditoriale envoie une couverture publique');
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from books) = 1 and (select slug from books) = 'livre-publie', 'un visiteur ne voit que les livres publiés');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.check((select count(*) from notifications where type_code = 'sophos' and body = 'Nouveau livre : Livre publié') = 1, 'un nouveau livre est annoncé aux abonnés');

-- Sujets de prière ---------------------------------------------------------------
select set_config('app.user_id', '', true);
select pg_temp.expect_error($$insert into prayer_requests (author_id, author_name, body) values ((select membre from ids), 'X', 'Priez pour moi svp merci')$$, 'un visiteur ne publie pas de sujet de prière');
select set_config('app.user_id', (select membre::text from ids), true);
insert into prayer_requests (id, author_id, author_name, category, body)
values ('00000000-0000-4000-8000-00000000c001', (select membre from ids), 'Membre', 'sante', 'Priez pour la guérison de ma mère, merci.');
select pg_temp.expect_error($$insert into prayer_requests (author_id, author_name, body) values ((select autre from ids), 'Autre', 'Au nom de quelqu''un d''autre')$$, 'on ne publie pas au nom d''un autre membre');
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from prayer_requests) = 0, 'un visiteur ne lit pas les sujets de prière');
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.check((select count(*) from prayer_requests) = 1, 'un membre connecté lit les sujets publiés');
insert into prayer_intercessions (request_id, user_id) values ('00000000-0000-4000-8000-00000000c001', (select autre from ids));
select pg_temp.expect_error($$insert into prayer_intercessions (request_id, user_id) values ('00000000-0000-4000-8000-00000000c001', (select autre from ids))$$, '« Je prie pour toi » une seule fois par jour');
select pg_temp.check((select prayer_count from prayer_requests where id = '00000000-0000-4000-8000-00000000c001') = 1, 'le compteur de prières augmente');
update prayer_requests set body = 'Texte modifié par un autre membre' where id = '00000000-0000-4000-8000-00000000c001';
select pg_temp.check((select body from prayer_requests where id = '00000000-0000-4000-8000-00000000c001') like 'Priez%', 'un autre membre ne modifie pas le sujet');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.check((select count(*) from notifications where type_code = 'priere') = 1, 'l''auteur est prévenu qu''on prie pour lui');
update prayer_requests set prayer_count = 999, answered_at = now(), answer_note = 'Elle est guérie !' where id = '00000000-0000-4000-8000-00000000c001';
select pg_temp.check((select prayer_count = 1 and answered_at is not null from prayer_requests where id = '00000000-0000-4000-8000-00000000c001'), 'l''auteur marque « exaucé » sans toucher au compteur');
select set_config('app.user_id', (select autre::text from ids), true);
insert into prayer_reports (request_id, user_id) values ('00000000-0000-4000-8000-00000000c001', (select autre from ids));
select set_config('app.user_id', (select media::text from ids), true);
insert into prayer_reports (request_id, user_id) values ('00000000-0000-4000-8000-00000000c001', (select media from ids));
select set_config('app.user_id', (select redac::text from ids), true);
insert into prayer_reports (request_id, user_id) values ('00000000-0000-4000-8000-00000000c001', (select redac from ids));
select pg_temp.check((select count(*) from prayer_requests) = 0, '3 signalements : le sujet est masqué');
select set_config('app.user_id', (select membre::text from ids), true);
update prayer_requests set status = 'publie' where id = '00000000-0000-4000-8000-00000000c001';
select pg_temp.check((select status from prayer_requests where id = '00000000-0000-4000-8000-00000000c001') = 'masque', 'l''auteur ne démasque pas son sujet');
select set_config('app.user_id', (select comite::text from ids), true);
select pg_temp.check((select count(*) from prayer_reports) = 3, 'le comité voit les signalements');
update prayer_requests set status = 'publie', report_count = 0 where id = '00000000-0000-4000-8000-00000000c001';
select pg_temp.check((select status from prayer_requests where id = '00000000-0000-4000-8000-00000000c001') = 'publie', 'le comité rétablit un sujet');

-- Inscriptions aux programmes -------------------------------------------------------
select set_config('app.user_id', (select media::text from ids), true);
insert into events (id, slug, name, type, starts_at, country, city, registration_open, capacity, max_seats)
values ('00000000-0000-4000-8000-00000000e101', 'convention-test', 'Convention test', 'convention', now() + interval '1 day', 'CI', 'Abidjan', true, 3, 2),
       ('00000000-0000-4000-8000-00000000e102', 'culte-ferme', 'Culte fermé', 'culte', now() + interval '1 day', 'CI', 'Abidjan', false, null, 5);
select set_config('app.user_id', (select membre::text from ids), true);
insert into event_registrations (event_id, user_id, seats, name) values ('00000000-0000-4000-8000-00000000e101', (select membre from ids), 2, 'Membre');
select pg_temp.expect_error($$insert into event_registrations (event_id, user_id, seats, name) values ('00000000-0000-4000-8000-00000000e102', (select membre from ids), 1, 'Membre')$$, 'pas d''inscription quand elles sont fermées');
select pg_temp.expect_error($$insert into event_registrations (event_id, user_id, seats, name) values ('00000000-0000-4000-8000-00000000e101', (select autre from ids), 1, 'X')$$, 'on n''inscrit pas un autre membre');
select pg_temp.check(exists (select 1 from user_notification_preferences where user_id = (select membre from ids) and type_code = 'rappel_programme' and push), 'l''inscription active les rappels push');
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.expect_error($$insert into event_registrations (event_id, user_id, seats, name) values ('00000000-0000-4000-8000-00000000e101', (select autre from ids), 3, 'Autre')$$, 'au plus 2 places par inscription');
select pg_temp.expect_error($$insert into event_registrations (event_id, user_id, seats, name) values ('00000000-0000-4000-8000-00000000e101', (select autre from ids), 2, 'Autre')$$, 'pas plus de places que la capacité');
insert into event_registrations (event_id, user_id, seats, name) values ('00000000-0000-4000-8000-00000000e101', (select autre from ids), 1, 'Autre');
select pg_temp.check((select count(*) from event_registrations) = 1, 'un membre ne voit que sa propre inscription');
select pg_temp.check(event_seats_taken('00000000-0000-4000-8000-00000000e101') = 3, 'le nombre de places prises est public');
select set_config('app.user_id', (select media::text from ids), true);
select pg_temp.check((select count(*) from event_registrations) = 2, 'le responsable média voit la liste des inscrits');
reset role;
select create_event_reminders((now() at time zone 'Africa/Abidjan')::date);
select create_event_reminders((now() at time zone 'Africa/Abidjan')::date);
select pg_temp.check((select count(*) from notifications where type_code = 'rappel_programme') = 2, 'rappel « Demain » pour chaque inscrit, sans doublon');
set local role sage_app;

-- Réglages (dons) -----------------------------------------------------------------
select set_config('app.user_id', (select comite::text from ids), true);
select pg_temp.expect_error($$insert into site_settings (key, value) values ('dons', '{"url":"https://x"}')$$, 'seule l''administration règle les dons');
select set_config('app.user_id', (select tech::text from ids), true);
insert into site_settings (key, value) values ('dons', '{"url":"https://dons.example"}');
select set_config('app.user_id', '', true);
select pg_temp.check((select value->>'url' from site_settings where key = 'dons') = 'https://dons.example', 'le lien de dons est public');

-- Chapitres lus (privés) ----------------------------------------------------------
select set_config('app.user_id', (select membre::text from ids), true);
insert into bible_chapter_reads (user_id, version, book_id, chapter) values ((select membre from ids), 'lsg', 41, 1), ((select membre from ids), 'kjf', 41, 1);
select pg_temp.check((select count(*) from bible_chapter_reads) = 2, 'un membre voit ses chapitres lus');
select pg_temp.expect_error($$insert into bible_chapter_reads (user_id, version, book_id, chapter) values ((select autre from ids), 'lsg', 41, 2)$$, 'on ne marque pas un chapitre pour un autre');
select pg_temp.expect_error($$insert into bible_chapter_reads (user_id, version, book_id, chapter) values ((select membre from ids), 'lsg', 67, 1)$$, 'livre inexistant refusé');
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.check((select count(*) from bible_chapter_reads) = 0, 'la lecture d''un membre est invisible pour les autres');
delete from bible_chapter_reads;
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from bible_chapter_reads) = 0, 'invisible pour un visiteur');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.check((select count(*) from bible_chapter_reads) = 2, 'un autre ne peut pas effacer ma lecture');

-- Comprendre la Bible : rédaction par l'équipe, publication par le comité ------------
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from teaching_entries where kind = 'livre' and key = 'Gen') = 1, 'un visiteur lit une fiche publiée');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$insert into teaching_entries (kind, key, title) values ('livre', 'Exod', 'Exode')$$, 'un membre ne rédige pas de fiche');
select set_config('app.user_id', (select redac::text from ids), true);
insert into teaching_entries (kind, key, title, status) values ('livre', 'Exod', 'Exode', 'brouillon');
update teaching_entries set status = 'a_valider' where kind = 'livre' and key = 'Exod';
select pg_temp.expect_error($$update teaching_entries set status = 'publie' where kind = 'livre' and key = 'Exod'$$, 'l''équipe éditoriale ne publie pas seule');
select pg_temp.expect_error($$insert into teaching_entries (kind, key, title, status) values ('livre', 'Lev', 'Lévitique', 'publie')$$, 'ni directement à la création');
select pg_temp.expect_error($$update teaching_entries set summary = 'x' where kind = 'livre' and key = 'Gen'$$, 'une fiche publiée n''est modifiée que par le comité');
select pg_temp.expect_error($$delete from teaching_entries where kind = 'livre' and key = 'Gen'$$, 'ni supprimée');
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from teaching_entries where key = 'Exod') = 0, 'une fiche à valider est invisible du public');
select set_config('app.user_id', (select comite::text from ids), true);
update teaching_entries set status = 'publie' where kind = 'livre' and key = 'Exod';
select pg_temp.check((select published_at is not null from teaching_entries where key = 'Exod'), 'le comité publie (date de publication)');
update teaching_entries set status = 'brouillon' where kind = 'livre' and key = 'Gen';
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from teaching_entries where key in ('Exod', 'Gen')) = 1, 'publiée visible, retirée invisible');
select set_config('app.user_id', (select membre::text from ids), true);

-- Webradio : grille programmée par le responsable média ou le comité --------------------
select set_config('app.user_id', (select media::text from ids), true);
insert into radio_tracks (id, title, audio_url, duration_seconds) values ('00000000-0000-4000-8000-00000000e001', 'Piste test', 'https://exemple.org/a.mp3', 600);
select pg_temp.expect_error($$insert into radio_tracks (title, audio_url, duration_seconds) values ('x', 'http://exemple.org/a.mp3', 60)$$, 'radio : fichier en https uniquement');
select pg_temp.expect_error($$insert into radio_tracks (title, audio_url, duration_seconds) values ('x', 'javascript:alert(1)', 60)$$, 'radio : aucun lien piégé');
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from radio_tracks) = 0, 'radio hors antenne : la grille n''est pas publique');
select set_config('app.user_id', (select media::text from ids), true);
update radio_settings set on_air = true;
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from radio_tracks) = 1 and (select on_air from radio_settings), 'radio à l''antenne : le public voit la grille');
update radio_settings set on_air = false;
select pg_temp.check((select on_air from radio_settings), 'un visiteur ne coupe pas l''antenne');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$insert into radio_tracks (title, audio_url, duration_seconds) values ('x', 'https://exemple.org/b.mp3', 60)$$, 'un membre ne programme pas la radio');
update radio_settings set on_air = false;
select pg_temp.check((select on_air from radio_settings), 'ni ne coupe l''antenne');
select set_config('app.user_id', (select redac::text from ids), true);
delete from radio_tracks;
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from radio_tracks) = 1, 'l''équipe éditoriale ne touche pas à la radio');
select set_config('app.user_id', (select comite::text from ids), true);
update radio_settings set on_air = false;
delete from radio_tracks where id = '00000000-0000-4000-8000-00000000e001';
select pg_temp.check((select count(*) from radio_tracks) = 0 and not (select on_air from radio_settings), 'le comité programme et coupe l''antenne');
select set_config('app.user_id', (select membre::text from ids), true);

-- Longs fichiers audio (radio) : envoi réservé au programmateur, lecture une fois complet --
select set_config('app.user_id', (select media::text from ids), true);
insert into media_assets (id, kind, url, is_private, uploaded_by, mime, size_bytes, purpose, chunked, complete)
values ('00000000-0000-4000-8000-00000000f0a1', 'audio', '/api/media/f0a1', false, (select media from ids), 'audio/mpeg', 30000000, 'public', true, false);
insert into media_chunks (media_id, n, data) values ('00000000-0000-4000-8000-00000000f0a1', 0, '\x494433');
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from media_chunks where media_id = '00000000-0000-4000-8000-00000000f0a1') = 0, 'audio en cours d''envoi : illisible par le public');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$insert into media_chunks (media_id, n, data) values ('00000000-0000-4000-8000-00000000f0a1', 1, '\x00')$$, 'un membre n''ajoute rien au fichier d''un autre');
select pg_temp.expect_error($$insert into media_assets (kind, url, is_private, uploaded_by, size_bytes, purpose) values ('image', '/x', false, (select membre from ids), 30000000, 'public')$$, 'une image reste limitée à 5 Mo');
select set_config('app.user_id', (select media::text from ids), true);
update media_assets set complete = true where id = '00000000-0000-4000-8000-00000000f0a1';
select pg_temp.expect_error($$insert into media_chunks (media_id, n, data) values ('00000000-0000-4000-8000-00000000f0a1', 1, '\x00')$$, 'un fichier terminé n''est plus modifiable');
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from media_chunks where media_id = '00000000-0000-4000-8000-00000000f0a1') = 1, 'fichier complet : lisible par tous');
select set_config('app.user_id', (select membre::text from ids), true);

-- Témoignage à la une ---------------------------------------------------------------
select set_config('app.user_id', (select media::text from ids), true);
select pg_temp.expect_error($$update testimonies set featured_at = now() where id = (select id from testimonies where status = 'publie' order by id limit 1)$$, 'le responsable média ne met pas un témoignage à la une');
select set_config('app.user_id', (select comite::text from ids), true);
update testimonies set featured_at = now() where id = (select id from testimonies where status = 'publie' order by id limit 1);
select pg_temp.check((select count(*) from testimonies where featured_at is not null) = 1, 'le comité met un témoignage publié à la une');
update testimonies set featured_at = now() where id = (select id from testimonies where status <> 'publie' order by id limit 1);
select pg_temp.check((select count(*) from testimonies where featured_at is not null and status <> 'publie') = 0, 'un témoignage non publié ne peut pas être à la une');
select set_config('app.user_id', (select membre::text from ids), true);

-- Statistiques de connexion ------------------------------------------------------------
select set_config('app.user_id', '', true);
select record_visit('0123456789abcdef', '/temoignages', 'mobile', 'Google');
select record_visit('0123456789abcdef', '/bible', 'mobile', 'Google');
select pg_temp.expect_error($$select count(*) from site_visits$$, 'les visites brutes ne sont pas lisibles');
select pg_temp.expect_error($$select record_visit('pas-un-id', '/', 'mobile', '')$$, 'un identifiant de visiteur mal formé est refusé');
select pg_temp.expect_error($$select connection_stats(30)$$, 'un visiteur ne lit pas les statistiques de connexion');
select record_login((select membre from ids), 'application');
select pg_temp.expect_error($$select count(*) from login_events$$, 'les connexions brutes ne sont pas lisibles');
select set_config('app.user_id', (select comite::text from ids), true);
select pg_temp.check((connection_stats(30)->'visits'->>'visitors')::int = 1 and (connection_stats(30)->'visits'->>'pages')::int = 2, 'le comité voit 1 visiteur et 2 pages vues');
select pg_temp.check(connection_stats(30)->'logins'->'recent' = 'null'::jsonb, 'le comité ne voit pas la liste nominative des connexions');
select set_config('app.user_id', (select tech::text from ids), true);
select pg_temp.check(jsonb_array_length(connection_stats(30)->'logins'->'recent') = 1, 'le gestionnaire des comptes voit les dernières connexions');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$select connection_stats(30)$$, 'un membre ne lit pas les statistiques de connexion');

-- Leçons du culte ------------------------------------------------------------------
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$insert into lesson_questions (title, status) values ('Une question posée par un membre', 'publie')$$, 'un membre ne publie pas de question');
select set_config('app.user_id', (select comite::text from ids), true);
insert into lesson_questions (id, title, status, opens_at, closes_at)
values ('00000000-0000-4000-8000-00000000d001', 'Quelles leçons tirez-vous du culte de dimanche ?', 'publie', now() - interval '1 hour', now() + interval '6 days');
insert into lesson_questions (title, status) values ('Question encore en brouillon', 'brouillon');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.check((select count(*) from lesson_questions) = 1, 'les membres ne voient pas les brouillons');
select pg_temp.check((select count(*) from notifications where dedupe_key = 'lecon:' || '00000000-0000-4000-8000-00000000d001') = 1, 'la publication d''une question notifie les membres');
insert into lesson_answers (id, question_id, author_id, author_name, body) values ('00000000-0000-4000-8000-00000000e001', '00000000-0000-4000-8000-00000000d001', (select membre from ids), 'Membre', 'La foi grandit quand on met la Parole en pratique.');
select pg_temp.expect_error($$insert into lesson_answers (question_id, author_id, author_name, body) values ('00000000-0000-4000-8000-00000000d001', (select membre from ids), 'Membre', 'Une deuxième réponse à la même question')$$, 'une seule réponse par membre et par question');
select pg_temp.expect_error($$insert into lesson_answers (question_id, author_id, author_name, body) values ('00000000-0000-4000-8000-00000000d001', (select autre from ids), 'Autre', 'Une réponse au nom d''un autre membre')$$, 'on ne répond pas au nom d''un autre membre');
select set_config('app.user_id', (select media::text from ids), true);
insert into lesson_answers (id, question_id, author_id, author_name, body) values ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000d001', (select media from ids), 'Média', 'Dieu honore ceux qui persévèrent dans la prière.');
select set_config('app.user_id', (select redac::text from ids), true);
insert into lesson_answers (id, question_id, author_id, author_name, body) values ('00000000-0000-4000-8000-00000000e003', '00000000-0000-4000-8000-00000000d001', (select redac from ids), 'Rédac', 'La sagesse commence par la crainte de l''Éternel.');
select set_config('app.user_id', (select tech::text from ids), true);
insert into lesson_answers (id, question_id, author_id, author_name, body) values ('00000000-0000-4000-8000-00000000e004', '00000000-0000-4000-8000-00000000d001', (select tech from ids), 'Tech', 'Une réponse que trois membres vont signaler.');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$insert into lesson_votes (answer_id, question_id, user_id) values ('00000000-0000-4000-8000-00000000e001', '00000000-0000-4000-8000-00000000d001', (select membre from ids))$$, 'on ne vote pas pour sa propre réponse');
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.expect_error($$insert into lesson_votes (answer_id, question_id, user_id) values ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000d001', (select membre from ids))$$, 'on ne vote pas au nom d''un autre membre');
insert into lesson_votes (answer_id, question_id, user_id) values ('00000000-0000-4000-8000-00000000e001', '00000000-0000-4000-8000-00000000d001', (select autre from ids)), ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000d001', (select autre from ids)), ('00000000-0000-4000-8000-00000000e003', '00000000-0000-4000-8000-00000000d001', (select autre from ids));
select pg_temp.expect_error($$insert into lesson_votes (answer_id, question_id, user_id) values ('00000000-0000-4000-8000-00000000e004', '00000000-0000-4000-8000-00000000d001', (select autre from ids))$$, '3 votes au plus par question');
select pg_temp.check((select vote_count from lesson_answers where id = '00000000-0000-4000-8000-00000000e001') = 1, 'le compteur de votes augmente');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.check((select count(*) from notifications where type_code = 'lecon_vote') = 1, 'l''auteur est prévenu des votes reçus');
update lesson_answers set vote_count = 99, body = 'La foi grandit quand on met la Parole en pratique chaque jour.' where id = '00000000-0000-4000-8000-00000000e001';
select pg_temp.check((select vote_count = 1 and body like '%chaque jour.' from lesson_answers where id = '00000000-0000-4000-8000-00000000e001'), 'l''auteur modifie son texte sans toucher aux votes');
select pg_temp.check((select points from lesson_leaderboard('semaine', 20) where user_id = (select membre from ids)) = 13, 'points : 10 par réponse + 3 par vote reçu');
select pg_temp.check((select points from lesson_leaderboard('semaine', 20) where user_id = (select autre from ids)) = 3, 'points : 1 par vote donné');
select set_config('app.user_id', '', true);
select pg_temp.expect_error($$select * from lesson_leaderboard('semaine', 20)$$, 'un visiteur ne voit pas le classement');
select pg_temp.check((select count(*) from lesson_answers) = 4, 'un visiteur lit les réponses d''une question publiée');
select set_config('app.user_id', (select membre::text from ids), true);
insert into lesson_reports (answer_id, user_id) values ('00000000-0000-4000-8000-00000000e004', (select membre from ids));
select set_config('app.user_id', (select media::text from ids), true);
insert into lesson_reports (answer_id, user_id) values ('00000000-0000-4000-8000-00000000e004', (select media from ids));
select set_config('app.user_id', (select redac::text from ids), true);
insert into lesson_reports (answer_id, user_id) values ('00000000-0000-4000-8000-00000000e004', (select redac from ids));
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.check((select count(*) from lesson_answers) = 3, '3 signalements : la réponse est masquée');
select set_config('app.user_id', (select tech::text from ids), true);
update lesson_answers set status = 'publie' where id = '00000000-0000-4000-8000-00000000e004';
select pg_temp.check((select status from lesson_answers where id = '00000000-0000-4000-8000-00000000e004') = 'masque', 'l''auteur ne démasque pas sa réponse');
select set_config('app.user_id', (select comite::text from ids), true);
update lesson_answers set status = 'publie', report_count = 0 where id = '00000000-0000-4000-8000-00000000e004';
select pg_temp.check((select status from lesson_answers where id = '00000000-0000-4000-8000-00000000e004') = 'publie', 'le comité rétablit une réponse');
select pg_temp.expect_error($$update lesson_answers set body = 'Réécrite par le comité, ce qui est interdit' where id = '00000000-0000-4000-8000-00000000e001'$$, 'le comité masque une réponse mais ne la réécrit pas');
update lesson_questions set opens_at = now() - interval '2 hours', closes_at = now() - interval '1 minute' where id = '00000000-0000-4000-8000-00000000d001';
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.expect_error($$delete from lesson_votes where answer_id = '00000000-0000-4000-8000-00000000e001'$$, 'question close : on ne retire plus son vote');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$insert into lesson_votes (answer_id, question_id, user_id) values ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000d001', (select membre from ids))$$, 'question close : plus de vote');
select pg_temp.expect_error($$update lesson_answers set body = 'Modifiée après la clôture de la question' where id = '00000000-0000-4000-8000-00000000e001'$$, 'question close : la réponse n''est plus modifiable');
select pg_temp.check((select points from lesson_leaderboard('semaine', 20) where user_id = (select membre from ids)) = 43, 'réponse retenue à la clôture : +30 points');
select pg_temp.check((lesson_my_points()->>'podiums')::int = 1, 'le membre voit ses réponses retenues');

-- Direct des cultes ----------------------------------------------------------------
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$insert into live_streams (title, url) values ('Faux direct', 'https://youtu.be/abcdefghijk')$$, 'un membre ne lance pas de direct');
select set_config('app.user_id', (select media::text from ids), true);
select pg_temp.expect_error($$insert into live_streams (title, url) values ('Direct', 'http://exemple.ci/live')$$, 'le lien du direct doit être en https');
insert into live_streams (id, title, url, platform, started_by) values ('00000000-0000-4000-8000-00000000f001', 'Culte du dimanche', 'https://www.youtube.com/live/abcdefghijk', 'youtube', (select media from ids));
select pg_temp.expect_error($$insert into live_streams (title, url) values ('Deuxième direct', 'https://youtu.be/abcdefghijk')$$, 'un seul direct à la fois');
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from live_now) = 1, 'un visiteur voit le direct en cours');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.check((select count(*) from notifications where dedupe_key = 'direct:00000000-0000-4000-8000-00000000f001') = 1, 'le lancement du direct notifie les membres');
update live_streams set ended_at = now() where id = '00000000-0000-4000-8000-00000000f001';
select pg_temp.check((select count(*) from live_now) = 1, 'un membre ne termine pas le direct');
reset role;
insert into user_devices (user_id, kind, endpoint) values ((select membre from ids), 'expo', 'ExponentPushToken[test-direct]');
select pg_temp.check((select count(*) from delivery_targets(500) t where t.user_id = (select membre from ids) and t.channel = 'push' and t.href = '/direct') = 1, 'la notification du direct part sur le téléphone par défaut');
insert into user_notification_preferences (user_id, type_code, in_app, push, email) values ((select membre from ids), 'direct', true, false, false);
select pg_temp.check((select count(*) from delivery_targets(500) t where t.user_id = (select membre from ids) and t.href = '/direct') = 0, 'un membre qui coupe le push du direct ne le reçoit plus');
set local role sage_app;
select set_config('app.user_id', (select media::text from ids), true);
update live_streams set ended_at = now() where id = '00000000-0000-4000-8000-00000000f001';
select pg_temp.check((select count(*) from live_now) = 0, 'l''équipe média termine le direct');
update live_streams set ended_at = null, started_at = now() - interval '9 hours' where id = '00000000-0000-4000-8000-00000000f001';
select pg_temp.check((select count(*) from live_now) = 0, 'un direct oublié disparaît au bout de 8 heures');

-- Espace des églises locales -------------------------------------------------------
reset role;
insert into user_roles (user_id, role_id) select (select autre from ids), id from roles where code = 'responsable_eglise';
set local role sage_app;
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.expect_error($$insert into church_submissions (id, church_id, kind, title, event_type, starts_at, submitted_by) values ('00000000-0000-4000-8000-000000009009', '00000000-0000-4000-8000-000000000101', 'programme', 'Culte pirate', 'culte', now() + interval '3 days', (select membre from ids))$$, 'un membre ne propose pas de programme pour une église');
select pg_temp.expect_error($$insert into church_managers (user_id, church_id) values ((select membre from ids), '00000000-0000-4000-8000-000000000101')$$, 'un membre ne se rattache pas à une église');
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.expect_error($$insert into church_submissions (church_id, kind, title, event_type, starts_at, submitted_by) values ('00000000-0000-4000-8000-000000000101', 'programme', 'Culte sans église confiée', 'culte', now() + interval '3 days', (select autre from ids))$$, 'un responsable sans église confiée ne propose rien');
select set_config('app.user_id', (select tech::text from ids), true);
insert into church_managers (user_id, church_id) values ((select autre from ids), '00000000-0000-4000-8000-000000000101');
select set_config('app.user_id', (select autre::text from ids), true);
insert into church_submissions (id, church_id, kind, title, body, event_type, starts_at, venue, submitted_by)
values ('00000000-0000-4000-8000-000000009001', '00000000-0000-4000-8000-000000000101', 'programme', 'Veillée de prière à Abidjan', 'Une nuit de prière et d''adoration.', 'veillee', now() + interval '5 days', 'Temple', (select autre from ids));
select pg_temp.expect_error($$insert into church_submissions (church_id, kind, title, event_type, starts_at, submitted_by) values ((select id from churches where slug = 'bouake'), 'programme', 'Culte dans une autre église', 'culte', now() + interval '3 days', (select autre from ids))$$, 'un responsable ne propose pas pour une autre église');
select pg_temp.expect_error($$insert into church_submissions (church_id, kind, title, body, status, submitted_by) values ('00000000-0000-4000-8000-000000000101', 'annonce', 'Annonce déjà publiée', 'Une annonce qui se publierait toute seule sans le comité.', 'publie', (select autre from ids))$$, 'un responsable ne publie pas lui-même');
select pg_temp.expect_error($$update church_submissions set status = 'publie' where id = '00000000-0000-4000-8000-000000009001'$$, 'un responsable ne valide pas sa proposition');
select pg_temp.expect_error($$select review_church_submission('00000000-0000-4000-8000-000000009001', 'publier', '')$$, 'seul le comité décide');
select set_config('app.user_id', (select membre::text from ids), true);
select pg_temp.check((select count(*) from church_submissions) = 0, 'un membre ne lit pas les propositions');
select set_config('app.user_id', (select comite::text from ids), true);
select pg_temp.check((select count(*) from notifications where dedupe_key = 'eglise:' || '00000000-0000-4000-8000-000000009001') = 1, 'le comité est prévenu d''une proposition');
select review_church_submission('00000000-0000-4000-8000-000000009001', 'publier', 'Merci, c''est en ligne.');
select pg_temp.check((select e.status = 'annonce' and e.church_id = '00000000-0000-4000-8000-000000000101' and e.type = 'veillee' and e.venue = 'Temple'
  from church_submissions s join events e on e.id = s.event_id where s.id = '00000000-0000-4000-8000-000000009001'), 'la proposition validée devient un programme de l''église');
select pg_temp.expect_error($$select review_church_submission('00000000-0000-4000-8000-000000009001', 'refuser', 'Trop tard')$$, 'une proposition n''est traitée qu''une fois');
select set_config('app.user_id', (select autre::text from ids), true);
select pg_temp.check((select count(*) from notifications where dedupe_key = 'eglise-decision:' || '00000000-0000-4000-8000-000000009001') = 1, 'le responsable est prévenu de la décision');
select pg_temp.expect_error($$update church_submissions set title = 'Modifiée après publication' where id = '00000000-0000-4000-8000-000000009001'$$, 'une proposition publiée n''est plus modifiable');
delete from church_submissions where id = '00000000-0000-4000-8000-000000009001';
select pg_temp.check((select count(*) from church_submissions where id = '00000000-0000-4000-8000-000000009001') = 1, 'une proposition publiée ne se supprime pas');
insert into church_submissions (id, church_id, kind, title, body, submitted_by)
values ('00000000-0000-4000-8000-000000009002', '00000000-0000-4000-8000-000000000101', 'annonce', 'Collecte de vêtements', 'Nous collectons des vêtements pour les familles du quartier tout le mois.', (select autre from ids)),
       ('00000000-0000-4000-8000-000000009003', '00000000-0000-4000-8000-000000000101', 'annonce', 'Baptêmes le mois prochain', 'Les baptêmes auront lieu le premier dimanche du mois prochain après le culte.', (select autre from ids));
update church_submissions set title = 'Collecte de vêtements et de vivres' where id = '00000000-0000-4000-8000-000000009002';
select pg_temp.check((select title from church_submissions where id = '00000000-0000-4000-8000-000000009002') like '%vivres', 'le responsable corrige sa proposition en attente');
select set_config('app.user_id', (select comite::text from ids), true);
select review_church_submission('00000000-0000-4000-8000-000000009002', 'refuser', 'Merci de préciser le lieu de dépôt.');
select pg_temp.check((select status = 'refuse' and news_id is null from church_submissions where id = '00000000-0000-4000-8000-000000009002'), 'un refus ne publie rien');
select review_church_submission('00000000-0000-4000-8000-000000009003', 'publier', '');
select set_config('app.user_id', '', true);
select pg_temp.check((select count(*) from news_articles n where n.title = 'Baptêmes le mois prochain' and n.author_label = 'MSA Abidjan') = 1, 'l''annonce validée est publiée au nom de l''église');

-- Mise en production : tentatives de connexion et suppression de compte ------------
select set_config('app.user_id', '', true);
select pg_temp.expect_error($$select count(*) from auth_failures$$, 'les traces de connexion ne sont pas lisibles');
select auth_record_failure('cible@exemple.ci', '10.0.0.1') from generate_series(1, 7);
select pg_temp.check(not auth_throttled('cible@exemple.ci', '10.0.0.2'), '7 échecs : connexion encore permise');
select auth_record_failure('cible@exemple.ci', '10.0.0.1');
select pg_temp.check(auth_throttled('CIBLE@exemple.ci', '10.0.0.2'), '8 échecs : connexion bloquée pour cet e-mail');
select pg_temp.check(not auth_throttled('autre@exemple.ci', '10.0.0.2'), 'un autre e-mail n''est pas bloqué');
select auth_clear_failures('cible@exemple.ci');
select pg_temp.check(not auth_throttled('cible@exemple.ci', '10.0.0.2'), 'une connexion réussie efface le compteur');
select pg_temp.expect_error($$select auth_delete_account()$$, 'un visiteur ne supprime aucun compte');
select set_config('app.user_id', (select membre::text from ids), true);
select auth_delete_account();
select set_config('app.user_id', (select comite::text from ids), true);
select pg_temp.check((select count(*) from testimonies where contributor_id = (select membre from ids)) = 0, 'compte supprimé : plus aucun témoignage rattaché');
select pg_temp.check((select count(*) from testimonies where contributor_email = '' and status = 'publie') = (select count(*) from testimonies where status = 'publie' and contributor_email = ''), 'témoignages publiés conservés sans coordonnées');
select set_config('app.user_id', (select tech::text from ids), true);
select pg_temp.check((select count(*) from users where id = (select membre from ids)) = 0, 'le compte n''existe plus');
savepoint dernier_admin;
select auth_delete_account();
select pg_temp.expect_error($$set constraints all immediate$$, 'le dernier super administrateur ne supprime pas son compte');
rollback to savepoint dernier_admin;

reset role;
rollback;

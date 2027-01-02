-- Sage MSA — « Leçons du culte » : chaque semaine, le comité pose une question sur le
-- dernier culte ; les membres proposent leur réponse et votent pour celles qui les
-- édifient. Points et classement des membres (semaine, mois, depuis le début).

insert into permissions (code, label) values ('lessons.manage', 'Publier les questions des Leçons du culte et modérer les réponses')
on conflict (code) do nothing;
insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r, permissions p where r.code in ('comite', 'editorial') and p.code = 'lessons.manage'
on conflict do nothing;

insert into notification_types (code, label, default_enabled) values
  ('lecon', 'Question de la semaine (Leçons du culte)', true),
  ('lecon_vote', 'Votes pour mes réponses', true)
on conflict (code) do nothing;

-- ---------------------------------------------------------------- Questions
create table if not exists lesson_questions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 10 and 200),
  context text not null default '' check (char_length(context) <= 2000),
  event_id uuid references events(id) on delete set null,
  clip_id uuid references video_clips(id) on delete set null,
  opens_at timestamptz not null default now(),
  closes_at timestamptz not null default now() + interval '7 days',
  status text not null default 'brouillon' check (status in ('brouillon', 'publie')),
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (closes_at > opens_at)
);
create index if not exists lesson_questions_feed on lesson_questions (status, opens_at desc);

-- ---------------------------------------------------------------- Réponses
create table if not exists lesson_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references lesson_questions(id) on delete cascade,
  author_id uuid not null references users(id) on delete cascade,
  author_name text not null,
  church_id uuid references churches(id) on delete set null,
  body text not null check (char_length(body) between 20 and 1500),
  status text not null default 'publie' check (status in ('publie', 'masque')),
  vote_count int not null default 0,
  report_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (question_id, author_id)              -- une réponse par membre et par question
);
create index if not exists lesson_answers_question on lesson_answers (question_id, status, vote_count desc);

create table if not exists lesson_votes (
  answer_id uuid not null references lesson_answers(id) on delete cascade,
  question_id uuid not null references lesson_questions(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (answer_id, user_id)
);
create index if not exists lesson_votes_user on lesson_votes (question_id, user_id);

create table if not exists lesson_reports (
  answer_id uuid not null references lesson_answers(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  primary key (answer_id, user_id)
);

-- Apparaître ou non dans le classement (oui par défaut, modifiable dans Mon espace).
alter table user_profiles add column if not exists in_leaderboard boolean not null default true;

-- ---------------------------------------------------------------- Droits
alter table lesson_questions enable row level security;
alter table lesson_answers enable row level security;
alter table lesson_votes enable row level security;
alter table lesson_reports enable row level security;

drop policy if exists lq_read on lesson_questions;
create policy lq_read on lesson_questions for select using ((status = 'publie' and opens_at <= now()) or has_perm('lessons.manage'));
drop policy if exists lq_write on lesson_questions;
create policy lq_write on lesson_questions for all using (has_perm('lessons.manage')) with check (has_perm('lessons.manage'));

-- Réponses lisibles par tous (question publiée) ; réponse masquée : auteur et modérateurs seulement.
drop policy if exists la_read on lesson_answers;
create policy la_read on lesson_answers for select using (
  (status = 'publie' and exists (select 1 from lesson_questions q where q.id = question_id and q.status = 'publie' and q.opens_at <= now()))
  or author_id = app_uid() or has_perm('lessons.manage'));
drop policy if exists la_insert on lesson_answers;
create policy la_insert on lesson_answers for insert with check (
  author_id = app_uid() and status = 'publie'
  and exists (select 1 from lesson_questions q where q.id = question_id and q.status = 'publie' and now() between q.opens_at and q.closes_at));
drop policy if exists la_update on lesson_answers;
create policy la_update on lesson_answers for update
  using (author_id = app_uid() or has_perm('lessons.manage'))
  with check (author_id = app_uid() or has_perm('lessons.manage'));
drop policy if exists la_delete on lesson_answers;
create policy la_delete on lesson_answers for delete using (author_id = app_uid() or has_perm('lessons.manage'));

drop policy if exists lv_own on lesson_votes;
create policy lv_own on lesson_votes for all using (user_id = app_uid()) with check (user_id = app_uid());
drop policy if exists lr_own on lesson_reports;
create policy lr_own on lesson_reports for all using (user_id = app_uid() or has_perm('lessons.manage')) with check (user_id = app_uid());

grant select, insert, update, delete on lesson_questions, lesson_answers to sage_app;
grant select, insert, delete on lesson_votes, lesson_reports to sage_app;

-- ---------------------------------------------------------------- Règles métier
-- Un auteur ne modifie que le texte de sa réponse, tant que la question est ouverte.
create or replace function lesson_answer_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare open boolean;
begin
  if current_setting('app.lesson_system', true) = '1' then return new; end if;
  if tg_op = 'UPDATE' and not has_perm('lessons.manage') then
    select now() between q.opens_at and q.closes_at into open from lesson_questions q where q.id = old.question_id;
    if not coalesce(open, false) then raise exception 'La question est close : la réponse ne peut plus être modifiée' using errcode = '42501'; end if;
    new.vote_count := old.vote_count; new.report_count := old.report_count; new.status := old.status;
    new.question_id := old.question_id; new.author_id := old.author_id; new.author_name := old.author_name; new.church_id := old.church_id;
  end if;
  if tg_op = 'UPDATE' and has_perm('lessons.manage') and new.body is distinct from old.body and old.author_id <> app_uid() then
    raise exception 'Un modérateur masque une réponse, il ne la réécrit pas' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists lesson_answer_guard on lesson_answers;
create trigger lesson_answer_guard before update on lesson_answers for each row execute function lesson_answer_guard();

-- Vote : question ouverte, pas pour soi-même, 3 votes au plus par question ; compteur et notification.
create or replace function lesson_vote_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare a lesson_answers; q lesson_questions;
begin
  select * into a from lesson_answers where id = new.answer_id;
  if a.id is null or a.status <> 'publie' then raise exception 'Réponse introuvable' using errcode = '42501'; end if;
  select * into q from lesson_questions where id = a.question_id;
  if q.status <> 'publie' or now() not between q.opens_at and q.closes_at then raise exception 'Les votes sont clos pour cette question' using errcode = '42501'; end if;
  if a.author_id = new.user_id then raise exception 'On ne vote pas pour sa propre réponse' using errcode = '42501'; end if;
  new.question_id := a.question_id;
  if (select count(*) from lesson_votes v where v.question_id = a.question_id and v.user_id = new.user_id) >= 3 then
    raise exception 'Vous avez déjà donné vos 3 votes pour cette question' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists lesson_vote_guard on lesson_votes;
create trigger lesson_vote_guard before insert on lesson_votes for each row execute function lesson_vote_guard();

-- Retirer son vote : seulement tant que la question est ouverte.
create or replace function lesson_unvote_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- suppression en cascade (compte, réponse ou question supprimés) : toujours permise
  if pg_trigger_depth() > 1 then return old; end if;
  if not exists (select 1 from lesson_questions q where q.id = old.question_id and now() between q.opens_at and q.closes_at) then
    raise exception 'Les votes sont clos pour cette question' using errcode = '42501';
  end if;
  return old;
end $$;
drop trigger if exists lesson_unvote_guard on lesson_votes;
create trigger lesson_unvote_guard before delete on lesson_votes for each row execute function lesson_unvote_guard();

create or replace function lesson_vote_count() returns trigger language plpgsql security definer set search_path = public as $$
declare a lesson_answers;
begin
  perform set_config('app.lesson_system', '1', true);
  if tg_op = 'INSERT' then
    update lesson_answers set vote_count = vote_count + 1 where id = new.answer_id returning * into a;
    insert into notifications (user_id, type_code, title, body, href, dedupe_key)
    select a.author_id, 'lecon_vote', 'Votre leçon édifie les membres',
           'Des membres ont voté pour votre réponse aux Leçons du culte.', '/lecons/' || a.question_id, 'lecon_vote:' || a.id || ':' || current_date
    where exists (select 1 from user_notification_preferences p where p.user_id = a.author_id and p.type_code = 'lecon_vote' and p.in_app)
       or not exists (select 1 from user_notification_preferences p where p.user_id = a.author_id and p.type_code = 'lecon_vote')
    on conflict (user_id, dedupe_key) do nothing;
  else
    update lesson_answers set vote_count = greatest(0, vote_count - 1) where id = old.answer_id;
  end if;
  perform set_config('app.lesson_system', '', true);
  return null;
end $$;
drop trigger if exists lesson_vote_count on lesson_votes;
create trigger lesson_vote_count after insert or delete on lesson_votes for each row execute function lesson_vote_count();

-- 3 signalements : la réponse est masquée en attendant la modération.
create or replace function lesson_report_count() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform set_config('app.lesson_system', '1', true);
  update lesson_answers set report_count = report_count + 1,
         status = case when report_count + 1 >= 3 then 'masque' else status end
   where id = new.answer_id and author_id <> new.user_id;
  perform set_config('app.lesson_system', '', true);
  return null;
end $$;
drop trigger if exists lesson_report_count on lesson_reports;
create trigger lesson_report_count after insert on lesson_reports for each row execute function lesson_report_count();

-- Publication d'une question : notification aux membres.
create or replace function on_lesson_published() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'publie' and (tg_op = 'INSERT' or old.status is distinct from 'publie') then
    perform notify_subscribers('lecon', 'Leçons du culte : la question de la semaine', new.title, '/lecons/' || new.id, 'lecon:' || new.id, null);
  end if;
  return null;
end $$;
drop trigger if exists lesson_published on lesson_questions;
create trigger lesson_published after insert or update of status on lesson_questions for each row execute function on_lesson_published();

-- ---------------------------------------------------------------- Points et classement
-- Barème : réponse publiée 10 · vote reçu 3 · vote donné 1 ·
-- réponse retenue (1re, 2e, 3e d'une question close, au moins un vote) : +30, +20, +10.
-- Les points comptent à la date de l'action (réponse, vote) ou de la clôture (podium).
create or replace view lesson_points as
  select a.author_id as user_id, a.created_at as at, 10 as pts, 'reponse' as kind, a.question_id
    from lesson_answers a where a.status = 'publie'
  union all
  select a.author_id, v.created_at, 3, 'vote_recu', a.question_id
    from lesson_votes v join lesson_answers a on a.id = v.answer_id where a.status = 'publie'
  union all
  select v.user_id, v.created_at, 1, 'vote_donne', v.question_id from lesson_votes v
  union all
  select r.author_id, r.closes_at, case r.rk when 1 then 30 when 2 then 20 else 10 end, 'podium', r.question_id
    from (select a.author_id, a.question_id, q.closes_at,
                 rank() over (partition by a.question_id order by a.vote_count desc) rk, a.vote_count
            from lesson_answers a join lesson_questions q on q.id = a.question_id
           where a.status = 'publie' and q.status = 'publie' and q.closes_at < now()) r
   where r.rk <= 3 and r.vote_count > 0;
revoke all on lesson_points from sage_app;

-- Classement : membres connectés seulement ; les membres qui ne souhaitent pas apparaître
-- sont comptés dans « mes points » mais absents de la liste.
create or replace function lesson_leaderboard(p_period text default 'semaine', p_limit int default 20)
returns table (user_id uuid, name text, church text, points bigint, answers bigint, podiums bigint, rank bigint, me boolean)
language plpgsql stable security definer set search_path = public as $$
declare since timestamptz := case p_period
  when 'semaine' then date_trunc('week', now())
  when 'mois' then date_trunc('month', now())
  else '-infinity'::timestamptz end;
begin
  if app_uid() is null then raise exception 'Connectez-vous pour voir le classement' using errcode = '42501'; end if;
  return query
  with t as (
    select p.user_id, sum(p.pts) points, count(*) filter (where p.kind = 'reponse') answers, count(*) filter (where p.kind = 'podium') podiums
      from lesson_points p where p.at >= since group by p.user_id
  ), r as (
    select t.*, dense_rank() over (order by t.points desc) rk from t
  )
  select r.user_id, coalesce(nullif(up.display_name, ''), 'Membre'), c.name, r.points, r.answers, r.podiums, r.rk, r.user_id = app_uid()
    from r join users u on u.id = r.user_id and u.disabled_at is null
    left join user_profiles up on up.user_id = r.user_id
    left join churches c on c.id = up.church_id
   where coalesce(up.in_leaderboard, true) or r.user_id = app_uid()
   order by r.rk, coalesce(up.display_name, '')
   limit greatest(1, least(p_limit, 100));
end $$;

-- Églises : points cumulés de leurs membres sur la période.
create or replace function lesson_church_leaderboard(p_period text default 'mois')
returns table (church text, points bigint, members bigint)
language plpgsql stable security definer set search_path = public as $$
declare since timestamptz := case p_period
  when 'semaine' then date_trunc('week', now()) when 'mois' then date_trunc('month', now()) else '-infinity'::timestamptz end;
begin
  if app_uid() is null then raise exception 'Connectez-vous pour voir le classement' using errcode = '42501'; end if;
  return query
  select c.name, sum(p.pts)::bigint, count(distinct p.user_id)::bigint
    from lesson_points p join user_profiles up on up.user_id = p.user_id join churches c on c.id = up.church_id
   where p.at >= since group by c.name order by 2 desc limit 20;
end $$;

-- Mes points (toutes périodes) et mon rang de la semaine.
create or replace function lesson_my_points()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if app_uid() is null then return null; end if;
  return jsonb_build_object(
    'semaine', (select coalesce(sum(pts), 0) from lesson_points where user_id = app_uid() and at >= date_trunc('week', now())),
    'mois', (select coalesce(sum(pts), 0) from lesson_points where user_id = app_uid() and at >= date_trunc('month', now())),
    'total', (select coalesce(sum(pts), 0) from lesson_points where user_id = app_uid()),
    'answers', (select count(*) from lesson_answers where author_id = app_uid() and status = 'publie'),
    'podiums', (select count(*) from lesson_points where user_id = app_uid() and kind = 'podium'));
end $$;

revoke all on function lesson_leaderboard(text, int), lesson_church_leaderboard(text), lesson_my_points() from public;
grant execute on function lesson_leaderboard(text, int), lesson_church_leaderboard(text), lesson_my_points() to sage_app;

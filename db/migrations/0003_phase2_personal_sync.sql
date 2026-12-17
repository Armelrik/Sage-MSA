-- Phase 2 — édification personnelle : synchronisation des données privées,
-- plans personnels, historique, notifications push et e-mail.

-- Notes et surlignages : un surlignage seul n'a pas forcément de texte.
alter table user_notes alter column body set default '';
alter table user_notes add column if not exists ref_label text;
create unique index if not exists user_notes_verse on user_notes (user_id, book_id, chapter, verse);

-- Favoris : libellé et extrait affichables sans recharger la Bible.
alter table favorites add column if not exists label text;
alter table favorites add column if not exists excerpt text;

-- Mémorisation : listes identifiées côté client, éléments autoportants.
alter table memorization_lists add column if not exists client_key text;
create unique index if not exists memorization_lists_client on memorization_lists (user_id, client_key);
alter table memorization_list_items add column if not exists ref_label text;
alter table memorization_list_items add column if not exists text text;
alter table memorization_list_items add column if not exists href text;

-- Plans de lecture personnels : jours détaillés en JSON côté plan.
alter table reading_plans add column if not exists is_official boolean not null default true;

-- Historique de consultation (privé)
create table if not exists user_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  href text not null,
  label text not null,
  viewed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, href)
);
create trigger user_history_updated_at before update on user_history for each row execute function set_updated_at();
alter table user_history enable row level security;
create policy user_history_owner on user_history for all using (user_id = app_uid()) with check (user_id = app_uid());

-- Plans : lecture publique des plans officiels, plans personnels privés.
alter table reading_plans enable row level security;
create policy reading_plans_read on reading_plans for select using (owner_id is null or owner_id = app_uid());
create policy reading_plans_owner on reading_plans for all using (owner_id = app_uid()) with check (owner_id = app_uid());
alter table reading_plan_days enable row level security;
create policy reading_plan_days_read on reading_plan_days for select using (
  exists (select 1 from reading_plans p where p.id = plan_id and (p.owner_id is null or p.owner_id = app_uid())));
create policy reading_plan_days_owner on reading_plan_days for all
  using (exists (select 1 from reading_plans p where p.id = plan_id and p.owner_id = app_uid()))
  with check (exists (select 1 from reading_plans p where p.id = plan_id and p.owner_id = app_uid()));

-- Notifications : une seule livraison par canal, tentatives bornées.
alter table notification_deliveries add column if not exists next_attempt_at timestamptz not null default now();
create index if not exists notification_deliveries_pending on notification_deliveries (status, next_attempt_at);

-- E-mail des destinataires, lu par la tâche d'envoi uniquement (SECURITY DEFINER).
create or replace function delivery_targets(p_limit int)
returns table (notification_id uuid, user_id uuid, channel text, email text, title text, body text, href text)
language sql stable security definer set search_path = public as $$
  select n.id, n.user_id, c.channel, u.email, n.title, n.body, n.href
  from notifications n
  join users u on u.id = n.user_id and u.disabled_at is null
  cross join (values ('push'), ('email')) as c(channel)
  where n.created_at > now() - interval '2 days'
    and not exists (select 1 from notification_deliveries d where d.notification_id = n.id and d.channel = c.channel)
    and exists (
      select 1 from user_notification_preferences p
      where p.user_id = n.user_id and p.type_code = n.type_code
        and ((c.channel = 'push' and p.push) or (c.channel = 'email' and p.email)))
  order by n.created_at
  limit p_limit
$$;
revoke all on function delivery_targets(int) from public;

-- Rappels quotidiens (méditation, mémorisation) : une notification par jour et par utilisateur.
create or replace function create_daily_reminders(p_day date, p_meditation_title text, p_meditation_body text)
returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; k int;
begin
  insert into notifications (user_id, type_code, title, body, href, dedupe_key)
  select p.user_id, 'meditation', p_meditation_title, p_meditation_body, '/meditation', 'meditation:' || p_day
  from user_notification_preferences p
  where p.type_code = 'meditation' and (p.in_app or p.push or p.email)
  on conflict (user_id, dedupe_key) do nothing;
  get diagnostics k = row_count; n := n + k;

  insert into notifications (user_id, type_code, title, body, href, dedupe_key)
  select mp.user_id, 'memorisation', 'Rappel de mémorisation',
         count(*) || ' verset(s) à réviser aujourd''hui', '/meditation/memorisation', 'memorisation:' || p_day
  from memorization_progress mp
  join user_notification_preferences p on p.user_id = mp.user_id and p.type_code = 'memorisation' and (p.in_app or p.push or p.email)
  where mp.due_at <= (p_day + 1)::timestamptz
  group by mp.user_id
  on conflict (user_id, dedupe_key) do nothing;
  get diagnostics k = row_count; n := n + k;

  insert into notifications (user_id, type_code, title, body, href, dedupe_key)
  select r.user_id, 'plan_lecture', 'Votre lecture du jour', rp.title, '/meditation/plans', 'plan:' || r.plan_id || ':' || p_day
  from user_reading_progress r join reading_plans rp on rp.id = r.plan_id
  where r.reminders
  on conflict (user_id, dedupe_key) do nothing;
  get diagnostics k = row_count; n := n + k;
  return n;
end $$;
revoke all on function create_daily_reminders(date, text, text) from public;

grant select, insert, update, delete on user_history to sage_app;

-- Sage MSA — Direct des cultes : l'équipe média lance un direct (lien YouTube ou
-- Facebook) ; bandeau « En direct » sur le site et l'application, notification aux
-- membres (push activé par défaut pour ce type), historique des directs.

insert into notification_types (code, label, default_enabled) values ('direct', 'Cultes en direct', true)
on conflict (code) do nothing;

-- Push par défaut : envoyé sur le téléphone même sans préférence enregistrée.
alter table notification_types add column if not exists default_push boolean not null default false;
update notification_types set default_push = true where code = 'direct';

create or replace function delivery_targets(p_limit int)
returns table (notification_id uuid, user_id uuid, channel text, email text, title text, body text, href text)
language sql stable security definer set search_path = public as $$
  select n.id, n.user_id, c.channel, u.email, n.title, n.body, n.href
  from notifications n
  join users u on u.id = n.user_id and u.disabled_at is null
  join notification_types nt on nt.code = n.type_code
  cross join (values ('push'), ('email')) as c(channel)
  where n.created_at > now() - interval '2 days'
    and not exists (select 1 from notification_deliveries d where d.notification_id = n.id and d.channel = c.channel)
    and (
      exists (
        select 1 from user_notification_preferences p
        where p.user_id = n.user_id and p.type_code = n.type_code
          and ((c.channel = 'push' and p.push) or (c.channel = 'email' and p.email)))
      or (c.channel = 'push' and nt.default_push and not exists (
        select 1 from user_notification_preferences p where p.user_id = n.user_id and p.type_code = n.type_code)))
  order by n.created_at
  limit p_limit
$$;
revoke all on function delivery_targets(int) from public;

create table if not exists live_streams (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  url text not null check (url ~ '^https://' and char_length(url) <= 500),
  platform text not null default 'autre' check (platform in ('youtube', 'facebook', 'autre')),
  event_id uuid references events(id) on delete set null,
  church_id uuid references churches(id) on delete set null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  started_by uuid references users(id) on delete set null,
  check (ended_at is null or ended_at >= started_at)
);
-- Un seul direct à la fois.
create unique index if not exists live_streams_one_on_air on live_streams ((true)) where ended_at is null;
create index if not exists live_streams_recent on live_streams (started_at desc);

alter table live_streams enable row level security;
drop policy if exists live_read on live_streams;
create policy live_read on live_streams for select using (true);
drop policy if exists live_write on live_streams;
create policy live_write on live_streams for all using (has_perm('media.manage')) with check (has_perm('media.manage'));
grant select, insert, update, delete on live_streams to sage_app;

-- Direct en cours : non terminé et lancé il y a moins de 8 heures (un oubli de
-- « Terminer » ne laisse pas le bandeau affiché indéfiniment).
create or replace view live_now as
  select * from live_streams where ended_at is null and started_at > now() - interval '8 hours';
grant select on live_now to sage_app;

create or replace function on_live_started() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform notify_subscribers('direct', 'En direct : ' || new.title,
    'Le culte commence. Rejoignez-nous en direct sur Sage MSA.', '/direct', 'direct:' || new.id, new.church_id);
  return null;
end $$;
drop trigger if exists live_started on live_streams;
create trigger live_started after insert on live_streams for each row execute function on_live_started();

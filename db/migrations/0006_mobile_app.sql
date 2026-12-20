-- Sage MSA — application mobile (Expo) : jetons de notification Expo.
alter table user_devices drop constraint if exists user_devices_kind_check;
alter table user_devices add constraint user_devices_kind_check check (kind in ('web_push','fcm','apns','expo'));

-- Un téléphone ne reçoit les notifications que du dernier compte connecté dessus :
-- le jeton est retiré des autres comptes (fonction privilégiée, la RLS isolant les appareils).
create or replace function release_expo_token(p_token text) returns void
language sql security definer set search_path = public as $$
  delete from user_devices
  where kind = 'expo' and endpoint = p_token and app_uid() is not null and user_id <> app_uid()
$$;
revoke all on function release_expo_token(text) from public;
grant execute on function release_expo_token(text) to sage_app;

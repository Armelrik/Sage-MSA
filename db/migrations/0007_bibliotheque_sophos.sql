-- Sage MSA — Bibliothèque Sophos : les livres du Pasteur Jacques Amessan.

insert into permissions (code, label) values ('library.manage', 'Gérer la bibliothèque Sophos')
on conflict (code) do nothing;
insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r, permissions p where r.code = 'editorial' and p.code = 'library.manage'
on conflict do nothing;

create table if not exists books (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  author text not null default 'Pasteur Jacques Amessan',
  theme text not null default '',
  description text not null default '',
  excerpt text not null default '',
  cover_url text,
  published_on date,
  pages int check (pages is null or pages between 1 and 5000),
  isbn text,
  formats text[] not null default '{}' check (formats <@ array['papier','numerique','audio']),
  price text not null default '',
  buy_url text check (buy_url is null or buy_url ~ '^https://'),
  read_url text check (read_url is null or read_url ~ '^(https://|/api/media/)'),
  published boolean not null default false,
  featured boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists books_listing on books (published, featured desc, position, published_on desc nulls last);

alter table books enable row level security;
drop policy if exists books_read on books;
create policy books_read on books for select using (published or has_perm('library.manage'));
drop policy if exists books_write on books;
create policy books_write on books for all using (has_perm('library.manage')) with check (has_perm('library.manage'));
grant select, insert, update, delete on books to sage_app;

-- Couvertures et PDF publics envoyés par l'équipe de la bibliothèque.
drop policy if exists media_owner_insert on media_assets;
create policy media_owner_insert on media_assets for insert with check (
  uploaded_by = app_uid()
  and (is_private or has_perm('media.manage') or has_perm('events.manage') or has_perm('magazine.manage')
       or has_perm('news.write') or has_perm('library.manage')));

-- Notification « Nouveau livre » à la première publication.
insert into notification_types (code, label, default_enabled) values ('sophos', 'Bibliothèque Sophos', true)
on conflict (code) do nothing;

create or replace function on_book_published() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.published and (tg_op = 'INSERT' or not old.published) then
    perform notify_subscribers('sophos', 'Bibliothèque Sophos', 'Nouveau livre : ' || new.title,
                               '/bibliotheque/' || new.slug, 'sophos:' || new.id, null);
  end if;
  return null;
end $$;
drop trigger if exists book_notify on books;
create trigger book_notify after insert or update of published on books
for each row execute function on_book_published();

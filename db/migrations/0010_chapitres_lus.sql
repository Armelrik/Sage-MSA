-- Chapitres lus, par traduction : chacun voit ce qu'il a déjà lu et où il en est,
-- sans série ni compteur à entretenir. Données privées (RLS : propriétaire seul).

create table if not exists bible_chapter_reads (
  user_id uuid not null references users(id) on delete cascade,
  version text not null check (version ~ '^[a-z0-9]{2,12}$'),
  book_id smallint not null check (book_id between 1 and 66),
  chapter smallint not null check (chapter between 1 and 150),
  read_at timestamptz not null default now(),
  primary key (user_id, version, book_id, chapter)
);

alter table bible_chapter_reads enable row level security;
create policy bible_chapter_reads_owner on bible_chapter_reads for all
  using (user_id = app_uid()) with check (user_id = app_uid());
grant select, insert, update, delete on bible_chapter_reads to sage_app;

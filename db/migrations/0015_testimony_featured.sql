-- Témoignage « à la une » : choisi par le comité, mis en avant sur l'accueil et la page Témoignages.
alter table testimonies add column if not exists featured_at timestamptz;
create index if not exists testimonies_featured on testimonies (featured_at desc) where featured_at is not null;

-- Seul le comité (testimony.publish) met un témoignage à la une, et seulement s'il est publié.
create or replace function testimonies_feature_guard() returns trigger language plpgsql as $$
begin
  if new.featured_at is distinct from (case when tg_op = 'UPDATE' then old.featured_at else null end) then
    if not has_perm('testimony.publish') then
      raise exception 'Mise à la une réservée au comité MSA' using errcode = '42501';
    end if;
  end if;
  if new.featured_at is not null and new.status <> 'publie' then
    new.featured_at := null; -- un témoignage retiré quitte la une
  end if;
  return new;
end $$;
drop trigger if exists testimonies_feature_guard on testimonies;
create trigger testimonies_feature_guard before insert or update on testimonies
for each row execute function testimonies_feature_guard();

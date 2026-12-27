-- « Comprendre la Bible : de la vision globale à la révélation des principes ».
-- Fiches pédagogiques par niveau (Bible entière, Testaments, groupes de livres,
-- 66 livres, parcours par principes, charte). L'équipe éditoriale rédige ; le
-- comité MSA valide la doctrine et publie.

insert into permissions (code, label) values
  ('teaching.write', 'Rédiger les fiches « Comprendre la Bible »'),
  ('teaching.publish', 'Valider et publier les fiches « Comprendre la Bible »')
on conflict (code) do nothing;
insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r, permissions p
where (r.code = 'editorial' and p.code = 'teaching.write')
   or (r.code = 'comite' and p.code in ('teaching.write', 'teaching.publish'))
on conflict do nothing;

create table if not exists teaching_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('bible', 'testament', 'groupe', 'livre', 'theme', 'charte')),
  key text not null check (key ~ '^[A-Za-z0-9-]{1,40}$'),
  title text not null check (length(title) between 1 and 200),
  subtitle text not null default '' check (length(subtitle) <= 300),
  summary text not null default '' check (length(summary) <= 20000),
  content jsonb not null default '{}' check (jsonb_typeof(content) = 'object' and length(content::text) <= 200000),
  position int not null default 0,
  status text not null default 'brouillon' check (status in ('brouillon', 'a_valider', 'publie')),
  updated_by uuid references users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, key)
);
drop trigger if exists teaching_entries_updated_at on teaching_entries;
create trigger teaching_entries_updated_at before update on teaching_entries for each row execute function set_updated_at();

alter table teaching_entries enable row level security;
drop policy if exists teaching_read on teaching_entries;
create policy teaching_read on teaching_entries for select using (status = 'publie' or has_perm('teaching.write'));
drop policy if exists teaching_write on teaching_entries;
create policy teaching_write on teaching_entries for all using (has_perm('teaching.write')) with check (has_perm('teaching.write'));
grant select, insert, update, delete on teaching_entries to sage_app;

-- Seul le comité publie, modifie une fiche publiée ou la retire.
create or replace function teaching_guard() returns trigger language plpgsql as $$
begin
  if current_user <> 'sage_app' or has_perm('teaching.publish') then
    if tg_op <> 'DELETE' and new.status = 'publie' and (tg_op = 'INSERT' or old.status <> 'publie') then new.published_at := now(); end if;
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if tg_op = 'DELETE' then
    if old.status = 'publie' then raise exception 'Seul le comité peut supprimer une fiche publiée.'; end if;
    return old;
  end if;
  if new.status = 'publie' then raise exception 'La publication est réservée au comité MSA.'; end if;
  if tg_op = 'UPDATE' and old.status = 'publie' then raise exception 'Une fiche publiée ne peut être modifiée que par le comité.'; end if;
  return new;
end $$;
drop trigger if exists teaching_guard on teaching_entries;
create trigger teaching_guard before insert or update or delete on teaching_entries for each row execute function teaching_guard();

-- Contenu initial (document « Comprendre la Bible », version de travail).
insert into teaching_entries (kind, key, title, subtitle, summary, content, position, status, published_at) values
  ($t$bible$t$, $t$bible$t$, $t$La Bible entière$t$, $t$Le dessein éternel de Dieu$t$, $t$La Bible raconte l'histoire du dessein de Dieu de créer un peuple à son image, vivant en communion avec lui et manifestant son règne. À travers la désobéissance d'Adam, l'humanité est entrée dans le péché et la mort. Dieu a progressivement révélé son plan de rédemption à travers les alliances, la Loi, les prophètes et finalement Jésus-Christ.

Par sa mort et sa résurrection, Jésus rend possible la réconciliation de l'homme avec Dieu. Le Saint-Esprit œuvre désormais dans les croyants pour les transformer à l'image de Christ, tandis que l'Église poursuit sa mission jusqu'au retour du Seigneur et à la restauration finale de toutes choses.$t$, $t${"conclusion": "De Genèse à Apocalypse, Dieu révèle progressivement son dessein éternel en Jésus-Christ.", "refs": ["Éphésiens 1:9-10", "Colossiens 1:15-20", "Romains 8:29"], "axes": [{"name": "Historique", "message": "De la création à la nouvelle création", "development": ""}, {"name": "Christologique", "message": "Jésus-Christ, annoncé, révélé et glorifié", "development": ""}, {"name": "Relationnel", "message": "La restauration de la communion entre Dieu et l'homme", "development": ""}, {"name": "Spirituel", "message": "La chute, la régénération et la transformation de l'homme", "development": ""}, {"name": "Rédemption", "message": "Le salut de l'humanité par Jésus-Christ", "development": ""}, {"name": "Royaume", "message": "L'établissement du règne de Dieu", "development": ""}, {"name": "Alliances", "message": "La progression des engagements de Dieu envers l'homme", "development": ""}, {"name": "Prophétique", "message": "Les promesses de Dieu et leur accomplissement", "development": ""}, {"name": "Éternité", "message": "La destinée finale de l'homme et de la création", "development": ""}], "testamentsNote": "Il ne faut pas opposer artificiellement les deux Testaments : la grâce existe déjà dans l'Ancien Testament, tout comme l'obéissance et la sainteté demeurent fondamentales dans le Nouveau.", "foundingText": "Dans Luc 24:27, Jésus commence par Moïse, poursuit avec les prophètes et explique aux disciples ce qui le concerne dans les Écritures. Il leur permet de comprendre la cohérence de textes qu'ils connaissaient probablement déjà.\n\nNotre objectif : ne pas seulement transmettre la connaissance de la Bible, mais permettre au lecteur de comprendre la pensée de Dieu et de devenir progressivement la personne que Dieu désire qu'il soit."}$t$::jsonb, 0, 'publie', now()),
  ($t$testament$t$, $t$AT$t$, $t$Ancien Testament$t$, $t$La préparation$t$, $t$Dieu révèle sa nature, la condition de l'homme, sa sainteté, ses alliances et la nécessité d'un Sauveur.$t$, $t${"label": "39 livres", "principles": ["L'alliance", "La sainteté", "L'obéissance", "La foi", "Le sacrifice", "La justice", "La promesse messianique"]}$t$::jsonb, 1, 'publie', now()),
  ($t$testament$t$, $t$NT$t$, $t$Nouveau Testament$t$, $t$L'accomplissement$t$, $t$Jésus accomplit les promesses messianiques, inaugure la nouvelle alliance et révèle la vie nouvelle accessible par la foi.$t$, $t${"label": "27 livres", "principles": ["La grâce", "La justification", "La nouvelle naissance", "La sanctification", "L'amour", "La vie par l'Esprit", "La mission"]}$t$::jsonb, 2, 'publie', now()),
  ($t$groupe$t$, $t$pentateuque$t$, $t$Pentateuque$t$, $t$Les fondements, les origines et les alliances$t$, $t$$t$, $t${"dimension": "Les fondements, les origines et les alliances", "sections": {}}$t$::jsonb, 1, 'publie', now()),
  ($t$groupe$t$, $t$historiques$t$, $t$Livres historiques$t$, $t$La marche d'un peuple avec Dieu$t$, $t$$t$, $t${"dimension": "La marche d'un peuple avec Dieu", "sections": {}}$t$::jsonb, 2, 'publie', now()),
  ($t$groupe$t$, $t$poetiques$t$, $t$Livres poétiques et sapientiaux$t$, $t$La sagesse et la vie intérieure$t$, $t$$t$, $t${"dimension": "La sagesse et la vie intérieure", "sections": {}}$t$::jsonb, 3, 'publie', now()),
  ($t$groupe$t$, $t$grands-prophetes$t$, $t$Grands prophètes$t$, $t$La justice, le jugement et la restauration$t$, $t$$t$, $t${"dimension": "La justice, le jugement et la restauration", "sections": {}}$t$::jsonb, 4, 'publie', now()),
  ($t$groupe$t$, $t$petits-prophetes$t$, $t$Petits prophètes$t$, $t$La repentance, la fidélité et l'espérance$t$, $t$$t$, $t${"dimension": "La repentance, la fidélité et l'espérance", "sections": {}}$t$::jsonb, 5, 'publie', now()),
  ($t$groupe$t$, $t$evangiles$t$, $t$Évangiles$t$, $t$La personne, l'œuvre et les enseignements de Jésus$t$, $t$$t$, $t${"dimension": "La personne, l'œuvre et les enseignements de Jésus", "sections": {}}$t$::jsonb, 6, 'publie', now()),
  ($t$groupe$t$, $t$actes$t$, $t$Actes des Apôtres$t$, $t$Le Saint-Esprit et l'expansion de l'Église$t$, $t$$t$, $t${"dimension": "Le Saint-Esprit et l'expansion de l'Église", "sections": {}}$t$::jsonb, 7, 'publie', now()),
  ($t$groupe$t$, $t$epitres-pauliniennes$t$, $t$Épîtres pauliniennes$t$, $t$La doctrine et la vie nouvelle en Christ$t$, $t$$t$, $t${"dimension": "La doctrine et la vie nouvelle en Christ", "sections": {}}$t$::jsonb, 8, 'publie', now()),
  ($t$groupe$t$, $t$epitres-generales$t$, $t$Épîtres générales$t$, $t$La maturité, la persévérance et la foi pratique$t$, $t$$t$, $t${"dimension": "La maturité, la persévérance et la foi pratique", "sections": {}}$t$::jsonb, 9, 'publie', now()),
  ($t$groupe$t$, $t$apocalypse$t$, $t$Apocalypse$t$, $t$La victoire finale de Christ et l'éternité$t$, $t$$t$, $t${"dimension": "La victoire finale de Christ et l'éternité", "sections": {}}$t$::jsonb, 10, 'publie', now()),
  ($t$livre$t$, $t$Gen$t$, $t$Genèse$t$, $t$Le livre des origines et des fondements$t$, $t$De la création du monde à l'établissement de la famille d'Israël en Égypte.$t$, $t${"centralIdea": "Dieu crée, établit l'ordre, confie une responsabilité à l'homme et commence à révéler son plan de rédemption après la chute.", "sections": {}, "principles": [{"principle": "Identité", "ref": "Genèse 1:26", "teaching": "L'homme est créé à l'image de Dieu"}, {"principle": "Autorité", "ref": "Genèse 1:28", "teaching": "Dieu confie une responsabilité sur la création"}, {"principle": "Travail", "ref": "Genèse 2:15", "teaching": "L'homme reçoit une mission avant même la chute"}, {"principle": "Obéissance", "ref": "Genèse 2:16-17", "teaching": "La liberté s'accompagne de responsabilité"}, {"principle": "Péché", "ref": "Genèse 3", "teaching": "La désobéissance affecte la communion avec Dieu"}, {"principle": "Foi", "ref": "Genèse 15:6", "teaching": "Abraham croit Dieu et cela lui est imputé à justice"}, {"principle": "Alliance", "ref": "Genèse 17", "teaching": "Dieu s'engage dans une relation d'alliance"}, {"principle": "Providence", "ref": "Genèse 50:20", "teaching": "Dieu peut transformer le mal subi en bien"}], "connections": [{"from": "Le premier Adam", "to": "Christ, le dernier Adam", "ref": "1 Corinthiens 15:45"}, {"from": "La chute de l'homme", "to": "La justification en Christ", "ref": "Romains 5:12-19"}, {"from": "La descendance de la femme", "to": "La victoire de Christ sur le diable", "ref": "Hébreux 2:14"}, {"from": "La foi d'Abraham", "to": "La justification par la foi", "ref": "Romains 4"}, {"from": "La création", "to": "La nouvelle création", "ref": "2 Corinthiens 5:17"}, {"from": "L'arbre de vie", "to": "L'arbre de vie restauré", "ref": "Apocalypse 22:2"}]}$t$::jsonb, 1, 'publie', now()),
  ($t$theme$t$, $t$foi$t$, $t$La foi$t$, $t$$t$, $t$$t$, $t${"items": ["Abraham", "Hébreux", "Romains", "Jacques"]}$t$::jsonb, 1, 'publie', now()),
  ($t$theme$t$, $t$autorite-spirituelle$t$, $t$L'autorité spirituelle$t$, $t$$t$, $t$$t$, $t${"items": ["Genèse", "Exode", "Luc", "Éphésiens"]}$t$::jsonb, 2, 'publie', now()),
  ($t$theme$t$, $t$courage$t$, $t$Le courage$t$, $t$$t$, $t$$t$, $t${"items": ["Josué", "Juges", "Daniel", "Actes"]}$t$::jsonb, 3, 'publie', now()),
  ($t$theme$t$, $t$prophetique$t$, $t$Le prophétique$t$, $t$$t$, $t$$t$, $t${"items": ["Samuel", "Ésaïe", "Jérémie", "Daniel", "Corinthiens"]}$t$::jsonb, 4, 'publie', now()),
  ($t$theme$t$, $t$sagesse$t$, $t$La sagesse$t$, $t$$t$, $t$$t$, $t${"items": ["Proverbes", "Ecclésiaste", "Jacques"]}$t$::jsonb, 5, 'publie', now()),
  ($t$theme$t$, $t$priere$t$, $t$La prière$t$, $t$$t$, $t$$t$, $t${"items": ["Psaumes", "Daniel", "Luc", "Actes"]}$t$::jsonb, 6, 'publie', now()),
  ($t$theme$t$, $t$leadership$t$, $t$Le leadership$t$, $t$$t$, $t$$t$, $t${"items": ["Exode", "Néhémie", "Josué", "Timothée"]}$t$::jsonb, 7, 'publie', now()),
  ($t$theme$t$, $t$identite-en-christ$t$, $t$L'identité en Christ$t$, $t$$t$, $t$$t$, $t${"items": ["Jean", "Romains", "Éphésiens", "Colossiens"]}$t$::jsonb, 8, 'publie', now()),
  ($t$theme$t$, $t$prosperite-intendance$t$, $t$La prospérité et l'intendance$t$, $t$$t$, $t$$t$, $t${"items": ["Genèse", "Proverbes", "Matthieu", "Timothée"]}$t$::jsonb, 9, 'publie', now()),
  ($t$theme$t$, $t$guerison-interieure$t$, $t$La guérison intérieure$t$, $t$$t$, $t$$t$, $t${"items": ["Psaumes", "Ésaïe", "Jean", "Philippiens"]}$t$::jsonb, 10, 'publie', now()),
  ($t$theme$t$, $t$sanctification$t$, $t$La sanctification$t$, $t$$t$, $t$$t$, $t${"items": ["Lévitique", "Romains", "Hébreux", "Pierre"]}$t$::jsonb, 11, 'publie', now()),
  ($t$theme$t$, $t$amour$t$, $t$L'amour$t$, $t$$t$, $t$$t$, $t${"items": ["Jean", "Corinthiens", "1 Jean"]}$t$::jsonb, 12, 'publie', now()),
  ($t$charte$t$, $t$charte$t$, $t$Notre charte doctrinale et méthodologique$t$, $t$Rester ancrés dans la foi évangélique$t$, $t$Cette distinction est essentielle pour ne pas présenter une interprétation personnelle comme une vérité biblique incontestable. Le canon retenu est le canon protestant de 66 livres, avec une classification évangélique classique et la possibilité d'exposer les divergences doctrinales lorsqu'elles existent.$t$, $t${"foundations": ["L'autorité et l'inspiration des Saintes Écritures.", "La centralité de Jésus-Christ.", "Le salut par grâce, au moyen de la foi.", "La nécessité de la nouvelle naissance.", "La personne et l'œuvre du Saint-Esprit.", "La sanctification et la transformation à l'image de Christ.", "La mission de l'Église et l'espérance du retour de Jésus."], "distinctions": [{"title": "Ce que le texte dit", "text": "Les affirmations explicites des Écritures."}, {"title": "Ce que le texte signifie", "text": "Son interprétation à la lumière du contexte historique, littéraire et biblique."}, {"title": "Ce que nous pouvons en déduire", "text": "Les rapprochements spirituels, typologiques et doctrinaux, en précisant leur degré de certitude."}, {"title": "Ce que nous devons en faire", "text": "L'application concrète dans notre marche avec Dieu."}]}$t$::jsonb, 0, 'publie', now())
on conflict (kind, key) do nothing;

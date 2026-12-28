-- Le magazine s'appelle BTB Mag (Collectif des Frères en Christ). Les deux éditions et
-- l'actualité de démonstration, qui pointaient vers un lien factice, sont retirées.
update notification_types set label = 'BTB Mag' where code = 'bdm';
delete from magazine_publications where external_url = 'https://bdm-magazine.example'
  and id in ('00000000-0000-4000-8000-000000000801', '00000000-0000-4000-8000-000000000802');
update magazine_publications set title = 'BTB Mag' where title = 'BDM Magazine';
delete from news_articles where id = '00000000-0000-4000-8000-000000000704' and slug = 'bdm-magazine-nouvelle-edition';

-- Durée des vidéos intégrales (affichée sur les vignettes).
alter table video_clips add column if not exists full_duration text
  check (full_duration is null or full_duration ~ '^[0-9]{1,2}(:[0-5][0-9]){1,2}$');

-- Données de démonstration déjà chargées.
update video_clips v set full_duration = d.duration
from (values
  ('onction-prophetique-partie-2', '2:43:09'),
  ('onction-prophetique-partie-1', '2:57:00'),
  ('christ-amen-ancien-testament', '1:29:34'),
  ('redecouvrir-christ-at-partie-2', '2:04:02'),
  ('enfants-en-situation-de-handicap', '2:19:00'),
  ('redecouvrir-christ-at', '2:09:47'),
  ('renouveler-ses-connaissances', '1:52:29'),
  ('la-sagesse-du-javelot', '2:00:07'),
  ('satan-ne-veut-pas-que-tu-reflechisses', '2:23:40'),
  ('louange-et-adoration-tpm', '2:08:26'),
  ('objectifs-d-un-don-spirituel', '1:55:30')
) as d(slug, duration)
where v.slug = d.slug and v.full_duration is null;

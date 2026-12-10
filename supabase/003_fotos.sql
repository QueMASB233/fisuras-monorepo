-- Fotos reales para los reportes del seed, según la categoría de cada uno.
-- Córrelo después de 002_seed.sql. Solo toca reportes que usan las fotos de /demo.
update public.reports r
set photo_urls = array['/demo/dano-' || p.pool[1 + floor(random() * cardinality(p.pool))::int] || '.jpg']
from (values
  ('puente',           array[1, 6]),
  ('via',              array[5, 11]),
  ('deslizamiento',    array[5, 11]),
  ('muro_contencion',  array[11, 5]),
  ('vivienda',         array[2, 8, 10]),
  ('edificio_publico', array[3, 9, 12]),
  ('escuela',          array[9, 4]),
  ('hospital',         array[3, 9]),
  ('alcantarillado',   array[4, 12]),
  ('otro',             array[7, 12, 4])
) as p(category, pool)
where p.category = r.category
  and r.photo_urls[1] like '/demo/%';

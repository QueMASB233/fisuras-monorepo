insert into public.reports (title, description, category, property_type, urgency, lat, lng,
  province, canton, photo_urls, confirmations_count, created_at)
select
  l.label || ' con daños en ' || t.city,
  t.descr, t.cat,
  case when t.cat = 'vivienda' or t.r1 < 0.25 then 'privado' else 'publico' end,
  least(5, greatest(1, 1 + floor(random() * 3)::int + t.bias)),
  t.lat + (random() - 0.5) * 0.035,
  t.lng + (random() - 0.5) * 0.035,
  t.province, t.canton,
  array['/demo/dano-' || (1 + floor(random() * 12))::int || '.jpg'],
  floor(random() * (t.bias * 5 + 3))::int,
  now() - (random() * 14) * interval '1 day'
from (
  select c.*, g, random() as r1,
    (array['vivienda','edificio_publico','escuela','hospital','puente','via','muro_contencion','alcantarillado','deslizamiento','otro'])[1 + floor(random() * 10)::int] as cat,
    (array['Grietas diagonales en paredes de carga','Columna con hierro expuesto y fisuras',
           'Socavamiento en la base por el agua','Hundimiento visible del piso',
           'Muro inclinado hacia la calle','Desprendimiento de enlucido y filtraciones',
           'Estribos del puente erosionados por la corriente','Talud agrietado junto a la vía'])[1 + floor(random() * 8)::int] as descr
  from (values
    ('San Vicente','San Vicente','Manabí',-0.592,-80.405,30,2),
    ('Bahía de Caráquez','Sucre','Manabí',-0.600,-80.424,20,1),
    ('Chone','Chone','Manabí',-0.698,-80.094,14,1),
    ('Jama','Jama','Manabí',-0.200,-80.266,10,1),
    ('Portoviejo','Portoviejo','Manabí',-1.055,-80.454,14,0),
    ('Manta','Manta','Manabí',-0.968,-80.709,12,0),
    ('Esmeraldas','Esmeraldas','Esmeraldas',0.968,-79.652,10,1),
    ('Guayaquil','Guayaquil','Guayas',-2.171,-79.922,10,0)
  ) as c(city, canton, province, lat, lng, n, bias)
  cross join generate_series(1, c.n) g
) t
cross join lateral (select case t.cat
  when 'vivienda' then 'Vivienda' when 'edificio_publico' then 'Edificio público'
  when 'escuela' then 'Escuela' when 'hospital' then 'Centro de salud'
  when 'puente' then 'Puente' when 'via' then 'Vía' when 'muro_contencion' then 'Muro de contención'
  when 'alcantarillado' then 'Alcantarillado' when 'deslizamiento' then 'Deslizamiento'
  else 'Estructura' end as label) l;

-- Algunos resueltos y en revisión para la demo
update public.reports set status = 'resuelto',
  resolved_at = least(now(), created_at + interval '2 days'),
  resolution_note = 'Apuntalamiento y reparación completados por cuadrilla municipal',
  resolution_photo_url = '/demo/resuelto-1.jpg'
where id in (select id from public.reports where urgency <= 3 order by random() limit 10);

update public.reports set status = 'en_revision', reviewed_at = now()
where id in (select id from public.reports where status = 'abierto' order by random() limit 12);

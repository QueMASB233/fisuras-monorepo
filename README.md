# Fisura

Reporte ciudadano de daños estructurales en Ecuador. El mapa de calor es la pantalla principal. Los ciudadanos reportan con foto y GPS. La autoridad ordena las zonas por riesgo y cierra cada caso con una foto de evidencia.

## Antes de correrlo

En el proyecto de Supabase:

1. Authentication → Sign In / Providers → Email: **Enabled**, **Confirm email OFF**, **Secure email change OFF**.
2. **Allow anonymous sign-ins ON**. No actives MFA, magic link, OTP ni recuperación de contraseña.
3. SQL Editor: pega y corre `supabase/001_init.sql` y después `supabase/002_seed.sql` (el seed, una sola vez). Luego `supabase/003_fotos.sql`, que asigna a cada reporte del seed una foto real acorde a su categoría.
4. Crea el usuario de autoridad a mano (Add user, Auto Confirm) y luego:

```sql
update public.profiles
set role = 'authority', display_name = 'Defensa Civil'
where id = (select id from auth.users where email = 'autoridad@fisura.ec');
```

El final de `001_init.sql` incluye los `GRANT` de la Data API. Desde 2026 las tablas nuevas no quedan expuestas solas; sin eso el cliente recibe `permission denied`.

## Fotos

`web/public/demo/` y `web/public/landing/` tienen fotos reales del terremoto de 2016 en Manabí, tomadas de Wikimedia Commons. Sus licencias piden atribución, y el pie del landing la muestra.

- `dano-2`, `dano-10`: LocoWiki, CC BY-SA 4.0.
- `dano-1`, `dano-3` … `dano-9`, `dano-11`, `dano-12`, `resuelto-1`, `landing/hero`, `landing/via`, `landing/reconstruccion`: Agencia de Noticias ANDES, CC BY-SA 2.0.

Las capturas de `web/public/landing/01-mapa.jpg` … `05-autoridad.jpg` son ilustrativas de la app.

## Local

```bash
cp web/.env.example web/.env
cp api/.env.example api/.env
# llena las claves. La service role solo va en api/.env

cd web && npm install && npm run dev
cd api && npm install && npm start
```

`web/.env`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL=http://localhost:10000`

`api/.env`: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ALLOWED_ORIGINS=http://localhost:5173`, `PORT=10000`

## Deploy

- **Vercel**: root `web`. El `vercel.json` reescribe el SPA. Mismas variables `VITE_*`.
- **Render**: root `api`, build `npm install`, start `npm start`, health check `/health`. Node 20.

Cuando tengas la URL de Vercel, agrégala a `ALLOWED_ORIGINS`.

## Demo (3 minutos)

1. San Vicente: los daños se veían antes del colapso y nadie los tenía en un mapa. Abre Fisura: el calor está sobre Manabí.
2. Acerca San Vicente. La hoja de abajo lista lo que se ve. Toca el calor: visor a pantalla completa. Toca el ojo.
3. En el celular, con la app instalada, reporta un daño con foto. Aparece en la laptop al momento.
4. Entra como autoridad. San Vicente sale como prioridad máxima. Resuelve un reporte con foto. En el visor, ese caso muestra el antes y el después.
5. PostGIS, Realtime, Storage y RLS por rol. Todo Supabase.

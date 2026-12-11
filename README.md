# MyToDoWorks

App personal de tareas (diarias, semanales, anuales) con avisos por correo y push.

Stack: HTML + JS (módulos ES) + Bootstrap 5 · Supabase (Postgres + Auth + Edge Functions) · GitHub Pages.

## Puesta en marcha

1. Crear/usar un proyecto en Supabase y copiar *Project URL* y *anon key* a `js/config.js`.
2. `supabase login` y `supabase link --project-ref <ref>`.
3. `supabase db push` (aplica `supabase/migrations`).
4. Servir local: `npx serve .` y abrir http://localhost:3000.
5. En Supabase > Authentication > URL Configuration, agregar la URL de GitHub Pages.

## Fases

1. MVP CRUD + vistas (hecho en este esqueleto)
2. Recurrencia (ya avanza la fecha al completar)
3. Aviso por correo: pg_cron + Edge Function + Resend
4. PWA + Web Push (iPhone: instalar en pantalla de inicio, iOS 16.4+)
5. Subdominio en webmain.cl (CNAME hacia GitHub Pages)

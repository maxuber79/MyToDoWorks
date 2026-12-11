# MyToDoWorks

App personal de tareas (diarias, semanales, anuales) con avisos por correo y push.

## 🔗 Acceso

**https://maxuber79.github.io/MyToDoWorks/**

### Instalar en el iPhone (necesario para recibir notificaciones push)
1. Abrir el enlace en **Safari**.
2. Tocar **Compartir** → **Agregar a pantalla de inicio**.
3. Abrir la app desde su **icono** (no desde Safari) e iniciar sesión.
4. Tocar la campana 🔔 de la parte superior para **activar los avisos** y aceptar el permiso.

En escritorio (Chrome/Edge) basta abrir el enlace y pulsar la campana. Los avisos por correo funcionan siempre, sin instalar nada.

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

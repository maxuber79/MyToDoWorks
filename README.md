# MyToDoWorks

App personal de tareas (diarias, semanales, anuales) con avisos por correo y notificaciones push.

## 🔗 Acceso

**https://maxuber79.github.io/MyToDoWorks/**

### Instalar en el iPhone (necesario para recibir notificaciones push)
1. Abrir el enlace en **Safari**.
2. Tocar **Compartir** → **Agregar a pantalla de inicio**.
3. Abrir la app desde su **icono** (no desde Safari) e iniciar sesión.
4. Ir a **Ajustes** → **Activar avisos** y aceptar el permiso.

En escritorio (Chrome/Edge) basta abrir el enlace y activar los avisos en Ajustes. Los avisos por correo funcionan siempre, sin instalar nada.

> Si dejas de recibir notificaciones: Ajustes → desactivar y volver a activar los avisos. En el iPhone revisa también Ajustes → Notificaciones → ToDoWorks y los modos de concentración.

## Stack

HTML + CSS + JS (módulos ES, sin build) · Bootstrap Icons · Supabase (Postgres + Auth + Edge Functions + pg_cron) · Resend (correo) · Web Push (VAPID) · GitHub Pages.

## Puesta en marcha

1. Crear un proyecto en Supabase y copiar *Project URL* y *anon key* a `js/config.js`.
2. `supabase login` y `supabase link --project-ref <ref>`.
3. `supabase db push` (aplica `supabase/migrations`).
4. Secretos de la función: `RESEND_API_KEY`, `CRON_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. Los secretos `project_url` y `cron_secret` van en Vault (ver la migración del cron).
5. `supabase functions deploy send-reminders --no-verify-jwt`.
6. Servir local: `npx serve .` y abrir http://localhost:3000.
7. Cada push a `main` publica en GitHub Pages con `.github/workflows/deploy.yml`. Si el deploy falla con «Found 0 artifacts» es intermitente: relanzar el workflow.

Los secretos locales viven en `.env.local` (no se sube al repo).

## Estado del MVP 1

Hecho:
- [x] Login, crear, editar, completar y eliminar tareas
- [x] Vistas Hoy, Semana, Año y Todas, y vista **Hechas** (restaurar, eliminar, vaciar)
- [x] Recurrencia diaria, semanal y anual
- [x] Aviso por correo (Resend) y notificación push (iPhone verificado)
- [x] PWA instalable, tres temas (Monokai, Ámbar, Claro) y tamaño de texto ajustable
- [x] Deploy automático en GitHub Pages
- [x] Datos protegidos por usuario (RLS) y función de avisos protegida con secreto

Pendiente para cerrar el MVP 1 con seguridad:
- [x] **Cerrar el registro público** (Supabase → Authentication → Providers → Email → *Allow new users to sign up*). Hoy cualquiera con la URL puede crear una cuenta.
- [x] Configurar el **Site URL** y las Redirect URLs de Supabase con la URL de GitHub Pages.
- [x] Flujo de **recuperar contraseña** (enlace en el login y «Cambiar contraseña» en Ajustes).
- [x] Clave de Resend con permiso solo de envío (falta borrar la antigua en Resend).
- [x] Repeticiones: cada día, semana, año, **lunes a viernes** y **días personalizados**. Las tareas repetidas pasan solas a la siguiente fecha después del aviso de vencimiento.
- [x] Chequeo semanal contra la pausa del proyecto gratis (`keepalive.yml`) y exportación de tareas en Ajustes.
- [ ] Guardar en un gestor de contraseñas la clave de la base de datos y los secretos de `.env.local`.

## MVP 2 (ideas)

Cuenta para una segunda persona, con **listas separadas** (no compartidas):
1. Verificar el dominio de webmain.cl en Resend (registros SPF/DKIM desde cPanel) y cambiar el remitente con `MAIL_FROM`. Sin dominio propio, Resend solo envía al correo del dueño de la cuenta.
2. Cerrar el registro público y crear la cuenta desde Supabase → Authentication → Users → *Add user* (con *Auto Confirm User*).
3. Cada persona instala la app y activa sus avisos.

Otras ideas: resumen diario, varios avisos por tarea, posponer desde la notificación, etiquetas y búsqueda, subtareas, vista de calendario, subdominio en webmain.cl (CNAME hacia GitHub Pages).

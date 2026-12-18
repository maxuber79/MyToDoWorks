# AGENTS.md — MyToDoWorks

Guía para asistentes de IA (Codex, Claude Code u otros). Claude Code la carga mediante `CLAUDE.md`.
Mantenla breve: el detalle vive en `docs/`.

## Qué es

App personal de tareas (PWA) con repeticiones y avisos por correo y push.
Producción: https://maxuber79.github.io/MyToDoWorks/ · Repositorio **público** en GitHub.

Stack: HTML + CSS + JS con módulos ES, **sin build ni dependencias npm** · Supabase (Postgres con RLS, Auth, Edge Function, pg_cron, Vault) · Resend · Web Push (VAPID) · GitHub Pages.

## Antes de trabajar

1. Lee `docs/HANDOFF.md` (dónde quedó el trabajo) y `docs/BACKLOG.md`.
2. Para cambiar código, lee `docs/stack/WEB-SUPABASE.md`.
3. Revisa `git status` y la rama: el trabajo empieza en `dev`.

| Documento | Contenido |
| --- | --- |
| `docs/README.md` | Índice y registro de integración del kit |
| `docs/01-CONTEXTO-PROYECTO.md` | Objetivo, usuarios, alcance y funcionalidades |
| `docs/02-ARQUITECTURA.md` | Archivos, modelo de datos, flujo de avisos y lógica clave |
| `docs/03-CONFIGURACION-Y-DESPLIEGUE.md` | Entornos, secretos, deploy y operación |
| `docs/04-PRUEBAS-Y-CALIDAD.md` | Cómo verificar y deuda técnica |
| `docs/05-PREGUNTAS-PENDIENTES.md` | Datos que requieren confirmación humana |
| `docs/KIT-MANTENIMIENTO.md` | Protocolo de los comandos de sesión |
| `docs/HANDOFF.md`, `PROGRESS.md`, `BACKLOG.md`, `DECISIONS.md`, `CHANGELOG.md` | Memoria de trabajo |

## Mapa rápido

| Ruta | Rol |
| --- | --- |
| `index.html` | Login, lista, diálogos de tarea, ajustes y contraseña |
| `js/app.js` | Toda la lógica del cliente |
| `js/config.js` | URL de Supabase, anon key y clave VAPID pública (públicas por diseño) |
| `css/style.css` | Estilos y temas (Monokai, Ámbar, Claro) |
| `sw.js`, `manifest.json` | PWA y recepción de push (sin caché offline) |
| `supabase/migrations/` | Esquema de la base de datos |
| `supabase/functions/send-reminders/index.ts` | Envío de recordatorios (Deno) |
| `.github/workflows/` | `deploy.yml` (Pages desde `main`) y `keepalive.yml` |

## Reglas

- **Git solo cuando se pide.** No cambies de rama ni hagas commit, push, merge, rebase o reset sin que el usuario lo pida en el chat.
- **Flujo de ramas:** `dev` → `qas` → `main`, con `merge --ff-only` y push en cada una. Solo `main` publica en GitHub Pages. Detalle en `docs/KIT-MANTENIMIENTO.md` (comando `promover`).
- **Repositorio público:** nunca escribas secretos, claves privadas, correos personales ni rutas locales en archivos versionados. `.env.local` no se sube.
- **Base de datos:** todo cambio de esquema es una migración nueva en `supabase/migrations/` (`AAAAMMDDHHMMSS_nombre.sql`); no edites migraciones ya aplicadas. Toda tabla nueva lleva RLS por `user_id = auth.uid()`.
- **Deploy:** `deploy.yml` publica solo `index.html`, `manifest.json`, `sw.js`, `css/`, `js/` e `icons/`. Un archivo nuevo que el navegador necesite debe agregarse allí. No aplica migraciones ni despliega la función.
- **Fechas:** el cliente usa la hora local del navegador; la función usa `America/Santiago`. La lógica de repetición existe en ambos lados (`nextDue`): si cambias una, revisa la otra.
- **Textos** de la interfaz, comentarios y documentación en español (Chile, `es-CL`).
- **Sin build:** no agregues bundlers, frameworks ni `package.json` sin acordarlo antes.
- Al terminar una tarea que cambie comportamiento, actualiza los documentos de `docs/` afectados.

## Verificar

No hay pruebas automáticas. Sirve en local con `npx --yes serve . -l 3000` y prueba en http://localhost:3000 (usa la base de producción: cuidado con los datos reales). Checklist en `docs/04-PRUEBAS-Y-CALIDAD.md`.

## Comandos de sesión

Escribe la palabra sola, sin barra. En Claude Code también existen `/iniciar`, `/actualizar`, `/cerrar` y `/promover` (en `.claude/commands/`). En Codex escríbelos **sin** `/`: la herramienta podría interceptarlos.

| Comando | Qué hace | Escribe archivos |
| --- | --- | --- |
| `iniciar` | Recupera el contexto (HANDOFF, PROGRESS, BACKLOG, DECISIONS), revisa Git y la versión del kit | No |
| `actualizar` | Integra mejoras del kit de documentación, conservando lo validado | Solo `docs/` y estas guías |
| `cerrar` | Guarda avances, pendientes y decisiones; actualiza la documentación afectada y propone el mensaje de commit | Solo `docs/` |
| `promover` | Guía el paso `dev` → `qas` → `main` y revisa que el deploy siga correcto | Solo con autorización |

Protocolo completo y modelo sugerido por tarea: `docs/KIT-MANTENIMIENTO.md`.

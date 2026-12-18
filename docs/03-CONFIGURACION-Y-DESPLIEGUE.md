# Configuración y despliegue

## Entornos

| Entorno | Dónde | Datos |
| --- | --- | --- |
| Local | `npx --yes serve . -l 3000` → http://localhost:3000 | Usa el mismo proyecto Supabase que producción |
| Producción | GitHub Pages: https://maxuber79.github.io/MyToDoWorks/ | Supabase (plan gratis) |

No existe un Supabase de pruebas: lo que se haga en local afecta datos reales.

## Secretos (nunca en el repositorio)

| Dónde | Nombre |
| --- | --- |
| Secretos de la Edge Function | `RESEND_API_KEY`, `CRON_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, opcional `MAIL_FROM` |
| Vault de Supabase | `project_url`, `cron_secret` |
| Local | `.env.local` (ignorado por git) |

## Despliegue

| Pieza | Cómo se despliega |
| --- | --- |
| Sitio | Automático con push a `main` (`.github/workflows/deploy.yml`). Copia solo `index.html`, `manifest.json`, `sw.js`, `css/`, `js/` e `icons/` |
| Esquema | Manual: `supabase db push` |
| Función | Manual: `supabase functions deploy send-reminders --no-verify-jwt` |

Orden cuando un cambio toca varias piezas: migración → función → sitio.

Si el deploy falla con «Found 0 artifacts» es intermitente: relanzar el workflow.

## Operación

- `keepalive.yml` consulta la API de Supabase lunes y jueves a las 12:00 UTC para evitar la pausa del plan gratis.
- Registro público cerrado en Supabase (Authentication → Providers → Email). Las cuentas nuevas se crean desde Authentication → Users → *Add user*.
- Site URL y Redirect URLs de Supabase apuntan a GitHub Pages (necesario para recuperar contraseña).

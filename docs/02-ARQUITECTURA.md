# Arquitectura

## Visión general

```
Navegador (PWA estática en GitHub Pages)
  index.html + js/app.js + css/style.css + sw.js
        │  supabase-js (anon key + sesión del usuario; RLS filtra por user_id)
        ▼
Supabase
  Postgres: tasks, push_subscriptions  ◄── pg_cron (cada minuto)
  Auth                                      │ net.http_post + x-cron-secret
  Edge Function send-reminders  ◄───────────┘
        │ service role
        ├─► Resend (correo)
        └─► Web Push (VAPID) ─► sw.js muestra la notificación
```

Sin build: el navegador carga los módulos ES directamente. `supabase-js` 2.45.4 y Bootstrap Icons llegan por CDN (jsDelivr). La función usa `esm.sh` y `npm:web-push@3.6.7`.

## Archivos

| Archivo | Líneas aprox. | Contenido |
| --- | --- | --- |
| `index.html` | 200 | Login, encabezado, contadores, pestañas, lista y diálogos (tarea, ajustes, contraseña) |
| `js/app.js` | 530 | Estado, utilidades de fecha, carga, render, completar/restaurar/eliminar, formulario, temas, push, sesión, exportar |
| `js/config.js` | 5 | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `VAPID_PUBLIC_KEY` |
| `css/style.css` | 280 | Estilos, temas y estados de tarjeta |
| `sw.js` | 28 | Eventos `push` y `notificationclick` (sin caché) |
| `supabase/functions/send-reminders/index.ts` | 130 | Recordatorios y avance de repeticiones |

## Modelo de datos

**`tasks`** (RLS: el usuario solo ve y modifica sus filas)

| Columna | Tipo | Notas |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | `auth.uid()` por defecto |
| `title`, `notes` | text | |
| `due_at` | timestamptz | Vencimiento |
| `recurrence` | text | `none`, `daily`, `weekly`, `yearly`, `weekdays`, `custom` |
| `recur_days` | smallint[] | Para `custom`: 0 = domingo … 6 = sábado |
| `priority` | smallint | 1 Alta, 2 Media, 3 Baja |
| `done`, `completed_at` | boolean, timestamptz | Tareas en Hechas |
| `remind_before_min` | integer[] | Minutos antes del vencimiento (la UI usa un solo valor) |
| `last_notified_at` | timestamptz | Último aviso entregado |

**`push_subscriptions`**: `subscription` (jsonb) y `endpoint` generado; índice único `(user_id, endpoint)`.

Migraciones en orden: `init`, `reminders_cron`, `push_endpoint`, `completed_at`, `recurrence_weekdays`.

## Flujo de avisos

1. `pg_cron` llama cada minuto a la función con la cabecera `x-cron-secret` (URL y secreto desde Vault).
2. La función rechaza con 403 si el secreto no coincide.
3. Revisa tareas no hechas que vencen en los próximos 7 días o vencieron hace menos de 1 día.
4. Hay aviso pendiente si algún momento (cada «minutos antes» y el propio vencimiento) ya pasó y es posterior a `last_notified_at`.
5. Envía push a todos los dispositivos del usuario (borra suscripciones con 404/410) y correo por Resend.
6. Si el aviso se entregó, guarda `last_notified_at`; si era el de vencimiento de una tarea repetida, mueve `due_at` a la siguiente fecha (hora de pared de `America/Santiago`).

Si ningún aviso se entrega durante más de 1 día, la tarea sale de la ventana y deja de avanzar sola.

## Lógica duplicada cliente/servidor

`nextDue` existe en `js/app.js` (hora local del navegador, al completar) y en la función (hora de Santiago, tras el aviso). Las reglas deben coincidir: semanal +7 días, anual +1 año, el resto avanza día a día hasta un día permitido y futuro.

## Seguridad

- La anon key y la clave VAPID pública son públicas por diseño; la protección real es RLS.
- La función usa la service role key (solo en Supabase) y está protegida por `CRON_SECRET`; se despliega con `--no-verify-jwt`.
- El cliente construye el DOM con `textContent` (sin `innerHTML` con datos del usuario).

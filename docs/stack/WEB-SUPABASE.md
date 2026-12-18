# Reglas de desarrollo: web estática + Supabase

Léelo antes de crear o modificar código.

## Cliente (`index.html`, `js/`, `css/`)

- JavaScript con módulos ES nativos, sin build ni transpilar. Sintaxis moderna admitida por Safari de iOS reciente.
- Nada de frameworks ni dependencias nuevas sin acordarlo. Si se necesita una librería, por CDN con versión fija (como `supabase-js@2.45.4`).
- Construye el DOM con el helper `el(tag, cls, text)` y `textContent`. No uses `innerHTML` con datos de la base o del usuario.
- Accede a elementos con `$("id")`. Los IDs del HTML son la interfaz entre `index.html` y `app.js`: si renombras uno, busca sus usos.
- Iconos de Bootstrap Icons con `icon("nombre")`.
- Mensajes al usuario con `toast()`; errores de Supabase se muestran con `error.message`.
- Fechas: guarda en ISO (UTC) y muestra en `es-CL`. Para comparar días usa `startOfDay`.
- Preferencias de interfaz (tema, tamaño de texto) en `localStorage`.
- Estilos: usa las variables CSS de los temas; todo color nuevo debe funcionar en Monokai, Ámbar y Claro.
- `console.error` y `console.warn` están permitidos; quita los `console.log` de depuración antes de promover.

## Base de datos

- Cambios de esquema solo con una migración nueva (`supabase/migrations/AAAAMMDDHHMMSS_nombre.sql`), con comentario en español al inicio.
- Toda tabla nueva: `user_id uuid not null default auth.uid() references auth.users(id) on delete cascade`, RLS activado y políticas por `user_id = auth.uid()`.
- Al agregar valores a un `check` (por ejemplo `recurrence`), actualiza también el cliente (`REC`, `<select>`) y la función.
- No pongas secretos en migraciones: van en Vault.

## Edge Function (`send-reminders`)

- Deno + TypeScript. Imports con versión fija.
- Usa la service role key: filtra siempre por las columnas correctas, porque RLS no la limita.
- Mantén la validación de `x-cron-secret` al inicio.
- Las fechas de repetición se calculan en `America/Santiago` con `wallMs`/`realMs`.
- Se despliega aparte del sitio (ver `03-CONFIGURACION-Y-DESPLIEGUE.md`).

## PWA

- `sw.js` no cachea: no agregues caché offline sin plan para invalidarlo.
- Cambios en `manifest.json` o iconos pueden requerir reinstalar la app en el iPhone.

## Antes de dar una tarea por terminada

1. Prueba en local con la checklist de `04-PRUEBAS-Y-CALIDAD.md`.
2. Revisa la consola del navegador sin errores.
3. Actualiza la documentación afectada.

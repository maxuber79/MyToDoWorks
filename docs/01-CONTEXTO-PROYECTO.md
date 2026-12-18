# Contexto del proyecto

## Objetivo

App personal para no olvidar tareas diarias, semanales, anuales o de ciertos días, con avisos que llegan aunque la app esté cerrada (correo y notificación push).

## Usuarios

- Hoy: el dueño del proyecto (uso personal, iPhone y escritorio).
- Previsto (MVP 2): una segunda persona con su propia lista, no compartida.

## Funcionalidades implementadas (MVP 1)

- **Cuenta:** inicio de sesión, recuperar y cambiar contraseña, nombre en el saludo, cerrar sesión. El registro público está cerrado en Supabase.
- **Tareas:** crear, editar, completar y eliminar; notas, prioridad (1 a 3) y aviso previo (al vencer, 15 min, 1 h, 3 h o 1 día).
- **Vistas:** Hoy, Semana (mañana a 7 días), Año (de 7 días a 1 año), Todas y Hechas (restaurar, eliminar, vaciar). Cada pestaña muestra solo su tramo; las atrasadas aparecen siempre arriba. Contadores de atrasadas, hoy y próximos 7 días.
- **Repeticiones:** cada día, semana o año, lunes a viernes y días personalizados. Al completar una tarea repetida se reprograma (no pasa a Hechas); también avanza sola cuando se entrega su aviso de vencimiento.
- **Avisos:** correo (Resend) y push (Web Push, verificado en iPhone con la PWA instalada).
- **Apariencia:** temas Monokai, Ámbar y Claro; cinco tamaños de texto.
- **Respaldo:** exportar tareas a JSON desde Ajustes.

## Fuera de alcance por ahora

Funcionamiento offline, listas compartidas, etiquetas, búsqueda, subtareas y calendario (ideas del MVP 2 en `BACKLOG.md`).

## Restricciones

- Plan gratis de Supabase: se pausa tras 7 días sin actividad (lo evita `keepalive.yml`).
- Resend sin dominio propio solo envía al correo del dueño de la cuenta de Resend.
- Push en iPhone solo funciona con la app instalada en la pantalla de inicio.

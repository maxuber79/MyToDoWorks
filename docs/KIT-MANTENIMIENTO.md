# Seguimiento y comandos de sesión

Protocolo adaptado del *Kit de documentación* (versión 1.7.0) a un proyecto personal web + Supabase en GitHub.
Se omiten del kit original: registro de horas, informe Word, OData/UI5 y promoción selectiva a `prod` (ver `DECISIONS.md`).

## Ramas y ambientes

| Rama | Uso |
| --- | --- |
| `dev` | Todo trabajo empieza aquí |
| `qas` | Revisión antes de publicar (hoy sin ambiente propio) |
| `main` | Producción: cada push publica en GitHub Pages |

La documentación (`AGENTS.md`, `CLAUDE.md`, `docs/`) viaja en las tres ramas: el deploy copia solo los archivos del sitio, así que no llega a GitHub Pages. El repositorio es público: lo versionado no debe tener secretos.

## Modelo sugerido (recomendar antes de actuar)

La IA recomienda; **nunca cambia el modelo por su cuenta**. Si el modelo activo es de nivel inferior, avisa y espera que el usuario decida.

| Trabajo | Claude Code | Codex | Subir de nivel cuando |
| --- | --- | --- | --- |
| `iniciar`, lectura o `cerrar` breve | Haiku o Sonnet | Modelo medio | Historial largo o muchos pendientes |
| Tarea, corrección o `actualizar` | Sonnet | Modelo medio | Toca cliente y función a la vez, o fechas/repeticiones |
| Esquema, seguridad (RLS, secretos), arquitectura o `promover` | Opus | Modelo más capaz | Siempre que el cambio sea transversal o irreversible |

Los nombres exactos dependen de lo que ofrezca cada herramienta.

## iniciar

Solo lectura.
1. Recomienda el modelo según la tabla.
2. Lee `AGENTS.md`, `docs/HANDOFF.md`, las últimas entradas de `docs/PROGRESS.md`, `docs/BACKLOG.md` y `docs/DECISIONS.md`.
3. Revisa Git: rama actual, cambios sin commit, stashes y si `dev`, `qas` y `main` están alineadas entre sí y con `origin` (`git fetch` sin modificar ramas).
4. Contrasta el contexto guardado con el código actual; no asumas que sigue igual.
5. Comprueba la versión del kit según el origen de `docs/README.md`. Si no puedes leerlo, dilo y continúa con el contexto local.
6. Resume: dónde quedó, diferencias encontradas, pendientes y próximo paso propuesto. Espera la indicación del usuario; recuperar contexto no autoriza implementar pendientes.

## actualizar

1. Lee la versión nueva del kit y su `CHANGELOG.md`.
2. Integra solo lo que aplica a este proyecto (web + Supabase). Conserva reglas propias, decisiones y datos validados; registra los conflictos.
3. Actualiza el registro de integración de `docs/README.md` y `docs/CHANGELOG.md`.
4. No cambies código, ramas ni configuración. No hagas commit.

## cerrar

1. Actualiza `docs/PROGRESS.md` (fecha, avances, verificaciones hechas y no hechas, bloqueos).
2. Actualiza `docs/BACKLOG.md` y registra decisiones nuevas en `docs/DECISIONS.md`.
3. Reescribe `docs/HANDOFF.md`: estado actual, trabajo a medias y próxima acción.
4. Si cambió comportamiento, esquema o despliegue, actualiza los documentos técnicos afectados, `docs/CHANGELOG.md` y, si corresponde, el estado del `README.md`.
5. Propón el mensaje de commit (código y documentación pueden ir juntos o separados) y recuerda si falta promover. No hagas commit ni push salvo que el usuario lo pida.

## promover

Requiere autorización explícita en el chat. Muestra los comandos antes de ejecutarlos.
1. Confirma que no hay cambios sin commit y que lo que va a producción está verificado en local.
2. Si hay migraciones o cambios en la función, recuerda que el deploy no los aplica: `supabase db push` y `supabase functions deploy send-reminders --no-verify-jwt`, **antes** de publicar el cliente que los necesita.
3. Si se agregó un archivo que el navegador necesita, comprueba que `deploy.yml` lo copia.
4. Avance rápido y push en cada rama:

```
git switch qas && git merge --ff-only dev && git push origin qas
git switch main && git merge --ff-only qas && git push origin main
git switch dev
```

5. Si `--ff-only` falla, detente y explica la divergencia; no la resuelvas con reset ni force push.
6. Después del push a `main`, revisa que el workflow de deploy termine bien (si falla con «Found 0 artifacts», relánzalo).

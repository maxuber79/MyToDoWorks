# Registro de decisiones

De la más reciente a la más antigua.

### 2026-12-18. La documentación viaja hasta `main`

- **Decisión:** `AGENTS.md`, `CLAUDE.md` y `docs/` se versionan en `dev`, `qas` y `main`, a diferencia del kit original, que los deja fuera de producción.
- **Motivo:** el flujo es de avance rápido (`--ff-only`) y una promoción selectiva lo rompería. `deploy.yml` copia solo los archivos del sitio, así que la documentación no se publica en GitHub Pages. Como el repositorio es público, la documentación no lleva secretos ni datos personales.

### 2026-12-18. Integración parcial del kit

- **Decisión:** se omiten el registro de horas, el informe Word, las secciones UI5/BTP y el script de promoción selectiva.
- **Motivo:** proyecto personal, sin equipo ni jefatura, y con otro stack.

### 2026-12-18. Un solo archivo de instrucciones para ambos asistentes

- **Decisión:** las reglas viven en `AGENTS.md` (lo lee Codex de forma nativa) y `CLAUDE.md` lo importa con `@AGENTS.md`.
- **Motivo:** evitar dos copias que se desincronicen.

### 2026-12-11. Solo `main` despliega

- **Decisión:** `deploy.yml` se activa con push a `main` y el job exige `refs/heads/main`.
- **Motivo:** que `dev` y `qas` no publiquen por accidente.

### 2026-12-11. Sin build

- **Decisión:** HTML, CSS y JS con módulos ES y dependencias por CDN.
- **Motivo:** proyecto pequeño; publicar en GitHub Pages sin pasos de compilación.

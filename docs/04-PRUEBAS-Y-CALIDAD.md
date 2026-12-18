# Pruebas y calidad

## Pruebas

No hay pruebas automáticas, linter ni CI de pruebas. La verificación es manual en el navegador.

### Checklist manual

Antes de promover un cambio, prueba en local lo que toque:

- [ ] Inicia sesión y carga la lista sin errores en la consola.
- [ ] Crear, editar, completar y eliminar una tarea.
- [ ] Pestañas Hoy, Semana, Año y Todas muestran su tramo; las atrasadas arriba.
- [ ] Completar una tarea repetida la reprograma (cada repetición si se tocó la lógica de fechas).
- [ ] Hechas: restaurar, eliminar y vaciar.
- [ ] Temas y tamaño de texto se aplican y se recuerdan.
- [ ] Si se tocó push o `sw.js`: desactivar y activar avisos, y recibir una notificación.
- [ ] Vista móvil (375 px).

Usa tareas de prueba y bórralas al terminar: la base es la de producción.

## Deuda técnica y riesgos

| Hallazgo | Impacto | Propuesta |
| --- | --- | --- |
| `nextDue` duplicado en cliente y función, con distinta zona horaria | Una corrección en un lado puede no aplicarse en el otro | Mantener ambos en sincronía; documentar casos de prueba |
| Sin entorno de pruebas | Las pruebas locales tocan datos reales | Evaluar un segundo proyecto Supabase si el proyecto crece |
| `js/app.js` concentra toda la lógica | Archivo cada vez más difícil de leer | Separar en módulos (fechas, datos, UI) cuando supere ~800 líneas |
| Botón «Crear cuenta» visible con el registro cerrado | El usuario ve un error al usarlo | Ver `05-PREGUNTAS-PENDIENTES.md` |
| Dependencias por CDN con versión fija | Si el CDN falla, la app no carga | Aceptado para un proyecto personal |

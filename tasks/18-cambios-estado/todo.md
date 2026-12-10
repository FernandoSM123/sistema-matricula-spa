# Tareas: cambios-estado

Módulo `cambios-estado` del [mapa](../../specs/mapa-modulos.md), el 11. Spec: [`specs/SPEC-18-cambios-estado.md`](../../specs/SPEC-18-cambios-estado.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-12-10). Completadas: 5/5 tareas. Módulo completado

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la verificación indicada, en los dos modos (decisión 8 del mapa);
- un solo commit en la rama `cambios-estado`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas unitarias | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Wireframe de `V-39` y requerimientos | Completada | ✅ | ➖ | ✅ | ✅ |
| T2. Cliente de la API y reglas de los procesos | Completada | ✅ | ✅ | ✅ | ✅ |
| T3. Ruta, accesos y vista previa | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. Selección y ejecución | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. Documentos y cierre | Completada | ✅ | ➖ | ✅ | ✅ |

**Estados de tarea:**
- **Pendiente:** no se ha empezado.
- **En progreso:** se está trabajando en ella.
- **Implementada:** el código está hecho, pero falta alguna columna o la revisión del usuario.
- **Bloqueada:** no puede avanzar; se indica el motivo debajo de la tabla.
- **Completada:** todas las columnas en ✅ o ➖.

**T2:** el `GET` de los cuatro procesos se comprobó con la API en marcha en la revisión de T3. Los tipos regenerados con `pnpm api:types` no cambian.

**T3:** las pruebas del menú están en `core/layout/layout.spec.ts`, con las de `navFor` (no hay `nav-items.spec.ts`).

**T4:**
- El `409 CONCURRENCIA` usa `alternative` ("Actualizar la vista previa") y `errorHeading` ("Ningún grupo cambió") de `ConfirmOptions`, sin cambiar `ConfirmDialog`.
- `Banner` admite contenido sin atributo, debajo del texto: la lista de omitidos del resumen.
- Después de ejecutar, el foco va al resumen, porque el botón se deshabilita si ya no quedan grupos.
- Los textos de la confirmación y del resultado están en `procesos.ts` (`confirmText`, `resultMessage`, `omittedMessage`), con sus pruebas.

**Columnas:** ✅ hecho · ⬜ pendiente · ➖ no aplica

## Verificaciones heredadas

| Origen | Verificación | Tarea |
|---|---|---|
| `componentes`, `filtro-estado` | La carga inicial quedó en 513,71 kB al cerrar `filtro-estado`, con la meta de 550 kB (§8.3 de la arquitectura). Se mide en cada tarea y, si pasa de 550 kB, se decide antes de seguir | Cada tarea; T5 |

## Detalle

### T1. Wireframe de `V-39` y requerimientos
- Acceptance:
  - `docs/wireframes/admin/V-39-cambios-estado.html` (nuevo), con los estados del plan: con datos (Abrir matrícula, con excluidos sin horario), Iniciar clases con cancelados, con aviso, vacío, resultado con omitidos, concurrencia, cargando, error y periodo inexistente. Incluye la confirmación normal y la reforzada, y la vista en celular.
  - El índice de los wireframes enlaza `V-39`. En `V-23`, la acción "Cambiar estados" en el menú de la fila.
  - `docs/requerimientos.md`:
    - `V-39` en §3.6 y RFF-42 en §4.6, con lo de la spec.
    - El menú del administrador en §2.3, los dos endpoints en §7.1 y RF-61 en §7.2.
    - "RF-01…RF-61" en §1.2, una nota en RFF-26 de que el cambio en lote es RFF-42, y la línea de estado.
- Verify: `docs/wireframes/verificar-enlaces.sh` sin errores; `pnpm format:check`. El usuario revisa el wireframe en el navegador y lo aprueba antes de T2.
- Files: `docs/wireframes/admin/V-39-cambios-estado.html`, `docs/wireframes/index.html`, `docs/wireframes/admin/V-23-periodos.html`, `docs/requerimientos.md`

### T2. Cliente de la API y reglas de los procesos
- Acceptance:
  - `api/models.ts`: los alias de `ProcesoCambioEstado`, `CambioEstadoPreviewResponse`, `CambioEstadoGrupoResponse`, `CambioEstadoResultResponse` y `ExecuteCambioEstadoRequest`.
  - `api/cambios-estado-api.ts` (nuevo):
    - `previewResource(params)`, que no pide nada con `undefined`.
    - `execute(periodoId, proceso, grupoIds)`.
    - El proceso va en minúsculas en la ruta.
  - `shared/formatting`: `todayIso()`, movido desde `shared/forms/validators.ts`, que lo importa, sin cambiar su comportamiento.
  - `features/grupos/cambio-estado/procesos.ts` (nuevo):
    - `PROCESOS`, con el origen, el destino, la etiqueta, el verbo, el participio, el ícono y el rótulo de la fecha de cada proceso.
    - `executeLabel(info, cambiar, cancelar)`.
    - `suggestProceso(periodo, hoy)` (decisión 4).
    - `toProceso(value)`.
  - Datos de prueba en `src/testing/` (una vista previa de cada forma y un resultado con omitidos).
- Verify:
  - Pruebas primero en `procesos.spec.ts`: el orden y las transiciones de los cuatro procesos; `executeLabel` en singular y plural, con y sin cancelados; `suggestProceso` en cada límite (el día de `finMatricula`, el siguiente, el de `inicioClases` y el de `finClases`); `toProceso` con valores inválidos.
  - `cambios-estado-api.spec.ts` con `HttpTestingController`: las URL del `GET` y el `POST`, y el cuerpo `{ grupoIds }`.
  - Las pruebas de los validadores siguen en verde.
  - Con la API en marcha, el `GET` de los cuatro procesos en un periodo de prueba responde como dice el tipo.
- Files: `src/app/api/models.ts`, `src/app/api/cambios-estado-api.ts` (+ spec), `src/app/shared/formatting/*`, `src/app/shared/forms/validators.ts`, `src/app/features/grupos/cambio-estado/procesos.ts` (+ spec), `src/testing/cambios-estado.ts`

### T3. Ruta, accesos y vista previa
- Acceptance:
  - La ruta `/grupos/cambios-estado` (antes de `:id`), solo para el administrador.
  - El menú: "Cambios de estado" en Académico, después de "Grupos", con el ícono nuevo `published-with-changes` (decisión 3).
  - `V-23`: "Cambiar estados" entre "Ver grupos" y "Eliminar", con `?periodoId=<id>`.
  - `cambio-estado-params.ts`: `periodoId` y `proceso` desde la URL y hacia ella.
  - `V-39`, en solo lectura:
    - Encabezado y card de selección: `PeriodoSelect` y los cuatro procesos, en columna en celular.
    - El periodo vigente y el proceso sugerido cuando la URL no los trae.
    - La línea de la transición y la fecha de referencia, y el aviso.
    - Las tres secciones con `CambioEstadoTable`, sin casillas todavía. Las secciones vacías no se muestran.
    - El vacío total, la carga, los errores según §3.5 y el `404` del periodo.
- Verify:
  - Pruebas primero en `cambio-estado-params.spec.ts`.
  - `cambio-estado.spec.ts`: las secciones, el vacío, el aviso, el `404`, la URL al elegir periodo y proceso, y el proceso sugerido.
  - `nav-items.spec.ts`: la entrada solo para el administrador.
  - `periodo-list.spec.ts`: el enlace de "Cambiar estados".
  - Con la API en marcha, el usuario revisa contra el wireframe la vista previa de los cuatro procesos en los periodos de prueba, la entrada desde el menú y desde `V-23`, volver atrás y recargar, el periodo inexistente, el profesor y el estudiante sin acceso, y la vista a 360 px y en los dos modos. Sin ejecutar nada.
- Files: `src/app/features/grupos/grupos.routes.ts`, `src/app/features/grupos/cambio-estado/*` (vista, params y tabla, con sus pruebas), `src/app/core/layout/nav-items.ts` (+ spec), `src/app/core/config/icons.ts`, `public/icons/published-with-changes.svg`, `src/app/features/catalogos/periodo-list/periodo-list.html` (+ spec)

### T4. Selección y ejecución
- Acceptance:
  - `cambio-estado-selection.ts`: todos los grupos marcados al cargar, una casilla por fila y una en el encabezado de cada tabla seleccionable. Se reinicia con cada vista previa.
  - El botón con `executeLabel`, deshabilitado sin elegidos o con más de 500 (supuesto 3, con la explicación).
  - La confirmación con `run`. Es reforzada si hay grupos a cancelar o hay aviso, y repite el aviso.
  - El aviso de éxito, el resumen (cambiados, cancelados y omitidos con su NRC y su motivo; en advertencia si hay omitidos) y la vista previa recargada.
  - El `409 CONCURRENCIA` con "Actualizar la vista previa" (plan, "La confirmación").
  - Los nombres accesibles de las casillas ("Incluir el grupo 40123"), y el foco que no se pierde al recargar.
- Verify:
  - Pruebas primero en `cambio-estado-selection.spec.ts`.
  - `cambio-estado.spec.ts`: el botón y sus textos, que solo se envían los ids elegidos, las dos confirmaciones, el resultado con omitidos y la recarga, el `409`, y que el resumen se borra al cambiar de proceso.
  - Con la API en marcha, el usuario prueba (avisado antes, porque cambia la base):
    - Abrir matrícula con un grupo desmarcado.
    - Repetir Abrir matrícula, que da el vacío.
    - Iniciar clases con cancelados, si la base los tiene.
    - Un omitido, cambiando un grupo en otra pestaña antes de ejecutar.
    - `V-36` con un registro por grupo.
    - La vista a 360 px y en los dos modos.
- Files: `src/app/features/grupos/cambio-estado/*` (vista, tabla y selección, con sus pruebas)

### T5. Documentos y cierre
- Acceptance:
  - `docs/arquitectura.md`: `cambios-estado-api.ts` en §2.2, la ruta en §2.4 y la línea de estado.
  - `AGENTS.md`: "RF-01..RF-61".
  - La versión `1.2.0` en `package.json` (supuesto 6).
  - La spec, este archivo y el mapa cerrados: el módulo 11 completado y la decisión 2 del mapa hecha para `V-23`.
  - Revisión de los 9 criterios de éxito.
- Verify: `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit` sin errores; la carga inicial dentro de 550 kB; las pruebas manuales de la spec que no se hicieron en T3 y T4.
- Files: `docs/arquitectura.md`, `AGENTS.md`, `package.json`, `specs/SPEC-18-cambios-estado.md`, `specs/mapa-modulos.md`, `tasks/18-cambios-estado/todo.md`
- **Resultado (2026-12-10):**
  - `docs/arquitectura.md`: `cambios-estado-api.ts` en §2.2, `V-39` y `/grupos/cambios-estado` en la fila de `grupos` de §2.4, y la línea de estado.
  - `AGENTS.md`: "RF-01..RF-61, RN-01..RN-52", como §1.2 de los requerimientos (RN-50 a RN-52 son de `sesiones`).
  - **Versión:** `1.2.0` en `package.json`.
  - **Mapa:** la decisión 2 hecha para `V-23` (en T3).
  - **`pnpm audit`:** sin hallazgos.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (155 archivos, 1795 pruebas) y `pnpm build` en verde. **Carga inicial:** 514,64 kB (132,16 kB comprimida), dentro de la meta de 550 kB; `V-39` va en su chunk diferido (26,28 kB).
  - **Verificación manual del usuario** (2026-12-10): recargar y volver atrás conservan el periodo y el proceso; `?periodoId=99999` muestra "El periodo que busca no existe"; el profesor y el estudiante no ven la entrada del menú y reciben `V-09` en `/grupos/cambios-estado`.
  - **Prueba lenta:** con toda la suite en paralelo, el `beforeAll` de `app.routes.spec.ts` (importa las rutas de todas las áreas, con 30 s de límite) pasó del límite en algunas corridas de T4; solo, pasa. No se cambió: si se repite, se decide con el usuario si sube el límite.

#### Revisión de los criterios de éxito

| # | Criterio | Resultado |
|---|---|---|
| 1 | Se llega a `V-39` desde el menú y desde `V-23`, con el periodo y el proceso en la URL | ✅ Pruebas de `layout.spec.ts`, `periodo-list.spec.ts` y `cambio-estado.spec.ts`; verificado por el usuario (T3) |
| 2 | La vista previa con las tres secciones, el aviso y sin secciones vacías | ✅ Pruebas de `cambio-estado.spec.ts`; verificado por el usuario (T3) |
| 3 | Solo los elegidos, después de la confirmación; los cancelados solo en Iniciar clases, con la confirmación reforzada | ✅ Pruebas de `cambio-estado.spec.ts` (el cuerpo con los ids elegidos y las dos confirmaciones); verificado por el usuario con la API (T4) |
| 4 | El resultado con cambiados, cancelados y omitidos, y la vista previa actualizada | ✅ Pruebas de `cambio-estado.spec.ts`; el omitido, verificado por el usuario desde otra pestaña (T4) |
| 5 | El `409 CONCURRENCIA` ofrece actualizar la vista previa, sin cambios | ✅ Prueba de `cambio-estado.spec.ts` (no se puede provocar a mano sin dos ejecuciones simultáneas) |
| 6 | Profesor y estudiante no ven la entrada ni usan la vista | ✅ `navFor` en `layout.spec.ts` y `rolGuard('Administrador')` en la ruta; verificado por el usuario (T5) |
| 7 | `V-39` a 360 px y en los dos modos | ✅ Verificado por el usuario (T4) |
| 8 | `V-39`, RFF-42 y RF-61 en los requerimientos, con su wireframe | ✅ T1 |
| 9 | Los comandos de cierre y `pnpm audit` sin errores; la carga inicial dentro de 550 kB, sin código de `V-39` | ✅ T5: 514,64 kB, igual que en T3 (lo que entra es la entrada del menú y el ícono) |

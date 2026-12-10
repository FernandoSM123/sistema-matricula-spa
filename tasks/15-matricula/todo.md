# Tareas: matricula

Módulo `matricula` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-15-matricula.md`](../../specs/SPEC-15-matricula.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-12-07)

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la verificación indicada, en los dos modos (decisión 8 del mapa);
- un solo commit en la rama `matricula`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas unitarias | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Clientes de la API | Implementada | ✅ | ✅ | ⬜ | ✅ |
| T2. Título del error y marca "Nueva" | Completada | ✅ | ✅ | ✅ | ✅ |
| T3. Área y `V-31` Mis matrículas | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. Retirarse | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. `V-32` del estudiante y "Matricular" en `V-01` | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. "Matricular" en `V-22` y `V-30` | Completada | ✅ | ✅ | ✅ | ✅ |
| T7. `V-33` Cambiar de grupo | Completada | ✅ | ✅ | ✅ | ✅ |
| T8. `V-34` Mi horario | Completada | ✅ | ✅ | ✅ | ✅ |
| T9. `V-35` Mis grupos | Completada | ✅ | ✅ | ✅ | ✅ |
| T10. Inscritos de `V-30` | Completada | ✅ | ✅ | ✅ | ✅ |
| T11. Pestañas de `V-16` | Completada | ✅ | ✅ | ✅ | ✅ |
| T12. `V-32` del administrador | Completada | ✅ | ✅ | ✅ | ✅ |
| T13. Pestañas de `V-19` | Completada | ✅ | ✅ | ✅ | ✅ |
| T14. Cierre | Completada | ✅ | ➖ | ✅ | ✅ |

**Estados de tarea:**
- **Pendiente:** no se ha empezado.
- **En progreso:** se está trabajando en ella.
- **Implementada:** el código está hecho, pero falta alguna columna o la revisión del usuario.
- **Bloqueada:** no puede avanzar; se indica el motivo debajo de la tabla.
- **Completada:** todas las columnas en ✅, ➖ o ⏳.

**Columnas:** ✅ hecho · ⬜ pendiente · ➖ no aplica · ⏳ parte diferida a otro módulo (anotada en sus tareas)

## Verificaciones heredadas

Copiadas del [mapa](../../specs/mapa-modulos.md) al crear esta lista:

| Origen | Verificación | Tarea |
|---|---|---|
| `componentes` | La carga inicial quedó en 512,29 kB al cerrar `apariencia`, con la meta de 550 kB (§8.3). Cada módulo mide el build al cerrar y, si pasa de 550 kB, se decide antes de seguir | Cada tarea; T14 |
| `catalogos` | `pnpm audit` tiene un crítico solo de desarrollo: `cross-spawn` 7.0.6 por ESLint (GHSA-ghv9-86vm-4v8m), con dos altos de Windows del mismo paquete (GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f), que corrige la 7.1.2. Desde el 2026-12-06, `pnpm update cross-spawn`, los comandos de cierre y `pnpm audit` sin críticos. Además, dos avisos de `minimatch`, también solo de desarrollo por ESLint: GHSA-g3hv-75wg-m249 (moderado) y GHSA-3924-r96c-gp9w (bajo) | T1; T14 |

## Detalle

### T1. Clientes de la API
- Acceptance:
  - `api/models.ts`: alias de `MatriculaResponse`, `EstudianteGrupoResponse`, `EnrollRequest`, `ChangeGrupoRequest`, `EstadoMatricula` y `MotivoRetiro`.
  - `api/matriculas-api.ts` (nuevo): `MatriculasApi` con `enroll(estudianteId, grupoId)`, `withdraw(id)` y `changeGrupo(id, grupoDestinoId)`.
  - `api/me-api.ts`: `matriculasResource(filters)`, `enroll(grupoId)`, `gruposResource(filters)` y `horarioResource(periodoId)`.
  - `api/estudiantes-api.ts`: `matriculasResource(id, filters)` y `horarioResource(id, periodoId)`. `api/profesores-api.ts`: `gruposResource(id, filters)` y `horarioResource(id, periodoId)`. `api/grupos-api.ts`: `estudiantesResource(id, filters)`.
  - Los recursos con filtros `undefined` no piden nada (mientras la vista sabe si hay vigente, como `GruposApi.listResource`); los de horario, con el periodo `undefined` no piden nada y con `null` piden el vigente (sin `periodoId`), como `ocupacionResource`.
  - `src/testing/matriculas.ts`: `MatriculaResponse` activas y retiradas (con los tres motivos), su página, `EstudianteGrupoResponse` activos y retirados, y `BloqueHorarioResponse` de un estudiante y de un profesor (uno virtual).
  - `cross-spawn` (verificación heredada de `catalogos`): `pnpm update cross-spawn`; si quedan los avisos de `minimatch`, `pnpm update minimatch` dentro del rango de ESLint. Si hace falta un `override` o una versión fuera del rango, se detiene y se pregunta.
  - `docs/arquitectura.md` §2.3 y §2.4: el `index.ts` de `matricula` exporta las ventanas, el retiro y las secciones de la decisión 1.
- Verify:
  - Pruebas con `HttpTestingController`: cada método con su verbo, URL, cuerpo y parámetros (sin los vacíos); los recursos sin filtros o con id `null` no piden nada.
  - `pnpm audit`: sin críticos ni altos, o anotados con su justificación. Se quita la fila de `cross-spawn` del mapa si se cumple.
  - Con la API en marcha:
    - Los parámetros de `/me/matriculas`, `/estudiantes/{id}/matriculas`, `/me/grupos`, `/profesores/{id}/grupos` y `/grupos/{id}/estudiantes` en minúscula filtran igual que con mayúscula inicial.
    - Los `code` de los rechazos que se puedan provocar: `RN-05` (otro grupo del mismo curso), `RN-02` (grupo no abierto, estudiante), `RN-04` o `RN-10` (fuera de fechas, si el periodo lo permite), `RF-52` (retirar dos veces) y `RF-53` (cambio a otro curso).
    - `search` de `GET /grupos` encuentra por curso (COR-06).
    - Si algo difiere, se detiene y se pregunta.
  - Anotar lo que tiene `datos-prueba` para la revisión manual: el periodo vigente y si hoy está en su rango de matrícula y de retiro; grupos `Abierto` con cupo; un estudiante con matrículas activas y retiradas; un profesor con grupos en el vigente y en otros periodos; y si las cuentas de prueba entran.
- Files: `src/app/api/models.ts`, `matriculas-api.ts` (+ `.spec.ts`), `me-api.ts`, `estudiantes-api.ts`, `profesores-api.ts`, `grupos-api.ts` (+ sus `.spec.ts`), `src/testing/matriculas.ts`, `pnpm-lock.yaml`, `docs/arquitectura.md`
- **Resultado (2026-12-07):**
  - Los alias (también `EnrollMeRequest`, el cuerpo de `POST /me/matriculas`, que el OpenAPI declara aparte), `MatriculasApi` y los métodos nuevos de `MeApi`, `EstudiantesApi`, `ProfesoresApi` y `GruposApi`. Los filtros nuevos son `MatriculasFilters` (en `matriculas-api.ts`), `ProfesorGruposFilters` (en `profesores-api.ts`) y `EstudiantesGrupoFilters` (en `grupos-api.ts`). Los recursos no piden nada con un id `null` o los filtros `undefined`; los de horario, con el periodo `null`, piden el vigente.
  - Datos de prueba en `src/testing/matriculas.ts` (no `matricula.ts`, para que la regla de ESLint entre áreas no lo tome por la carpeta del área).
  - `docs/arquitectura.md` §2.4: lo que exporta el `index.ts` de `matricula` (decisión 1).
  - Dependencias (verificación heredada de `catalogos`):
    - `pnpm update cross-spawn minimatch`: `cross-spawn` 7.0.6 → 7.1.2 (se van el crítico y los dos altos) y `minimatch` 11.0.8 → 11.0.9.
    - `typescript-eslint` 8.72.1 → 8.73.0 (decisión del usuario, 2026-12-07): la 8.72.1 pedía `minimatch` `^10.2.2`, una rama sin corrección para los dos moderados (GHSA-g3hv-75wg-m249 y GHSA-c859-jr93-m5j4). La 8.73.0 pide `^11.0.1`.
    - `pnpm audit` queda con un solo aviso bajo, solo de desarrollo: GHSA-3924-r96c-gp9w (`minimatch` 11.0.9). Lo corrige la 11.0.10, que `minimumReleaseAge` bloquea hasta el 2026-12-07 a las 19:39 UTC; se actualiza en T14.
    - El aviso de dependencias pares de `pnpm` (`openapi-typescript` pide TypeScript 5) ya estaba antes.
  - Pruebas: `MatriculasApi` (3) y 9 casos nuevos en los demás clientes.
  - Build: la carga inicial pasa de 512,29 kB a 512,90 kB (+0,61 kB): `MeApi` está en la carga inicial, porque la usa `SessionService`, y ganó cuatro métodos.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (118 archivos, 1374 pruebas) y `pnpm build` en verde.
  - **Pendiente:** la comprobación contra la API en marcha. Hay un script que lo hace sin cambiar datos (`verificar-matricula-t1.mjs`, en el scratchpad de la sesión): los parámetros en minúscula, los `code` de `RF-52`, `RF-53`, `RN-05` y `RN-02`, la búsqueda de COR-06 y lo que tiene `datos-prueba`. El usuario lo corrió, pero la salida no llegó a la sesión, y pidió seguir con T2. Esos puntos se comprueban en las revisiones a mano de T3 en adelante.

### T2. Título del error y marca "Nueva"
- Acceptance:
  - `ActionError`: la entrada `heading`, arriba del `detail`, en negrita y dentro del mismo `role="alert"`. Sin `heading`, igual que antes.
  - `ConfirmOptions.errorHeading` (`(error: ApiError) => string | null`): `ConfirmDialog` pasa el título a su `ActionError`.
  - `features/matricula/matricula-error.ts`: `matriculaErrorHeading(error)`, con la tabla de la spec.
  - `StatusBadge`: la marca `nueva` ("Nueva").
  - Catálogo de componentes: un error con título en la sección de los errores, y la marca "Nueva" en la de las etiquetas.
  - `docs/arquitectura.md` §3.5 (el título del error) y §6.2 (la marca).
- Verify:
  - Pruebas primero de `matriculaErrorHeading` (cada `code`, uno desconocido, sin `code`, sin error), de `ActionError` con y sin `heading`, y de `ConfirmDialog` con `errorHeading`. Las pruebas actuales siguen en verde sin cambios.
  - A mano, en `/componentes`: el error con título y la marca, en los dos modos.
- Files: `src/app/shared/ui/action-error/*`, `src/app/shared/ui/confirm-dialog/*`, `src/app/shared/ui/status-badge/*`, `src/app/features/matricula/matricula-error.ts` (+ `.spec.ts`), `src/app/core/pages/component-catalog/examples/*`, `docs/arquitectura.md`
- **Resultado (2026-12-07):**
  - `ActionError.heading`: un `<p class="heading"><strong>` arriba del `detail`, dentro del `role="alert"`, solo en las filas del `detail` (no en las de texto fijo: `429`, `500`, sin respuesta).
  - `ConfirmOptions.errorHeading`: la ventana lo calcula con el `ApiError` del rechazo y no lo pasa con un `ActionFailure`.
  - `matriculaErrorHeading()` en `features/matricula/matricula-error.ts`, con la tabla de la spec más `RN-10` y `RF-52`; `RF-53` y los `code` desconocidos dan `null`.
  - `StatusBadge`: la marca `nueva` ("Nueva", neutra), como `nuevo`.
  - Catálogo: "Rechazo con título (RFF-30)" (`RN-03`, "Sin cupo") en los errores y "Nueva" en las marcas. El ejemplo pone el título a mano, porque `core` no importa de `features`.
  - `docs/arquitectura.md`: §3.5 (título del rechazo), §6.2 filas 6 (`errorHeading`) y 9 (las marcas).
  - Pruebas: 10 + 2 de `matriculaErrorHeading`, 3 de `ActionError` y 2 de `ConfirmService`; las anteriores, sin cambios. 119 archivos, 1391 pruebas. Carga inicial sin cambios (512,90 kB).

### T3. Área y `V-31` Mis matrículas
- Acceptance:
  - `app.routes.ts`: el área con `matcher: firstSegmentIn(AREA_SEGMENTS.matricula)` (`mis-matriculas`, `mi-horario`, `mis-grupos`). `matricula.routes.ts` con `provideMaterialDefaults()` y, por ahora, solo `/mis-matriculas` (`rolGuard('Estudiante')`, título "Mis matrículas").
  - `features/matricula/matricula-table/`: `MatriculaTable` con sus entradas (`estudianteId`, los parámetros, `actions`) y `matricula-params.ts` (normalizar y construir los parámetros: `search`, `periodoId` con `todos`, `estado`, `page`, `pageSize`).
  - `features/matricula/my-matriculas/`: `MyMatriculas` (`V-31`): encabezado, barra del periodo vigente, pestañas en la URL, "Actuales" (activas del vigente; sin vigente, el aviso) e "Historial" (con `FilterBar`, periodo y estado), con los vacíos de la spec. "Ver grupo" abre `V-30`. "Retirarme" y "Cambiar de grupo" llegan en T4 y T7.
  - "Mis matrículas" del menú y la página de inicio del estudiante dejan de caer en `V-10`.
- Verify:
  - Pruebas primero de `matricula-params.ts`. Pruebas de `MatriculaTable` (columnas, "—" sin retiro, el retiro con fecha y motivo, las acciones según `actions`) y de `MyMatriculas` (pestañas en la URL, "Actuales" con y sin vigente, vacíos, filtros en la URL). La prueba de `AREA_SEGMENTS` cubre la ruta nueva.
  - A mano, como estudiante, contra el wireframe de `V-31`, en escritorio y a 360 px.
- Files: `src/app/app.routes.ts`, `src/app/features/matricula/matricula.routes.ts`, `matricula-table/*`, `my-matriculas/*`
- **Resultado (2026-12-07):**
  - El área en `app.routes.ts` (`AREA_SEGMENTS.matricula`, con su prueba) y `matricula.routes.ts` con `/mis-matriculas`.
  - `MatriculaTable`: `actions` (`'actuales'`, `'historial'` o `'admin'`), `estudianteId` (sin él, `/me/matriculas`), `vigente` (lo pide la vista; las actuales lo esperan y sin él no piden nada) y `nuevaId`. "Actuales" no tiene filtros ni pide los periodos; el historial filtra por búsqueda, periodo ("Todos los periodos" por defecto: `?periodoId=todos` es lo mismo) y estado. Navega con `queryParamsHandling: 'merge'`, así conserva `pestana`. El menú de la fila tiene por ahora solo "Ver grupo".
  - `PeriodosApi.listResource` acepta los filtros `undefined` (sin petición), para que "Actuales" no pida los periodos.
  - `MyMatriculas`: encabezado, barra del vigente (con "Retiros hasta"), pestañas con `matTabContent`; "Actuales" espera al vigente con `ContentState` (error con "Reintentar") y, con `404`, muestra el aviso. Cambiar de pestaña deja solo `pestana` (supuesto 8). La marca "Nueva" sale de `MyMatriculasState.nueva`.
  - `src/testing/matriculas.ts`: la matrícula 1001 pasa a ING-101 (`CURSO_ACTIVO` de `catalogos` es EXC-110), y se vuelven a exportar los datos de otras áreas que usan las pruebas.
  - Pruebas: `matricula-params` (8), `MatriculaTable` (14), `MyMatriculas` (8) y `PeriodosApi` (1). 122 archivos, 1423 pruebas. Carga inicial 513,01 kB (+0,11 kB, la ruta del área).

### T4. Retirarse
- Acceptance:
  - `features/matricula/withdraw-action.ts`: `WithdrawAction.withdraw(matricula, context)`, con los textos, el botón y el aviso de cada contexto (estudiante, `V-16`, `V-30`), la confirmación simple con `run` y `errorHeading`.
  - "Retirarme" en "Actuales" de `V-31`: con éxito, "Se retiró del grupo 1004" y la lista se recarga.
- Verify:
  - Pruebas de `WithdrawAction` (textos de los tres contextos, el aviso, `409 RN-10` y `RF-52` con título, `false` al cancelar) y de `V-31` (retirarse recarga).
  - A mano: retirarse de una matrícula; el rechazo `RN-10` si los datos lo permiten.
- Files: `src/app/features/matricula/withdraw-action.ts` (+ `.spec.ts`), `my-matriculas/*`, `matricula-table/*`
- **Resultado (2026-12-07):**
  - `WithdrawAction.withdraw(target, context)` con `withdrawTexts()` (función pura con los textos de los tres contextos). `WithdrawTarget` (`id`, `nrc`, `cursoCodigo`, `estudianteNombre`) lo cumple una `MatriculaResponse`; `V-30` lo armará con el inscrito. Los dos párrafos de la spec van en el único `message` de `ConfirmService`, separados por un espacio. Confirmación simple, con `running` "Retirando…" y `errorHeading: matriculaErrorHeading`.
  - "Retirarme" (ícono `logout`) en el menú de "Actuales"; `MatriculaTable` llama a `WithdrawAction` y recarga con éxito. No cambió `my-matriculas/`.
  - El usuario cambió "habría que matricularla de nuevo" por "habría que hacer la matrícula de nuevo", que no depende de quién sea (2026-12-07), en la spec, el código y el wireframe de `V-16`.
  - Pruebas: `WithdrawAction` (10: los textos de los tres contextos, el aviso, cancelar, y `RN-10`, `RF-52` y `RN-11` con título) y 1 de `MatriculaTable` (retirarse avisa y recarga). 123 archivos, 1434 pruebas. Carga inicial sin cambios (513,01 kB).

### T5. `V-32` del estudiante y "Matricular" en `V-01`
- Acceptance:
  - `features/matricula/enroll-dialog/`: `EnrollDialog` en modo estudiante: pide el grupo, el resumen, "Matricular" (`POST /me/matriculas`), "Matriculando…", los rechazos con título sin "Matricular", y "Intentar de nuevo" con `CONCURRENCIA`. "Cambiar de grupo" ante `RN-05` llega en T7.
  - `features/matricula/enroll-button/`: `EnrollButton` y `enrollState(grupo, activos)`. Con éxito, "Matrícula registrada en el grupo 1007" y `V-31` con la matrícula nueva en el estado de la navegación.
  - `V-31`: la marca "Nueva" en la fila de la matrícula que llega en el estado.
  - `features/matricula/index.ts` con `EnrollButton` y `EnrollDialog`.
  - `V-01` (`OfertaList`): para el estudiante, las matrículas activas del periodo vigente y `EnrollButton` en cada fila.
- Verify:
  - Pruebas primero de `enrollState`. Pruebas de `EnrollDialog` (estudiante: el resumen, el cuerpo, cada rechazo con su título, `CONCURRENCIA`), de `EnrollButton` (abre la ventana, navega con el estado) y de `V-01` ("Matricular", "Ya matriculado", nada sin cupo ni para otros roles). Las pruebas actuales de `OfertaList` siguen en verde.
  - A mano, como estudiante: matricular desde `V-01`, llegar a `V-31` con "Nueva", y "Ya matriculado" al volver a la oferta; un rechazo (`RN-05` o `RN-06`).
- Files: `src/app/features/matricula/enroll-dialog/*`, `enroll-button/*`, `index.ts`, `my-matriculas/*`, `src/app/features/oferta/oferta-list/*`
- **Resultado (2026-12-07):**
  - `enrollState(grupo, activos)` en `enroll-button/enroll-state.ts`, con `EnrollGrupo` (`grupoId`, `nrc`, `estado` opcional, `cuposDisponibles`): sin `estado` (la oferta, que solo trae grupos `Abierto`) cuenta como `Abierto`; con `activos` en `null` (mientras no se saben) no ofrece nada.
  - `EnrollDialog` (estudiante): pide el grupo con `GruposApi.getResource`, el resumen en una lista de definiciones, y la ventana como confirmación. Los rechazos `403`, `404` y `409` quitan "Matricular"; `429`, `500` y sin respuesta lo dejan. `CONCURRENCIA` vuelve a pedir el grupo.
  - `EnrollButton`: "Matricular", "Ya matriculado" o "—"; abre la ventana y, con éxito, avisa y navega a `/mis-matriculas` con `MyMatriculasState.nueva`. La marca "Nueva" de `V-31` ya estaba desde T3.
  - `index.ts` del área: `EnrollButton`, `EnrollGrupo`, `EnrollDialog` y `EnrollDialogData`.
  - `V-01`: para el estudiante, la columna "Acciones" con `EnrollButton` y una sola petición de sus matrículas activas del vigente (`pageSize=100`). La prueba que decía que el estudiante no tiene la columna "Acciones" queda para el profesor y el administrador (y comprueba que no piden matrículas); las demás de `OfertaList`, sin cambios.
  - `src/testing/matriculas.ts` vuelve a exportar `GRUPO_DETAIL_ABIERTO` y `GRUPO_DETAIL_VIRTUAL`.
  - Pruebas: `enrollState` (10), `EnrollButton` (3), `EnrollDialog` (13) y 3 del estudiante en `OfertaList`. 126 archivos, 1462 pruebas. Carga inicial sin cambios (513,01 kB).

### T6. "Matricular" en `V-22` y `V-30`
- Acceptance:
  - `V-22` (`CursoGrupos`): para el estudiante, las matrículas activas del periodo elegido y `EnrollButton` en cada grupo.
  - `V-30` (`GrupoDetail`): para el estudiante, "Matricular" en el encabezado o "Ya matriculado", con las matrículas activas del periodo del grupo.
- Verify:
  - Pruebas de `CursoGrupos` y `GrupoDetail` con el estudiante (las dos marcas) y con los demás roles (nada). Sus pruebas actuales siguen en verde.
  - A mano, como estudiante: matricular desde `V-22` y desde `V-30`.
- Files: `src/app/features/catalogos/curso-detail/curso-grupos/*`, `src/app/features/grupos/grupo-detail/*`
- **Resultado (2026-12-07):**
  - `EnrollButton` suma `variant` (`'row'` por defecto; `'header'`: botón principal y nada en lugar de "—") y `toEnrollGrupo()` (de un `GrupoResponse`, que se identifica con `id`), exportado en el `index.ts`.
  - `V-22`: `CursoDetail` pasa `isEstudiante` a `CursoGrupos`, que pide las activas del periodo elegido (de todos con "Todos los periodos") y agrega la columna "Acciones".
  - `V-30`: `GrupoDetail` pide las activas del periodo del grupo y pone `EnrollButton` (`variant="header"`) en las acciones del encabezado: "Matricular" o la etiqueta "Ya matriculado". Se siguió la spec; el wireframe muestra "Ya matriculado" en una caja aparte con "Ver mis matrículas".
  - Pruebas actuales: en `CursoDetail`, la limpieza de la sección "Grupos" también descarta la petición de las matrículas; en `GrupoDetail`, "Estudiante: sin acciones" pasa a su bloque nuevo y la miga del estudiante responde sus matrículas. Las demás, sin cambios.
  - Pruebas nuevas: `CursoGrupos` (4: el estudiante con "Matricular", "—", "Ya matriculado" y todos los periodos; el administrador sin columna ni petición) y `GrupoDetail` (4: el profesor sin petición y el estudiante con las tres posibilidades). 126 archivos, 1468 pruebas. Carga inicial sin cambios (513,01 kB).

### T7. `V-33` Cambiar de grupo
- Acceptance:
  - `features/matricula/change-grupo-dialog/`: `ChangeGrupoDialog` y `toDestinos(grupos, origenGrupoId)`: el grupo actual, los destinos (`mat-radio-group`), "Sin cupo" deshabilitado, sin destinos, el aviso de "todo o nada", "Cambiar al grupo 1008", los rechazos con título y "Volver a cargar los grupos" con `CONCURRENCIA`. Acepta un destino ya elegido.
  - "Cambiar de grupo" en "Actuales" de `V-31`: con éxito, "Cambio al grupo 1008 realizado" y la lista se recarga.
  - `EnrollDialog` (decisión 3): ante `RN-05`, "Cambiar de grupo" si encuentra la matrícula activa del mismo curso y periodo; `EnrollButton` abre entonces `ChangeGrupoDialog` con el grupo como destino.
  - `index.ts` con `ChangeGrupoDialog`.
- Verify:
  - Pruebas primero de `toDestinos`. Pruebas de `ChangeGrupoDialog` (las de la spec) y de `EnrollDialog` con `RN-05` (con y sin la matrícula).
  - **Punto de verificación**, como estudiante: el ciclo completo de T3 a T7 (ver, matricular desde las tres vistas, "Ya matriculado", retirarse, cambiar de grupo desde `V-31` y desde el rechazo `RN-05`).
- Files: `src/app/features/matricula/change-grupo-dialog/*`, `enroll-dialog/*`, `enroll-button/*`, `my-matriculas/*`, `index.ts`
- **Resultado (2026-12-07):**
  - `change-grupo-dialog/destinos.ts`: `toDestinos()` (grupo actual, destinos con "Sin cupo" y los elegibles) y `grupoSummary()` ("1001 · Laura Jiménez Mora · Presencial, A-101"; de la matrícula, sin aula).
  - `ChangeGrupoDialog`: pide `GET /cursos/{cursoId}/grupos?periodoId=&pageSize=100`; el grupo actual con su horario (o el de la matrícula, supuesto 3); los destinos en `mat-radio-group`, sin cupo deshabilitados; el mensaje sin destinos con cupo; el aviso "todo o nada"; "Cambiar al grupo 1008" (o "Cambiar de grupo" deshabilitado sin elegir), "Cambiando…"; los rechazos con título, sin el botón hasta elegir otro destino; con `CONCURRENCIA`, "Volver a cargar los grupos" en lugar de "Intentar de nuevo". Acepta `destinoId` (solo si se puede elegir).
  - `ChangeGrupoAction`: abre la ventana y avisa "Cambio al grupo 1008 realizado". La usan "Cambiar de grupo" del menú de "Actuales" (`MatriculaTable`, que recarga la lista) y `EnrollButton`.
  - Decisión 3: `EnrollButton` recibe `activas` (las matrículas, ya no los ids) y se las pasa a `EnrollDialog`; ante `RN-05`, "Cambiar de grupo" aparece en el rechazo si encuentra la activa del mismo curso y periodo, y cierra `V-32` con `{ changeFrom }` (`EnrollDialogResult`: `{ matricula }` o `{ changeFrom }`). `EnrollButton` abre `V-33` con el grupo como destino y, con el cambio, abre `V-31` con la matrícula nueva marcada, como al matricular. `V-01`, `V-22` y `V-30` pasan las matrículas.
  - Fuera de `matricula`: `SubmitButton` suma la entrada `disabled` (para "Cambiar" sin destino), con su prueba; el ícono `swap-horiz` (`swap_horiz` de Material Symbols) en `public/icons/`, `core/config/icons.ts` y `docs/arquitectura.md`.
  - `index.ts`: `ChangeGrupoDialog`, `ChangeGrupoDialogData` y `EnrollDialogResult`.
  - Pruebas: `toDestinos`/`grupoSummary` (7), `ChangeGrupoDialog` (12), `EnrollDialog` con `RN-05` (3), `EnrollButton` con el cambio desde `RN-05`, `MatriculaTable` (el menú y 2 del cambio). 128 archivos, 1494 pruebas. Carga inicial 513,02 kB.

### T8. `V-34` Mi horario
- Acceptance:
  - `features/matricula/horario-section/`: `HorarioSection` (fuente, modo de los bloques y `periodoId`) y `toHorarioBlock(bloque, mode)`. El vigente por defecto; sin vigente, "Elija un periodo"; el periodo en la URL; el vacío con su detalle.
  - `features/matricula/my-horario/`: `MyHorario` (`V-34`) en `/mi-horario` (`rolGuard('Estudiante', 'Profesor')`), con el texto de cada rol y "Ver la oferta académica" en el vacío del estudiante.
- Verify:
  - Pruebas primero de `toHorarioBlock` (estudiante: aula y profesor; profesor: aula o "Virtual"). Pruebas de `HorarioSection` (vigente, sin vigente, periodo en la URL, vacío) y de `MyHorario` (textos por rol). FullCalendar sigue solo en su chunk diferido (`--stats-json`).
  - A mano, como estudiante y como profesor: la grilla en escritorio y la lista por día a 360 px; un bloque abre `V-30`.
- Files: `src/app/features/matricula/horario-section/*`, `my-horario/*`, `matricula.routes.ts`, `index.ts`
- **Resultado (2026-12-07):**
  - `horario-section/horario-block.ts`: `toHorarioBlock(bloque, mode)`. El lugar es el aula o, sin aula, la modalidad ("Virtual"); el estudiante ve además el profesor con su nombre completo ("A-101 · Laura Jiménez Mora"): la API trae un solo campo con el nombre y no se puede acortar con seguridad a "Laura Jiménez", como el ejemplo de la spec.
  - `HorarioSection`: `source` (`'me'`, `{ estudianteId }` o `{ profesorId }`), `mode`, `periodoId` (de la URL) y `showOferta`. Card con "Horario semanal" y `PeriodoSelect` sin "Todos"; el vigente por defecto; el periodo siempre explícito en la petición; sin vigente, "No hay un periodo vigente." / "Elija un periodo para ver el horario." sin pedir nada; el vacío "No hay clases en el periodo 2026-III."; cada bloque abre `V-30`. Cambiar el periodo navega con `periodoId` y `queryParamsHandling: 'merge'` (para las pestañas de `V-16` y `V-19`).
  - `WeeklySchedule` (shared) proyecta `[emptyActions]` en el vacío, para "Ver la oferta académica".
  - `MyHorario` en `/mi-horario` (`rolGuard('Estudiante', 'Profesor')`), con el texto de cada rol. El menú ya tenía el enlace.
  - `index.ts` sin cambios: `HorarioSection` se exporta en T11, cuando la use `V-16` (plan: cada pieza entra al `index.ts` cuando otra área la usa).
  - Pruebas: `toHorarioBlock` (3), `HorarioSection` (10) y `MyHorario` (5). 131 archivos, 1512 pruebas. Carga inicial 513,02 kB; con `--stats-json`, FullCalendar y `features/matricula` solo en chunks diferidos.

### T9. `V-35` Mis grupos
- Acceptance:
  - `features/matricula/profesor-grupos/`: `ProfesorGrupos` (`profesorId` opcional, `periodoId`, `page`, `pageSize`): el periodo con "Todos los periodos", que empieza en el vigente o, sin él, en todos; las columnas y el vacío de la spec; "Ver grupo".
  - `features/matricula/my-grupos/`: `MyGrupos` (`V-35`) en `/mis-grupos` (`rolGuard('Profesor')`), con la barra del periodo vigente y "Ver mi horario".
  - "Mis grupos" del menú y la página de inicio del profesor dejan de caer en `V-10`.
- Verify:
  - Pruebas de `ProfesorGrupos` (vigente y sin vigente, "18 de 25", "—" sin aula, vacío, URL) y de `MyGrupos`.
  - A mano, como profesor, contra el wireframe de `V-35`.
- Files: `src/app/features/matricula/profesor-grupos/*`, `my-grupos/*`, `matricula.routes.ts`, `index.ts`
- **Resultado (2026-12-07):**
  - `profesor-grupos/profesor-grupos-params.ts`: la selección de la URL (periodo, `'todos'`, página), los filtros de la API (sin periodo elegido, el vigente; sin vigente, todos; mientras se sabe, nada) y los `queryParams`.
  - `ProfesorGrupos`: `profesorId` opcional (sin él, `/me/grupos`; con él, `/profesores/{id}/grupos`), `periodoId`, `page` y `pageSize`. Card con `PeriodoSelect` con "Todos los periodos"; columnas NRC, Curso ("ING-101 · Inglés conversacional I"), Periodo, Modalidad, Aula (o "—"), Horario, Cupos ocupados ("18 de 25"), Estado y Acciones (tres puntos con "Ver grupo", §6.2); el vacío de la spec. Navega con `queryParamsHandling: 'merge'` (para la pestaña de `V-19`).
  - `MyGrupos` en `/mis-grupos` (`rolGuard('Profesor')`): el encabezado con "Ver mi horario" y la barra del periodo vigente con las fechas de clases (sin vigente, no aparece). La vista y la sección piden cada una el vigente (dos `GET /periodos/vigente`), para que la sección no dependa de la vista en `V-19`.
  - "Mis grupos" del menú y la página de inicio del profesor ya apuntaban a `/mis-grupos`: ahora abren `V-35` en lugar de `V-10`.
  - `index.ts` sin cambios: `ProfesorGrupos` entra en T13, cuando la use `V-19`.
  - De paso: un comentario duplicado en `curso-grupos.ts` (de T7) y uno viejo en el menú de `MatriculaTable`.
  - Pruebas: los parámetros (4), `ProfesorGrupos` (8) y `MyGrupos` (3). 134 archivos, 1527 pruebas. Carga inicial 513,02 kB.

### T10. Inscritos de `V-30`
- Acceptance:
  - `features/matricula/grupo-inscritos/`: `GrupoInscritos` (`grupoId`, el estado del grupo, `isAdmin`, sus parámetros): búsqueda, "Activas" o "Retiradas" (supuesto 7), las columnas (con el retiro en "Retiradas"), las acciones del administrador ("Ver estudiante" y "Retirar" con `WithdrawAction` en el contexto de `V-30`), los vacíos (también el de un grupo cancelado).
  - `V-30`: la sección para el administrador y el profesor, recargada después de un cambio de estado del grupo.
  - `index.ts` con `GrupoInscritos` y `WithdrawAction`.
- Verify:
  - Pruebas de `GrupoInscritos` (las de la spec) y de `GrupoDetail` (la sección solo para administrador y profesor; se recarga después de cancelar).
  - **Punto de verificación**, como profesor: `V-35`, `V-34` y los inscritos de un grupo suyo, sin acciones. Como administrador: los inscritos y retirar uno.
- Files: `src/app/features/matricula/grupo-inscritos/*`, `index.ts`, `src/app/features/grupos/grupo-detail/*`
- **Resultado (2026-12-07):**
  - `grupo-inscritos/inscritos-params.ts`: búsqueda, "Activas" (por defecto, sin parámetro en la URL) o "Retiradas" (`estado=Retirada`), página; a la API, el estado siempre explícito. Sin "Todas" (supuesto 7): `?estado=todas` vuelve a las activas.
  - `GrupoInscritos`: "Estudiantes inscritos", la card con la búsqueda ("Nombre, apellidos o cédula") y "Matrículas"; las columnas de la spec, con Retiro ("30/11/2026 · Cancelación del grupo") en "Retiradas"; para el administrador, Acciones con "Ver estudiante" y, en las activas, "Retirar" (`WithdrawAction`, `'grupo-admin'`; sin rojo, como "Retirarme" en `V-31`). Al retirar, recarga la lista y emite `withdrawn`. `reload()` público.
  - Vacíos: "Todavía no hay estudiantes inscritos."; en un grupo `Cancelado`, el de la spec; con "Retiradas" sin ninguna, "No hay matrículas retiradas en este grupo." (la spec no lo fijaba); con búsqueda, el vacío filtrado de `ContentState` con "Limpiar filtros", que conserva "Activas" o "Retiradas".
  - `V-30`: la sección después de los horarios, para el administrador y el profesor, con `search`, `estado`, `page` y `pageSize` de la URL. Después de un cambio de estado (`after('changed')`), recarga el grupo y la sección (`viewChild`); con `withdrawn`, recarga el grupo, por los cupos.
  - `index.ts`: `GrupoInscritos`, `WithdrawAction` y sus tipos.
  - Pruebas: los parámetros (4), `GrupoInscritos` (11) y `GrupoDetail` (4: la sección para administrador y profesor, sin ella para el estudiante, y la recarga después de cancelar); en `GrupoDetail`, la limpieza descarta las peticiones de los inscritos. 136 archivos, 1546 pruebas. Carga inicial 513,02 kB.

### T11. Pestañas de `V-16`
- Acceptance:
  - `V-16` (`EstudianteDetail`): pestañas Datos, Matrículas y Horario, con `?pestana=` y el contenido creado al abrir cada una (supuesto 8).
  - Matrículas: `MatriculaTable` con `estudianteId` y `actions: 'admin'`: "Cambiar de grupo" (`ChangeGrupoDialog`) y "Retirar" (`WithdrawAction` en el contexto de `V-16`), con sus avisos, y el vacío de la spec. "Matricular" llega en T12.
  - Horario: `HorarioSection` con `estudianteId`.
  - "Ver sus matrículas" del `409 RN-36` (`EstudianteActions`), en `V-16` y desde `V-14`.
  - `index.ts` con `MatriculaTable` y `HorarioSection`.
- Verify:
  - Pruebas de `EstudianteDetail` (pestañas en la URL; "Datos" no pide matrículas ni horario) y de `EstudianteActions` ("Ver sus matrículas" en los dos lugares). Las pruebas actuales siguen en verde.
  - A mano, como administrador: las tres pestañas, cambiar de grupo y retirar a un estudiante (también en un grupo `Cerrado`), y "Ver sus matrículas".
- Files: `src/app/features/personas/estudiante-detail/*`, `src/app/features/personas/estudiante-actions.ts` (+ `.spec.ts`), `src/app/features/personas/estudiante-list/*`, `src/app/features/matricula/index.ts`
- **Resultado (2026-12-07):**
  - `V-16`: `mat-tab-group` con Datos (las dos secciones de antes), Matrículas y Horario; `?pestana=matriculas|horario` (Datos sin parámetro); cada pestaña con `matTabContent`, así que "Datos" no pide matrículas, periodos ni horario. Cambiar de pestaña deja solo `pestana` en la URL (supuesto 8). El encabezado y sus acciones quedan arriba de las pestañas.
  - Matrículas: `MatriculaTable` con `actions="admin"`, `estudianteId` y `estudianteNombre` (el nombre, sin apellidos). En las activas, el menú suma "Cambiar de grupo" (`ChangeGrupoAction`) y "Retirar" (`WithdrawAction`, `'estudiante-admin'`: "¿Retirar a María Fernanda de ING-101, grupo 1001?", "Matrícula del grupo 1001 retirada"); con éxito, la lista se recarga. El filtro de periodo no marca "(vigente)": la tabla no recibe el vigente en `V-16`, para no pedirlo en "Datos".
  - Horario: `HorarioSection` con `{ estudianteId }` y el modo del estudiante (aula y profesor).
  - `EstudianteActions.deactivate`: con `409 RN-36`, "Ver sus matrículas" cierra la ventana y devuelve `showMatriculas`; `V-16` abre la pestaña y `V-14` navega a `/estudiantes/{id}?pestana=matriculas`. Desde "Desactivar en su lugar" de Eliminar (`RN-34`), un `RN-36` sigue mostrando solo el mensaje, en la misma ventana.
  - `index.ts`: `MatriculaTable`, `HorarioSection` y sus tipos.
  - Pruebas: `EstudianteDetail` (5: "Datos" sin peticiones, las dos pestañas por URL, el cambio de pestaña y "Ver sus matrículas"; la de los datos ahora comprueba las pestañas), `EstudianteActions` ("Ver sus matrículas"; la de "Cerrar" ve los dos botones), `EstudianteList` ("Ver sus matrículas" abre `V-16`) y `MatriculaTable` en `'admin'` (el menú y "Retirar"). 136 archivos, 1555 pruebas. Carga inicial 513,02 kB.

### T12. `V-32` del administrador
- Acceptance:
  - `EnrollDialog` en modo administrador: "Matricular a …", el aviso, `PeriodoSelect` (vigente por defecto), el grupo con `SearchSelect` sobre `GET /grupos?periodoId=&search=` (NRC o curso, decisión 2; todos los estados), "Elija un grupo para ver su resumen.", el resumen al elegir y `POST /matriculas`. Ante `RN-05`, "Cambiar de grupo" con las matrículas activas del estudiante (decisión 3).
  - "Matricular" en la pestaña Matrículas de `V-16`: con éxito, "Matrícula registrada en el grupo 1007" y la lista se recarga.
- Verify:
  - Pruebas de `EnrollDialog` en modo administrador (las de la spec) y de `V-16` ("Matricular" abre la ventana y recarga).
  - **Punto de verificación**, como administrador: el ciclo de `V-16` (matricular, también en un grupo `Cerrado` y buscando por curso; cambiar de grupo; retirar; el horario).
- Files: `src/app/features/matricula/enroll-dialog/*`, `src/app/features/personas/estudiante-detail/*`
- **Resultado (2026-12-07):**
  - `EnrollDialogData` tiene dos formas: la del estudiante (`{ grupoId, activas? }`) y la del administrador (`{ estudiante: { id, nombreCompleto } }`). En el modo administrador:
    - el título "Matricular a María Fernanda Quesada Rojas" y el aviso informativo (`sm-banner`, tono `info`);
    - `PeriodoSelect` sin "Todos", en el vigente (sin vigente, "Elija un periodo" y el buscador no pide nada); cambiar de periodo quita el grupo elegido;
    - el grupo con `SearchSelect` sobre `GruposApi.list({ periodoId, search, pageSize: 10 })`, sin filtro de estado. La opción es "1007 · FOT-300 Fotografía digital avanzada", con el detalle "Abierto · Sábado 9:00 a. m. – 12:00 p. m. · 6 cupos disponibles" (`toGrupoOption`; sin cupos en un grupo Finalizado o Cancelado);
    - sin grupo, "Elija un grupo para ver su resumen." y "Matricular" deshabilitado; al elegirlo, el mismo resumen (`GET /grupos/{id}`);
    - "Matricular" envía `POST /matriculas` con `{ estudianteId, grupoId }`;
    - un rechazo quita "Matricular" como antes; elegir otro grupo quita el rechazo y lo devuelve;
    - ante `RN-05`, pide `GET /estudiantes/{id}/matriculas?estado=Activa&periodoId=…` (solo entonces) y ofrece "Cambiar de grupo" con la del mismo curso.
  - `EnrollDialogResult` con `changeFrom` ahora lleva `destinoId` (el grupo elegido); `EnrollButton` lo usa.
  - `EnrollAction.enroll({ id, nombreCompleto })` (nueva, en `matricula/enroll-action.ts` y en el `index.ts`): abre la ventana, avisa "Matrícula registrada en el grupo 1007" o sigue a `V-33` con el grupo elegido como destino.
  - `V-16`: "Matricular" arriba de la lista, a la derecha, en la pestaña "Matrículas"; con éxito, la lista se recarga.
  - Fuera de la lista de archivos: `GruposApi.list()` (el `GET /grupos` como `Observable`, para el buscador), con su prueba.
  - Pruebas: `EnrollDialog` en modo administrador (6 y `toGrupoOption`), la de `RN-05` del estudiante con `destinoId`, `V-16` (2: la ventana con el nombre y cancelar sin recargar; con éxito, la recarga) y `GruposApi.list()`. 136 archivos, 1565 pruebas. Carga inicial 513,02 kB.

### T13. Pestañas de `V-19`
- Acceptance:
  - `V-19` (`ProfesorDetail`): pestañas Datos, Grupos y Horario, con `?pestana=`.
  - Grupos: `ProfesorGrupos` con `profesorId` y el vacío "Este profesor todavía no tiene grupos.". Horario: `HorarioSection` con `profesorId`.
  - "Ver sus grupos" del `409 RN-37` (`ProfesorActions`), en `V-19` y desde `V-17`.
  - `index.ts` con `ProfesorGrupos`.
- Verify:
  - Pruebas de `ProfesorDetail` y `ProfesorActions`, como en T11.
  - A mano, como administrador: las tres pestañas y "Ver sus grupos".
- Files: `src/app/features/personas/profesor-detail/*`, `src/app/features/personas/profesor-actions.ts` (+ `.spec.ts`), `src/app/features/personas/profesor-list/*`, `src/app/features/matricula/index.ts`
- **Resultado (2026-12-07):**
  - `V-19`: `mat-tab-group` con Datos (las dos secciones de antes), Grupos y Horario; `?pestana=grupos|horario` (Datos sin parámetro), cada una con `matTabContent` ("Datos" no pide grupos, periodos ni horario). Cambiar de pestaña deja solo `pestana` en la URL (supuesto 8). Como en `V-16`.
  - Grupos: `ProfesorGrupos` con `profesorId`, `periodoId`, `page` y `pageSize` de la URL. "Este profesor todavía no tiene grupos." es el vacío con "Todos los periodos"; con un periodo elegido sigue "No tiene grupos en el periodo X.", con su pista, como en `V-35`.
  - Horario: `HorarioSection` con `{ profesorId }` y el modo del profesor.
  - `ProfesorActions.deactivate`: con `409 RN-37`, "Ver sus grupos" cierra la ventana y devuelve `showGrupos`; `V-19` abre la pestaña y `V-17` navega a `/profesores/{id}?pestana=grupos`. Desde "Desactivar en su lugar" de Eliminar, un `RN-37` sigue mostrando solo el mensaje.
  - `index.ts`: `ProfesorGrupos`.
  - Pruebas: `ProfesorDetail` (5, como en T11; la de los datos comprueba las pestañas), `ProfesorActions` ("Ver sus grupos"; la de "Cerrar" ve los dos botones) y `ProfesorList` ("Ver sus grupos" abre `V-19`). 136 archivos, 1572 pruebas. Carga inicial 513,02 kB.

### T14. Cierre
- Acceptance:
  - La versión sube a `0.9.0` (§11.3).
  - `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`; la carga inicial anotada, sin el área `matricula` y sin FullCalendar.
  - Se cumplen los 13 criterios de éxito de la spec, con la revisión manual de las vistas y las secciones con los tres roles, en los dos modos, en escritorio y a 360 px.
  - Documentos: la spec, este archivo y el mapa (el módulo completado, las verificaciones heredadas cumplidas fuera, las decisiones 2 y 7 del mapa con lo que agregó `matricula`); `docs/arquitectura.md` y `docs/requerimientos.md` si algo cambió en la implementación.
- Verify: la tabla de criterios de éxito, uno por uno.
- Files: `package.json`, `specs/SPEC-15-matricula.md`, `specs/mapa-modulos.md`, `tasks/15-matricula/todo.md`, `docs/*`
- **Resultado (2026-12-08):**
  - Versión `0.9.0`.
  - `minimatch` en 11.0.10 (`pnpm update minimatch`; ya fuera del bloqueo de `minimumReleaseAge`): solo cambia el lockfile. `minimatch` 5.1.9 (de `openapi-typescript`) no tiene avisos. El aviso de dependencias pares de `@emnapi` ya estaba antes.
  - `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde: 136 archivos, 1572 pruebas. En una de tres corridas, un archivo no llegó a cargarse (99 pruebas omitidas, ninguna fallida); las otras dos, completas.
  - `pnpm audit`: "No known vulnerabilities found". Se cumple y se quita la verificación heredada de `catalogos` (`cross-spawn` y `minimatch`).
  - La carga inicial queda en 513,02 kB (131,45 kB comprimida), dentro de la meta de 550 kB: 0,73 kB más que al cerrar `apariencia` (la marca "Nueva", el título de los rechazos y los íconos nuevos). Revisado con `--stats-json`: `main` y los 7 chunks que importa no tienen ningún archivo de `features/matricula` ni de FullCalendar; los 8 chunks con `matricula` y el de FullCalendar son diferidos.
  - Documentos: `docs/arquitectura.md` §2.3 suma `EnrollAction` al `index.ts`, y el ejemplo de §3.7 queda como se implementó (`EnrollButton`, `GET /grupos/{id}`, `MeApi.enroll`, "Matriculando…"). `docs/requerimientos.md` no cambia. En el mapa: el módulo completado, sin la verificación de `catalogos`, con la carga inicial al día y la decisión 2 hecha. `/componentes` ya tiene los ejemplos de lo que `matricula` agregó a `shared/` (el título de `ActionError` y la marca "Nueva", T2); `disabled` de `SubmitButton` y la ranura `emptyActions` de `WeeklySchedule` son opciones menores, con sus pruebas.
  - **Criterios de éxito de la spec:**
    1. ✅ `V-31`, `V-34` y `V-35` en sus rutas del área diferida, con `rolGuard`; son el inicio del estudiante y del profesor, y otro rol ve `V-09` (pruebas de las rutas; a mano en T3, T8 y T9).
    2. ✅ El comando de cierre en verde; la carga inicial en 513,02 kB, sin `matricula` ni FullCalendar.
    3. ✅ Las pruebas de la estrategia: clientes (T1), título y marca (T2), `MatriculaTable`, `WithdrawAction`, `EnrollDialog` en los dos modos, `EnrollButton`, `ChangeGrupoDialog`, `HorarioSection`, `ProfesorGrupos`, `GrupoInscritos`, las pestañas de `V-16` y `V-19` y "Ver sus matrículas" y "Ver sus grupos".
    4. ✅ Con la API, el estudiante matricula desde `V-01`, `V-22` y `V-30`, se retira y cambia de grupo (T4 a T7); el administrador, desde `V-16` (T11, T12). Revisión final del usuario, con la API (2026-12-08).
    5. ✅ Los rechazos con su título y el `detail`, con "Intentar de nuevo" y "Volver a cargar los grupos" en `CONCURRENCIA` (T2, T5, T7, T12).
    6. ✅ "Ya matriculado" en `V-01`, `V-22` y `V-30`, sin "Matricular" (T5, T6).
    7. ✅ El horario de `V-34`, `V-16` y `V-19`: la grilla en pantallas anchas, la lista por día a 360 px, sin vigente pide un periodo, cada bloque abre `V-30` (T8, T11, T13).
    8. ✅ Los inscritos de `V-30` por rol (T10).
    9. ✅ Las tres pestañas de `V-16` y `V-19` en la URL; "Ver sus matrículas" y "Ver sus grupos" (T11, T13).
    10. ✅ Pestañas, filtros, periodos y páginas en la URL (pruebas de cada vista).
    11. ✅ Escritorio y 360 px, los dos modos y el teclado: revisados por tarea; revisión final del usuario, con la API (2026-12-08).
    12. ✅ `pnpm audit` sin hallazgos; `cross-spawn` en 7.1.2.
    13. ✅ Versión `0.9.0`.

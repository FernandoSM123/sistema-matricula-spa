# Tareas: catalogos

Módulo `catalogos` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-11-catalogos.md`](../../specs/SPEC-11-catalogos.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-11-30)

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la verificación indicada;
- un solo commit en la rama `catalogos`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas unitarias | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Clientes de la API | Completada | ✅ | ✅ | ✅ | ✅ |
| T2. Área y `V-20` Cursos | Completada | ✅ | ✅ | ✅ | ✅ |
| T3. `V-22` datos y acciones | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. `V-22` sección "Grupos" | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. `V-21` formulario de curso | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. `V-25` Aulas | Completada | ✅ | ✅ | ✅ | ✅ |
| T7. `V-27` detalle de aula | Completada | ✅ | ✅ | ✅ | ✅ |
| T8. `V-26` formulario de aula | Completada | ✅ | ✅ | ✅ | ✅ |
| T9. `V-23` Periodos | Completada | ✅ | ✅ | ✅ | ✅ |
| T10. `V-24` formulario de periodo | Completada | ✅ | ✅ | ✅ | ✅ |
| T11. Cierre | Completada | ✅ | ➖ | ✅ | ✅ |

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
| `nucleo` | Con una sesión real, la situación 7 de §2.5 de los requerimientos: el `404` de un registro (una dirección de detalle con un id que no existe) muestra el mensaje de `ContentState` con el enlace al listado | T3; también T7 |
| `componentes` | La carga inicial quedó en 496,62 kB al cerrar `oferta`, a 3,4 kB de la meta de 500 kB (§8.3). Cada módulo mide el build al cerrar y, si pasa de 500 kB, se decide antes de seguir: sacar el menú lateral de la carga inicial o subir la meta | Cada tarea; T11 |

## Detalle

### T1. Clientes de la API
- Acceptance:
  - `pnpm api:types` con la API en marcha: `GrupoResponse` trae `horarios` (COR-05). Se revisa el diff de `schema.d.ts`: no debe cambiar nada más que lo que COR-05 anuncia; si cambia otra cosa, se detiene y se pregunta.
  - `api/models.ts`: alias de `CursoResponse`, `CreateCursoRequest`, `UpdateCursoRequest`, `NivelCurso`, `AulaResponse`, `CreateAulaRequest`, `UpdateAulaRequest`, `CreatePeriodoRequest`, `UpdatePeriodoRequest`, `GrupoResponse` y `EstadoGrupo`.
  - `api/cursos-api.ts`: `CursosFilters` (`ListParams` + `nivel`), `CursoGruposFilters` (`page`, `pageSize`, `periodoId`, `estado`) y `CursosApi` con `listResource`, `getResource(id)`, `gruposResource(id, filters)`, `create`, `update`, `deactivate`, `reactivate` y `delete`. Los recursos con `id` no piden nada si el id es `null` (supuesto 4).
  - `api/aulas-api.ts`: `AulasFilters` (`ListParams`) y `AulasApi` con `listResource`, `getResource(id)`, `create`, `update`, `deactivate`, `reactivate` y `delete`.
  - `api/periodos-api.ts`: `PeriodosFilters` (`page`, `pageSize`, `search`) y `listResource`, `getResource(id)`, `create`, `update` y `delete`. Se actualiza el comentario de la clase.
  - `src/testing/catalogos.ts`: cursos (activo, inactivo, sin descripción), aulas (activa, inactiva, sin ubicación), periodos (vigente, pasado, futuro), grupos de un curso (con y sin aula, con horarios y sin ellos, de varios estados) y sus páginas.
- Verify:
  - Pruebas con `HttpTestingController`: cada método con su verbo, URL, cuerpo y parámetros (sin los vacíos); los recursos con `id` `null` no piden nada.
  - Con la API en marcha: `nivel`, `incluirInactivos`, `periodoId` y `estado` en minúscula filtran igual que con mayúscula inicial; `GET /cursos/{id}/grupos` trae `horarios`. Si algo falla, se detiene y se pregunta.
  - Anotar lo que tiene `datos-prueba` para la revisión manual: cursos inactivos, cursos sin grupos, aulas con grupos vigentes, el periodo vigente y periodos sin grupos.
- Files: `src/app/api/schema.d.ts` (generado), `models.ts`, `cursos-api.ts` (+ `.spec.ts`), `aulas-api.ts` (+ `.spec.ts`), `periodos-api.ts` (+ `.spec.ts`), `src/testing/catalogos.ts`
- **Resultado (2026-11-30):**
  - `pnpm api:types`: el único cambio de `schema.d.ts` es `horarios: HorarioResponse[]` en `GrupoResponse` (COR-05). `models.spec.ts` lo comprueba con una prueba de tipos.
  - Los alias, `CursosApi`, `AulasApi` y `PeriodosApi`, como en la lista. Los recursos con un id `null` quedan en `idle` sin pedir nada. `gruposResource` tampoco pide mientras sus filtros sean `undefined`: así la vista puede esperar al periodo vigente (plan, "Decisiones de implementación"). Datos de prueba en `src/testing/catalogos.ts`.
  - **Con la API en marcha** (como `profesor1@prueba.test`, que puede leer cursos, aulas, periodos y los grupos abiertos de un curso): `nivel`, `incluirInactivos`, `periodoId` y `estado` en minúscula dan los mismos resultados que con mayúscula inicial; `GET /cursos/{id}/grupos` trae `horarios`; el profesor solo recibe grupos `Abierto`; `GET /cursos/999999` responde `404`.
  - **Cuentas:** `admin@instituto.local` y `estudiante1@prueba.test` ya no inician sesión con la contraseña de `TestData:Password` (responden `401`; probablemente se cambiaron en las pruebas manuales de `acceso`). `profesor1` sí. Las verificaciones manuales como administrador y como estudiante las hace el usuario con sus contraseñas actuales.
  - **Datos de `datos-prueba`**, para la revisión manual:
    - Periodo vigente: `2026-T4`. Hay tres periodos: `2027-T2` (futuro), `2026-T4` y `2026-T2`.
    - 8 cursos, todos activos. Solo ADM-101 tiene grupos abiertos (39390 y 75208); lo que ve el profesor no muestra los grupos en otros estados. Para "Inactivo", "Reactivar" (`RN-39`) y eliminar se crean cursos con `V-21`.
    - 5 aulas activas (A-101 a A-105), sin inactivas: igual, se crean con `V-26`.
  - Build: la carga inicial sigue en 496,62 kB (los clientes todavía no los usa ninguna vista).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (61 archivos, 596 pruebas) y `pnpm build` en verde.

### T2. Área y `V-20` Cursos
- Acceptance:
  - `shared/ui/paginated-list/list-query.ts`: `toPage`, `toPageSize`, `toSearch`, `toFlag`, `toOption` y `toListQueryParams` (plan, "Los parámetros de los listados"). `oferta-params.ts` pasa a usarlas sin cambiar su comportamiento.
  - `app.routes.ts`: `AREA_SEGMENTS.catalogos` (`cursos`, `periodos`, `aulas`) y el área con `matcher: firstSegmentIn(...)`, antes de `**`.
  - `features/catalogos/catalogos.routes.ts`: la ruta raíz con `provideMaterialDefaults()` y `/cursos` con `authGuard` y el título "Cursos · Sistema de Matrícula".
  - `features/catalogos/curso-list/curso-params.ts`: `NIVELES`, `toCursoFilters(query, isAdmin)` (sin `incluirInactivos` si no es administrador) y `toCursoQueryParams`.
  - `CursoList` (`V-20`):
    - Encabezado "Cursos" con el subtítulo del wireframe y, para el administrador, "Registrar curso" (`/cursos/nuevo`).
    - `FilterBar`: búsqueda ("Nombre o código"), el `mat-select` de nivel proyectado y, para el administrador, "Incluir inactivos".
    - Columnas: Código, Nombre (principal, `rowLink` al detalle), Nivel (`smLabel`), Duración ("48 horas"), Costo (`smCurrency`) y, para el administrador, Estado (`StatusBadge`, `activo`).
    - Estados de RUI-13, con "No hay cursos registrados." y, para el administrador, "Registrar curso".
    - Filtros y página en la URL, como `V-01`.
- Verify:
  - Pruebas primero de `list-query.ts` y `curso-params.ts`; `oferta-params.spec.ts` sin cambios y en verde.
  - Pruebas de `CursoList`: una fila completa; lo que ve el administrador y lo que no ven estudiante y profesor; `incluirInactivos` ignorado para ellos; los vacíos; buscar, nivel, inactivos, página y "Limpiar filtros" navegan con sus `queryParams`.
  - Prueba de la ruta: `/cursos` con `authGuard` y su título; cada ruta del área está en `AREA_SEGMENTS.catalogos`.
  - `pnpm build`: el área en su propio chunk; la carga inicial anotada.
  - A mano, con la API, contra `compartidas/V-20-cursos.html`: los tres roles, los estados del wireframe, recargar y volver atrás, escritorio y 360 px.
- Files: `src/app/shared/ui/paginated-list/list-query.ts` (+ `.spec.ts`), `src/app/features/oferta/oferta-list/oferta-params.ts`, `src/app/app.routes.ts` (+ `.spec.ts`), `src/app/features/catalogos/catalogos.routes.ts` (+ `.spec.ts`), `curso-list/` (`curso-list.{ts,html,scss}`, `curso-params.ts`, con sus `.spec.ts`)
- **Resultado (2026-11-30):**
  - `list-query.ts` con las pruebas primero (fallaron sin la implementación): `toPage`, `toPageSize`, `toSearch`, `toFlag`, `toOption`, `toListQueryParams(filters, own)` y `toFlagParam`. Los filtros propios (`own`) van entre la búsqueda y la página, en el orden de `V-01` (`?search=…&modalidad=…&page=2`): con otro orden cambiaba el `volver` de "Inicie sesión para matricular", y su prueba lo detectó. `oferta-params.ts` las usa, y `oferta-params.spec.ts` sigue en verde sin cambios.
  - El área `catalogos` con `AREA_SEGMENTS.catalogos` (`cursos`, `periodos`, `aulas`) y `/cursos` con `authGuard`. `curso-params.ts` (`NIVELES`, `toCursoFilters`, `toCursoQueryParams`).
  - `CursoList`: como el wireframe, la celda principal es el Nombre (enlace al detalle), no el Código; sin la columna "Ver detalle", porque el nombre ya enlaza (como las tarjetas a 360 px). El administrador ve "Académico" encima del título; estudiante y profesor, el subtítulo.
  - Pruebas: `list-query` (8), `curso-params` (7), `CursoList` (14) y las rutas (`/cursos` con cada rol, sin sesión, título y la lista del matcher).
  - Build: la carga inicial pasa de 496,62 kB a 496,84 kB (+0,22 kB: la ruta del área y su lista de segmentos). `curso-list` va en su propio chunk (8,48 kB) y `catalogos-routes` en otro (570 bytes).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (64 archivos, 645 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario, con la API, contra `compartidas/V-20-cursos.html`: los tres roles, la búsqueda, el nivel, "Incluir inactivos", "Limpiar filtros", la paginación, recargar y volver atrás, el teclado y 360 px.

### T3. `V-22` datos y acciones
- Acceptance:
  - Ruta `/cursos/:id` con `authGuard` y el título "Detalle de curso · Sistema de Matrícula".
  - `features/catalogos/route-id.ts`: `toId(value)`, un entero positivo o `null` (supuesto 4).
  - `CursoDetail`:
    - `ContentState` con `getResource(id)`; el "no existe" ("El curso que busca no existe." con "Ir a Cursos") con `404` y con un id inválido.
    - `DetailHeader`: "EXC-110 · Excel para la oficina", miga "Cursos / Detalle" y, para el administrador, la etiqueta de estado y las acciones según el estado (Editar a `/cursos/:id/editar`, Desactivar o Reactivar, Eliminar).
    - "Datos del curso": código, nivel, duración, costo y descripción (o "—").
    - Desactivar y Reactivar (simples), y Eliminar (reforzada), con `run` y los textos del wireframe. Con éxito: el aviso ("Curso desactivado", "Curso reactivado") y la recarga; eliminar vuelve a `/cursos` con "Curso eliminado". `409 RN-34`: "Desactivar en su lugar". `409 RN-37`: "Ver sus grupos", que cierra la ventana y lleva a `#grupos` (la sección llega en T4; hasta entonces, un contenedor vacío con ese id).
- Verify:
  - Pruebas primero de `toId`.
  - Pruebas de `CursoDetail`: los datos y "—"; acciones según rol y estado; cada acción con éxito; `409 RN-34` con la alternativa; `409 RN-37` con "Ver sus grupos"; `404` e id inválido sin petición.
  - A mano, con la API, contra `compartidas/V-22-curso.html`: los estados activo, inactivo, reactivado, rechazos, cargando, no existe y error; escritorio y 360 px. **Verificación heredada de `nucleo`:** `/cursos/999999` con sesión muestra "no existe" con el enlace a Cursos.
- Files: `src/app/features/catalogos/catalogos.routes.ts` (+ `.spec.ts`), `route-id.ts` (+ `.spec.ts`), `curso-detail/curso-detail.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-11-30):**
  - `toId` con las pruebas primero (fallaron sin la implementación): solo dígitos sin cero inicial y hasta `int32`; `abc`, `0`, `-1`, `1.5`, `1e3` y `2147483648` dan `null`.
  - `CursoDetail` con la ruta `/cursos/:id` (`authGuard`, "Detalle de curso · Sistema de Matrícula"). Con un id inválido muestra el "no existe" sin `ContentState` y sin pedir nada.
  - Las acciones del encabezado llevan un `@if` por elemento: `ng-content` solo proyecta en su `select` un bloque de control con una sola raíz, y con un `@if` que envolvía todas las acciones no se veía ninguna (lo detectó la prueba).
  - "Desactivar en su lugar" (`RN-34`) cierra la reforzada y abre la confirmación de desactivar, como el wireframe. "Ver sus grupos" (`RN-37`) cierra la ventana, quita `estado` de la dirección, va a `#grupos` y le pasa el foco (que también la desplaza; jsdom no tiene `scrollIntoView` y no hace falta).
  - "Eliminar" en el tono de error (`--sm-error-text`), como el botón de la confirmación reforzada.
  - Pruebas: `toId` (13), `CursoDetail` (16) y las rutas (`/cursos/:id` con sesión y su título, y sin sesión).
  - Build: la carga inicial sigue en 496,84 kB; `curso-detail` va en su propio chunk (7,99 kB).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (66 archivos, 676 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario, con la API, contra `compartidas/V-22-curso.html`: acciones según rol y estado, desactivar y reactivar, los rechazos, escritorio y 360 px. **Verificación heredada de `nucleo` cumplida:** `/cursos/999999` con sesión muestra "El curso que busca no existe." con "Ir a Cursos".

### T4. `V-22` sección "Grupos"
- Acceptance:
  - `CursoGrupos` (componente interno de `V-22`, `curso-detail/curso-grupos/`), con `id="grupos"`:
    - `input()` de la vista: `periodoId`, `estado`, `page` y `pageSize` de la URL del detalle; `curso-grupos-params.ts` los normaliza (`periodoId` entero positivo o `todos`; `estado` del enum, solo para el administrador).
    - Filtro de periodo (`mat-select` con `PeriodosApi.listResource({ pageSize: 100 })`, "(vigente)" en el vigente y "Todos los periodos"), para todos; filtro de estado ("Todos" y los seis estados con `smLabel`), solo para el administrador (supuesto 2).
    - Sin `periodoId`, empieza en el vigente; con `404` del vigente, todos.
    - Columnas: NRC (principal, enlace a `/grupos/:id`, decisión 2), Periodo, Profesor, Modalidad ("Presencial · B-201", o solo la modalidad sin aula), Horario (`smSchedule`, "—" sin bloques), Cupos disponibles ("6 de 18") y, para el administrador, Estado (`StatusBadge`, `estadoGrupo`).
    - Vacíos: "Este curso todavía no tiene grupos." (sin filtros o con "Todos los periodos") y "No hay grupos de este curso en <periodo>." con la sugerencia del wireframe.
  - "Ver sus grupos" de T3 lleva a la sección con el filtro de estado vacío.
- Verify:
  - Pruebas primero de `curso-grupos-params.ts`.
  - Pruebas de `CursoGrupos`: columnas y una fila; Estado y su filtro solo para el administrador; el vigente por defecto y "Todos los periodos"; sin vigente, todos; los vacíos; los filtros y la página navegan conservando la dirección del detalle.
  - A mano, con la API: un curso con grupos en varios periodos y estados, como administrador y como estudiante (solo `Abierto`); los horarios de COR-05; el enlace del NRC lleva a `V-10` hasta `grupos` (decisión 2); escritorio y 360 px.
- Files: `src/app/features/catalogos/curso-detail/curso-detail.{ts,html}`, `curso-detail/curso-grupos/curso-grupos.{ts,html,scss}` (+ `.spec.ts`), `curso-grupos-params.ts` (+ `.spec.ts`)
- **Resultado (2026-11-30):**
  - `curso-grupos-params.ts` con las pruebas primero (fallaron sin la implementación): `ESTADOS_GRUPO` (los seis de RUI-19, con `EnCurso`, que el wireframe omite), `toGruposSelection`, `toGruposApiFilters` (sin periodo elegido, el vigente; `null`, todos; `undefined` mientras se averigua, sin pedir nada) y `toGruposQueryParams`.
  - `CursoGrupos` dentro de la sección `#grupos` de `CursoDetail`, que recibe los parámetros de la URL y se los pasa. Los filtros son dos `mat-select` propios: `FilterBar` siempre trae la búsqueda, y la sección no la tiene. "Limpiar filtros" (con el estado) vuelve al vigente y a todos los estados.
  - Los filtros de la consulta se comparan por valor: sin eso, al llegar el vigente con un periodo ya elegido, `httpResource` repetía la petición (lo detectó la prueba).
  - El NRC es la celda principal y enlaza a `/grupos/:id` (decisión 2); no se agrega el botón "Ver grupo" del wireframe, como en `V-20`. "Matricular" y "Ya matriculado" los agrega `matricula`.
  - Pruebas: `curso-grupos-params` (16), `CursoGrupos` (13); las de `CursoDetail` responden también las peticiones de la sección.
  - Build: la carga inicial sigue en 496,84 kB; `curso-detail` pasa a 16,40 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (68 archivos, 705 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario, con la API: filtros de periodo y estado, "Limpiar filtros", los horarios de COR-05, el estudiante solo con los `Abierto`, recargar y volver atrás, "Ver sus grupos" y 360 px.

### T5. `V-21` formulario de curso
- Acceptance:
  - Rutas `/cursos/nuevo` y `/cursos/:id/editar`, con `rolGuard('Administrador')`, `unsavedChangesGuard` y los títulos "Registrar curso" y "Editar curso".
  - `features/catalogos/uppercase.ts`: `uppercase(control)` (plan, "Decisiones de implementación").
  - `CursoForm`:
    - Campos del wireframe con sus validadores (RUI-06, `LIMITS.curso`): código (en mayúsculas al escribir), nivel ("Elija un nivel"), nombre, duración (`greaterThan(0)`, entero), costo (≥ 0, hasta dos decimales, prefijo "₡", supuesto 3) y descripción opcional.
    - Edición: carga con `getResource(id)` (`ContentState`, con su `404`), rellena y marca limpio.
    - Envío con `SubmitButton` ("Registrando…", "Guardando…"); el cuerpo con la descripción vacía como `null`.
    - Éxito: el detalle con "Curso registrado" o "Cambios guardados".
    - Rechazos: `400` con `applyServerErrors`; `409 RN-13` arriba; `409 RN-39` con la aclaración y "Reactivar curso", que llama a `reactivate(data.cursoId)` y abre el detalle con "Curso reactivado".
    - "Cancelar" al detalle o al listado; cambios sin guardar (RUI-09).
- Verify:
  - Pruebas primero de `uppercase`.
  - Pruebas de `CursoForm`: registrar y editar con el cuerpo correcto; validación en el cliente; `400` por campo; `409 RN-13`; `409 RN-39` con "Reactivar"; el destino y el aviso de cada éxito; `HasUnsavedChanges` con y sin cambios.
  - Prueba de las rutas: guardas, `canDeactivate` y títulos.
  - A mano, con la API, contra `admin/V-21-curso-form.html`: registrar (y eliminar después desde `V-22`), editar, código repetido, código de un curso inactivo con "Reactivar", errores por campo, salir con cambios; escritorio y 360 px. **Punto de verificación:** el ciclo completo de un curso.
- Files: `src/app/features/catalogos/catalogos.routes.ts` (+ `.spec.ts`), `uppercase.ts` (+ `.spec.ts`), `curso-form/curso-form.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-11-30):**
  - `uppercase` con las pruebas primero (fallaron sin la implementación): escribe el valor en el campo y en el control (`emitModelToViewChange: false`), devuelve el cursor a su lugar y no hace nada si ya está en mayúsculas.
  - **Fuera de la lista de archivos:** dos validadores genéricos en `shared/forms/validators.ts`, con sus mensajes en `messages.ts` y sus pruebas primero: `integer` ("Use un número entero, sin decimales.") para la duración, y `decimalDigits(8, 2)` ("Use hasta 8 dígitos enteros y 2 decimales.", el texto de `CursoRules.Costo`) para el costo. Sin ellos, un decimal en la duración o un tercer decimal en el costo solo los rechazaba la API. Los reutilizan la capacidad del aula (T8) y el cupo del grupo.
  - `CursoForm` con las rutas `/cursos/nuevo` y `/cursos/:id/editar` (`rolGuard('Administrador')`, `unsavedChangesGuard`, "Registrar curso" y "Editar curso"); `cursos/nuevo` va antes de `cursos/:id`. `toCursoForm` y `toCursoRequest` en el mismo archivo. En la edición, un id inválido muestra "no existe" sin pedir nada, como `V-22`.
  - `409 RN-39`: el `detail` en `ActionError`, "Reactivar curso" como su acción y la aclaración del wireframe debajo. `409 RN-13`: el `detail` arriba, sin tocar lo escrito.
  - `app.routes.spec.ts` configura ahora el router con `withComponentInputBinding()`, como `app.config.ts`: sin eso, `/cursos/11/editar` mostraba el registro.
  - Pruebas: `integer` y `decimalDigits` (19), sus mensajes, `uppercase` (4), `CursoForm` (17) y las rutas (los dos formularios con el administrador, `/sin-permiso` con estudiante y profesor, y `unsavedChangesGuard`).
  - Build: la carga inicial queda en 496,81 kB; `curso-form` va en su propio chunk (12,36 kB).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (70 archivos, 750 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario, con la API, contra `admin/V-21-curso-form.html`: el ciclo completo de un curso (registrar, editar, desactivar, reactivar y eliminar), `RN-13`, `RN-39` con "Reactivar", la validación, salir con cambios, `/sin-permiso` y 360 px. El usuario aprueba los dos validadores de `shared/forms`.

### T6. `V-25` Aulas
- Acceptance:
  - `StatusBadge`: el tipo `activa` ("Activa", "Inactiva") y la marca `nuevo` (para T9), con sus ejemplos en el catálogo de componentes (decisión 7 del mapa).
  - Ruta `/aulas` con `rolGuard('Administrador', 'Profesor')` y su título.
  - `AulaList` (`V-25`): como `V-20`, con búsqueda ("Código o ubicación"), "Incluir inactivos" y "Registrar aula" (`/aulas/nueva`) para el administrador, y las columnas Código (principal), Ubicación (o "—"), Capacidad y, para el administrador, Estado (`activa`). Vacío: "No hay aulas registradas.".
- Verify:
  - Pruebas de `StatusBadge` (`activa`, `nuevo`) y de `AulaList` (las de `V-20` que aplican).
  - Prueba de la ruta: el estudiante no entra (`V-09`).
  - A mano, con la API, contra `compartidas/V-25-aulas.html`: administrador y profesor; el estudiante por la dirección ve `V-09`; los ejemplos nuevos en `/componentes`; escritorio y 360 px.
- Files: `src/app/shared/ui/status-badge/status-badge.ts` (+ `.spec.ts`), `src/app/core/pages/component-catalog/examples/badges-example.ts`, `src/app/features/catalogos/catalogos.routes.ts` (+ `.spec.ts`), `aula-list/` (`aula-list.{ts,html,scss}`, `aula-params.ts`, con sus `.spec.ts`)
- **Resultado (2026-11-30):**
  - `StatusBadge` con las pruebas primero: el tipo `activa` ("Activa" con el tono de éxito, "Inactiva" apagada, como `activo`) y la marca `nuevo` (neutra, como el `wf-e-gris` del wireframe de `V-23`). El catálogo de componentes los muestra en "Registro (aulas)" y en "Otras marcas".
  - `aula-params.ts` con las pruebas primero (fallaron sin la implementación), sobre `list-query`.
  - `AulaList` en `/aulas` (`rolGuard('Administrador', 'Profesor')`, "Aulas · Sistema de Matrícula"): el Código es la celda principal y enlaza al detalle, como pide la spec; la Capacidad con `smNumber`, como pide `docs/arquitectura.md` para los enteros. El profesor no tiene subtítulo, como el wireframe.
  - Pruebas: `StatusBadge` (2 nuevas), `aula-params` (6), `AulaList` (17) y las rutas (`/aulas` con administrador y profesor, y `/sin-permiso` con el estudiante).
  - Build: la carga inicial sigue en 496,81 kB; `aula-list` va en su propio chunk (6,83 kB).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (72 archivos, 771 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario, con la API, contra `compartidas/V-25-aulas.html`: administrador y profesor, el estudiante en `V-09`, los filtros, los ejemplos nuevos en `/componentes` y 360 px.

### T7. `V-27` detalle de aula
- Acceptance:
  - Ruta `/aulas/:id` con `rolGuard('Administrador', 'Profesor')` y su título.
  - `AulaDetail`: como `V-22` sin la sección "Grupos". "Aula B-201", "Datos del aula" (código, capacidad "18 estudiantes", ubicación o "—"), "El aula que busca no existe." con "Ir a Aulas". El profesor solo ve los datos. Acciones del administrador con los textos del wireframe, en femenino ("Aula desactivada", "Aula reactivada", "Aula eliminada"). `409 RN-37` solo muestra el mensaje (supuesto 8); `409 RN-34`, "Desactivar en su lugar".
- Verify:
  - Pruebas de `AulaDetail`: datos y "—"; el profesor sin acciones; cada acción; los dos rechazos; `404` e id inválido.
  - A mano, con la API, contra `compartidas/V-27-aula.html` (sin la ocupación): administrador y profesor, los estados del wireframe; un id inexistente; escritorio y 360 px.
- Files: `src/app/features/catalogos/catalogos.routes.ts` (+ `.spec.ts`), `aula-detail/aula-detail.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-11-30):**
  - `AulaDetail` en `/aulas/:id` (`rolGuard('Administrador', 'Profesor')`, "Detalle de aula · Sistema de Matrícula"), con el patrón de `V-22`: un `@if` por acción del encabezado, el "no existe" de un id inválido sin pedir nada y la confirmación de desactivar después de "Desactivar en su lugar" (`RN-34`). Con `RN-37` la ventana solo muestra el mensaje y "Cerrar" (supuesto 8); "Ver la ocupación" llega con `grupos`.
  - La capacidad con `smNumber` ("18 estudiantes") y la etiqueta `activa` de T6.
  - Pruebas: `AulaDetail` (13) y las rutas (`/aulas/:id` con el profesor y `/sin-permiso` con el estudiante).
  - Build: la carga inicial sigue en 496,81 kB; `aula-detail` va en su propio chunk (6,92 kB).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (73 archivos, 786 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario, con la API, contra `compartidas/V-27-aula.html`: administrador y profesor, las acciones y sus rechazos, el estudiante en `V-09` y 360 px. **Verificación heredada de `nucleo` cumplida también aquí:** `/aulas/999999` muestra "El aula que busca no existe." con "Ir a Aulas".

### T8. `V-26` formulario de aula
- Acceptance:
  - Rutas `/aulas/nueva` y `/aulas/:id/editar`, con `rolGuard('Administrador')`, `unsavedChangesGuard` y sus títulos.
  - `AulaForm`: como `V-21`, con código (en mayúsculas), capacidad (`greaterThan(0)`, entero, con la ayuda del wireframe) y ubicación opcional (`null` si está vacía). `409 RN-39` con "Reactivar aula" (`data.aulaId`); `409 RN-09` con el `detail`. Éxito al detalle con "Aula registrada" o "Cambios guardados".
- Verify:
  - Pruebas de `AulaForm`: las de `V-21` que aplican y `409 RN-09`.
  - A mano, con la API, contra `admin/V-26-aula-form.html`: registrar, editar, código repetido, aula inactiva con "Reactivar", capacidad menor que el cupo de un grupo (`RN-09`); escritorio y 360 px. **Punto de verificación:** el ciclo completo de un aula.
- Files: `src/app/features/catalogos/catalogos.routes.ts` (+ `.spec.ts`), `aula-form/aula-form.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-11-30):**
  - `AulaForm` con las rutas `/aulas/nueva` y `/aulas/:id/editar` (`rolGuard('Administrador')`, `unsavedChangesGuard`, "Registrar aula" y "Editar aula"), con el patrón de `V-21`: `uppercase` en el código, la capacidad con `integer` y `greaterThan(0)` (los validadores de T5) y la ayuda del wireframe, y la ubicación vacía como `null`. El título de la edición es "Editar aula", como "Editar curso" en `V-21`, sin el código que muestra el wireframe.
  - `409 RN-39` con "Reactivar aula" (`data.aulaId`) y la aclaración en femenino; `409 RN-13` y `409 RN-09` con el `detail` arriba, sin tocar lo escrito.
  - Pruebas: `AulaForm` (14) y las rutas, ahora comunes a los cuatro formularios (administrador, `/sin-permiso` y `unsavedChangesGuard`).
  - Build: la carga inicial sigue en 496,81 kB; `aula-form` va en su propio chunk (10,30 kB).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (74 archivos, 804 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario, con la API, contra `admin/V-26-aula-form.html`: el ciclo completo de un aula, `RN-13`, `RN-39` con "Reactivar", `RN-09`, la validación, salir con cambios, `/sin-permiso` y 360 px.

### T9. `V-23` Periodos
- Acceptance:
  - Ruta `/periodos` con `rolGuard('Administrador')` y su título.
  - `PeriodoList` (`V-23`):
    - Encabezado "Periodos" con "Registrar periodo" (`/periodos/nuevo`).
    - `FilterBar` con búsqueda ("Nombre"), sin "Incluir inactivos".
    - Columnas: Nombre (principal, sin enlace: no hay detalle), con "Vigente" (`vigenteResource()`; ninguna con `404`) y "Nuevo" (el id del estado de la navegación, supuesto 7); Matrícula y Clases ("dd/mm/aaaa – dd/mm/aaaa", `smDate`) y Límite de retiro.
    - Acciones por fila: Editar (`/periodos/:id/editar`), "Ver grupos" (`/grupos?periodoId=<id>`, decisión 2) y Eliminar (reforzada, con `run`; `409 RN-34` muestra el mensaje). Con éxito, "Periodo eliminado" y la recarga.
    - Estados de RUI-13, con "No hay periodos registrados." y "Registrar periodo".
- Verify:
  - Pruebas de `PeriodoList`: una fila completa; "Vigente" y su ausencia con `404`; "Nuevo" con el estado de la navegación; los enlaces de cada fila; eliminar con éxito y con `409 RN-34`; los vacíos; búsqueda y página en la URL.
  - A mano, con la API, contra `admin/V-23-periodos.html`: los estados del wireframe; eliminar un periodo sin grupos y uno con grupos; "Ver grupos" lleva a `V-10` hasta `grupos` (decisión 2); escritorio y 360 px.
- Files: `src/app/features/catalogos/catalogos.routes.ts` (+ `.spec.ts`), `periodo-list/` (`periodo-list.{ts,html,scss}`, `periodo-params.ts`, con sus `.spec.ts`)
- **Resultado (2026-11-30):**
  - `periodo-params.ts` con las pruebas primero (fallaron sin la implementación): búsqueda y página, sin "Incluir inactivos".
  - `PeriodoList` en `/periodos` (`rolGuard('Administrador')`, "Periodos · Sistema de Matrícula"). "Nuevo" se lee con `router.currentNavigation()`, el signal que reemplaza a `getCurrentNavigation()` (obsoleto desde Angular 20.2) que nombraba el plan; `PeriodoListState` tipa el estado que enviará `V-24` en T10.
  - Las fechas: la raya queda con la primera ("09/11/2026 –") y la segunda va como texto, porque Angular quita los espacios que solo separan elementos y el rango se veía sin espacio (lo detectó la prueba).
  - Eliminar con la confirmación reforzada y `run`; con `409 RN-34` la ventana solo muestra el mensaje y "Cerrar". "Eliminar" de cada fila va en el tono de error, como `.wf-peligro`.
  - Pruebas: `periodo-params` (3), `PeriodoList` (12) y las rutas (`/periodos` con el administrador, y `/sin-permiso` con estudiante y profesor).
  - Build: la carga inicial sigue en 496,81 kB; `periodo-list` va en su propio chunk (7,43 kB).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (76 archivos, 822 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario, con la API, contra `admin/V-23-periodos.html`: "Vigente", las fechas, eliminar con `RN-34`, la búsqueda, `/sin-permiso` y 360 px. "Nuevo" se revisa en T10.

### T10. `V-24` formulario de periodo
- Acceptance:
  - Rutas `/periodos/nuevo` y `/periodos/:id/editar`, con `rolGuard('Administrador')`, `unsavedChangesGuard` y los títulos "Registrar periodo" y "Editar periodo".
  - `features/catalogos/periodo-form/periodo-dates.ts`: `periodoDates`, el validador del grupo con las cuatro condiciones de RN-16 (decisión 5 de la spec de la API). Marca el error en la fecha que falla (fin de matrícula, fin de clases, límite de retiro), con los mensajes del wireframe.
  - `PeriodoForm`: nombre (en mayúsculas, `LIMITS.periodo.nombre`) y las cinco fechas con `mat-datepicker`, agrupadas en Matrícula, Clases y Retiro, todas obligatorias. Edición: "Editar periodo 2026-III". Las fechas se envían como `'yyyy-MM-dd'` con los formateadores de `shared/formatting`. `400` por campo; `409 RN-13` arriba. Éxito: `/periodos` con "Periodo registrado" (y `state: { nuevo: id }`) o "Cambios guardados".
- Verify:
  - Pruebas primero de `periodoDates`: cada condición marca su fecha; los límites iguales donde la regla es `≤`; la matrícula tardía es válida; sin errores mientras falte una fecha.
  - Pruebas de `PeriodoForm`: registrar y editar con el cuerpo correcto (fechas sin `new Date('yyyy-MM-dd')`); los errores de RN-16 en su fecha; `400` y `409 RN-13`; el destino, el aviso y "Nuevo"; cambios sin guardar.
  - A mano, con la API, contra `admin/V-24-periodo-form.html`: registrar (aparece "Nuevo" en `V-23`), editar, nombre repetido, fechas incoherentes en el cliente, escribir y elegir fechas; escritorio y 360 px. **Punto de verificación:** el ciclo completo de un periodo.
- Files: `src/app/features/catalogos/catalogos.routes.ts` (+ `.spec.ts`), `periodo-form/periodo-dates.ts` (+ `.spec.ts`), `periodo-form/periodo-form.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-11-30):**
  - `periodoDates` con las pruebas primero (fallaron sin la implementación): las cuatro condiciones de `PeriodoRules` de la API, cada una revisada solo si tiene sus fechas, como su validador. Deja `{ periodoDates: { fecha: mensaje } }` en el grupo, y `periodoDatesMatcher` pone en error la fecha marcada. La condición 3 (la matrícula no termina después del fin de clases) marca el fin de clases, como su ayuda; si también falla la 2, se muestra la 2. El mensaje de la 2 ("Debe ser posterior al inicio de clases.") no está en el wireframe y sigue el de la 1.
  - `PeriodoForm` en `/periodos/nuevo` y `/periodos/:id/editar` (`rolGuard('Administrador')`, `unsavedChangesGuard`, "Registrar periodo" y "Editar periodo"), con el patrón de `V-21`. El título de la edición lleva el nombre guardado ("Editar periodo 2026-III"). Las fechas se leen con `parse` y se escriben con `format` de date-fns (`'yyyy-MM-dd'`), como `sign-up`, sin `new Date('yyyy-MM-dd')`. Con éxito vuelve a `/periodos`; al registrar, con `state: { nuevo: id }` (`PeriodoListState`).
  - Dos detalles propios del formulario. Con una fecha que no se pudo leer, `required` iba delante y decía "Indique…"; ahora se muestra "Escriba la fecha como dd/mm/aaaa.". Y `focusFirstError` no ve los errores del grupo (el campo no lleva `ng-invalid`), así que el formulario lleva el foco al primer campo con error contando las fechas de RN-16.
  - Sin el resumen "Las fechas del periodo no son coherentes." del wireframe: los errores del cliente van en cada campo, como en los demás formularios (RUI-06).
  - Pruebas: `periodoDates` (14), `PeriodoForm` (14) y las rutas, ahora comunes a los seis formularios.
  - Build: la carga inicial sigue en 496,81 kB; `periodo-form` va en su propio chunk (15,08 kB).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (78 archivos, 854 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario, con la API, contra `admin/V-24-periodo-form.html`: el ciclo completo de un periodo (registrar con "Nuevo" en `V-23`, editar y eliminar), `RN-13`, las fechas incoherentes y la mal escrita, escribir y elegir fechas, salir con cambios, `/sin-permiso` y 360 px. Queda cumplido el punto de verificación.

### T11. Cierre
- Acceptance:
  - Versión `0.6.0` en `package.json` (§11.3).
  - `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`, con la carga inicial anotada y revisado con `--stats-json` que `features/catalogos` no entra en ella.
  - Revisión final de las ocho vistas contra sus wireframes, con sus roles, en escritorio y a 360 px, y con el teclado.
  - Los 11 criterios de éxito de la spec, con su resultado.
  - Documentos: en el mapa, quitar la verificación heredada de `nucleo` (cumplida en T3), actualizar la de la carga inicial y el avance; spec, plan y tareas al día.
- Verify: el comando de cierre en verde y la revisión manual.
- **Resultado (2026-12-01):**
  - Versión `0.6.0`.
  - Antes del cierre, el usuario pidió ajustes de diseño al revisar el módulo, en un commit aparte (decisión 3 de la spec): la grilla de los formularios, el menú de acciones de los listados, la card de filtros y tabla, el margen de las vistas, la densidad -1, `ClearButton`, la lupa de `FilterBar`, los íconos del menú lateral y las migas de pan en 16 px. Varios alcanzan a `acceso`, `cuenta` y `oferta`.
  - Revisión final del usuario, con la API: las ocho vistas con sus roles, en escritorio y a 360 px, y con el teclado, junto con los ajustes.
  - `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` en verde: 79 archivos, 873 pruebas. La carga inicial queda en 499,80 kB (126,72 kB comprimida), a 0,2 kB de la meta: subió 3 kB con los ajustes (densidad -1, menús y los íconos del menú lateral). Ningún archivo de `features/` entra en ella: `main` y los 5 chunks que precarga `index.html` (revisado con `--stats-json`); cada vista de `catalogos` va en su chunk diferido.
  - `pnpm audit`: 3 hallazgos, todos solo de desarrollo (llegan por ESLint y typescript-eslint; ninguno entra en la aplicación). El crítico es nuevo: `cross-spawn` 7.0.6, por `eslint` (GHSA-c859-jr93-m5j4, ejecución de comandos en Windows al lanzar archivos `.bat`). El usuario decidió actualizar el lockfile, porque la versión corregida (7.1.2) está dentro del rango que pide ESLint (`^7.0.6`). `pnpm update cross-spawn` no la instala: las tres versiones corregidas salieron entre el 2026-11-28 y el 2026-11-29, y `minimumReleaseAge` (una semana, §10.4) las bloquea hasta el 2026-12-06. Queda anotado, sin cambiar esa regla, como verificación heredada para `personas`. Los dos moderados son de `minimatch` por typescript-eslint: el que aceptaron los módulos anteriores y uno nuevo del mismo paquete (`minimatch.escape()`).
  - Documentos: en el mapa, se quita la verificación heredada de `nucleo` (cumplida en T3), se actualiza la de la carga inicial (el próximo módulo casi seguro pasa la meta) y se agrega la de `cross-spawn`.
  - **Criterios de éxito de la spec:**
    1. ✅ Las ocho vistas en sus rutas del área diferida `catalogos`, con sus guardas; el estudiante en `/periodos` o `/aulas` ve `V-09` (pruebas de las rutas; a mano en T2 a T10).
    2. ✅ El comando de cierre en verde; la carga inicial en 499,80 kB, sin el área `catalogos`.
    3. ✅ Las pruebas de la estrategia: clientes (T1), validadores (`periodoDates`, `integer`, `decimalDigits`), vistas, formularios, rutas y los servicios de acciones.
    4. ✅ Con la API, el ciclo completo de un curso, un aula y un periodo, con los avisos y los destinos (T3, T5, T7, T8, T9 y T10).
    5. ✅ Los rechazos junto a la acción con su alternativa: `409 RN-13`, `RN-39`, `RN-09`, `RN-34`, `RN-37` y RN-16 en su fecha.
    6. ✅ Estudiante y profesor sin acciones ni Estado, con solo los grupos abiertos; el profesor ve las aulas activas (T2, T4 y T6).
    7. ✅ Búsqueda, filtros y página en la URL, también en la sección "Grupos" (T2, T4, T6 y T9).
    8. ✅ Un id inexistente muestra "no existe" con el enlace al listado (T3 y T7); la verificación heredada de `nucleo` se quita del mapa.
    9. ✅ Escritorio, 360 px y teclado (revisión final).
    10. ✅ `pnpm audit`: el crítico de `cross-spawn` y los moderados de `minimatch`, anotados con su justificación (solo de desarrollo; la corrección, bloqueada por `minimumReleaseAge` hasta el 2026-12-06).
    11. ✅ Versión `0.6.0`.
- Files: `package.json`, `specs/SPEC-11-catalogos.md`, `specs/mapa-modulos.md`, `tasks/11-catalogos/*`

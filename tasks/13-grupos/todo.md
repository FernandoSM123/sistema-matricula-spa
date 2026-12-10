# Tareas: grupos

Módulo `grupos` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-13-grupos.md`](../../specs/SPEC-13-grupos.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-12-04)

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la verificación indicada;
- un solo commit en la rama `grupos`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas unitarias | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Clientes de la API | Completada | ✅ | ✅ | ✅ | ✅ |
| T2. Piezas compartidas | Completada | ✅ | ✅ | ✅ | ✅ |
| T3. `WeeklySchedule` | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. Área y `V-28` Grupos | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. `V-30` datos del grupo | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. `V-29` registrar grupo | Completada | ✅ | ✅ | ✅ | ✅ |
| T7. `V-29` editar grupo | Completada | ✅ | ✅ | ✅ | ✅ |
| T8. Cambios de estado, cancelar y eliminar | Completada | ✅ | ✅ | ✅ | ✅ |
| T9. Horarios del grupo | Completada | ✅ | ✅ | ✅ | ✅ |
| T10. `V-27` Ocupación | Completada | ✅ | ✅ | ✅ | ✅ |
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
| `componentes` | La carga inicial quedó en 500,48 kB al cerrar `personas`, con la meta de 550 kB (§8.3). Cada módulo mide el build al cerrar y, si pasa de 550 kB, se decide antes de seguir | Cada tarea; T11 |
| `arquitectura` §1 | La grilla de `WeeklySchedule` (FullCalendar con `temporal-polyfill`) funciona en Chrome, Edge y Brave. Firefox y Safari, con `sistema` | T3 (en `/componentes`) y T10 (con datos reales) |
| `catalogos` | Los enlaces que `catalogos` dejó hacia `grupos`: "Ver grupos" de `V-23` abre `V-28` filtrado por el periodo, y cada grupo de la sección "Grupos" de `V-22` abre su `V-30` | T5 |
| `catalogos` | `pnpm audit` tiene un crítico solo de desarrollo: `cross-spawn` 7.0.6 por ESLint (GHSA-ghv9-86vm-4v8m). Desde el 2026-12-06 (`minimumReleaseAge`), `pnpm update cross-spawn`, los comandos de cierre y `pnpm audit` sin críticos | T11: el cierre es el 2026-12-04, así que pasa a `matricula` |

## Detalle

### T1. Clientes de la API
- Acceptance:
  - `api/models.ts`: alias de `GrupoDetailResponse`, `CreateGrupoRequest`, `UpdateGrupoRequest`, `ChangeEstadoRequest`, `AddHorarioRequest`, `HorarioResponse`, `BloqueHorarioResponse`, `Modalidad` y `DiaSemana`.
  - `api/grupos-api.ts`: `GruposFilters` (`page`, `pageSize`, `search`, `periodoId`, `cursoId`, `profesorId`, `estado`, `modalidad`) y `GruposApi` con `listResource(filters)`, `getResource(id)`, `create`, `update`, `delete`, `changeEstado(id, estado)`, `addHorario(id, body)` y `removeHorario(id, horarioId)`.
  - `api/aulas-api.ts`: `ocupacionResource(id, periodoId)`; con un id `null` no pide nada, y sin `periodoId` no envía el parámetro (el vigente).
  - `src/testing/grupos.ts`: un `GrupoDetailResponse` en cada estado (Planificado sin horarios, Planificado con horarios, Abierto con matrículas, Cerrado, En curso, Finalizado, Cancelado; uno virtual, sin aula), su `GrupoResponse` y su página, y `BloqueHorarioResponse` de ejemplo (con un domingo).
- Verify:
  - Pruebas con `HttpTestingController`: cada método con su verbo, URL, cuerpo y parámetros (sin los vacíos); los recursos con id `null` no piden nada.
  - Con la API en marcha:
    - Los seis filtros de `GET /grupos` en minúscula filtran igual que con mayúscula inicial.
    - Los `code` de los rechazos: abrir sin horarios (`409 RF-47`), una transición no permitida (`RF-47`), quitar un bloque fuera de Planificado (`RF-48`), un bloque que choca (`RN-14`, `RN-07`, `RN-08`), eliminar con matrículas (`RN-34`) y un `404` de un curso en `POST /grupos`.
    - Si algo difiere, se detiene y se pregunta.
  - Anotar lo que tiene `datos-prueba` para la revisión manual: grupos en cada estado, uno con matrículas activas, un aula con ocupación en el periodo vigente, si hay periodo vigente, y un profesor y un estudiante con grupos para probar `403 RN-18`.
- Files: `src/app/api/models.ts`, `grupos-api.ts` (+ `.spec.ts`), `aulas-api.ts` (+ `.spec.ts`), `src/testing/grupos.ts`
- **Resultado (2026-12-04):**
  - Los alias, `GruposApi` y `AulasApi.ocupacionResource`, como en la lista. `listResource` de `GruposApi` no pide nada con filtros `undefined` (mientras la vista sabe si hay vigente, como `gruposResource` de `CursosApi`). `ocupacionResource` no pide nada con el periodo `undefined` y, con `null`, pide el vigente (sin `periodoId`). Los tipos generados ya coincidían con el OpenAPI en marcha: no hizo falta `pnpm api:types`.
  - Datos de prueba en `src/testing/grupos.ts`: un `GrupoDetailResponse` en cada estado (y uno virtual), `toGrupoResponse`, una página y la ocupación de un aula con un bloque el domingo.
  - **Con la API en marcha** (un script que el usuario ejecutó con la contraseña de las cuentas de prueba; el SPA no lee los user-secrets de la API):
    - Los seis filtros de `GET /grupos` en minúscula dan lo mismo que con mayúscula inicial.
    - Los rechazos traen el `code` previsto: abrir sin horarios y Planificado → Finalizado, `409 RF-47`; un bloque que choca, `RN-14` (mismo grupo), `RN-07` (profesor) y `RN-08` (aula), con el NRC en el mensaje; quitar un bloque de un grupo Abierto, `RF-48`; un cupo mayor que la capacidad, `RN-09`; un NRC repetido, `RN-13`; eliminar un grupo con matrículas, `RN-34` ("Cancélelo en su lugar"). Un curso inexistente en `POST /grupos` da `404` sin `code`, con "No existe el curso 999999." (decisión 2). Un bloque con fin igual al inicio da `400` con el error por campo. Un grupo sin matrículas, aunque esté Abierto, se elimina (`204`).
    - RN-18: `estudiante1` ve solo los 2 grupos `Abierto`, y un grupo Planificado le da `403 RN-18` ("No tiene acceso a este grupo.").
    - Los mensajes de la API escriben los días sin tilde ("el Sabado de 14:00 a 16:00", "el Lunes de 08:00 a 10:00"). Se muestran como llegan (RUI-01).
  - **Para la revisión manual:**
    - `datos-prueba`: 15 grupos (5 en el periodo vigente, `2026-T4`, id 2): 6 Planificado, 2 Abierto, 1 Cerrado, 0 En curso (se llega cerrando e iniciando un grupo), 4 Finalizado y 2 Cancelado; 5 presenciales, 5 virtuales y 5 híbridos. El periodo futuro es `2027-T2`.
    - Con matrículas activas y cancelable: NRC `76650` (id 10, Cerrado, 5 de 30).
    - Aulas con ocupación en el vigente: A-101 (2 bloques), A-104 (3) y A-105 (2); A-102 y A-103, sin bloques (para el vacío).
    - `profesor1@prueba.test` no inició sesión (`401`): su contraseña ya no es la de `datos-prueba`. RN-18 con un profesor se prueba a mano en T5, con esa cuenta o con otro profesor.
  - Build: la carga inicial sigue en 500,48 kB (los clientes todavía no los usa ninguna vista).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (99 archivos, 1120 pruebas) y `pnpm build` en verde.

### T2. Piezas compartidas
- Acceptance:
  - `shared/ui/periodo-select/`: `PeriodoSelect` (`mat-select` con la etiqueta "Periodo"), con `periodos`, `vigenteId`, `value` y `allowAll`, y la salida `valueChange`. El vigente lleva "(vigente)"; con `allowAll`, "Todos los periodos" al principio; sin valor, "Elija un periodo".
  - `CursoGrupos` (`V-22`) usa `PeriodoSelect` en lugar de su `mat-select`, sin cambiar su comportamiento.
  - `SearchSelect` (decisión 3): la entrada `searchOn` (`'typing'` por defecto, o `'enter'`). Con `'enter'`, escribir no busca; Enter busca y abre el panel con las coincidencias. La "x" (`ClearButton`) borra el texto y la elección con los dos modos.
  - Los íconos de la decisión 1, de Material Symbols, en `public/icons/` y en `provideIcons()`: `lock-open`, `lock`, `play`, `flag` y `cancel`.
  - Catálogo de componentes (decisión 7 del mapa): `PeriodoSelect` (con y sin "Todos", sin vigente) y un `SearchSelect` con `searchOn: 'enter'` fuera de un formulario, como filtro.
  - `docs/arquitectura.md`: §6.2 (fila 5, `searchOn`; fila 10, `PeriodoSelect`) y §6.6 (los cinco íconos). `docs/requerimientos.md`: RUI-11 (los filtros de curso y profesor de `V-28` son selectores con búsqueda que buscan con Enter).
- Verify:
  - Pruebas primero de `PeriodoSelect` ("(vigente)", "Todos los periodos" solo con `allowAll`, "Elija un periodo", `valueChange`) y de `SearchSelect` con `'enter'` (no busca al escribir, busca con Enter, elegir guarda el id, la "x" limpia). Las pruebas actuales de `SearchSelect` y de `CursoGrupos` siguen en verde sin cambios.
  - A mano, en `/componentes` y en `V-22`: los dos selectores, también con el teclado.
- Files: `src/app/shared/ui/periodo-select/*` (nuevo), `src/app/shared/ui/search-select/search-select.{ts,html}` (+ `.spec.ts`), `src/app/features/catalogos/curso-detail/curso-grupos/curso-grupos.{ts,html}`, `public/icons/*.svg`, `src/app/core/config/icons.ts`, `src/app/core/pages/component-catalog/examples/*`, `docs/arquitectura.md`, `docs/requerimientos.md`
- **Resultado (2026-12-04):**
  - `PeriodoSelect` en `shared/ui/periodo-select/`, con `TODOS_PERIODOS` (`'todos'`, el valor de la URL) y `PeriodoValue`. `allowAll` es un atributo booleano (`<sm-periodo-select allowAll>`).
  - `CursoGrupos` (`V-22`) usa `PeriodoSelect`; su `TODOS` pasa a ser `TODOS_PERIODOS`. Sus pruebas siguen en verde sin cambios.
  - `SearchSelect`: la entrada `searchOn` (`'typing'` por defecto, o `'enter'`). Con `'enter'`, Enter busca lo escrito sin retardo y abre el panel; si hay una opción activa en el panel, Enter la elige y no busca; escribir otra vez quita las coincidencias anteriores. La "x" aparece con texto escrito o con una opción elegida, en los dos modos (antes, solo con una opción elegida), y borra los dos.
  - Los cinco íconos de la decisión 1, de Material Symbols (Outlined, 24 px), descargados del repositorio `google/material-design-icons` y revisados (solo `<svg>` y `<path>`): `lock-open`, `lock`, `play`, `flag` y `cancel`, en `public/icons/` y en `ICONS`.
  - Catálogo de componentes, sección 2 (filtros): el periodo con "Todos los periodos" y el profesor con `searchOn: 'enter'` en un `FormControl` suelto, como en `V-28`. `PeriodoSelect` sin "Todos" y sin vigente va con la grilla, en la sección 10 (T3).
  - `docs/arquitectura.md`: §6.2 (fila 5, `searchOn` y la "x"; fila 10, `PeriodoSelect`) y §6.6 (los cinco íconos). `docs/requerimientos.md`: RUI-11.
  - Pruebas: `SearchSelect` (6 nuevas: la "x" al escribir y 5 del modo `'enter'`) y `PeriodoSelect` (4).
  - Build: la carga inicial pasa de 500,48 kB a 500,63 kB (+0,15 kB: los nombres de los íconos en `icons.ts`, que está en la carga inicial).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (100 archivos, 1130 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario: en `/componentes`, el periodo y el profesor de la sección 2 (también con el teclado) y la "x" de la sección 5; en `V-22`, el filtro de periodo como antes.

### T3. `WeeklySchedule`
- Acceptance:
  - Dependencias (alcance 1 de la spec): antes, `pnpm view` de los tres paquetes (`peerDependencies` con Angular 22.2, scripts de instalación). Después, `pnpm add fullcalendar@7.1.5 @fullcalendar/angular@7.1.5 temporal-polyfill@1.0.8`. Si algo falla o `pnpm audit` encuentra un alto o un crítico nuevo, se detiene y se pregunta.
  - `shared/ui/weekly-schedule/weekly-schedule-config.ts`: `ScheduleBlock`, `toCalendarOptions(blocks)` y `toDayList(blocks)` (plan, "WeeklySchedule en tres piezas").
  - `weekly-schedule-calendar.ts`: FullCalendar con la configuración de §6.3, los rótulos de las horas y el contenido de los bloques con los formateadores de §7, y el estilo con `eventClass`, `dayHeaderClass` y `slotHeaderClass`. Al elegir un bloque, avisa su `grupoId`.
  - `weekly-schedule.ts`: entradas `blocks` y `emptyMessage` (texto y detalle), salida `grupoSelect`.
    - Desde 600 px: el calendario con `@defer`.
    - Por debajo: la lista por día ("Lunes" y, debajo, "5:30 p. m. – 8:30 p. m. · 1005 Programación en Python · Carlos Vargas"), con cada bloque como botón.
    - Con el calendario, la lista oculta a la vista.
    - Sin bloques, el vacío.
  - `src/styles/`: las variables `--fc-classic-*` mapeadas a la paleta (§6.6), sin selectores de clases internas.
  - Catálogo de componentes, sección 10 (deja de estar pendiente): el horario con bloques (con un sábado y un domingo) y el vacío.
  - `docs/arquitectura.md` §6.3: las tres piezas y el nombre de los archivos.
- Verify:
  - Pruebas primero de `toCalendarOptions` (domingo oculto o visible; `slotMinTime` y `slotMaxTime` redondeados; `Lunes`…`Domingo` a 1…0; sin bloques) y de `toDayList` (agrupada y ordenada por día y hora).
  - Prueba de `WeeklySchedule` en pantalla angosta: dibuja la lista sin cargar el calendario, el vacío y `grupoSelect` desde la lista.
  - `pnpm build` con `--stats-json`: FullCalendar y `temporal-polyfill` solo en el chunk del bloque `@defer`; la carga inicial anotada.
  - A mano, en `/componentes`: la grilla en Chrome, Edge y Brave (verificación heredada de §1); la lista a 360 px, sin descargar FullCalendar (pestaña Red); con el teclado y con un lector de pantalla, la lista oculta.
- Files: `package.json`, `pnpm-lock.yaml`, `src/app/shared/ui/weekly-schedule/*` (nuevo), `src/styles/*`, `src/app/core/pages/component-catalog/{catalog-sections.ts,examples/*}`, `docs/arquitectura.md`
- **Resultado (2026-12-04):**
  - Dependencias: `pnpm view` de los tres paquetes (MIT, sin scripts de instalación; `@fullcalendar/angular` pide `@angular/core 16 - 22`), y `pnpm add`. `pnpm audit` no tiene hallazgos nuevos: siguen los de `cross-spawn` y `minimatch` por ESLint (la verificación heredada de `catalogos`). `pnpm peers check` muestra los mismos avisos que antes (`@emnapi`, `openapi-typescript`), ninguno de FullCalendar.
  - `weekly-schedule-config.ts`: `toCalendarOptions`, `toDayList` (con `hours` y `text` ya armados) y `slotLabel`. Un día desconocido no se dibuja en la grilla y va al final de la lista. Sin bloques, de 8:00 a 18:00.
  - `WeeklyScheduleCalendar`: FullCalendar con `FullCalendarModule` (su componente no es standalone), los rótulos de las horas con `slotLabel` y los bloques con una plantilla `#eventContent` (horas, NRC y curso, y el detalle).
  - `WeeklySchedule`: el calendario dentro de `@if` (pantalla ancha) y `@defer`, con una barra de progreso mientras carga; la lista por día con botones en pantalla angosta y, con el calendario, como texto oculto (`cdk-visually-hidden`, con sus reglas en el `scss` del componente, porque la clase del CDK no se carga sola).
  - **Cambio respecto del plan (decisión del usuario):** los estilos de FullCalendar (16 kB) no cabían en el presupuesto `anyComponentStyle` (falla en 8 kB). Van en `src/styles/fullcalendar.scss`, una hoja aparte de `angular.json` (`bundleName: 'fullcalendar'`, `inject: false`), que el calendario agrega la primera vez y espera antes de dibujarse.
  - Las variables `--fc-classic-*` mapeadas en `_palette.scss`; no se carga su `palette.css`.
  - Catálogo, sección 10: el horario de lunes a domingo, con `PeriodoSelect` sin "Todos", y las casillas "Sin periodo vigente" ("Elija un periodo") y "Sin bloques" (el vacío). Muestra el grupo elegido.
  - `docs/arquitectura.md`: §2.5 (el tamaño), §6.3 (las tres piezas, la hoja aparte y la lista oculta), §6.6 (las variables) y §8.3 (el presupuesto).
  - Pruebas: `weekly-schedule-config` (12) y `WeeklySchedule` (4: la lista sin calendario, `grupoSelect`, el vacío y el bloque diferido en pantalla ancha).
  - Build: `weekly-schedule-calendar` es un chunk diferido de 290,78 kB (73 kB comprimido), con FullCalendar y `temporal-polyfill`; `fullcalendar.css`, 15,75 kB (3 kB). La carga inicial pasa de 500,63 kB a 507,24 kB: +1,2 kB del mapeo de las variables y unos +5,4 kB de código de Angular (núcleo y `CommonModule`) que usa el envoltorio `@fullcalendar/angular`, y que el build pone en los módulos de Angular que la carga inicial ya tiene. Queda bajo la meta de 550 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (102 archivos, 1146 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario en `/componentes`, sección 10: la grilla en Chrome, Edge y Brave (se cumple la verificación heredada de §1 de la arquitectura), el clic y el teclado en los bloques, el vacío y "Elija un periodo", y la lista a 360 px sin descargar FullCalendar.

### T4. Área y `V-28` Grupos
- Acceptance:
  - `app.routes.ts`: el área `grupos` (`path: 'grupos'`, `loadChildren`), antes de `**`.
  - `features/grupos/grupos.routes.ts`: la ruta raíz con `provideMaterialDefaults()` y `/grupos` con `rolGuard('Administrador')` y el título "Grupos · Sistema de Matrícula".
  - `grupo-params.ts`: `toGrupoSelection`, `toGruposApiFilters` y `toGrupoQueryParams` (plan, "Los parámetros de V-28"), con `ESTADOS_GRUPO` y `MODALIDADES`.
  - `GrupoList` (`V-28`):
    - Encabezado "Grupos" con la miga "Académico" y "Registrar grupo" (`/grupos/nuevo`).
    - Filtros y tabla en una card. Filtros: NRC (búsqueda); `PeriodoSelect` con "Todos"; curso y profesor con `SearchSelect` (`searchOn: 'enter'`, incluidos los inactivos, con el nombre pedido por id al recargar; un id inexistente se quita); estado; modalidad.
    - El periodo vigente por defecto; sin vigente, todos los periodos con el aviso del wireframe.
    - Columnas: NRC, Curso, Profesor, Periodo, Modalidad, Aula (o "—"), Cupos ("18 de 25"), Estado y Acciones.
    - El menú con "Ver detalle" y, según el estado, Editar; las acciones de estado, "Cancelar grupo" y Eliminar llegan en T8.
    - Estados de RUI-13, con los vacíos del wireframe (el periodo no cuenta como filtro).
    - Los filtros y la página en la URL.
- Verify:
  - Pruebas primero de `grupo-params.ts`.
  - Pruebas de `GrupoList`: una fila completa y una virtual; el vigente por defecto y el aviso sin vigente; cada filtro navega con su `queryParams` y vuelve a la página 1; curso y profesor desde la URL muestran su nombre, y un `404` quita el filtro; los vacíos; "Limpiar filtros".
  - Prueba de las rutas: `/grupos` con el administrador y `/sin-permiso` con estudiante y profesor.
  - `pnpm build`: el área en su propio chunk; la carga inicial anotada.
  - A mano, con la API: contra `admin/V-28-grupos.html` en escritorio y a 360 px, con el teclado; el administrador entra a `/` y llega a `V-28`.
- Files: `src/app/app.routes.ts`, `src/app/features/grupos/grupos.routes.ts` (+ `.spec.ts`), `grupo-params.ts` (+ `.spec.ts`), `grupo-list/*` (nuevo)
- **Resultado (2026-12-04):**
  - El área `grupos` en `app.routes.ts` (`path: 'grupos'`) y `grupos.routes.ts` con `/grupos` (`rolGuard('Administrador')`). Las pruebas de la ruta van en `app.routes.spec.ts`, como las de las demás áreas: `V-28` con el administrador, `/sin-permiso` con estudiante y profesor, y el inicio de sesión sin sesión.
  - `grupo-list/grupo-params.ts`: `ESTADOS_GRUPO`, `MODALIDADES`, `toGrupoSelection`, `toGruposApiFilters` y `toGrupoQueryParams`. `ESTADOS_GRUPO` repite la lista de `curso-grupos-params.ts`, porque las áreas no se importan entre sí.
  - **Agregado a `api/`:** `CursosApi.list()` y `ProfesoresApi.list()`, `GET` como `Observable` para las búsquedas de `SearchSelect` (los filtros de `V-28` y, en T6, los selectores de `V-29`), con su prueba. `HttpClient` sigue solo en `api/`.
  - `GrupoList`: el curso y el profesor con un `FormControl` suelto que sigue a la URL; elegir una coincidencia (hasta 10, con los inactivos marcados "Inactivo") navega con el filtro, y la "x" o escribir otra vez lo quita. Con su id en la URL, pide `GET /cursos/{id}` o `GET /profesores/{id}` para el texto (`initialText`); con `404`, navega sin ese filtro con `replaceUrl`. "Limpiar filtros" conserva el periodo, que no cuenta como filtro. El menú lleva "Ver detalle" y Editar (salvo Finalizado y Cancelado); el resto, en T8.
  - Las pruebas importan los datos de `catalogos` y `personas` desde `src/testing/grupos.ts`, que los vuelve a exportar: la regla de ESLint entre áreas no deja importar `testing/catalogos` desde `features/grupos`.
  - Pruebas: `grupo-params` (11), `GrupoList` (17), las rutas (4) y los clientes (2).
  - Build: `V-28` en su chunk diferido (14,9 kB) y las rutas del área en otro (0,7 kB). La carga inicial pasa de 507,24 kB a 507,43 kB (la ruta del área en `app.routes.ts`).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (104 archivos, 1180 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario con la API: el administrador llega a `V-28` desde `/`, los filtros (también curso y profesor con Enter, la "x", el nombre al recargar y el id inexistente), "Ver grupos" de `V-23`, el teclado y la vista contra el wireframe en escritorio y a 360 px.

### T5. `V-30` datos del grupo
- Acceptance:
  - Ruta `/grupos/:id` con `authGuard` y el título "Grupo · Sistema de Matrícula"; `toId` para el `:id`.
  - `GrupoDetail` (`V-30`):
    - `DetailHeader` con "Grupo 1001 · Inglés conversacional I", la etiqueta de estado y la miga según el rol: "Grupos" (`/grupos`), "Mis grupos" (`/mis-grupos`) o el nombre del curso (`/cursos/<cursoId>`).
    - "Datos del grupo" (NRC, curso, profesor, periodo, modalidad, aula o "—") y "Cupos" (total, ocupados, disponibles).
    - "Horarios": la tabla de solo lectura (Día, Inicio, Fin) y su vacío. "Agregar horario" y "Quitar" llegan en T9.
    - Los avisos fijos: Planificado sin horarios (sin el botón, que llega en T9) y Cancelado.
    - `ContentState`: `404` ("El grupo que busca no existe.", con el enlace a la página de inicio del rol), `403 RN-18` (el aviso de `V-09`) y `:id` inválido.
    - El menú de `V-28` lleva a esta vista con "Ver detalle".
- Verify:
  - Pruebas de `GrupoDetail`: los datos de un grupo presencial y uno virtual; la miga con cada rol; los avisos fijos según el estado; `404`, `403` e id inválido; ninguna acción para profesor y estudiante.
  - Prueba de la ruta: `authGuard`, el título y `/grupos/abc` sin petición.
  - A mano, con la API: contra `compartidas/V-30-grupo.html` con los tres roles (el profesor en un grupo ajeno y el estudiante en uno no abierto ven el aviso de `V-09`).
  - Verificación heredada de `catalogos`: "Ver grupos" de `V-23` abre `V-28` filtrado por su periodo, y un grupo de la sección "Grupos" de `V-22` abre su `V-30`. Se quita del mapa.
- Files: `src/app/features/grupos/grupos.routes.ts` (+ `.spec.ts`), `grupo-detail/*` (nuevo), `grupo-list/grupo-list.{ts,html}`, `specs/mapa-modulos.md`
- **Resultado (2026-12-04):**
  - La ruta `/grupos/:id` con `authGuard` y el título "Grupo · Sistema de Matrícula". Sus pruebas van en `app.routes.spec.ts`, con las del área: los tres roles llegan a `V-30`, `/grupos/abc` no pide nada, y sin sesión lleva al inicio de sesión.
  - `GrupoDetail` (`V-30`), de solo lectura: el encabezado con la miga según el rol, "Datos del grupo" y "Cupos" lado a lado (uno debajo del otro por debajo de 960 px), "Horarios" como una tabla simple (Día, Inicio, Fin) con su vacío, y los avisos fijos de Planificado sin horarios (sin el botón, T9) y de Cancelado. El `404` y el id inválido muestran "El grupo que busca no existe." con el enlace de `homeLink` ("Ir a Grupos", "Ir a Mis grupos" o "Ir a Mis matrículas"); el `403 RN-18` lo resuelve `ContentState` (el aviso de `V-09`).
  - `grupo-list` no cambia: su menú ya enlazaba a `/grupos/:id` desde T4.
  - Las explicaciones de la sección "Horarios" ("Los horarios solo se pueden quitar…" y "Un grupo Finalizado o Cancelado…") llegan en T9, con "Agregar horario" y "Quitar", que son lo que explican.
  - Pruebas: `GrupoDetail` (15) y las rutas (4).
  - Build: la carga inicial sigue en 507,43 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (105 archivos, 1199 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario con la API y los tres roles (el profesor en un grupo ajeno y el estudiante en uno no abierto ven el aviso de `V-09`). Se cumple la verificación heredada de `catalogos`: "Ver grupos" de `V-23` abre `V-28` filtrado y cada grupo de `V-22` abre su `V-30`; se quita del mapa.

### T6. `V-29` registrar grupo
- Acceptance:
  - Ruta `/grupos/nuevo` con `rolGuard('Administrador')`, el título "Registrar grupo · Sistema de Matrícula" y `canDeactivate: [unsavedChangesGuard]`.
  - `grupo-aula.ts`: el validador `grupoAula` (aula obligatoria en presencial e híbrida).
  - `GrupoForm` (`V-29`) en modo registro:
    - Los grupos "Grupo" y "Modalidad y cupo" en la grilla de §5.1, con los textos de ayuda del wireframe.
    - NRC en mayúsculas al escribir (supuesto 2), con `ClearButton`. `uppercase` pasa de `features/catalogos/` a `features/uppercase.ts` con su prueba, como `toId` en `personas`, porque las áreas no se importan entre sí; `catalogos` lo importa de ahí.
    - Los cuatro `SearchSelect` (`searchOn: 'typing'`): periodo (empieza en el vigente), curso, profesor y aula, solo activos (supuesto 9).
    - El aula desaparece en virtual y se envía `null`.
    - La capacidad del aula junto al cupo, con los tres textos del wireframe.
    - El aviso "El grupo se crea en estado Planificado…".
    - `400` por campo; `409` y `404` arriba (decisión 2), sin perder lo escrito.
    - Con `201`, abre `V-30` con "Grupo registrado". Cancelar vuelve a `V-28`, con la confirmación de cambios sin guardar.
  - `docs/requerimientos.md`, RFF-24: el `404` de un dato referenciado se muestra arriba del formulario (decisión 2).
  - En `V-28`, "Registrar grupo" y el vacío llevan a esta vista.
- Verify:
  - Pruebas primero de `grupoAula` y del cuerpo de la petición (NRC en mayúsculas, `aulaId: null` en virtual).
  - Pruebas de `GrupoForm`: el vigente por defecto; el aula según la modalidad; la capacidad; la validación en el cliente; `400`, `409 RN-13` y `404` arriba; el destino y el aviso del éxito; cambios sin guardar.
  - A mano, con la API: contra `admin/V-29-grupo-form.html` (registro presencial y virtual, errores, NRC repetido) en escritorio y a 360 px; provocar el error de un campo y comprobar que los demás de su fila no cambian de alto.
- Files: `src/app/features/grupos/grupos.routes.ts` (+ `.spec.ts`), `grupo-form/*` (nuevo, con `grupo-aula.ts` y su prueba), `grupo-list/grupo-list.html`, `src/app/features/uppercase.ts` (+ `.spec.ts`, movidos) y los imports de `catalogos`, `docs/requerimientos.md`
- **Resultado (2026-12-04):**
  - La ruta `/grupos/nuevo` con `rolGuard('Administrador')`, `unsavedChangesGuard` y el título "Registrar grupo · Sistema de Matrícula", antes de `:id`.
  - `grupo-aula.ts`: en lugar de un validador cruzado, `syncAula` deshabilita y vacía el aula en virtual (queda fuera de la validación) y la habilita en presencial e híbrida, donde `Validators.required` da el asterisco y "Indique el aula.". `grupo-request.ts`: `toGrupoRequest` (NRC recortado y en mayúsculas, `aulaId: null` en virtual).
  - `GrupoForm` en modo registro: el aviso de Planificado, los grupos "Grupo" y "Modalidad y cupo" en la grilla de §5.1, los cuatro `SearchSelect` (hasta 10 opciones; el periodo empieza en el vigente sin contar como cambio), la capacidad del aula elegida junto al cupo con los tres textos del wireframe, el `400` por campo y el `409` y el `404` arriba con `ActionError`, sin perder lo escrito.
  - `AulasApi.list()` y `PeriodosApi.list()` para las búsquedas, con su prueba.
  - `uppercase` pasó a `features/uppercase.ts`; `catalogos` lo importa de ahí.
  - `grupo-list` no cambia: "Registrar grupo" y el vacío ya enlazaban a `/grupos/nuevo` desde T4.
  - `docs/requerimientos.md`, RFF-24: el `404` de un dato referenciado va arriba del formulario.
  - Pruebas: `grupo-aula` (5), `toGrupoRequest` (3), `GrupoForm` (15), las rutas (3) y los clientes (2).
  - Build: la carga inicial queda en 507,31 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (108 archivos, 1227 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario con la API: registro presencial y virtual, errores, NRC repetido y cambios sin guardar.

### T7. `V-29` editar grupo
- Acceptance:
  - Ruta `/grupos/:id/editar` con `rolGuard('Administrador')`, el título "Editar grupo · Sistema de Matrícula" y `canDeactivate`.
  - `GrupoForm` en modo edición: carga el grupo (`ContentState`, con su `404`), rellena el formulario con `initialText` en los selectores, pide el aula para su capacidad y lo marca como limpio.
  - `editableFields(estado)`: en Abierto, Cerrado y En curso, NRC, periodo y curso deshabilitados, con el aviso del wireframe y "No puede ser menor que los N cupos ocupados." junto al cupo. El cuerpo con `getRawValue()`.
  - Finalizado o Cancelado: sin formulario, con el texto del supuesto 3 y el enlace a su detalle.
  - `409` (`RN-07`, `RN-08`, `RN-09`, `RN-17`, `RF-45`) arriba. Con éxito, vuelve a `V-30` con "Cambios guardados". Cancelar vuelve al detalle.
  - "Editar" en `V-30` (salvo Finalizado y Cancelado) y en el menú de `V-28`.
- Verify:
  - Pruebas primero de `editableFields`.
  - Pruebas de `GrupoForm` en edición: el formulario relleno y limpio; los campos deshabilitados según el estado; el cuerpo con los valores sin cambio; sin formulario en Finalizado y Cancelado; `409 RN-08` arriba; el destino y el aviso.
  - A mano, con la API: editar un grupo Planificado y uno Abierto; cambiar el aula a una ocupada (`409 RN-08`). **Punto de verificación:** registrar, ver y editar.
- Files: `src/app/features/grupos/grupos.routes.ts` (+ `.spec.ts`), `grupo-form/*`, `grupo-detail/grupo-detail.{ts,html}`, `grupo-list/grupo-list.html`
- **Resultado (2026-12-04):**
  - La ruta `/grupos/:id/editar` con `rolGuard('Administrador')`, `unsavedChangesGuard` y el título "Editar grupo · Sistema de Matrícula".
  - `grupo-editable.ts`: `editableFields(estado)` da si el grupo se edita y los campos bloqueados (NRC, periodo y curso en Abierto, Cerrado y En curso). `toGrupoForm` en `grupo-request.ts`.
  - `GrupoForm` en modo edición: carga el grupo con `ContentState` (su `404` y el id inválido con "Ir a Grupos"), lo rellena con los textos de los selectores, pide el aula para su capacidad y queda limpio. El encabezado es "Editar grupo 1003". En Abierto, Cerrado y En curso, el aviso del wireframe y los tres campos deshabilitados; junto al cupo, "No puede ser menor que los N cupos ocupados." si tiene matrículas. Finalizado y Cancelado: "Un grupo Finalizado o Cancelado no se puede editar." con "Ver el grupo". Guarda con `PUT` y `getRawValue()`, y vuelve a `V-30` con "Cambios guardados"; Cancelar vuelve al detalle.
  - `PeriodosApi.vigenteResource(enabled)`: la edición no pide el vigente.
  - "Editar" en `V-30`, del administrador, salvo en Finalizado y Cancelado. El menú de `V-28` ya lo tenía desde T4.
  - Pruebas: `editableFields` (7), `toGrupoForm` (2), `GrupoForm` en edición (10), `GrupoDetail` (3), las rutas (3) y `vigenteResource` (1).
  - Build: la carga inicial sigue en 507,31 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (109 archivos, 1253 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario con la API: edición de un grupo Planificado y uno Abierto, `409 RN-08` y el punto de verificación (registrar, ver y editar).

### T8. Cambios de estado, cancelar y eliminar
- Acceptance:
  - `features/grupos/grupo-actions.ts`: `GrupoActions` con `advance`, `cancel` y `remove`, la tabla `NEXT_ESTADO` y `canEdit` y `canCancel` (plan, "GrupoActions").
    - Cambios de estado: la ventana simple con los textos del wireframe; con `409 RF-47`, el `detail`; con éxito, "Grupo abierto", "Grupo cerrado", "Clases iniciadas" o "Grupo finalizado".
    - Cancelar: la reforzada con la cantidad de matrículas activas (los cupos ocupados) o "El grupo no tiene matrículas activas.", y "Volver"; con éxito, "Grupo cancelado".
    - Eliminar: la reforzada del wireframe; con `204`, "Grupo eliminado"; con `409 RN-34`, "Cancelar el grupo en su lugar", que cierra la ventana y abre la de cancelar (decisión 4).
  - `V-30`: la acción de avance ("Abrir grupo" deshabilitada sin horarios), "Cancelar grupo" y Eliminar, según el estado; después de cada una, el detalle se recarga, y después de eliminar vuelve a `V-28`.
  - `V-28`: el menú completo (decisión 1), con sus íconos; el listado se recarga después de cada acción.
- Verify:
  - Pruebas primero de `NEXT_ESTADO`, `canEdit` y `canCancel`.
  - Pruebas de `GrupoActions`: cada transición con su cuerpo y su aviso; `409 RF-47`; cancelar con y sin matrículas; eliminar con éxito, y con `409 RN-34` que abre la confirmación de cancelar.
  - Pruebas de `V-30` y `V-28`: las acciones según el estado y el rol; "Abrir" deshabilitada sin horarios; el menú con sus íconos; recargar después de cada acción; volver a `V-28` después de eliminar.
  - A mano, con la API: llevar un grupo por todos sus estados, cancelar uno con matrículas, eliminar uno recién creado y el rechazo de uno con matrículas, desde `V-30` y desde el menú de `V-28`.
- Files: `src/app/features/grupos/grupo-actions.ts` (+ `.spec.ts`), `grupo-detail/grupo-detail.{ts,html}` (+ `.spec.ts`), `grupo-list/grupo-list.{ts,html}` (+ `.spec.ts`)
- **Resultado (2026-12-04):**
  - `grupo-actions.ts`:
    - `NEXT_ESTADO` con la acción de avance de cada estado (botón, ícono, ventana y aviso);
    - `canEdit`, `canCancel` y `canAdvance` ("Abrir grupo" necesita al menos un horario);
    - `GrupoActions` con `advance` (ventana simple), `cancel` (reforzada, con la cantidad de matrículas activas, en singular con una, y "Volver") y `remove` (reforzada, con "Volver"). Con `409 RN-34`, "Cancelar el grupo en su lugar" abre la ventana de cancelar; en un grupo Finalizado o Cancelado no se ofrece, porque no se puede cancelar.
  - `V-30`: la acción de avance (deshabilitada en Planificado sin horarios), Editar, "Cancelar grupo" y Eliminar, cada una en su propio `@if` para que `DetailHeader` las proyecte. Después de un cambio recarga el detalle; después de eliminar vuelve a `V-28`.
  - `V-28`: el menú completo con sus íconos, Eliminar al final y en rojo; el listado se recarga después de cada acción. `canEdit` sale de `grupo-actions.ts`.
  - Pruebas: `grupo-actions` (21), `GrupoDetail` (9 nuevas) y `GrupoList` (3, una reemplaza la del menú de T4).
  - Build: la carga inicial sigue en 507,31 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (110 archivos, 1285 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario con la API, desde `V-30` y desde el menú de `V-28`: todos los estados, cancelar con matrículas, eliminar uno recién creado y el rechazo `RN-34` con su alternativa.

### T9. Horarios del grupo
- Acceptance:
  - `features/grupos/horario-dialog/`: `horario-range.ts` (el validador de RN-15, que marca la hora de fin), `horario-time.ts` (`toApiTime`) y `HorarioDialog` ("Agregar horario al grupo 1001": día, hora de inicio y hora de fin con `mat-timepicker` cada 15 minutos; la ayuda del wireframe; `400` por campo y `409` con el `detail` dentro de la ventana, sin perder lo elegido; "Agregando…").
  - `V-30`:
    - "Agregar horario" en todos los estados salvo Finalizado y Cancelado, también en el aviso de Planificado sin horarios.
    - Con `201`, el detalle toma la respuesta sin otra petición y avisa "Horario agregado".
    - "Quitar" solo en Planificado: la ventana simple del wireframe; con `409 RF-48`, el `detail`; con éxito, recarga y avisa "Horario quitado".
    - Las explicaciones de lo que no se ofrece.
- Verify:
  - Pruebas primero de `horarioRange` (fin igual al inicio, un minuto después, sin una hora) y de `toApiTime` (mediodía, medianoche, 18:30), sin depender de la zona de la máquina.
  - Pruebas de `HorarioDialog`: el cuerpo; RN-15 en el cliente; un `409` sin cerrar la ventana; el resultado.
  - Pruebas de `V-30`: "Agregar horario" y "Quitar" según el estado; la respuesta en el detalle; quitar con `409 RF-48`.
  - A mano, con la API: agregar bloques con un choque (`409 RN-07` o `RN-08`) y quitar uno, en escritorio y a 360 px, con el teclado. **Punto de verificación:** un grupo de punta a punta (plan, "Puntos de verificación").
- Files: `src/app/features/grupos/horario-dialog/*` (nuevo), `grupo-detail/grupo-detail.{ts,html}` (+ `.spec.ts`)
- **Resultado (2026-12-04):**
  - RN-15 usa el validador compartido `endAfterStart` de `shared/forms/validators.ts` (ya probado: fin igual al inicio, uno posterior y sin una hora), en lugar de un `horarioRange` nuevo en `features/grupos`; su mensaje es "La hora de fin debe ser posterior a la hora de inicio.".
  - `horario-time.ts`: `toApiTime(date)` con los campos locales del `Date`, con sus pruebas (mediodía, medianoche, 18:30 y sin segundos).
  - `HorarioDialog`: día (`mat-select`, de lunes a domingo), hora de inicio y de fin (`mat-timepicker` cada 15 minutos) en la grilla de §5.1, la ayuda del wireframe, el `409` arriba y el `400` por campo sin cerrar la ventana, "Agregando…", y el cierre con el detalle de la respuesta. Se abre con el inyector de la vista, para el adaptador de fechas del área.
  - `GrupoActions.removeHorario`: la ventana simple del wireframe, con `409 RF-48` y "Horario quitado".
  - `V-30`: "Agregar horario" en la sección (salvo Finalizado y Cancelado) y en el aviso de Planificado sin horarios; con `201`, `grupo.set(...)` sin otra petición y "Horario agregado". "Quitar" en cada bloque solo en Planificado, con su nombre accesible; recarga después. Las dos explicaciones, solo para el administrador.
  - Pruebas: `toApiTime` (4), `HorarioDialog` (7) y `GrupoDetail` (9 nuevas).
  - Build: la carga inicial sigue en 507,31 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (112 archivos, 1305 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario con la API, en escritorio, a 360 px y con el teclado: agregar con choque, RN-15, quitar, y el punto de verificación de un grupo de punta a punta.

### T10. `V-27` Ocupación
- Acceptance:
  - `features/catalogos/aula-detail/aula-ocupacion/`: `AulaOcupacion`, solo para el administrador, con el título "Ocupación" y el ancla `#ocupacion`:
    - `PeriodoSelect` sin "Todos", que empieza en el vigente; el periodo en la URL del detalle (`periodoId`).
    - Sin vigente, "Elija un periodo" (RFF-29).
    - `WeeklySchedule` con los bloques de `ocupacionResource` (NRC, curso y profesor); un bloque abre `/grupos/<grupoId>`.
    - El vacío del wireframe con el nombre del periodo.
  - `AulaActions`: la alternativa "Ver la ocupación" del `409 RN-37` (supuesto 8 de `SPEC-11-catalogos`). En `V-27`, lleva a la sección; desde `V-25`, abre `/aulas/<id>` en `#ocupacion`, que recibe el foco.
  - `specs/SPEC-11-catalogos.md`: el supuesto 8, con la nota de que `grupos` agregó el enlace.
- Verify:
  - Pruebas de `AulaOcupacion`: solo para el administrador; el vigente por defecto; sin vigente, "Elija un periodo" sin pedir la ocupación; cambiar el periodo navega con `periodoId`; el vacío; un bloque navega a `V-30`.
  - Pruebas de `AulaActions` y de `V-25` y `V-27`: "Ver la ocupación" con `409 RN-37`.
  - `pnpm build`: FullCalendar sigue solo en el chunk de `@defer`; la carga inicial anotada.
  - A mano, con la API: contra `compartidas/V-27-aula.html` con el administrador y el profesor (sin la sección), la grilla en Chrome, Edge y Brave (verificación heredada de §1, con datos reales) y la lista a 360 px; un bloque abre su grupo.
- Files: `src/app/features/catalogos/aula-detail/{aula-detail.{ts,html},aula-ocupacion/*}`, `src/app/features/catalogos/aula-actions.ts`, `aula-list/aula-list.ts`, sus pruebas, `specs/SPEC-11-catalogos.md`
- **Resultado (2026-12-04):**
  - `AulaOcupacion` (`features/catalogos/aula-detail/aula-ocupacion/`): `PeriodoSelect` sin "Todos" que empieza en el vigente, con el periodo en la URL del detalle (`periodoId`, con `#ocupacion`); sin vigente, "Elija un periodo para ver la ocupación." sin consultar; `WeeklySchedule` con NRC, curso y profesor (`toScheduleBlock`), y un bloque abre `/grupos/<grupoId>`. El vacío lo dibuja la grilla, con el nombre del periodo.
  - `V-27`: la sección "Ocupación" (`#ocupacion`), solo del administrador. Recibe el foco con `#ocupacion` en la dirección, una sola vez.
  - `AulaActions.deactivate`: con `409 RN-37`, "Ver la ocupación" (`showOcupacion`). En `V-27` cierra la ventana y lleva a la sección; en `V-25` abre `/aulas/<id>#ocupacion`.
  - `OCUPACION` pasó de `testing/grupos.ts` a `testing/catalogos.ts` (`grupos` lo vuelve a exportar), porque `catalogos` no puede importar los datos de `grupos`.
  - `specs/SPEC-11-catalogos.md`: la nota del supuesto 8.
  - Pruebas: `AulaOcupacion` (7), `AulaDetail` (3 nuevas y `RN-37` reescrita) y `AulaList` (1).
  - Build: FullCalendar sigue solo en el chunk diferido de `weekly-schedule-calendar` (290,78 kB; ningún archivo inicial lo contiene). La carga inicial sigue en 507,31 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (113 archivos, 1315 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario con la API: la ocupación con el administrador (la grilla en Chrome, Edge y Brave con datos reales, y la lista a 360 px), "Ver la ocupación" desde `V-27` y `V-25`, un bloque que abre su grupo, y el profesor sin la sección.

### T11. Cierre
- Acceptance:
  - Versión `0.8.0` en `package.json` (§11.3).
  - Verificación heredada de `catalogos`: desde el 2026-12-06, `pnpm update cross-spawn`. Si el cierre es antes, la verificación pasa a `matricula` en el mapa.
  - `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`, con la carga inicial anotada y revisado con `--stats-json` que ni `features/grupos` ni FullCalendar entran en ella. Si pasa de 550 kB, se decide con el usuario (verificación heredada de `componentes`).
  - Revisión final de las tres vistas y de la ocupación de `V-27` contra sus wireframes, en escritorio y a 360 px, y con el teclado.
  - Los 12 criterios de éxito de la spec, con su resultado.
  - Documentos: en el mapa, las verificaciones cumplidas (§1 de la arquitectura y `catalogos`), la de la carga inicial, la de `cross-spawn`, la decisión 2 (la ocupación de `V-27` hecha) y el avance; spec, plan y tareas al día.
- Verify: el comando de cierre en verde y la revisión manual.
- **Resultado (2026-12-04):**
  - Versión `0.8.0`.
  - Antes del cierre, el usuario pidió tres ajustes de diseño, en un commit aparte (anotados en `docs/arquitectura.md`):
    - la barra superior y el menú lateral quedan fijos y solo se desplaza el contenido, con el pie al final del contenido (RUI-23); el contenido vuelve arriba al cambiar de vista, no al cambiar los filtros o la página ni con un `#fragmento`. Alcanza a toda la aplicación;
    - `FilterBar` acepta `columns`; `V-28` pone sus filtros en una grilla de 3 columnas (Buscar, Curso y Profesor; Estado, Modalidad y Periodo; "Limpiar filtros");
    - en `V-30`, "Datos del grupo" y "Cupos" tienen el mismo alto.
    Antes, también el botón de acciones de los listados quedó centrado verticalmente en su celda (los siete listados).
  - Revisión final del usuario, con la API: las tres vistas y la ocupación de `V-27`, en escritorio y a 360 px, y con el teclado, junto con los ajustes.
  - `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` en verde: 113 archivos, 1320 pruebas.
  - La carga inicial queda en 507,68 kB (130,21 kB comprimida), dentro de la meta de 550 kB. Subió 7,2 kB en el módulo: unos 5 kB de código de Angular que usa `@fullcalendar/angular` (T3), los cinco íconos y el layout fijo. Revisado con `--stats-json`: `main` y los 6 chunks que precarga `index.html` no tienen ningún archivo de `features/` ni de FullCalendar o `temporal-polyfill`; FullCalendar va en el chunk diferido `weekly-schedule-calendar` (290,78 kB).
  - `pnpm audit`: 5 hallazgos, todos solo de desarrollo (llegan por ESLint y typescript-eslint; ninguno entra en la aplicación):
    - `cross-spawn` 7.0.6: el crítico ya anotado (GHSA-ghv9-86vm-4v8m) y dos altos nuevos del mismo paquete, también de Windows (GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f). Los tres se corrigen con la 7.1.2, la misma que decidió instalar el usuario y que `minimumReleaseAge` bloquea hasta el 2026-12-06. Como el cierre es antes, la verificación pasa a `matricula`, ahora con los dos altos.
    - Los dos moderados de `minimatch`, ya aceptados en los módulos anteriores.
  - Documentos: en el mapa, se quita la verificación heredada de `WeeklySchedule` en Chrome, Edge y Brave (cumplida en T3 y T10), se actualiza la de la carga inicial, la de `cross-spawn` pasa a `matricula` y la decisión 2 marca la ocupación de `V-27` como hecha.
  - **Criterios de éxito de la spec:**
    1. ✅ Las tres vistas en sus rutas del área diferida `grupos`, con sus guardas; el estudiante o el profesor en `/grupos` ve `V-09` (pruebas de las rutas; a mano en T4 a T7).
    2. ✅ El comando de cierre en verde; la carga inicial en 507,68 kB, sin el área `grupos` ni FullCalendar.
    3. ✅ Las pruebas de la estrategia: clientes (T1), `PeriodoSelect` y `SearchSelect` (T2), `WeeklySchedule` y su configuración (T3), vistas, formulario, rutas, `GrupoActions`, `HorarioDialog` y la ocupación.
    4. ✅ Con la API, el administrador registra, edita, lleva por todos los estados, cancela y elimina grupos, y agrega y quita bloques (T6 a T9).
    5. ✅ Los rechazos junto a la acción, con la alternativa de `RN-34`, el `400` de RN-15 en la hora de fin y el `404` de un dato referenciado arriba del formulario (decisión 2; T6 a T9).
    6. ✅ `V-30` por rol: las acciones del administrador según el estado; el profesor y el estudiante, solo los datos; `403 RN-18` muestra `V-09` (T5, T8).
    7. ✅ La ocupación de `V-27`: la grilla en pantallas anchas y la lista por día a 360 px, un bloque abre `V-30`, sin vigente pide un periodo y "Ver la ocupación" lleva a ella (T10).
    8. ✅ Filtros, página y periodo de la ocupación en la URL; "Ver grupos" de `V-23` y los grupos de `V-22` llegan a `V-28` y `V-30` (T4, T5, T10).
    9. ✅ `WeeklySchedule` en Chrome, Edge y Brave (T3 y, con datos reales, T10).
    10. ✅ Escritorio, 360 px y teclado (revisión final del usuario, con la API, junto con los ajustes).
    11. ✅ `pnpm audit`: el crítico y los dos altos de `cross-spawn` y los moderados de `minimatch`, anotados con su justificación (solo de desarrollo; la corrección, bloqueada hasta el 2026-12-06, pasa a `matricula`).
    12. ✅ Versión `0.8.0`.
- Files: `package.json`, `specs/SPEC-13-grupos.md`, `specs/mapa-modulos.md`, `tasks/13-grupos/*`

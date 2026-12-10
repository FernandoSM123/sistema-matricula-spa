# Plan: grupos

Módulo `grupos` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-13-grupos.md`](../../specs/SPEC-13-grupos.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-12-04)

## Enfoque

Tres vistas de un solo recurso, más dos piezas compartidas y una sección de una vista de `catalogos`. Lo nuevo y lo arriesgado va primero: los clientes, las piezas de `shared/` (con la instalación de FullCalendar, la única dependencia nueva) y después las vistas, en el orden en que se usan: listado → detalle → formulario → acciones del detalle → horarios. La ocupación de `V-27` va al final porque solo junta piezas ya probadas.

1. **Lo que no tiene vista:** los clientes de la API y los datos de prueba, con la comprobación de los parámetros y de los rechazos contra la API en marcha.
2. **Piezas compartidas:** `PeriodoSelect`, la opción `searchOn: 'enter'` de `SearchSelect` y los cinco íconos (T2); `WeeklySchedule` con FullCalendar (T3). Cada una con su ejemplo en `/componentes` antes de que la use una vista.
3. **`V-28`:** el área con su primera ruta y el listado, con los seis filtros y el menú (T4). Las acciones del menú que cambian el estado llegan con `GrupoActions` (T8).
4. **`V-30` datos** (T5), para que el formulario tenga a dónde volver.
5. **`V-29`:** registrar (T6) y editar según el estado (T7).
6. **`V-30` acciones:** cambios de estado, cancelar y eliminar en el detalle y en el menú de `V-28` (T8); horarios: agregar y quitar (T9).
7. **`V-27` Ocupación** y "Ver la ocupación" (T10).
8. **Cierre** (T11).

Las funciones puras (los parámetros de `V-28`, `grupoAula`, `horarioRange`, la conversión de horas, la configuración de la grilla y la lista por día, la tabla de transiciones) se escriben con las pruebas primero. Las vistas se prueban con `TestBed`, los clientes con `HttpTestingController`, y todo se revisa a mano contra los wireframes con la API en marcha.

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial medida;
- la revisión de la vista contra su wireframe, en escritorio y a 360 px, con la API en marcha (desde T4; T2 y T3 en `/componentes`);
- un commit en la rama `grupos` (decisión 5 del mapa).

## Decisiones de implementación

- **FullCalendar** (T3). Se instalan las versiones exactas de §1 con `pnpm add`. Antes de instalar se revisan con `pnpm view` los `peerDependencies` de `@fullcalendar/angular` 7.1.5 (que acepte Angular 22.2) y si alguno de los tres trae scripts de instalación. Si `pnpm` rechaza algo (`minimumReleaseAge`, `trustPolicy`, `strictDepBuilds`) o `pnpm audit` encuentra un hallazgo alto o crítico, se detiene y se pregunta.
- **`WeeklySchedule` en tres piezas** (`shared/ui/weekly-schedule/`):
  - `weekly-schedule-config.ts`: funciones puras, sin FullCalendar. `toCalendarOptions(blocks)` arma la configuración de §6.3 (días, `hiddenDays`, `slotMinTime` y `slotMaxTime` redondeados a la hora, los eventos con `daysOfWeek`), y `toDayList(blocks)` agrupa y ordena por día y hora. `ScheduleBlock` es el tipo de entrada, independiente de la API.
  - `weekly-schedule-calendar.ts`: el componente que importa `@fullcalendar/angular`, solo dentro del bloque `@defer`. Es el único archivo que importa FullCalendar.
  - `weekly-schedule.ts`: decide con `BreakpointObserver` (600 px) entre el calendario diferido y la lista propia, y deja la lista oculta (`cdk-visually-hidden`) cuando se ve el calendario.

  Así FullCalendar queda en un chunk que solo se descarga en pantallas anchas.
- **`PeriodoSelect`** (`shared/ui/periodo-select/`): entradas `periodos`, `vigenteId`, `value` (`number | 'todos' | null`) y `allowAll`; salida `valueChange`. La vista pide los periodos (`PeriodosApi.listResource({ pageSize: 100 })`) y el vigente. `CursoGrupos` pasa a usarlo sin cambiar su comportamiento: sus pruebas siguen en verde.
- **`SearchSelect` con `searchOn: 'enter'`** (decisión 3): con `'enter'`, el flujo de búsqueda se dispara con Enter en lugar del texto con retardo. El resto no cambia: el panel de `mat-autocomplete`, elegir guarda el id, y la "x" (`ClearButton`) borra el texto y la elección. En `V-28` se usa con un `FormControl<number | null>` propio de la vista, fuera de un formulario: su `valueChanges` navega con el filtro nuevo. Si `SearchSelect` no funciona bien sin un `formControlName`, se pregunta antes de cambiarlo más.
- **Los nombres de los filtros por id** (decisión 3): con `cursoId` o `profesorId` en la URL, la vista pide `CursosApi.getResource(id)` y `ProfesoresApi.getResource(id)` y pasa el texto como `initialText`. Con `404`, navega sin ese filtro (`replaceUrl`).
- **Los parámetros de `V-28`** (`grupo-params.ts`), sobre `list-query.ts` de `catalogos`: `toGrupoSelection(queryParams)` normaliza (`periodoId` entero o `'todos'`; `cursoId` y `profesorId` enteros positivos; `estado` y `modalidad` de sus listas), `toGruposApiFilters(selection, vigenteId)` resuelve el periodo (sin elegir: el vigente; sin vigente: ninguno) y `toGrupoQueryParams(selection)` quita los valores por defecto. El periodo vigente se resuelve como en `CursoGrupos`: la consulta espera a saber si hay vigente.
- **`GrupoActions`** (`features/grupos/grupo-actions.ts`), como `CursoActions`: cada método abre su ventana con `run` y devuelve `'changed'`, `'removed'` o `null`. La tabla `NEXT_ESTADO` (Planificado → Abierto → Cerrado → EnCurso → Finalizado) da la acción de avance, sus textos y su aviso. `canEdit(estado)` y `canCancel(estado)` son falsas en Finalizado y Cancelado.
- **"Cancelar el grupo en su lugar"** (decisión 4): la alternativa de `RN-34` solo marca una bandera (`run: async () => (cancelInstead = true)`), como "Desactivar en su lugar" de `CursoActions`. Al cerrarse la ventana de eliminar, `remove()` llama a `cancel()`, que abre la reforzada con la cantidad de matrículas activas. No cambia `ConfirmDialog`.
- **Las horas** (`features/grupos/horario-time.ts`): `toApiTime(date)` da `'HH:mm:ss'` con la hora local del `Date` que devuelve `mat-timepicker` (sin `toISOString`, que pasa a UTC). Para mostrar, `smTime`. Las pruebas no dependen de la zona de la máquina.
- **`HorarioDialog`**: un componente de `MatDialog` con su propio formulario (día, inicio y fin), `FieldError`, `ActionError` y `SubmitButton`. Recibe el grupo y devuelve el `GrupoDetailResponse` de la respuesta, que el detalle pone en su recurso (`grupo.set(...)`) sin otra petición. Los `409` se muestran dentro de la ventana con `ActionError`.
- **El formulario por estado** (supuesto 4 de `SPEC-06-grupos` de la API): `editableFields(estado)` dice qué controles se habilitan; los demás se deshabilitan con `disable()`, y el cuerpo se arma con `getRawValue()`, así la API recibe los valores sin cambio. Finalizado y Cancelado no arman el formulario (supuesto 3).
- **La capacidad junto al cupo:** `SearchSelect` solo guarda el id, así que el formulario guarda en un `Map` las aulas de la última búsqueda (`id → AulaResponse`) y, al editar, pide `AulasApi.getResource(aulaId)` del aula del grupo.
- **La miga y el "no existe" de `V-30` según el rol:** con `session.rol()`. El enlace del `404` sale de `homeRoute` y su texto, del mapa de textos de `home-route.ts`.
- **La ocupación de `V-27`** (`features/catalogos/aula-detail/aula-ocupacion/`), como `CursoGrupos`: recibe el `periodoId` de la URL del detalle y lo cambia con `queryParamsHandling: 'merge'`. Los bloques de `BloqueHorarioResponse` se convierten a `ScheduleBlock` con el profesor como detalle.

## Componentes y orden

| # | Componente | Depende de | Notas |
|---|---|---|---|
| 1 | **Clientes de la API:** `GruposApi`, `ocupacionResource`, alias y datos de prueba | — | Sin vista. Con la API en marcha, la comprobación de los parámetros y de los rechazos |
| 2 | **Piezas compartidas:** `PeriodoSelect` (y `CursoGrupos` con él), `SearchSelect` con `searchOn: 'enter'`, los cinco íconos | — | Con sus ejemplos en `/componentes` |
| 3 | **`WeeklySchedule`:** FullCalendar instalado, configuración, lista por día, calendario diferido | — | Verificación heredada de §1 (Chrome, Edge y Brave) |
| 4 | **Área y `V-28` Grupos** | 1, 2 | Desde aquí "Grupos" del menú (la página de inicio del administrador) abre la vista |
| 5 | **`V-30` datos:** encabezado, miga por rol, datos, cupos, horarios (solo lectura), avisos, `403` y `404` | 4 | Verificación heredada de `catalogos` (los dos enlaces) |
| 6 | **`V-29` registrar:** selectores, `grupoAula`, capacidad, rechazos | 2, 5 | Primer formulario con `SearchSelect` |
| 7 | **`V-29` editar:** campos según el estado | 6 | |
| 8 | **Acciones de estado:** `GrupoActions` en `V-30` y en el menú de `V-28`; cancelar y eliminar | 5 | Decisión 4 |
| 9 | **Horarios:** `HorarioDialog`, `horarioRange`, quitar | 8 | Punto de verificación: un grupo de punta a punta |
| 10 | **`V-27` Ocupación** y "Ver la ocupación" (`V-27` y `V-25`) | 3 | |
| 11 | **Cierre:** versión `0.8.0`, comando de cierre, `pnpm audit`, `cross-spawn`, criterios de éxito y documentos | 1 a 10 | Deja el PR listo |

Nada se hace en paralelo: el proyecto lo construye una sola persona.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| `@fullcalendar/angular` 7.1.5 no admite Angular 22.2 en sus `peerDependencies`, o `pnpm` rechaza alguno de los tres paquetes | Se revisa con `pnpm view` antes de instalar (T3). Si falla, se detiene y se pregunta: otra versión es una decisión de la arquitectura (§1) |
| FullCalendar entra en la carga inicial o en el chunk de una vista sin grilla | Un solo archivo lo importa, y solo dentro de `@defer`. Se revisa con `--stats-json` en T3, T10 y T11 |
| `@defer` y `BreakpointObserver` complican las pruebas con `TestBed` | Las pruebas de la lógica van sobre las funciones puras; la del componente fuerza la pantalla angosta (lista) y comprueba que no carga el calendario. FullCalendar no se prueba (§9) |
| `SearchSelect` fuera de un formulario (filtros de `V-28`) | Se prueba primero en el catálogo de componentes (T2), con un `FormControl` suelto. Si exige cambios más allá de `searchOn`, se pregunta antes |
| `mat-timepicker` y la zona horaria: un `Date` mal convertido corre la hora | `toApiTime` usa la hora local del `Date`, nunca `toISOString`; pruebas primero con el mediodía, la medianoche y las 18:30 |
| Los parámetros de `GET /grupos` no se aceptan en minúscula (el OpenAPI los declara con mayúscula inicial: `CursoId`) | Se comprueba en T1 con la API en marcha, como en `catalogos`. Si falla, se detiene y se pregunta |
| `datos-prueba` no tiene grupos en todos los estados, ni uno con matrículas que se pueda cancelar, ni un aula con ocupación en el vigente | Se revisa en T1 qué hay. Lo que falte se crea con las propias vistas (registrar, abrir, cerrar…) o se cubre con las pruebas unitarias, y se anota |
| Un rechazo llega con un `code` distinto del previsto (por ejemplo, abrir sin horarios) | Se comprueba en T1 y en cada tarea con la API; si difiere, se detiene y se pregunta (decisión 4 del mapa) |
| La carga inicial pasa de 550 kB (500,48 kB al cerrar `personas`) | Todo va en el área diferida y en `@defer`; en la carga inicial solo entra la ruta del área. Se mide en cada tarea; si se acerca a la meta, se decide antes de seguir |
| `cross-spawn` todavía no se puede actualizar al cerrar | Si el cierre es antes del 2026-12-06, la verificación pasa a `matricula` |

## Puntos de verificación

- **Después de T1:** `GET /grupos` filtra con sus seis parámetros en minúscula, y los rechazos (`RF-47` al abrir sin horarios, `RN-34` al eliminar con matrículas, `RN-07`/`RN-08` al agregar un bloque) traen el `code` previsto.
- **Después de T3:** la grilla con datos de ejemplo en `/componentes`, en Chrome, Edge y Brave, y la lista a 360 px sin descargar FullCalendar.
- **Después de T7:** registrar un grupo, verlo en `V-30` y editarlo en dos estados distintos.
- **Después de T9:** un grupo de punta a punta: registrar, agregar horarios (con un choque), abrir, cerrar, iniciar clases, finalizar; cancelar uno con matrículas; eliminar uno recién creado y el rechazo de uno con matrículas.
- **Después de T10:** la ocupación de un aula y "Ver la ocupación".
- **Después de T11:** se cumplen los 12 criterios de éxito de la spec.

## Fuera de este plan

- Lo que la spec deja fuera: los inscritos, "Matricular" y "Ya matriculado" de `V-30`, los horarios de las personas y `V-35` (`matricula`); "Ver historial de cambios" (`sistema`).
- `WeeklySchedule` en Firefox y Safari, y Lighthouse: heredados por `sistema`.

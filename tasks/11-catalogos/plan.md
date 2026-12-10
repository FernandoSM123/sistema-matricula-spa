# Plan: catalogos

Módulo `catalogos` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-11-catalogos.md`](../../specs/SPEC-11-catalogos.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-11-30)

## Enfoque

Ocho vistas de tres catálogos que se parecen mucho entre sí: un listado, un detalle con acciones de estado y un formulario de registro y edición. Los cursos son el catálogo más completo (filtro por nivel, detalle con la sección "Grupos"), así que se construyen primero y fijan el patrón. Las aulas lo repiten con menos campos, y los periodos cierran con lo propio: sin detalle, sin desactivar y con el validador de fechas de RN-16.

Cada vista se construye en una tarea con su ruta, de modo que al terminarla ya se abre desde el menú con datos reales, como en `cuenta` (cada vista agrega su ruta con su tarea). El orden dentro de cada catálogo es listado → detalle → formulario: el formulario termina abriendo el detalle, y el detalle ya existe cuando se construye.

1. **Lo que no tiene vista:** los tipos regenerados (COR-05), los clientes de la API y los datos de prueba, con la comprobación de los parámetros contra la API en marcha.
2. **Cursos:** el área con su primera ruta y `V-20`, que estrena los parámetros comunes de los listados (ver abajo); `V-22` en dos tareas (datos y acciones; sección "Grupos"); y `V-21`.
3. **Aulas:** `V-25` (con la etiqueta en femenino), `V-27` y `V-26`.
4. **Periodos:** `V-23` y `V-24` con `periodoDates`.
5. **Cierre.**

Las funciones puras (los parámetros comunes, `periodoDates`, la normalización de cada listado) se escriben con las pruebas primero. Las vistas se prueban con `TestBed`, los clientes con `HttpTestingController`, y todo se revisa a mano contra los wireframes con la API en marcha.

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial medida;
- la revisión de la vista contra su wireframe, en escritorio y a 360 px, con la API en marcha (desde T2);
- un commit en la rama `catalogos` (decisión 5 del mapa).

## Los parámetros de los listados

`oferta` dejó dicho que el patrón de `oferta-params.ts` se generaliza al tener el segundo caso (plan de `oferta`, "Los parámetros del listado"). Este módulo tiene cuatro listados más (`V-20`, `V-25`, `V-23` y la sección "Grupos" de `V-22`), así que en T2:

- **`shared/ui/paginated-list/list-query.ts`** (junto a `PAGE_SIZES` y `DEFAULT_PAGE_SIZE`, que ya viven ahí), con funciones puras:
  - `toPage(value)`, `toPageSize(value)`, `toSearch(value)`, `toFlag(value)` (`'true'` → `true`, lo demás → ausente) y `toOption(value, options)` (el valor si está en la lista).
  - `toListQueryParams(filters)`: los comunes (`search`, `page`, `pageSize`, `incluirInactivos`) sin los valores por defecto y con `null` en los que se quitan.
- **Cada listado conserva su `*-params.ts`** con lo propio (`nivel`, `periodoId`, `estado`), armado con esas funciones. `oferta-params.ts` pasa a usarlas, sin cambiar su comportamiento (sus pruebas siguen en verde).
- `shared/` no importa de `api/` más que tipos: las listas de valores (`NIVELES`, `ESTADOS_GRUPO`) viven en el área.

## Decisiones de implementación

- **Lo que ve cada rol.** La columna Estado, "Incluir inactivos" y "Registrar" se declaran dentro de un `@if (isAdmin())`, como la columna del visitante en `V-01` (`PaginatedList` toma solo las columnas presentes). Para estudiante y profesor, `incluirInactivos` no llega al recurso (supuesto 5) y `estado` no llega a la sección "Grupos" (supuesto 2).
- **El `:id` de la ruta** se recibe como `input()` y se convierte con una función pura (`toId`, en el área): un entero positivo o `null`. Con `null`, el recurso no pide nada y la vista muestra "no existe" (supuesto 4). Si `ContentState` no puede mostrar "no existe" sin un error `404` del recurso, se le pasa un estado propio desde la vista; si eso obliga a cambiar `ContentState`, se pregunta antes (límite de la spec).
- **Código en mayúsculas al escribir** (supuesto 1): una función del área, `uppercase(control)`, que se llama en el `(input)` del campo y reemplaza el valor sin mover el cursor. No es una pieza de `shared/`: solo la usan los tres formularios de este módulo.
- **Formularios de registro y edición:** un componente por catálogo, con el modo según haya `id`. En edición, el formulario se arma al llegar el registro (`ContentState` alrededor) y se marca como limpio, para que `HasUnsavedChanges` no avise sin cambios.
- **Acciones de un detalle:** `ConfirmService` con `run`, que muestra el rechazo en la ventana (`ActionError`), y `alternative` para "Desactivar en su lugar" (`RN-34`). "Ver sus grupos" (`RN-37`, `V-22`) es una alternativa que cierra la ventana y lleva a `#grupos` sin filtro de estado. Después de una acción, el detalle recarga su recurso (`reload()`).
- **"Nuevo" en `V-23`:** `V-24` navega a `/periodos` con `state: { nuevo: id }`; `PeriodoList` lo lee de `Router.getCurrentNavigation()` al crearse (supuesto 7).
- **Filtro de periodo de `V-22`:** `PeriodosApi.listResource({ pageSize: 100 })` y `vigenteResource()`. Sin `periodoId` en la URL, el recurso de grupos espera al vigente; con `404`, pide todos.

## Componentes y orden

| # | Componente | Depende de | Notas |
|---|---|---|---|
| 1 | **Clientes de la API:** tipos regenerados (COR-05), `CursosApi`, `AulasApi`, `PeriodosApi`, alias y datos de prueba | — | Sin vista. Con la API en marcha, la comprobación de los parámetros |
| 2 | **Área y `V-20` Cursos:** `list-query.ts`, el área en `app.routes.ts`, `/cursos` y el listado completo | 1 | Desde aquí "Cursos" del menú abre la vista |
| 3 | **`V-22` datos y acciones:** encabezado, datos, desactivar, reactivar, eliminar, `404` | 2 | Verificación heredada de `nucleo` |
| 4 | **`V-22` sección "Grupos":** columnas, filtros de periodo y estado en la URL | 3 | Usa los horarios de COR-05 |
| 5 | **`V-21` formulario de curso:** registrar, editar, `RN-13`, `RN-39`, cambios sin guardar | 3 | Primer formulario de un catálogo |
| 6 | **`V-25` Aulas:** listado y `StatusBadge` en femenino | 2 | Mismo patrón que `V-20` |
| 7 | **`V-27` detalle de aula:** datos y acciones | 6 | Mismo patrón que T3, sin "Grupos" |
| 8 | **`V-26` formulario de aula:** con `RN-09` | 7 | Mismo patrón que T5 |
| 9 | **`V-23` Periodos:** listado, "Vigente", "Nuevo", eliminar y "Ver grupos" | 2 | Acciones por fila |
| 10 | **`V-24` formulario de periodo:** `periodoDates` (RN-16) y las fechas | 9 | Pruebas primero del validador |
| 11 | **Cierre:** versión `0.6.0`, comando de cierre, `pnpm audit`, criterios de éxito y documentos | 1 a 10 | Deja el PR listo |

Nada se hace en paralelo: el proyecto lo construye una sola persona.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| La carga inicial pasa de 500 kB: quedan 3,4 kB (496,62 kB al cerrar `oferta`) | Todo va en el área diferida; en la carga inicial solo entran la ruta del área y su matcher. Las funciones de `list-query.ts` las importan solo las áreas (no `core`). Se mide en cada tarea; si se acerca a la meta, se decide antes de seguir (verificación heredada) |
| Los parámetros propios (`nivel`, `periodoId`, `estado`, `incluirInactivos`) no se aceptan en minúscula | Se comprueba en T1 con la API en marcha, como el supuesto 1 de `oferta`. Si falla, se detiene y se pregunta |
| Mover los parámetros comunes cambia el comportamiento de `V-01` | `oferta-params.spec.ts` sigue en verde sin cambios en sus expectativas |
| `ContentState` no admite el "no existe" sin un `404` real (`:id` inválido) | Se resuelve en la vista; si exige cambiar `ContentState`, se pregunta antes |
| `mat-datepicker` en `V-24` necesita el adaptador de fechas en el área | `provideMaterialDefaults()` en la ruta raíz del área, como `acceso`; se prueba en T10 que las fechas salen como `'yyyy-MM-dd'` sin `new Date('yyyy-MM-dd')` |
| `datos-prueba` no tiene los casos de los wireframes (curso inactivo, curso sin grupos para eliminar, aula con grupos vigentes, periodo sin grupos) | Se revisa en T1 qué hay. Lo que falte se crea con los propios formularios (un curso o un periodo nuevos se pueden eliminar) o se cubre con las pruebas unitarias, y se anota |
| Un rechazo `409` llega con un `code` o unos datos (`cursoId`, `aulaId`) distintos de los previstos | Se comprueba en cada tarea con la API; si difiere, se detiene y se pregunta (decisión 4 del mapa) |

## Puntos de verificación

- **Después de T1:** los cuatro listados filtran con sus parámetros en minúscula, y `GET /cursos/{id}/grupos` trae `horarios`.
- **Después de T5:** el ciclo completo de un curso (registrar, editar, desactivar, reactivar, eliminar) con la API en marcha.
- **Después de T8:** el mismo ciclo para un aula.
- **Después de T10:** el ciclo de un periodo, y las fechas incoherentes marcadas en el cliente.
- **Después de T11:** se cumplen los 11 criterios de éxito de la spec.

## Fuera de este plan

- Lo que la spec deja fuera: la ocupación de `V-27` (`grupos`), "Matricular" (`matricula`), "Ver historial de cambios" (`sistema`), `V-28` y `V-30` (`grupos`) y Lighthouse (`sistema`).
- Firefox y Safari, heredados por `sistema`.

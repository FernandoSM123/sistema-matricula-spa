# Tareas: oferta

Módulo `oferta` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-10-oferta.md`](../../specs/SPEC-10-oferta.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-11-30)

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la verificación indicada;
- un solo commit en la rama `oferta`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas unitarias | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Clientes de la API | Completada | ✅ | ✅ | ✅ | ✅ |
| T2. Formateador de horarios | Completada | ✅ | ✅ | ✅ | ✅ |
| T3. `V-01` con datos | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. Filtros y paginación en la URL | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. Acciones del visitante y aviso "Cerró sesión" | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. Cierre | Completada | ✅ | ➖ | ✅ | ✅ |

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
| `componentes` | El router todavía no tiene `withComponentInputBinding()`, que §3.4 pide para que los listados reciban sus parámetros de la URL como `input()`. Se agrega con la primera vista de listado (`V-01`) | T3 |
| `componentes` | La carga inicial quedó en 492,77 kB al cerrar `acceso`, a 7,2 kB de la meta de 500 kB (§8.3). Cada módulo mide el build al cerrar y, si pasa de 500 kB, se decide antes de seguir | Cada tarea; T6 |

## Detalle

### T1. Clientes de la API
- Acceptance:
  - `api/models.ts`: alias de `OfertaAcademicaResponse`, `HorarioResponse`, `PeriodoResponse`, `Modalidad` y `DiaSemana`.
  - `api/oferta-api.ts`: `OfertaFilters` (`page`, `pageSize`, `search`, `modalidad`) y `OfertaApi.listResource(filters)`, un `httpResource<Page<OfertaAcademicaResponse>>` de `GET /oferta-academica` con `toParams()`.
  - `api/periodos-api.ts`: `PeriodosApi.vigenteResource()`, un `httpResource<PeriodoResponse>` de `GET /periodos/vigente`. El comentario de la clase dice que `catalogos` agrega el resto.
  - `src/testing/`: una página de oferta de ejemplo (con aula y sin aula, con cupo y sin cupo, con horarios de dos días en el mismo rango y con rangos distintos) y un `PeriodoResponse` vigente.
- Verify:
  - Pruebas con `HttpTestingController`: la URL y los parámetros de `listResource` (sin los vacíos), y que cambiar los filtros vuelve a pedir; `vigenteResource` con su URL.
  - Con la API en marcha (supuesto 1): `GET /api/v1/oferta-academica?search=…&modalidad=Presencial&page=1&pageSize=10` filtra y pagina igual que con mayúscula inicial. Si no, se detiene y se pregunta.
- Files: `src/app/api/models.ts`, `oferta-api.ts` (+ `.spec.ts`), `periodos-api.ts` (+ `.spec.ts`), `src/testing/oferta.ts`
- **Resultado (2026-11-30):**
  - Los alias, `OfertaApi.listResource()` con `OfertaFilters` y `PeriodosApi.vigenteResource()`, como en la lista. Datos de prueba en `src/testing/oferta.ts`: `PERIODO_VIGENTE`, tres grupos (con cupo y dos días en el mismo rango; sin aula y sin cupo; con rangos distintos y desordenados) y `OFERTA_PAGE`.
  - `pnpm api:types` no trajo cambios: el contrato de la oferta y del periodo es el que ya estaba en `schema.d.ts`.
  - **Supuesto 1, comprobado con la API en marcha:** `modalidad`, `search`, `page` y `pageSize` en minúscula filtran y paginan igual que con mayúscula inicial. La búsqueda encuentra por código (`adm`), nombre (`proyectos`) y NRC (`39390`), sin distinguir mayúsculas.
  - **Supuesto 3, confirmado:** `modalidad=Foo` responde `400` con el error en `Modalidad`; en cambio, `page=0` y `pageSize=101` no fallan (la API los corrige). La normalización de T3 evita el `400`.
  - Datos de `datos-prueba`: el periodo vigente es `2026-T4` (matrícula del 16/11/2026 al 06/12/2026), con dos grupos abiertos de ADM-101: el 39390 presencial y sin cupo (0 de 7), y el 75208 híbrido (11 de 19) con dos rangos distintos (martes y sábado). Sirven para "Sin cupo" y los horarios; la paginación se prueba a mano con `pageSize=10` o menos, desde la dirección.
  - Build: la carga inicial sigue en 492,77 kB (los clientes todavía no los usa ninguna vista).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (56 archivos, 515 pruebas) y `pnpm build` en verde.

### T2. Formateador de horarios
- Acceptance:
  - `shared/formatting/schedule.ts`: `formatSchedule(horarios): ScheduleLine[]`, con `ScheduleLine = { days: string; hours: string }`. Ordena por día (lunes a domingo) y hora de inicio; une los días con el mismo inicio y fin con `Intl.ListFormat('es-CR', { type: 'conjunction' })`, con el primero en mayúscula y los demás en minúscula ("Lunes y miércoles"); las horas con `formatTime` ("6:00 p. m. – 8:00 p. m."). Lista vacía o `null`: `[]`.
  - `shared/formatting/schedule-pipe.ts`: `smSchedule`, que devuelve las líneas para la plantilla.
  - Catálogo de componentes: el ejemplo, en la sección de formatos (`date-time-example.ts`), con un grupo de dos días, uno de tres días y uno con dos rangos.
- Verify:
  - Pruebas primero: dos días con el mismo rango; tres días; dos rangos distintos en dos líneas; desordenados desde la API; mediodía y medianoche (RUI-17); lista vacía.
  - A mano: el ejemplo en `/componentes`.
- Files: `src/app/shared/formatting/formatters.ts`, `formatters.spec.ts`, `schedule-pipe.ts`, `pipes.spec.ts`, `src/app/core/pages/component-catalog/examples/date-time-example.ts`
- **Resultado (2026-11-30):**
  - `formatSchedule(blocks)` y los tipos `ScheduleBlock` (estructural: sirve para `HorarioResponse` y `BloqueHorarioResponse`, sin importar de `api/`) y `ScheduleLine`, con el pipe `smSchedule`. Las horas se separan con " – ".
  - **En `shared/formatting/schedule.ts`, no en `formatters.ts`.** Dentro de `formatters.ts`, la carga inicial pasaba de 492,77 kB a 493,58 kB: el build reparte módulos enteros, y `formatters.ts` ya está en la carga inicial (lo usa el `AppDateAdapter`), así que `formatSchedule` y las etiquetas entraban con él aunque solo los use el área. Crear el `Intl.ListFormat` al primer uso no bastaba. En su propio archivo, solo lo descargan las áreas. Se anota en §8.3 de la arquitectura.
  - Pruebas en `schedule.spec.ts` (escritas primero, fallaron sin la implementación): dos días, tres días, rangos distintos, el mismo día con dos rangos, mediodía y medianoche, la lista vacía y un día desconocido. Y la del pipe en `pipes.spec.ts`.
  - Catálogo: en la sección "Selectores de fecha y hora", el bloque "Horario de un grupo" con tres ejemplos (dos días, tres días, dos rangos).
  - Build: la carga inicial pasa de 492,77 kB a 492,78 kB.
  - Verificación a mano del usuario: los tres ejemplos en `/componentes`, en escritorio y a 360 px.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (57 archivos, 523 pruebas) y `pnpm build` en verde.

### T3. `V-01` con datos
- Acceptance:
  - `app.config.ts`: `provideRouter(routes, withComponentInputBinding())`. Antes, revisar que ningún componente de ruta actual tenga un `input()` que choque con un parámetro de su dirección.
  - `app.routes.ts`: `{ path: 'oferta', loadChildren: () => import('./features/oferta/oferta.routes') }`, antes de `**`.
  - `features/oferta/oferta.routes.ts`: la ruta raíz con `provideMaterialDefaults()` y `V-01` en `''`, sin guardas, con el título "Oferta académica · Sistema de Matrícula".
  - `features/oferta/oferta-list/oferta-params.ts`: `toOfertaFilters(raw)` y `toQueryParams(filters)` (plan, "Los parámetros del listado").
  - `OfertaList`:
    - `input()` de `search`, `modalidad`, `page` y `pageSize`; los filtros con `toOfertaFilters`, y los dos recursos.
    - Encabezado con el título y el subtítulo del wireframe.
    - Barra del periodo: nombre y "Matrícula del … al …" con `smDate`, solo con el periodo cargado (supuesto 2, decisión 1).
    - `ContentState` con `PaginatedList` y las columnas de la spec (Curso principal, NRC, Profesor, Modalidad, Aula, Horario con `smSchedule`, Cupos disponibles con "Sin cupo"), sin `rowLink`. Vacío: "No hay oferta disponible en este momento." `pageChange` todavía no navega (T4).
- Verify:
  - Pruebas primero de `oferta-params.ts`: la normalización y los `queryParams` sin los valores por defecto.
  - Pruebas de `OfertaList`: una fila completa; "—" sin aula y sin horario; "Sin cupo"; la barra con el periodo y sin ella con `404`; la barra con el periodo y la lista vacía (decisión 1); el mensaje de vacío; los parámetros de la URL llegan al recurso.
  - Prueba de la ruta: `/oferta` sin guardas y con su título.
  - `pnpm build`: el área en su propio chunk; la carga inicial anotada.
  - A mano, con la API: la oferta real como visitante y con sesión, en escritorio y a 360 px (tarjetas); `/oferta?page=abc&modalidad=x` no muestra un error. Anotar qué periodo es el vigente en `datos-prueba`.
- Files: `src/app/app.config.ts`, `src/app/app.routes.ts` (+ `.spec.ts`), `src/app/features/oferta/oferta.routes.ts`, `oferta-list/oferta-list.{ts,html,scss}` (+ `.spec.ts`), `oferta-list/oferta-params.ts` (+ `.spec.ts`)
- **Resultado (2026-11-30):**
  - `withComponentInputBinding()` en `app.config.ts`: ningún componente de ruta actual tenía un `input()` que chocara (los de `MessagePage` son de un componente interno). El área `oferta` con `path: 'oferta'`, y `OfertaList` con los cuatro `input()` de la URL, la barra del periodo, las columnas y los estados.
  - `oferta-params.ts` con las pruebas primero (fallaron sin la implementación): `MODALIDADES`, `toOfertaFilters` y `toQueryParams`.
  - Pruebas de la vista (10) y de la ruta (sin sesión, estudiante y administrador, y el título).
  - **Build: la carga inicial pasa de 492,78 kB a 496,62 kB (+3,84 kB).** No entra ningún módulo nuevo: crecen `@angular/router` (el enlace de los parámetros) y `@angular/core`. `withComponentInputBinding()` suma 2,18 kB (medido quitándolo); el resto son funciones de `@angular/core` que una vista diferida usa por primera vez y que, como `core` está en la carga inicial, entran en ella (el mismo efecto de T2). Quedan 3,4 kB hasta la meta.
  - **Se mantiene `withComponentInputBinding()`** (decidido por el usuario, opción A): es lo que pide §3.4. La alternativa, leer los parámetros con `ActivatedRoute` en cada listado, ahorraba 2,18 kB pero cambiaba la arquitectura. Si un módulo se acerca a 500 kB, se decide entonces entre sacar el menú lateral de la carga inicial y subir la meta (el usuario lo considera posible).
  - Verificación a mano del usuario, con la API: la oferta real (periodo `2026-T4`, el 39390 con "Sin cupo" y el 75208 con dos rangos) como visitante y con sesión, en escritorio y a 360 px, y `/oferta?page=abc&modalidad=x` sin error.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (59 archivos, 557 pruebas) y `pnpm build` en verde.

### T4. Filtros y paginación en la URL
- Acceptance:
  - `FilterBar` con `search`, el placeholder "Curso, código o NRC" y `filtered` cuando hay búsqueda o modalidad.
  - Un `mat-select` de modalidad proyectado: "Todas" y las tres modalidades con `toLabel('modalidad', …)`; se aplica al cambiar.
  - Buscar y cambiar la modalidad navegan con `page=1`; `pageChange` navega con la página y el tamaño, conservando los filtros; "Limpiar filtros" (de `FilterBar` y de `ContentState`) quita `search` y `modalidad`.
  - `ContentState` con `filtered`: el vacío con filtros.
- Verify:
  - Pruebas: cada navegación con sus `queryParams` (buscar, modalidad, página, tamaño, limpiar), el campo de búsqueda y el selector muestran lo que trae la URL, el vacío con filtros.
  - A mano, con la API: buscar por nombre, código y NRC; filtrar por modalidad; cambiar de página y de tamaño (con `pageSize=10`, si hay pocos grupos); recargar y volver atrás conservan el estado; Enter en la búsqueda; con el teclado.
- Files: `src/app/features/oferta/oferta-list/oferta-list.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-11-30):**
  - `FilterBar` con la búsqueda y el `mat-select` de modalidad proyectado ("Todas" y las tres, con `smLabel`). `applySearch`, `applyModalidad` y `clearFilters` navegan con `page=1`; `changePage` conserva los filtros. Todas pasan por `navigate()`, sin `queryParamsHandling`: un filtro nuevo quita los parámetros que no son del listado (`aviso`, supuesto 5).
  - "Limpiar filtros" quita la búsqueda y la modalidad, y conserva el tamaño de página.
  - Pruebas (8): buscar (con la página 1 y el tamaño conservado), la modalidad y "Todas", el campo y el selector desde la URL, la página siguiente, "Limpiar filtros", sin filtros no se ofrece, el vacío con filtros y su "Limpiar filtros", y un filtro nuevo quita `aviso`. Esperan el fin de la navegación con `NavigationEnd`, no con `whenStable()`, que esperaría también la consulta pendiente.
  - Build: la carga inicial sigue en 496,62 kB.
  - Verificación a mano del usuario, con la API: la búsqueda por código, nombre y NRC (Enter y "Buscar"), el vacío con filtros, la modalidad, el paginador con `pageSize=10`, recargar y volver atrás, el teclado y 360 px.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (59 archivos, 565 pruebas) y `pnpm build` en verde.

### T5. Acciones del visitante y aviso "Cerró sesión"
- Acceptance:
  - Visitante: "Iniciar sesión" (principal) y "Registrarse" en el encabezado, y la columna de acciones con "Inicie sesión para matricular" en cada grupo, que lleva a `/iniciar-sesion?volver=<la oferta con sus filtros>` (sin `aviso`). Con sesión, ni las acciones ni la columna (plan, "La columna de acciones del visitante").
  - `input()` de `aviso`: con `sesion-cerrada`, un `Banner` arriba: "Cerró sesión. La sesión se cerró en todos sus dispositivos.", con "Cerrar", que navega sin `aviso` y con `replaceUrl` (supuesto 5).
- Verify:
  - Pruebas: las acciones y la columna del visitante; sin ellas con cada rol; el `volver` con los filtros y sin `aviso`; el `Banner` y su cierre; aplicar un filtro quita el aviso.
  - A mano, con la API: "Inicie sesión para matricular" desde una oferta filtrada lleva a `V-02` y, al iniciar sesión como estudiante, vuelve a la oferta filtrada; cerrar sesión desde el menú de la cuenta muestra el aviso, y "Cerrar" lo quita sin que vuelva al recargar ni al volver atrás.
- Files: `src/app/features/oferta/oferta-list/oferta-list.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-11-30):**
  - `visitor`: sin sesión o con la sesión terminada (`!session.isActive()`). El visitante ve "Iniciar sesión" (principal) y "Registrarse" en el encabezado, y la columna "Acciones" con "Inicie sesión para matricular", que lleva a `/iniciar-sesion?volver=` con la oferta y sus filtros, sin `aviso`. Los botones del encabezado no llevan `volver`, como el wireframe: después de iniciar sesión, la página de inicio del rol.
  - La columna se declara dentro de un `@if`, y `PaginatedList` la toma o no según la sesión, sin cambios en `shared/ui` (plan, "La columna de acciones del visitante"). Su encabezado "Acciones" se ve (el wireframe lo deja solo para los lectores de pantalla): `PaginatedList` no tiene encabezados ocultos, y en las tarjetas sirve de rótulo.
  - El aviso "Cerró sesión. La sesión se cerró en todos sus dispositivos." con `Banner` (`tone="info"`, como el `wf-aviso` del wireframe) y "Cerrar", que quita `aviso` con `replaceUrl` y conserva los filtros, sin volver a pedir la oferta.
  - Verificación a mano del usuario, con la API: "Inicie sesión para matricular" desde una oferta filtrada vuelve a ella después de iniciar sesión como estudiante; cerrar sesión muestra el aviso, y "Cerrar" lo quita sin que vuelva al recargar ni al ir atrás; escritorio y 360 px.
  - Pruebas (9): las acciones del encabezado, el enlace de cada grupo con `volver`, sin acciones ni columna con cada rol, el aviso, sin aviso con otro valor, y "Cerrar". La primera prueba de la fila incluye ahora la columna del visitante.
  - Build: la carga inicial sigue en 496,62 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (59 archivos, 574 pruebas) y `pnpm build` en verde.

### T6. Cierre
- Acceptance:
  - Versión `0.5.0` en `package.json` (§11.3).
  - `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`, con la carga inicial anotada.
  - Revisión de `V-01` contra `publico/V-01-oferta.html` con los cuatro roles y los seis estados, en escritorio y a 360 px.
  - Los 9 criterios de éxito de la spec, con su resultado.
  - Documentos: la nota del estado "Sin oferta" del wireframe (decisión 1); en el mapa, quitar la verificación de `withComponentInputBinding()` y actualizar la de la carga inicial; spec, plan y tareas al día.
- Verify: el comando de cierre en verde y la revisión manual.
- Files: `package.json`, `docs/wireframes/publico/V-01-oferta.html`, `specs/SPEC-10-oferta.md`, `specs/mapa-modulos.md`, `tasks/10-oferta/*`
- **Resultado (2026-11-30):**
  - Versión `0.5.0`.
  - Revisión final del usuario, con la API: `V-01` con el profesor y el administrador (la misma vista, sin acciones), el error sin conexión con "Reintentar" y la carga con la red lenta.
  - `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` en verde: 59 archivos, 574 pruebas. La carga inicial queda en 496,62 kB (126,00 kB comprimida), a 3,4 kB de la meta; ningún archivo de `features/oferta` ni `shared/formatting/schedule.ts` entra en ella (revisado con `--stats-json`), y `V-01` va en un chunk diferido.
  - `pnpm audit`: 1 hallazgo moderado, el mismo que aceptaron `fundacion`, `componentes` y `acceso` (`minimatch` por typescript-eslint, GHSA-g3hv-75wg-m249, solo de desarrollo). Ninguno alto ni crítico.
  - Documentos: la nota del estado "Sin oferta" del wireframe (decisión 1). En el mapa, se quita la verificación heredada de `withComponentInputBinding()` (cumplida en T3), se actualiza la de la carga inicial y se corrige el avance del encabezado, que seguía en 2/10.
  - **Criterios de éxito de la spec:**
    1. ✅ `/oferta` muestra `V-01` en el área diferida `oferta`, sin guardas, sin sesión y con cada rol (pruebas de la ruta; a mano en T3).
    2. ✅ El comando de cierre en verde; la carga inicial en 496,62 kB, sin el área `oferta`.
    3. ✅ Las pruebas de la estrategia: clientes (T1), `formatSchedule` (T2), parámetros, vista y ruta (T3 a T5).
    4. ✅ Con la API, la oferta de `2026-T4` con las columnas de RFF-07 y la barra del periodo (T3). Sin periodo vigente, el mensaje y sin la barra: con pruebas unitarias, porque `datos-prueba` siempre tiene un periodo vigente.
    5. ✅ Búsqueda, modalidad y página en la URL, según RUI-11, al recargar y al volver atrás (T4).
    6. ✅ "Inicie sesión para matricular" vuelve a la oferta filtrada; el aviso "Cerró sesión" después del cierre (T5).
    7. ✅ Escritorio, 360 px y teclado (T3 a T5).
    8. ✅ `pnpm audit` sin altos ni críticos; el moderado, anotado.
    9. ✅ Versión `0.5.0`, y el mapa sin la verificación de `withComponentInputBinding()`.

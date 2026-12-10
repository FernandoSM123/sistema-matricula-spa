# Plan: oferta

Módulo `oferta` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-10-oferta.md`](../../specs/SPEC-10-oferta.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-11-30)

## Enfoque

Una sola vista, pero la primera de listado: lo que se construye aquí (los parámetros en la URL, el recurso que los lee, `FilterBar` y `PaginatedList` con datos reales) es el patrón que repetirán `catalogos`, `personas`, `grupos` y `sistema`. Por eso la vista se arma en capas, cada una verificable contra la API:

1. Primero lo que no tiene vista: los clientes de la API (y la comprobación de que la API acepta los parámetros en minúscula, supuesto 1) y el formateador de horarios, que es una función pura y se escribe con las pruebas primero.
2. Después la vista que muestra datos: la ruta, `withComponentInputBinding()`, los parámetros normalizados, el listado con sus columnas, sus estados y la barra del periodo. Al terminar, `/oferta` ya muestra la oferta real.
3. Luego el estado del listado en la URL: filtros, página y "Limpiar filtros".
4. Por último lo que depende del rol y de la sesión: las acciones del visitante y el aviso "Cerró sesión".

Las funciones puras (`formatSchedule`, la normalización y la construcción de los parámetros) se escriben con las pruebas primero. La vista se prueba con `TestBed`, los clientes con `HttpTestingController` y el `Router` de prueba, y se revisa a mano contra el wireframe con la API en marcha.

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial medida;
- la revisión de la vista contra el wireframe, en escritorio y a 360 px, con la API en marcha (desde T3);
- un commit en la rama `oferta` (decisión 5 del mapa).

## Los parámetros del listado

Es el patrón que heredan los demás listados, así que se fija aquí:

- **`oferta-params.ts`** (en la carpeta de la vista) tiene dos funciones puras:
  - `toOfertaFilters(raw)`: de los textos de la URL a `OfertaFilters` normalizados (supuesto 3): `page` entero positivo o 1, `pageSize` en 10, 20 o 50 o 20, `modalidad` del enum o ninguna, `search` recortado o ninguno.
  - `toQueryParams(filters)`: de `OfertaFilters` a los `queryParams` de la navegación, sin los valores por defecto (`page=1`, `pageSize=20`) para que la dirección quede limpia, y con `null` en los que se quitan (así `router.navigate` los borra).
- La vista navega con `router.navigate([], { relativeTo: route, queryParams })`, sin `queryParamsHandling`: los parámetros que no se pasan, como `aviso`, desaparecen.
- Si al planificar `catalogos` el patrón se repite igual, se mueve a `shared/` o a `api/pagination.ts`; no se generaliza antes de tener el segundo caso.

## La columna de acciones del visitante

`PaginatedList` toma las columnas con `contentChildren` de `ng-template[smColumn]`. La columna de acciones se declara dentro de un `@if (!session.isActive())`: las consultas de contenido ven los templates dentro de los bloques de control, así que la columna existe solo para el visitante. Si al implementar no fuera así, se detiene y se pregunta antes de cambiar `PaginatedList` (límite de la spec).

## Componentes y orden

| # | Componente | Depende de | Notas |
|---|---|---|---|
| 1 | **Clientes de la API:** `OfertaApi`, `PeriodosApi`, los alias de `models.ts` y los datos de prueba | — | Sin vista. Con la API en marcha, la comprobación del supuesto 1 |
| 2 | **Formateador de horarios:** `formatSchedule`, el pipe `smSchedule` y su ejemplo en el catálogo | — | Función pura, pruebas primero |
| 3 | **`V-01` con datos:** `withComponentInputBinding()`, el área y la ruta, `oferta-params.ts`, `OfertaList` con las columnas, los estados y la barra del periodo | 1, 2 | Desde aquí `/oferta` muestra la oferta real |
| 4 | **Filtros y paginación en la URL:** `FilterBar`, la modalidad, la página y "Limpiar filtros" | 3 | RUI-11: recargar y volver atrás conservan el estado |
| 5 | **Acciones del visitante y aviso "Cerró sesión"** | 4 | "Inicie sesión para matricular" con `volver` y los filtros |
| 6 | **Cierre:** versión `0.5.0`, comando de cierre, `pnpm audit`, criterios de éxito y documentos | 1 a 5 | Deja el PR listo |

Nada se hace en paralelo: el proyecto lo construye una sola persona.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| La carga inicial pasa de 500 kB: quedan 7,2 kB (492,77 kB al cerrar `acceso`) | La vista va en el área diferida. En la carga inicial solo entran `withComponentInputBinding()` y la ruta del área; `formatSchedule` solo la importa el área y el catálogo. Se mide el build en cada tarea; si una tarea la acerca a la meta, se revisa antes de seguir (verificación heredada) |
| `withComponentInputBinding()` cambia vistas que ya existen: un `input()` con el mismo nombre que un parámetro de la URL empieza a recibirlo | Se buscan los `input()` de los componentes de ruta actuales (`acceso`, `cuenta`, `core/pages`) antes de activarlo; las pruebas actuales siguen en verde |
| La API no acepta los parámetros en minúscula (supuesto 1) | Se comprueba en T1 con la API en marcha, antes de construir la vista. Si falla, se detiene y se pregunta |
| La base de `datos-prueba` no tiene un periodo vigente con grupos abiertos, o no permite ver "sin oferta" | Se revisa en T3 qué periodo es el vigente hoy. Los estados que la base no permita ver se comprueban con las pruebas unitarias y se anotan |
| Un parámetro mal escrito en la URL produce un `400` | La normalización (supuesto 3) con sus pruebas; a mano, `/oferta?page=abc&modalidad=x` |
| La columna de acciones condicional no funciona con `PaginatedList` | Prueba de la vista con y sin sesión en T5; si falla, se pregunta antes de cambiar `shared/ui` |
| Los horarios llegan desordenados o con rangos distintos | `formatSchedule` ordena y agrupa, con pruebas de cada caso |

## Puntos de verificación

- **Después de T1:** `GET /oferta-academica?search=…&modalidad=…` filtra con la API en marcha.
- **Después de T3:** `/oferta` muestra la oferta real con la barra del periodo, como visitante y con sesión, y el área queda en su propio chunk.
- **Después de T4:** filtros y página sobreviven a recargar y a volver atrás.
- **Después de T6:** se cumplen los 9 criterios de éxito de la spec.

## Fuera de este plan

- Lo que la spec deja fuera: "Matricular" y "Ya matriculado" (`matricula`), el filtro `cursoId`, el enlace al detalle del grupo y Lighthouse (`sistema`).
- Firefox y Safari, heredados por `sistema`.

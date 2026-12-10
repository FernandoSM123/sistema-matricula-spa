# Plan: filtro-estado

Corrección `filtro-estado`, previa al módulo `cambios-estado` (ver el [mapa](../../specs/mapa-modulos.md)). Spec: [`specs/SPEC-17-filtro-estado.md`](../../specs/SPEC-17-filtro-estado.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-12-10)

## Enfoque

El cambio recorre el camino de los datos: contrato (`api/`) → reglas de la URL (`list-query`) → la pieza compartida (`FilterBar`) → las vistas → los documentos. Para que **cada tarea termine con el build en verde**, lo viejo y lo nuevo conviven unas tareas: `ListParams` tiene `incluirInactivos` y `estado`, y `FilterBar` tiene la casilla y el selector, hasta que las cinco vistas usan `estado`. T5 quita lo viejo. Mientras tanto, ninguna vista empeora: la casilla ya no filtra en `main` (la API la ignora).

Las reglas nuevas (`toEstado`, los `*-params`) se escriben **con las pruebas primero**, con los casos de la tabla de la spec.

Cada tarea termina con:
- `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde;
- su verificación, con la API en marcha (`http://localhost:5022`) y la base sembrada de COR-07 de la API;
- un commit en la rama `filtro-estado` (decisión 5 del mapa).

## Componentes y orden

| # | Componente | Depende de | Notas |
|---|---|---|---|
| 1 | **Contrato y reglas de la URL:** `schema.d.ts` regenerado, el alias `EstadoFilter`, `estado` en `ListParams` (junto a `incluirInactivos`, hasta T5), `ESTADOS` y `toEstado` en `list-query`, y las pruebas de los cinco clientes con `estado`. Medir la carga inicial de partida | — | Necesita la API en marcha. El diff de `schema.d.ts` debe ser el de la spec (5 parámetros y lo de RF-61) |
| 2 | **`FilterBar`:** el selector "Estado" (`showEstado`, `estado`, `estadoChange`), su ejemplo en `/componentes` y su prueba. La casilla sigue hasta T5 | 1 | Se revisa en el catálogo, en los dos modos y a 360 px (decisión 7 del mapa) |
| 3 | **Personas:** `persona-params` y `V-11`, `V-14` y `V-17` con `estado` | 1, 2 | Un solo `*-params` para los tres; los tres listados son iguales |
| 4 | **Catálogos y grupos:** `curso-params`, `aula-params`, `V-20` y `V-25` con `estado` (solo el administrador), y los filtros de curso y profesor de `V-28` con `estado: 'Todos'` | 1, 2 | `V-28` va aquí porque, sin `Todos`, sus filtros dejarían de ofrecer los inactivos al quitar `incluirInactivos` en T5 |
| 5 | **Limpieza y documentos:** quitar `incluirInactivos` de `ListParams`, la casilla de `FilterBar`, `toFlag` y `toFlagParam`; `Omit` de oferta y periodos; requerimientos, arquitectura y los siete wireframes | 3, 4 | El criterio 1 (ningún `incluirInactivos`) se comprueba con `git grep` |
| 6 | **Verificación manual y cierre:** COR-09, los nombres de los periodos (C-02), `V-37` y `V-38` con los errores de prueba (C-03), celular y modo oscuro, `pnpm audit`, la carga inicial y los criterios de éxito | 1 a 5 | Deja el PR listo |

Nada va en paralelo: lo construye una sola persona. T3 y T4 no dependen entre sí, pero se mantiene el orden.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| La regeneración de `schema.d.ts` trae otros cambios de la API | En T1 se compara con el diff ya revisado en la spec: solo los cinco `IncluirInactivos` → `Estado` y lo nuevo de RF-61. Si aparece algo más, se detiene y se pregunta |
| `shared/` importa un tipo de `api/` | Solo el tipo (`import type { EstadoFilter }`), que §2.3 permite; `pnpm lint` lo comprueba |
| El selector cambia el alto o el ancho de la barra de filtros y desalinea `V-20`, que ya tiene el filtro de nivel | Mismo `mat-form-field` y ancho que el de nivel; se revisa en el catálogo (T2) y en `V-20` (T4), en escritorio y a 360 px |
| Una dirección con `?estado=activos` (minúsculas) o `?estado=Activos` deja la URL distinta de la que escribe el SPA | `toEstado` ignora lo inválido y trata Activos como ausente; al navegar, la URL se reescribe sin el parámetro. Casos en `list-query.spec.ts` |
| Los selectores de `V-28` dejan de ofrecer los cursos y profesores inactivos sin que se note | Prueba de `grupo-list.spec.ts` con `estado=Todos`, y verificación manual en T4 con un profesor inactivo de la semilla |
| La siembra de COR-07 cambia los datos con los que se verificaron módulos anteriores | La verificación manual solo usa los datos de esta corrección; si algo de otro módulo falla por los datos, se anota y se pregunta |

## Puntos de verificación

- **Después de T1:** `pnpm api:types` dos veces seguidas no deja diferencias, y el diff de `schema.d.ts` es el esperado.
- **Después de T4:** los cinco listados filtran por estado con la API, y Activos + Inactivos = Todos.
- **Después de T6:** se cumplen los 8 criterios de éxito de la spec.

## Preguntas para el usuario

1. **¿Se sube la versión al cerrar?** Respondida (2026-12-10): **`1.1.0`**, como se recomendaba. Las correcciones anteriores (`nombres`, `sesiones` y `apariencia`) no la subieron, pero eran anteriores a `1.0.0`. Recomendación: **`1.1.0`**, porque se puede filtrar solo los inactivos, que es algo nuevo y compatible; y `cambios-estado`, después, `1.2.0`. La alternativa es `1.0.1`, si se ve solo como el arreglo del filtro roto.

## Fuera de este plan

- Lo que la spec deja fuera: traducir las direcciones con `incluirInactivos` y RF-61 (módulo `cambios-estado`).

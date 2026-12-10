# Tareas: filtro-estado

Corrección `filtro-estado`, previa al módulo `cambios-estado` (ver el [mapa](../../specs/mapa-modulos.md)). Spec: [`specs/SPEC-17-filtro-estado.md`](../../specs/SPEC-17-filtro-estado.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-12-10). Completadas: 6/6 tareas. Corrección completada

Cada tarea termina con:
- `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde;
- la verificación indicada, con la API en marcha y la base sembrada de COR-07 de la API;
- un solo commit en la rama `filtro-estado`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas unitarias | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Contrato y reglas de la URL | Completada | ✅ | ✅ | ✅ | ✅ |
| T2. Selector "Estado" en `FilterBar` | Completada | ✅ | ✅ | ✅ | ✅ |
| T3. Listados de personas | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. Cursos, aulas y filtros de `V-28` | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. Limpieza y documentos | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. Verificación manual y cierre | Completada | ✅ | ✅ | ✅ | ✅ |

**Estados de tarea:**
- **Pendiente:** no se ha empezado.
- **En progreso:** se está trabajando en ella.
- **Implementada:** el código está hecho, pero falta alguna columna o la revisión del usuario.
- **Bloqueada:** no puede avanzar; se indica el motivo debajo de la tabla.
- **Completada:** todas las columnas en ✅, ➖ o ⏳.

**Columnas:** ✅ hecho · ⬜ pendiente · ➖ no aplica · ⏳ parte diferida a otro módulo (anotada en sus tareas)

## Verificaciones heredadas

Ninguna: el mapa no tiene verificaciones heredadas.

## Detalle

### T1. Contrato y reglas de la URL
- Acceptance:
  - `schema.d.ts` regenerado con `pnpm api:types`. El diff solo trae los cinco `IncluirInactivos?: boolean` → `Estado?: EstadoFilter`, el esquema `EstadoFilter` y lo nuevo de RF-61 (la ruta `/api/v1/periodos/{id}/cambios-estado/{proceso}`, `ProcesoCambioEstado` y sus esquemas).
  - `models.ts`: el alias `EstadoFilter`.
  - `ListParams` agrega `estado?: EstadoFilter`. `incluirInactivos` se queda, con un comentario de que se quita en T5. `OfertaFilters` y `PeriodosFilters` omiten también `estado`.
  - `list-query.ts`: `ESTADOS` y `toEstado`, como en el Code Style de la spec.
  - Las pruebas de los cinco clientes (`administradores`, `estudiantes`, `profesores`, `cursos` y `aulas`) y de `pagination.spec.ts` usan `estado`, y comprueban que la petición lleva `estado=Inactivos`.
  - El comentario de `grupos-api.ts` habla de `estado`.
- Verify:
  - `pnpm api:types` dos veces seguidas no deja diferencias en git.
  - `list-query.spec.ts`: `Inactivos` y `Todos` se aceptan; `Activos`, vacío, `inactivos`, `foo` y `7` dan `undefined`.
  - Prueba de tipos en `models.spec.ts`: `EstadoFilter` es `'Activos' | 'Inactivos' | 'Todos'`.
  - Se anota la carga inicial, como punto de partida.
- Files: `src/app/api/schema.d.ts`, `models.ts`, `models.spec.ts`, `pagination.ts`, `pagination.spec.ts`, `oferta-api.ts`, `periodos-api.ts`, `grupos-api.ts`, las cinco `*-api.spec.ts`, `src/app/shared/ui/paginated-list/list-query.ts` y `list-query.spec.ts`
- **Resultado (2026-12-10):**
  - `schema.d.ts` regenerado; `pnpm api:types` dos veces seguidas da el mismo archivo. El diff es el esperado: 204 líneas nuevas y 5 quitadas, las cinco `IncluirInactivos?: boolean`, que pasan a `Estado?: components['schemas']['EstadoFilter']`. Lo demás es RF-61 (la ruta de cambios de estado, `ProcesoCambioEstado` y sus esquemas).
  - `EstadoFilter` en `models.ts`, con su prueba de tipos. `ListParams.estado`; `incluirInactivos` queda con un comentario hasta T5. `OfertaFilters` y `PeriodosFilters` omiten los dos.
  - `ESTADOS` y `toEstado` en `list-query.ts`, con las pruebas escritas antes (fallaron por no existir y luego pasaron). La prueba de `toParams` con booleanos ya no usa `incluirInactivos`, y una nueva pasa `estado`.
  - Las pruebas de los cinco clientes envían `estado: 'Inactivos'` y comprueban `estado=Inactivos` en la petición.
  - **Carga inicial de partida:** 513,71 kB (131,85 kB comprimida), igual que al cerrar `sistema`.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (150 archivos, 1724 pruebas) y `pnpm build` en verde. Verificación manual: la regeneración contra la API en marcha.

### T2. Selector "Estado" en `FilterBar`
- Acceptance:
  - `FilterBar` agrega `showEstado`, `estado` y `estadoChange` (decisión 1 de la spec): un `mat-select` con el rótulo "Estado" y las opciones Activos, Inactivos y Todos (`ESTADOS`), después de los filtros proyectados y antes de "Limpiar filtros". Sin `estado`, muestra Activos; elegir Activos emite `undefined`.
  - La casilla "Incluir inactivos" (`showInactive`, `inactive`, `inactiveChange`) sigue, sin cambios, hasta T5.
  - El ancho del selector es el del filtro de nivel de `V-20`; por debajo de 600 px, uno debajo del otro.
  - El comentario de la clase describe el selector.
  - El ejemplo del listado en `/componentes` (`list-example.ts`) usa el selector y `?estado=` en su URL, y filtra sus datos locales por Activos, Inactivos o Todos.
- Verify:
  - `filter-bar.spec.ts`: sin `showEstado` no hay selector; con él, muestra el estado aplicado (Activos sin valor); elegir Inactivos emite `'Inactivos'` y elegir Activos emite `undefined`.
  - Manual en `/componentes`: el selector en los modos claro y oscuro, en escritorio y a 360 px, con el foco visible y el rótulo leído por el lector de pantalla.
- Files: `src/app/shared/ui/filter-bar/filter-bar.ts`, `filter-bar.html`, `filter-bar.scss`, `filter-bar.spec.ts`, `src/app/core/pages/component-catalog/examples/list-example.ts`
- **Resultado (2026-12-10):**
  - `FilterBar`: `showEstado`, `estado` y `estadoChange`, con un `mat-select` "Estado" (`.estado`, 12rem como el nivel de `V-20`; `auto` en grilla y por debajo de 600 px). Las opciones salen de `ESTADOS`. Elegir Activos emite `undefined`. La casilla sigue hasta T5.
  - Tres pruebas nuevas: el selector solo con `showEstado` y después de los filtros proyectados; el valor aplicado (Activos sin valor, Todos); las tres opciones en orden, y elegir Activos emite `undefined`. El valor del `mat-select` aparece después de `whenStable()`, cuando ya tiene sus opciones.
  - El ejemplo de `/componentes` usa `?estado=` con `toEstado` y filtra sus 46 estudiantes (7 inactivos) por Activos, Inactivos o Todos.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (150 archivos, 1727 pruebas) y `pnpm build` (513,71 kB, sin cambios) en verde.
  - Revisado por el usuario en `/componentes` (2026-12-10), sin cambios.

### T3. Listados de personas
- Acceptance:
  - `persona-params.ts`: `PersonaQuery.estado`, `toPersonaFilters` con `toEstado` y `toPersonaQueryParams` con `estado: filters.estado ?? null`. Sin `incluirInactivos`.
  - `V-11`, `V-14` y `V-17`: el `input` `estado` en lugar de `incluirInactivos`; `applyEstado` (vuelve a la página 1) en lugar de `applyInactive`; `filtered` es verdadero si hay estado; "Limpiar filtros" lo quita. La plantilla usa `showEstado`, `[estado]` y `(estadoChange)`.
- Verify:
  - `persona-params.spec.ts`: de la URL a los filtros y de vuelta; un valor inválido y `Activos` se ignoran; `?incluirInactivos=true` no llega a los filtros.
  - Las tres `*-list.spec.ts`: `?estado=Inactivos` llega a la petición; elegir un estado navega a la página 1; "Limpiar filtros" quita `estado` de la URL.
  - Manual con la API: en `V-14`, Activos + Inactivos = Todos (con la semilla de COR-07: 27 + 3 = 30); lo mismo en `V-11` y `V-17`. El filtro sobrevive a recargar y a volver atrás.
- Files: `src/app/features/personas/persona-params.ts`, `persona-params.spec.ts`, y `.ts`, `.html` y `.spec.ts` de `administrador-list`, `estudiante-list` y `profesor-list`
- **Resultado (2026-12-10):**
  - Las pruebas se escribieron antes: fallaron (`estado` no existía en `PersonaQuery`) y después pasaron.
  - `persona-params.ts` usa `toEstado`; ya no importa `toFlag` ni `toFlagParam`. Los tres listados tienen el `input` `estado` y `applyEstado`, y su plantilla usa `showEstado`.
  - Pruebas nuevas o cambiadas: Activos no queda en los filtros; un estado inválido se ignora; ida y vuelta con Todos; en `V-14` y `V-17`, elegir Inactivos navega a `?estado=Inactivos` (página 1), "Limpiar filtros" quita `estado` y una dirección con `?incluirInactivos=true` no llega a la API. `V-11` pasa `estado` a la API.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (150 archivos, 1730 pruebas) y `pnpm build` (513,71 kB) en verde.
  - Verificación manual con la API, hecha por el usuario (2026-12-10): Activos + Inactivos = Todos en `V-11`, `V-14` y `V-17`, la etiqueta "Inactivo" y el filtro al recargar y volver atrás. No se leen los user-secrets de la API, donde está la contraseña de las cuentas de prueba.

### T4. Cursos, aulas y filtros de `V-28`
- Acceptance:
  - `curso-params.ts` y `aula-params.ts`: `estado` con `toEstado`, solo para el administrador (supuesto 5 de `SPEC-11-catalogos`). Sin `incluirInactivos`.
  - `V-20` y `V-25`: como los de personas en T3; el selector, solo para el administrador.
  - `grupo-list.ts`: los selectores de curso y profesor buscan con `estado: 'Todos'`.
- Verify:
  - `curso-params.spec.ts` y `aula-params.spec.ts`: de la URL a los filtros y de vuelta; el profesor y el estudiante nunca llevan `estado`.
  - `curso-list.spec.ts` y `aula-list.spec.ts`: como en T3, y sin selector para el profesor.
  - `grupo-list.spec.ts`: los selectores de curso y profesor piden `estado=Todos`.
  - Manual con la API: un curso y un aula desactivados aparecen con Inactivos y con Todos, con la etiqueta "Inactivo", y se reactivan al terminar. Como profesor, `V-20` y `V-25` sin selector, y `?estado=Todos` se ignora. En `V-28`, el filtro de profesor ofrece el profesor inactivo de la semilla.
- Files: `src/app/features/catalogos/curso-list/*` y `aula-list/*` (`.ts`, `.html`, `.spec.ts` y `*-params`), `src/app/features/grupos/grupo-list/grupo-list.ts` y `grupo-list.spec.ts`
- **Resultado (2026-12-10):**
  - Las pruebas se escribieron antes: fallaron (`estado` no existía en `CursoQuery` ni en `AulaQuery`) y después pasaron.
  - `curso-params.ts` y `aula-params.ts` usan `toEstado` solo para el administrador. `V-20` y `V-25` tienen el `input` `estado`, `applyEstado` y `[showEstado]="isAdmin()"`. `V-28` busca cursos y profesores con `estado: 'Todos'`.
  - Pruebas nuevas o cambiadas: el selector solo para el administrador; `?estado=Todos` no llega a la API como estudiante o profesor; elegir Inactivos navega a `?estado=Inactivos` (página 1); "Limpiar filtros" lo quita; una dirección con `?incluirInactivos=true` no llega a la API; los estados por defecto o desconocidos se ignoran; `V-28` pide `estado=Todos`. En `V-20`, la prueba del selector apunta a `.estado`, porque el de nivel va antes.
  - Un comentario de `periodo-params.ts` hablaba de "Incluir inactivos": ahora dice "filtro de estado".
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (150 archivos, 1735 pruebas) y `pnpm build` (513,71 kB) en verde.
  - Verificación manual con la API, hecha por el usuario (2026-12-10): un curso y un aula inactivos con Inactivos y Todos, sin selector para el profesor y el estudiante, y el profesor inactivo en el filtro de `V-28`.

### T5. Limpieza y documentos
- Acceptance:
  - `ListParams` sin `incluirInactivos`; `FilterBar` sin la casilla (`showInactive`, `inactive`, `inactiveChange` y `MatCheckbox`); `list-query.ts` sin `toFlag` ni `toFlagParam`, con sus pruebas.
  - `docs/requerimientos.md`: RFF-11, RFF-18 y RUI-12 con el selector "Estado"; RFF-23 ("No hay filtro de estado activo o inactivo"); la línea de estado.
  - `docs/arquitectura.md`: §3.3 (`pagination.ts`), §3.4 (los nombres de la URL), §6.2 fila 2 (`FilterBar`) y §10.1 (el ejemplo pasa a `estado`).
  - Wireframes: el selector "Estado" en lugar de la casilla en `componentes.html`, `V-11`, `V-14`, `V-17`, `V-20` y `V-25`; la casilla sale de `V-23-periodos.html`.
- Verify:
  - `git grep -n incluirInactivos -- src docs` sin resultados (criterio 1). `git grep -n "Incluir inactivos"` solo en historiales.
  - `docs/wireframes/verificar-enlaces.sh` sin enlaces rotos, y los siete wireframes abiertos en el navegador.
- Files: `src/app/api/pagination.ts`, `src/app/shared/ui/filter-bar/*`, `src/app/shared/ui/paginated-list/list-query.ts` y su spec, `docs/requerimientos.md`, `docs/arquitectura.md`, siete archivos de `docs/wireframes/`
- **Resultado (2026-12-10):**
  - Código: `ListParams` sin `incluirInactivos`; `FilterBar` sin la casilla ni `MatCheckbox`; `list-query` sin `toFlag` ni `toFlagParam` (y sin sus pruebas); los `Omit` de oferta y periodos, solo con `estado`. Tres comentarios o textos que nombraban la casilla: el ejemplo de etiquetas de `/componentes` y la prueba de `V-23`, que ahora comprueba que no hay selector "Estado".
  - `docs/requerimientos.md`: RFF-11, RFF-18, RFF-23 y RUI-12, y la línea de estado. `docs/arquitectura.md`: §2.2 (`pagination.ts`; la tarea decía §3.3, pero la línea está en §2.2), §3.4, §6.2 fila 2 y §10.1, y la línea de estado.
  - Wireframes: el selector "Estado" en lugar de la casilla en `componentes.html`, `V-11`, `V-14`, `V-17`, `V-20` y `V-25`, con Activos en los estados normales y Todos en el de inactivos (que pasa a llamarse "Con el estado Todos"), el chip "Estado: Todos" y `estado` en los endpoints. `V-23` no tenía casilla, solo una nota de las decisiones, que ahora habla del filtro "Estado".
  - Criterio 1: `git grep incluirInactivos -- src docs` solo encuentra la línea de estado de la arquitectura (historial) y las cuatro pruebas de las direcciones viejas (supuesto 1 de la spec), que lo nombran a propósito.
  - `verificar-enlaces.sh`: sin enlaces rotos. `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (150 archivos, 1732 pruebas: salen las 3 de la casilla y de `toFlag`) y `pnpm build` (513,71 kB) en verde.
  - Wireframes revisados por el usuario en el navegador (2026-12-10).

### T6. Verificación manual y cierre
- Acceptance:
  - La tabla de verificación manual de la spec, completa:
    - COR-09: un `400` de un formulario se sigue mostrando en su campo o arriba del formulario.
    - C-02: los nombres de los periodos de prueba (`2026 - III CICLO`, el más largo) se ven completos en `V-23`, `PeriodoSelect` y la barra del periodo de `V-01`.
    - C-03: `V-37` y `V-38` con los 40 errores de prueba: paginación, filtros de origen, fechas, `traceId` y búsqueda, y el detalle con su stack trace.
    - Los cinco listados a 360 px y en modo oscuro.
  - `pnpm audit` sin hallazgos; la carga inicial, dentro de la meta de 550 kB.
  - La versión sube a `1.1.0` en `package.json` (respuesta del usuario a la pregunta del plan, 2026-12-10).
  - Los 8 criterios de éxito, con su revisión al final de esta tarea; spec, este archivo y el mapa cerrados (corrección completada, el PR lo abre el usuario).
- Verify: los comandos de cierre de `AGENTS.md` y la revisión de los criterios de éxito.
- Files: `package.json` (si se sube la versión), `tasks/17-filtro-estado/todo.md`, `specs/SPEC-17-filtro-estado.md`, `specs/mapa-modulos.md`
- **Resultado (2026-12-10):**
  - **`pnpm audit`:** encontró 3 avisos moderados nuevos en `css-what` 8.0.0 (GHSA-4x64-245j-54h4, GHSA-2xp8-p559-r942 y GHSA-9j36-46c5-8qff), una dependencia del build (`@angular/build` → `beasties` → `css-select`), no del código que llega al navegador. Por decisión del usuario, `pnpm update css-what` la pasa a 8.1.0, dentro del rango `^8.0.0` que ya piden, publicada el 2026-12-02 (cumple `minimumReleaseAge`). Solo cambia `pnpm-lock.yaml`. Después, `pnpm audit` sin hallazgos. Los avisos de dependencias pares que muestra pnpm ya estaban (`openapi-typescript` pide TypeScript 5, y otros).
  - **Versión:** `1.1.0` en `package.json`.
  - **COR-09:** `POST /api/v1/estudiantes/registro` con `{}` responde `400` con `Content-Type: application/problem+json` y el mismo cuerpo de antes (`errors` por campo). Sin cambios en el SPA: `HttpClient` interpreta como JSON el cuerpo de un error sin mirar el `Content-Type`, `toApiError` lo lee igual y ningún interceptor revisa el encabezado.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (150 archivos, 1732 pruebas) y `pnpm build` en verde. **Carga inicial:** 513,71 kB (131,85 kB comprimida), igual que al empezar, dentro de la meta de 550 kB.
  - **Verificación manual del usuario** (2026-12-10): los nombres de los periodos de prueba (`2026 - III CICLO`, el más largo) completos en `V-23`, el selector de periodo de `V-28` y la barra de `V-01` (C-02); `V-37` con los 40 errores de prueba, sus filtros y `V-38` con el stack trace (C-03); los listados a 360 px y en modo oscuro.

#### Revisión de los criterios de éxito

| # | Criterio | Resultado |
|---|---|---|
| 1 | Ningún `incluirInactivos` en `src/` ni en los documentos vivos, salvo el historial | ✅ Solo en la línea de estado de la arquitectura (historial) y en las cuatro pruebas de las direcciones viejas (supuesto 1), que lo nombran a propósito (T5) |
| 2 | En los cinco listados, solo activos, solo inactivos o todos, y Activos + Inactivos = Todos | ✅ Verificado por el usuario con la API (T3 y T4) |
| 3 | El estado en la URL sobrevive a recargar y volver atrás; Activos no aparece | ✅ Pruebas de los `*-params` y de los listados, y verificación del usuario (T3, T4) |
| 4 | Estudiante y profesor sin el selector en `V-20` y `V-25` | ✅ Pruebas y verificación del usuario (T4) |
| 5 | Los filtros de curso y profesor de `V-28` ofrecen los inactivos | ✅ Piden `estado=Todos`; el usuario vio el profesor inactivo (T4) |
| 6 | Un `400` de validación se sigue mostrando en su campo (COR-09) | ✅ El `400` llega como `application/problem+json` con el mismo cuerpo, y el SPA lo lee sin mirar el encabezado (T6) |
| 7 | `V-37` y `V-38` con los errores de prueba, y los periodos de prueba completos | ✅ Verificado por el usuario (T6) |
| 8 | Comandos de cierre y `pnpm audit` sin errores; carga inicial dentro de 550 kB | ✅ `pnpm audit` sin hallazgos después de `css-what` 8.1.0; 513,71 kB (T6) |

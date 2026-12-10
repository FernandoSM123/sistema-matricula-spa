# Spec: filtro-estado

Corrección transversal antes del módulo `cambios-estado`, como [`sesiones`](SPEC-07-sesiones.md). No es un módulo del [mapa](mapa-modulos.md). Lleva al SPA dos correcciones de la API:
- [COR-07](../../sistema-matricula-api/correcciones/COR-07-filtro-estado-y-datos-prueba.md), el filtro `estado` en lugar de `incluirInactivos` (C-01), y sus datos de prueba (C-02 y C-03).
- [COR-09](../../sistema-matricula-api/correcciones/COR-09-content-type-validacion.md), el `Content-Type` de los `400`.

Las dos están en `main` de la API (PR #18 y #19).

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Aprobada** | [Aprobado](../tasks/17-filtro-estado/plan.md) | [Aprobadas](../tasks/17-filtro-estado/todo.md) | 6/6 tareas completadas. Corrección completada |

**Historial:**
- 2026-12-10: v1 en revisión, en la rama `filtro-estado`. Parte de la revisión de SPEC-13, COR-07 y COR-09 de la API, pedida por el usuario, que decide (2026-12-10): esta corrección primero y RF-61 después, como módulo 11 `cambios-estado`; el estado se elige con un selector "Estado". La decisión 1 (nombres en `FilterBar`) y los supuestos esperan su aprobación.
- 2026-12-10: el usuario confirma que va como spec y no como corrección de `correcciones/`: necesita plan, varias tareas y decisiones de interfaz (decisión 9 del mapa).
- 2026-12-10: v1 aprobada por el usuario, con la decisión 1 (`showEstado`, `estado` y `estadoChange`) y los tres supuestos. Antes del plan, el usuario pide numerar las specs y las carpetas de tareas por orden de implementación: COR-SPA-01, en esta rama.
- 2026-12-10: [COR-SPA-01](../correcciones/COR-SPA-01-numeracion-specs.md) cerrada: esta spec pasa a `SPEC-17-filtro-estado.md`, y su plan y sus tareas irán en `tasks/17-filtro-estado/`.
- 2026-12-10: plan y tareas en revisión (6 tareas), con una pregunta: la versión al cerrar (recomendada `1.1.0`).
- 2026-12-10: plan y tareas aprobados; la versión al cerrar será `1.1.0`. T1 completada: los tipos con `EstadoFilter`, `ListParams.estado` y `toEstado` (513,71 kB). T2 completada: el selector "Estado" en `FilterBar`, revisado por el usuario en `/componentes`. T3 completada: `V-11`, `V-14` y `V-17` con el selector, verificados por el usuario con la API. T4 completada: `V-20` y `V-25` con el selector (solo el administrador) y los filtros de `V-28` con `estado=Todos`, verificados por el usuario. T5 completada: sin `incluirInactivos` ni la casilla, y los documentos y wireframes con el filtro "Estado".
- 2026-12-10: T6 completada: `pnpm audit` encontró 3 avisos moderados nuevos en `css-what` 8.0.0 (dependencia del build), resueltos por decisión del usuario con `pnpm update css-what` a 8.1.0, solo en el lockfile; COR-09 confirmado (`application/problem+json`, sin cambios en el SPA); la verificación manual del usuario (C-02, C-03, celular y modo oscuro). Se cumplen los 8 criterios de éxito (revisión al final de T6 en el `todo.md`). Versión `1.1.0`. Corrección completada, en la rama `filtro-estado`; el pull request a `main` lo abre el usuario.

## Objetivo

La API reemplazó el parámetro `incluirInactivos` (solo activos o todos) por **`estado`**, con los valores `Activos`, `Inactivos` y `Todos`; por defecto, `Activos` (RN-41). **El cambio rompe el contrato sin período de convivencia:** la API ignora un `incluirInactivos` que le llegue. Por eso, hoy en `main` la casilla "Incluir inactivos" de los cinco listados **no hace nada**: con ella marcada, el listado sigue mostrando solo los activos.

Con esta corrección, el administrador elige el estado en un selector "Estado" (Activos, Inactivos o Todos) en los cinco listados. Así puede ver **solo** los inactivos, por ejemplo para buscar a quién reactivar, que antes no podía.

**Usuarios:** el administrador, en `V-11` Administradores, `V-14` Estudiantes, `V-17` Profesores, `V-20` Cursos y `V-25` Aulas. Estudiante y profesor siguen viendo solo los activos en `V-20` y `V-25`, sin el selector (supuesto 5 de `SPEC-11-catalogos`).

**Contrato de la API** (COR-07 C-01):
- `GET /administradores`, `/estudiantes`, `/profesores`, `/cursos` y `/aulas` reciben `estado` = `Activos` | `Inactivos` | `Todos` (esquema `EstadoFilter`), sin distinguir mayúsculas. Sin `estado`, `Activos`.
- Un valor fuera del enum responde `400` (`?estado=foo`, `?estado=7`). En cursos, también un `nivel` fuera del enum.
- La búsqueda, `nivel`, el orden y la paginación no cambian.

### Alcance

1. **Tipos.** Regenerar `src/app/api/schema.d.ts` con `pnpm api:types`. Comparado con el actual, lo único que cambia de lo existente son los cinco `IncluirInactivos?: boolean`, que pasan a `Estado?: EstadoFilter`. El resto es lo nuevo de RF-61 (la ruta `/periodos/{id}/cambios-estado/{proceso}` y sus esquemas), que esta corrección no usa: lo usa `cambios-estado`. `models.ts` agrega el alias `EstadoFilter`.

2. **`api/`:**
   - `ListParams` cambia `incluirInactivos?: boolean` por `estado?: EstadoFilter`. `OfertaFilters` y `PeriodosFilters` quitan `estado` en lugar de `incluirInactivos` (no lo tienen).
   - Los cinco clientes no cambian: envían lo que reciben con `toParams`. Sus pruebas pasan a `estado`.
   - El comentario de `grupos-api.ts` ("no hay `incluirInactivos`") pasa a `estado`.

3. **`shared/ui/paginated-list/list-query.ts`:**
   - `ESTADOS`: los tres valores, en el orden del selector (Activos, Inactivos, Todos).
   - `toEstado(value)`: el valor de la URL si es uno de los tres (con `toOption`, como `nivel`), y `undefined` si no. `Activos` también da `undefined`: es el valor por defecto y no va en la URL ni en la petición.
   - Se quitan `toFlag` y `toFlagParam`: solo los usa `incluirInactivos`.

4. **`FilterBar`** (decisión 1):
   - La casilla "Incluir inactivos" pasa a un `mat-select` con el rótulo **"Estado"** y las opciones Activos, Inactivos y Todos, en el mismo lugar: después de los filtros proyectados y antes de "Limpiar filtros".
   - Entradas y salida: `showEstado` (en lugar de `showInactive`), `estado` (el aplicado; sin valor, Activos) y `estadoChange` (emite el valor elegido; Activos se emite como `undefined`).
   - El ancho del selector es el de los demás filtros de lista (`nivel` en `V-20`). Por debajo de 600 px, uno debajo del otro, como hoy.
   - Su ejemplo en el catálogo de componentes (`/componentes`, `list-example.ts`) pasa a `estado`, con la misma lógica (en el ejemplo, filtra los datos locales).

5. **Los cinco listados** (`V-11`, `V-14`, `V-17`, `V-20` y `V-25`):
   - La URL usa `?estado=Inactivos` o `?estado=Todos`; con Activos, no lleva el parámetro (§3.4 de la arquitectura: la URL sin los valores por defecto).
   - `persona-params.ts`, `curso-params.ts` y `aula-params.ts` leen y escriben `estado` con `toEstado`. En cursos y aulas, solo para el administrador, como hoy con `incluirInactivos`.
   - El componente cambia el `input` `incluirInactivos` por `estado`, `applyInactive` por `applyEstado` (que vuelve a la página 1) y `filtered` es verdadero si el estado no es Activos.
   - "Limpiar filtros" vuelve a Activos.
   - La etiqueta "Inactivo" de las filas no cambia (RUI-12, RUI-20).

6. **Filtros de curso y profesor de `V-28`** (`grupo-list.ts`): sus selectores con búsqueda piden hoy `incluirInactivos: true`, para encontrar también los cursos y profesores inactivos con grupos. Pasan a `estado: 'Todos'`. Sin este cambio, dejarían de ofrecer los inactivos. Los selectores de los formularios (`V-29`, `V-32`) no envían el parámetro y siguen ofreciendo solo los activos (RN-17).

7. **COR-09:** sin cambios de código. Los `400` de validación llegan ahora con `Content-Type: application/problem+json` en lugar de `application/json`. `HttpClient` interpreta el cuerpo como JSON sin mirar el encabezado, `toApiError` lo lee igual y ningún interceptor revisa el `Content-Type`. Se comprueba en la verificación manual: un `400` de un formulario sigue marcando su campo (`applyServerErrors`).

8. **COR-07 C-02 y C-03:** sin cambios de código.
   - Los periodos de prueba se llaman ahora `2026 - II CICLO` (en mayúsculas, por la normalización de la API): se revisa que el nombre más largo (`2026 - III CICLO`, 15 caracteres) se vea bien en `V-23`, en `PeriodoSelect` y en la barra del periodo de `V-01`.
   - La API siembra 40 errores de prueba, marcados con `[DATO DE PRUEBA]`: se recorren `V-37` y `V-38` con ellos (paginación, filtros de origen, fechas, `traceId` y búsqueda, y el detalle con su stack trace). En `sistema` no había errores sembrados.

9. **Documentos:**
   - `docs/requerimientos.md`: RFF-11, RFF-18 y RUI-12 ("Incluir inactivos" → selector "Estado" con Activos, Inactivos y Todos, en Activos por defecto); RFF-23 ("No hay filtro de inactivos" → "No hay filtro de estado activo o inactivo"); la línea de estado.
   - `docs/arquitectura.md`: §3.3 (`pagination.ts`, línea 103), §3.4 (los nombres de la URL, línea 264), §6.2 fila 2 (`FilterBar`) y §10.1 (el ejemplo `incluirInactivos` pasa a `estado`).
   - Wireframes, que son guía: el selector "Estado" en lugar de la casilla en `componentes.html`, `V-11`, `V-14`, `V-17`, `V-20` y `V-25`. `V-23-periodos.html` muestra la casilla aunque los periodos no se desactivan: se quita.
   - `specs/mapa-modulos.md`: el historial.

### Lo que no cambia
- Los listados de periodos, grupos, oferta, auditoría y errores: no tienen estado activo o inactivo.
- La etiqueta "Inactivo", las acciones Desactivar y Reactivar, y los formularios.
- La API: esta corrección no la toca (decisión 4 del mapa).

### Fuera de alcance
- **Las direcciones guardadas con `?incluirInactivos=true`:** se ignoran y muestran los activos, igual que la API (supuesto 1).
- **RF-61**, aunque sus tipos llegan con la regeneración: es el módulo `cambios-estado`.

## Tech Stack

Sin cambios ni dependencias nuevas. `MatSelect` ya se usa en los filtros de `V-20`, `V-28` y otros.

## Commands

```bash
pnpm api:types                   # con la API en marcha en http://localhost:5022
pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build
pnpm audit
pnpm start                       # verificación manual en http://localhost:5173
```

## Project Structure

```
src/app/api/schema.d.ts, models.ts, pagination.ts (+ spec), oferta-api.ts, periodos-api.ts, grupos-api.ts
src/app/api/{administradores,estudiantes,profesores,cursos,aulas}-api.spec.ts
src/app/shared/ui/paginated-list/list-query.ts (+ spec)
src/app/shared/ui/filter-bar/filter-bar.{ts,html,scss} (+ spec)
src/app/core/pages/component-catalog/examples/list-example.ts
src/app/features/personas/persona-params.ts (+ spec), {administrador,estudiante,profesor}-list/* (+ specs)
src/app/features/catalogos/{curso,aula}-list/* (+ specs y *-params)
src/app/features/grupos/grupo-list/grupo-list.ts (+ spec)
docs/requerimientos.md, docs/arquitectura.md, docs/wireframes/…, specs/mapa-modulos.md
```

## Code Style

```ts
// shared/ui/paginated-list/list-query.ts
/** Los valores del filtro `estado` (RN-41), en el orden del selector. */
export const ESTADOS: readonly EstadoFilter[] = ['Activos', 'Inactivos', 'Todos'];

/** El estado de la URL si es válido y no es el de por defecto (Activos); si no, ninguno. */
export function toEstado(value: string | undefined): EstadoFilter | undefined {
  const estado = toOption(value, ESTADOS);
  return estado === 'Activos' ? undefined : estado;
}

// features/personas/persona-params.ts
export function toPersonaQueryParams(filters: PersonaListFilters): Params {
  return toListQueryParams(filters, { estado: filters.estado ?? null });
}
```

```html
<!-- shared/ui/filter-bar/filter-bar.html -->
@if (showEstado()) {
  <mat-form-field class="estado">
    <mat-label>Estado</mat-label>
    <mat-select [value]="estado() ?? 'Activos'" (selectionChange)="selectEstado($event.value)">
      @for (option of estados; track option) {
        <mat-option [value]="option">{{ option }}</mat-option>
      }
    </mat-select>
  </mat-form-field>
}
```

`shared/` solo importa el tipo `EstadoFilter` de `api/` (§2.3).

## Testing Strategy

Vitest, junto a cada pieza (§9 de la arquitectura).

| Prueba | Casos |
|---|---|
| `list-query.spec.ts` | `toEstado`: `Inactivos` y `Todos` se aceptan; `Activos`, vacío, `inactivos` (minúsculas), `foo` y `7` dan `undefined` |
| `pagination.spec.ts` y las 5 `*-api.spec.ts` | La petición lleva `estado=Inactivos`, y no lleva `incluirInactivos` |
| `filter-bar.spec.ts` | Sin `showEstado` no hay selector; con él, muestra el estado aplicado (Activos sin valor); elegir Inactivos emite `'Inactivos'` y elegir Activos emite `undefined` |
| `persona-params.spec.ts`, `curso-params.spec.ts`, `aula-params.spec.ts` | De la URL a los filtros y de vuelta; un valor inválido se ignora; en cursos y aulas, el profesor y el estudiante nunca llevan `estado` |
| Las 5 `*-list.spec.ts` | `?estado=Inactivos` llega a la petición; elegir un estado navega a la página 1; "Limpiar filtros" quita `estado` de la URL; `?incluirInactivos=true` no llega a la petición |
| `grupo-list.spec.ts` | Los selectores de curso y profesor buscan con `estado=Todos` |

**Manual**, con la API en marcha y la base sembrada (COR-07 recrea la siembra):

| Caso | Resultado esperado |
|---|---|
| `V-14` sin filtro, con Inactivos y con Todos | Activos + Inactivos = Todos (con la semilla de COR-07: 27 + 3 = 30) |
| Lo mismo en `V-11` y `V-17` | Mismo comportamiento |
| `V-20` y `V-25` como administrador, después de desactivar un curso y un aula | El inactivo aparece con Inactivos y con Todos, con la etiqueta "Inactivo" |
| `V-20` y `V-25` como profesor y estudiante | Sin selector; `?estado=Todos` en la URL se ignora |
| Recargar, volver atrás y compartir el enlace con `?estado=Inactivos` | Se conserva el filtro |
| "Limpiar filtros" | Vuelve a Activos y quita `estado` de la URL |
| `V-28`, filtro de profesor | Ofrece también los profesores inactivos |
| Un `400` de un formulario (COR-09), por ejemplo un código de curso repetido con otra mayúscula o un dato que el cliente no valida | El error se ve en su campo o arriba del formulario, como antes |
| Los periodos de prueba en `V-23`, `PeriodoSelect` y `V-01` | El nombre completo, sin cortarse |
| `V-37` y `V-38` con los errores de prueba | Paginación, filtros y detalle funcionan |
| Celular (360 px) y modo oscuro | El selector se ve como los demás filtros |

## Boundaries

- **Siempre:** los mismos nombres que la API en la URL (`estado`), sin los valores por defecto; `estado` solo para el administrador en cursos y aulas; las reglas de §6.2 (filtros en la card, alineados a la izquierda).
- **Preguntar antes:** cambiar qué listados muestran el selector o su valor por defecto; traducir las direcciones viejas con `incluirInactivos`.
- **Nunca:** modificar la API; editar `schema.d.ts` a mano.

## Success Criteria

1. Ningún `incluirInactivos` en `src/` ni en los documentos vivos (requerimientos, arquitectura, wireframes), salvo el historial.
2. En los cinco listados, el administrador ve solo los activos, solo los inactivos o todos, y Activos + Inactivos = Todos.
3. El estado elegido está en la URL y sobrevive a recargar y volver atrás; Activos no aparece en la URL.
4. Estudiante y profesor no ven el selector en `V-20` y `V-25`.
5. Los filtros de curso y profesor de `V-28` siguen ofreciendo los inactivos.
6. Un `400` de validación se sigue mostrando en su campo (COR-09).
7. `V-37` y `V-38` funcionan con los errores de prueba, y los nombres de los periodos de prueba se ven completos.
8. `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit` sin errores; la carga inicial, dentro de la meta de 550 kB.

## Supuestos

1. **Las direcciones con `?incluirInactivos=true` no se traducen:** se ignoran, como hace la API, y muestran los activos. El SPA es el único cliente y nadie guardó enlaces fuera del proyecto.
2. **El selector muestra los valores tal como los da la API** (Activos, Inactivos, Todos), que ya son textos en español con mayúscula; no hace falta una tabla en `LABELS`.
3. **La URL solo acepta los valores exactos** (`Inactivos`, no `inactivos`), como `nivel` y los demás enums: lo que el SPA escribe siempre es exacto.

## Decisiones

Se aplican las decisiones del usuario del 2026-12-10 (historial). Además:

1. **Nombres en `FilterBar`: `showEstado`, `estado` y `estadoChange`.** `estado` es el parámetro de la API y, como `incluirInactivos` antes (§10.1), va con su nombre en español. Reemplazan a `showInactive`, `inactive` y `inactiveChange`, que no se conservan. La alternativa es `showStatus`, `status` y `statusChange`, en inglés como pieza técnica.

## Preguntas abiertas

Ninguna.

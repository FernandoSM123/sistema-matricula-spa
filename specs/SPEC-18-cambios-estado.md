# Spec: cambios-estado

Módulo `cambios-estado` del [mapa de módulos](mapa-modulos.md), el 11. Lleva al SPA el módulo [`cambios-estado` de la API](../../sistema-matricula-api/specs/SPEC-13-cambios-estado.md) (RF-61), que fija solo el contrato y deja el dashboard al SPA ("Fuera de alcance", último punto). Depende de `catalogos` (los periodos y `V-23`) y de `grupos` (los estados, `PeriodoSelect` y `V-30`).

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Completada** | [Aprobado](../tasks/18-cambios-estado/plan.md) | [Aprobadas](../tasks/18-cambios-estado/todo.md) | 5/5 tareas completadas |

**Historial:**
- 2026-12-10: v1 en revisión, en la rama `cambios-estado`. Parte de las decisiones del usuario del mismo día (mapa v2): una vista nueva, `V-39`, con RFF-42, a la que se llega desde una entrada del menú Académico y desde la acción "Cambiar estados" de cada fila de `V-23`. Cuatro preguntas abiertas.
- 2026-12-10: el usuario acepta las recomendaciones de las preguntas 1, 2 y 4 (decisiones 1 a 3). Queda abierta la pregunta 3.
- 2026-12-10: el usuario elige la opción A de la pregunta 3: el proceso que sugieren las fechas (decisión 4). v1 aprobada. Plan y tareas en revisión (5 tareas).
- 2026-12-10: plan y tareas aprobados (5 tareas).
- 2026-12-10: T1 completada: el wireframe de `V-39`, aprobado por el usuario, con "Cambiar estados" en `V-23` y la entrada del menú; `V-39`, RFF-42 y RF-61 en `docs/requerimientos.md`, también en §1.3 y RUI-07. En el vacío total no se muestra el aviso.
- 2026-12-10: T2 implementada: `CambiosEstadoApi`, los alias de `models.ts`, `todayIso()` en `shared/formatting` (los validadores lo importan) y `procesos.ts` (`PROCESOS`, `executeLabel`, `suggestProceso` y `toProceso`), con sus pruebas (513,84 kB). `executeLabel` con solo grupos a cancelar dice "Cancelar 2 grupos". La comprobación con la API en marcha queda para la revisión de T3.
- 2026-12-10: T3 completada, revisada por el usuario con la API, con lo que T2 también queda completada: la ruta, "Cambios de estado" en el menú con el ícono `published-with-changes`, "Cambiar estados" en `V-23`, `cambio-estado-params.ts`, `CambioEstadoTable` y `V-39` en solo lectura (514,64 kB). Además: el menú lateral marca solo la opción de la ruta más larga (`activeNavPath`), para que `/grupos/cambios-estado` no marque también "Grupos", y `formatLongDate()` en `shared/formatting` para la fecha de referencia.
- 2026-12-10: T4 completada, revisada por el usuario con la API: las casillas de la vista previa, el botón de ejecutar, la confirmación (reforzada con grupos a cancelar o con aviso), el resumen con los omitidos y "Actualizar la vista previa" ante `409 CONCURRENCIA`; `Banner` admite contenido debajo del texto (514,64 kB).
- 2026-12-10: T5 completada: `cambios-estado-api.ts` y la ruta de `V-39` en `docs/arquitectura.md` (§2.2 y §2.4), "RF-01..RF-61, RN-01..RN-52" en `AGENTS.md`, la versión `1.2.0`, `pnpm audit` sin hallazgos y la verificación manual del usuario (recarga y atrás, el `404` del periodo y los roles sin permiso). Se cumplen los 9 criterios de éxito (revisión al final de T5 en el `todo.md`). Carga inicial: 514,64 kB. Módulo completado, en la rama `cambios-estado`; el pull request a `main` lo abre el usuario.

## Objetivo

Al empezar y terminar cada etapa de un periodo, el administrador cambia el estado de todos sus grupos, uno por uno, desde `V-30` (RFF-26). Con decenas de grupos es lento y es fácil olvidar alguno. Con `V-39` **Cambios de estado**, el administrador elige un periodo y un proceso, ve en una **vista previa** qué grupos cambiarán, cuáles se cancelarán y cuáles no pueden cambiar (y por qué), quita los que no quiera incluir y **ejecuta** el cambio de todos juntos.

**Usuarios:** solo el administrador.

**Contrato de la API** (su `SPEC-13-cambios-estado`, RF-61):

| Proceso (`ProcesoCambioEstado`) | Origen → destino | Fecha de referencia | Aviso si hoy… | Excluidos |
|---|---|---|---|---|
| `Apertura` | Planificado → Abierto | `inicioMatricula` | …es anterior a `inicioMatricula` o posterior a `finMatricula` | Sin horarios |
| `Cierre` | Abierto → Cerrado | `finMatricula` | …es igual o anterior a `finMatricula` | — |
| `Inicio` | Cerrado → En curso | `inicioClases` | …es anterior a `inicioClases` | — |
| `Finalizacion` | En curso → Finalizado | `finClases` | …es anterior a `finClases` | — |

- `GET /periodos/{id}/cambios-estado/{proceso}` → `200` `CambioEstadoPreviewResponse`: `periodoNombre`, `estadoOrigen`, `estadoDestino`, `fechaReferencia`, `aviso` (texto o `null`) y tres listas de `CambioEstadoGrupoResponse` (`grupoId`, `nrc`, `cursoCodigo`, `cursoNombre`, `profesorNombre`, `modalidad`, `cupo`, `cuposOcupados` y, en `excluidos`, `motivo`), ordenadas por curso y NRC, sin paginación:
  - `aCambiar`: pasarán al destino.
  - `aCancelar`: solo en `Inicio`, los Cerrados sin matrículas activas, que pasarán a Cancelado.
  - `excluidos`: en el estado de origen pero no pueden cambiar (en `Apertura`, "El grupo no tiene horarios").
- `POST /periodos/{id}/cambios-estado/{proceso}` con `{ grupoIds }` (de 1 a 500, sin repetidos) → `200` `CambioEstadoResultResponse`: `cambiados` y `cancelados` (`grupoId`, `nrc`, `estadoNuevo`) y `omitidos` (`grupoId`, `nrc` o `null`, `motivo`). La API **vuelve a evaluar** cada grupo: el que ya no cumple se omite con su motivo, sin error. Todo o nada en un solo guardado; la auditoría registra cada grupo con el mismo identificador de operación (RN-42).
- Errores: `400` (proceso o `grupoIds` inválidos), `404` (periodo inexistente), `403` (otro rol) y `409` `CONCURRENCIA` (otro usuario modificó un grupo entre la carga y el guardado; nada cambia).
- **El aviso no bloquea:** la API ejecuta igual. Nada cambia solo por las fechas.

### Alcance

1. **Cliente de la API** (`api/`):
   - `CambiosEstadoApi` (`cambios-estado-api.ts`): `previewResource(params)` con `httpResource` (periodo y proceso; sin periodo, no pide nada) y `execute(periodoId, proceso, grupoIds)` con `HttpClient`.
   - El proceso va en la ruta en minúsculas (`apertura`), como en la documentación de la API, que no distingue mayúsculas.
   - Alias en `models.ts`: `ProcesoCambioEstado`, `CambioEstadoPreviewResponse`, `CambioEstadoGrupoResponse`, `CambioEstadoResultResponse` y `ExecuteCambioEstadoRequest`.

2. **Ruta y menú** (decisión 1):
   - `V-39` en `/grupos/cambios-estado`, en el área `grupos`, solo para el administrador (`rolGuard`). Va antes de `:id` en `grupos.routes.ts`.
   - **El estado de la vista en la URL** (§3.4): `?periodoId=<id>&proceso=<apertura|cierre|inicio|finalizacion>`. Los grupos elegidos no van en la URL: se reinician con cada vista previa.
   - Entrada **"Cambios de estado"** en el menú, sección Académico, después de "Grupos", con su ícono (decisión 3).
   - En `V-23`, la acción **"Cambiar estados"** en el menú de cada fila, entre "Ver grupos" y "Eliminar", que abre `V-39` con `?periodoId=<id>` (decisión 2 del mapa).

3. **`V-39` Cambios de estado** (RFF-42):
   - **Encabezado:** migas "Académico", título "Cambios de estado" y un subtítulo que explica que cada proceso avanza un paso a los grupos del periodo.
   - **Card de selección**, como la de filtros de los listados (§6.2):
     - **Periodo:** `PeriodoSelect` (sin "Todos"), que empieza en el de la URL o, sin él, en el vigente. Sin vigente ni periodo en la URL, pide elegir uno, como la grilla (RFF-29).
     - **Proceso:** cuatro opciones en orden, cada una con su transición y el ícono de su acción en `V-30`: "Abrir matrícula" (Planificado → Abierto, `lock-open`), "Cerrar matrícula" (Abierto → Cerrado, `lock`), "Iniciar clases" (Cerrado → En curso, `play`) y "Finalizar" (En curso → Finalizado, `flag`). Un `mat-button-toggle-group` en escritorio, que en celular pasa a una columna. El proceso inicial, si la URL no trae uno, lo sugieren las fechas del periodo (decisión 4).
   - **Vista previa** (`ContentState`, §6.2):
     - Una línea con el periodo, la transición (con `StatusBadge`) y la fecha de referencia ("Inicio de la matrícula: 1 de agosto de 2026"), con su rótulo según el proceso.
     - El **aviso** de la API, si lo hay, en un `Banner` de advertencia, con la aclaración "Puede ejecutarlo igual".
     - **"Grupos que pasarán a <destino>"** (`aCambiar`): una tabla con una casilla por fila, todas marcadas al cargar, y una casilla en el encabezado para marcar o desmarcar todas. Columnas: NRC (enlace a `V-30`), Curso (código y nombre), Profesor, Modalidad y Cupos (ocupados de total).
     - **"Grupos que se cancelarán"** (`aCancelar`, solo en Iniciar clases): igual, con la explicación "No tienen matrículas activas: se cancelan en lugar de iniciar (RF-61)". También se pueden desmarcar.
     - **"Grupos que no pueden cambiar"** (`excluidos`): sin casillas, con la columna Motivo. En Abrir matrícula, el enlace del NRC lleva a `V-30` para agregar horarios.
     - Las secciones vacías no se muestran. Si las tres están vacías: "No hay grupos en estado <origen> en este periodo." (estado vacío de RUI-13), sin acción.
     - En celular, cada tabla pasa a tarjetas (RUI-14), con la casilla en la tarjeta.
   - **Ejecutar:**
     - Un botón con el verbo y la cantidad elegida: "Abrir 12 grupos", "Cerrar 8 grupos", "Iniciar 10 grupos" (y "y cancelar 3" en Iniciar clases), "Finalizar 9 grupos". Deshabilitado sin grupos elegidos.
     - Pide confirmación (`ConfirmService`), que repite el periodo y la transición, la cantidad que cambia y, si la hay, la que se cancela, y aclara que no se puede volver al estado anterior. Con grupos a cancelar o con aviso, es la confirmación reforzada (`irreversible`) y repite el aviso.
     - La petición corre dentro de la confirmación (`run`), como en RFF-26. Con `409 CONCURRENCIA`, muestra el mensaje de la API y ofrece **"Actualizar la vista previa"** (`alternative`). Otros errores, según §3.5.
     - **Resultado:** un aviso de éxito ("Se abrieron 12 grupos") y, arriba de la vista previa, un resumen que queda hasta cambiar de periodo o de proceso: cuántos cambiaron, cuántos se cancelaron y la lista de los **omitidos** con su NRC y su motivo. Si hubo omitidos, el resumen es una advertencia. Después, la vista previa se vuelve a pedir: los grupos ejecutados ya no aparecen.
   - **Errores de la vista previa:** `404` (el periodo de la URL no existe): "El periodo que busca no existe", con el enlace a `V-23` (§2.5). Otros, según §3.5.
   - Dentro de `<main>`, el título y las secciones con sus encabezados; los botones y casillas con su nombre accesible ("Incluir el grupo 40123"); el foco no se pierde al volver a cargar la vista previa (§6.5).

4. **Documentos:**
   - `docs/requerimientos.md`: `V-39` en §3.6, RFF-42 en §4.6 (con lo de esta spec), el menú del administrador en §2.3, los dos endpoints en §7.1, RF-61 en §7.2, "RF-01…RF-61" en §1.2, una nota en RFF-26 de que el cambio en lote es RFF-42, y la línea de estado.
   - `docs/arquitectura.md`: `cambios-estado-api.ts` en §2.2 y la ruta en §2.4, si corresponde.
   - Wireframe de `V-39` (decisión 2).
   - `AGENTS.md`: "RF-01..RF-61".
   - `specs/mapa-modulos.md`: estado, historial y la decisión 2 hecha para `V-23`.

### Fuera de alcance

- **Cambios automáticos por fecha** y un recordatorio del proceso que toca: la API no los tiene (decisión del usuario en su spec).
- **Historial de procesos ejecutados.** Lo que hizo cada ejecución queda en la auditoría (`V-36`), con el mismo identificador de operación. El resultado de la API no trae ese identificador, así que no hay un enlace directo.
- **Cambiar estados en lote desde `V-28`** (elegir grupos del listado). La API solo ofrece el lote por periodo y proceso.
- **Retroceder estados o cancelar en lote** fuera de Iniciar clases: RF-47 y RF-61 no lo permiten.
- **Paginar la vista previa:** la API devuelve todos los grupos del periodo en el estado de origen (supuesto 5 de su spec).

## Tech Stack

Sin dependencias nuevas. `MatButtonToggle` y `MatCheckbox` son de Angular Material, que ya está instalado. Íconos nuevos: el de la decisión 3, en `public/icons/` (Material Symbols, como los demás).

## Commands

```bash
pnpm api:types                   # sin cambios esperados: los tipos de RF-61 llegaron en filtro-estado T1
pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build
pnpm audit
pnpm start                       # verificación manual en http://localhost:5173, con la API en marcha
```

## Project Structure

```
src/app/api/cambios-estado-api.ts (+ spec), models.ts
src/app/features/grupos/grupos.routes.ts
src/app/features/grupos/cambio-estado/            V-39
  cambio-estado.{ts,html,scss,spec.ts}
  cambio-estado-params.ts (+ spec)                periodoId y proceso de la URL
  procesos.ts (+ spec)                            los cuatro procesos: etiqueta, verbo, ícono, rótulo de la fecha
  cambio-estado-selection.ts (+ spec)             la selección de grupos y el texto del botón
src/app/features/catalogos/periodo-list/periodo-list.html (+ spec)   "Cambiar estados"
src/app/core/layout/nav-items.ts (+ spec), core/config/icons.ts, public/icons/ (decisión 3)
docs/requerimientos.md, docs/arquitectura.md, docs/wireframes/admin/V-39-cambios-estado.html (decisión 2), AGENTS.md
```

## Code Style

```ts
// features/grupos/cambio-estado/procesos.ts
/** Los cuatro procesos de RF-61, en el orden del flujo de RF-47, con lo que muestra V-39. */
export const PROCESOS: readonly ProcesoInfo[] = [
  { proceso: 'Apertura', path: 'apertura', label: 'Abrir matrícula', verb: 'Abrir', icon: 'lock-open', fecha: 'Inicio de la matrícula' },
  { proceso: 'Cierre', path: 'cierre', label: 'Cerrar matrícula', verb: 'Cerrar', icon: 'lock', fecha: 'Fin de la matrícula' },
  { proceso: 'Inicio', path: 'inicio', label: 'Iniciar clases', verb: 'Iniciar', icon: 'play', fecha: 'Inicio de clases' },
  { proceso: 'Finalizacion', path: 'finalizacion', label: 'Finalizar', verb: 'Finalizar', icon: 'flag', fecha: 'Fin de clases' },
];

// "Abrir 12 grupos"; en Iniciar clases, "Iniciar 10 grupos y cancelar 3".
export function executeLabel(info: ProcesoInfo, cambiar: number, cancelar: number): string { … }
```

## Testing Strategy

Vitest, junto a cada pieza (§9 de la arquitectura). Las reglas puras se escriben con las pruebas primero.

| Prueba | Casos |
|---|---|
| `cambios-estado-api.spec.ts` | `GET` y `POST` con el proceso en minúsculas en la ruta y `{ grupoIds }`; sin periodo, la vista previa no pide nada |
| `cambio-estado-params.spec.ts` | `periodoId` y `proceso` de la URL; valores inválidos se ignoran; ida y vuelta |
| `procesos.spec.ts` | El orden y la transición de los cuatro; `executeLabel` en singular y plural, con y sin cancelados; `suggestProceso` en cada límite de fechas (decisión 4) |
| `cambio-estado-selection.spec.ts` | Todos marcados al cargar; marcar y desmarcar uno o todos; la selección se reinicia con una vista previa nueva; los ids enviados son los de `aCambiar` y `aCancelar` elegidos |
| `cambio-estado.spec.ts` | Las tres secciones y las vacías ocultas; el vacío total; el aviso; el botón deshabilitado sin elegidos; la confirmación (normal y reforzada); el resultado con omitidos y la vista previa recargada; el `409 CONCURRENCIA` con "Actualizar la vista previa"; el `404` del periodo; la URL al cambiar de periodo y de proceso |
| `periodo-list.spec.ts` y `nav-items.spec.ts` | "Cambiar estados" con su enlace; la entrada del menú solo para el administrador |

**Manual**, con la API en marcha y la base sembrada (tiene grupos Planificados, Abiertos, Cerrados y Cancelados):

| Caso | Resultado esperado |
|---|---|
| Abrir matrícula del periodo futuro | Los Planificados con horario, marcados; los sin horario, en "no pueden cambiar" con su motivo y el enlace a `V-30`; el aviso de que la matrícula no empezó |
| Desmarcar uno y ejecutar | Solo los elegidos pasan a Abierto; el desmarcado sigue en la vista previa |
| Ejecutar otra vez el mismo proceso | Vista previa vacía: "No hay grupos en estado Planificado…" |
| Iniciar clases del periodo vigente | Los Cerrados con matrículas en "pasarán a En curso" y los sin matrículas en "se cancelarán"; la confirmación reforzada con la cantidad a cancelar |
| Un grupo cambia entre la vista previa y la ejecución (por ejemplo, se cierra desde `V-30` en otra pestaña) | El resultado lo lista como omitido, con su motivo |
| `V-23`, "Cambiar estados" | Abre `V-39` con ese periodo |
| Recargar y volver atrás | Se conservan el periodo y el proceso |
| `/grupos/cambios-estado?periodoId=99999` | "El periodo que busca no existe" |
| Profesor o estudiante en `/grupos/cambios-estado` | La página "sin permiso" (`V-09`); sin la entrada en el menú |
| `V-36` después de ejecutar | Un registro por grupo, con el administrador como autor |
| Celular (360 px) y modo oscuro | Tarjetas con casilla; los procesos en columna; colores de la paleta |

## Boundaries

- **Siempre:** el proceso y el periodo en la URL; la confirmación antes de ejecutar; los errores según §3.5; las reglas de §5.1 y §6.2 (card, alineación a la izquierda, densidad -1); los dos modos de la apariencia (decisión 8 del mapa).
- **Preguntar antes:** ejecutar sin confirmación; ocultar o bloquear un proceso por las fechas (la API decide que el aviso no bloquea); agregar dependencias o íconos fuera de la decisión 3.
- **Nunca:** modificar la API; cambiar estados desde el SPA sin pasar por RF-61 o RF-47; ejecutar procesos solos (temporizadores o al cargar la vista).

## Success Criteria

1. El administrador llega a `V-39` desde el menú y desde `V-23`, y el periodo y el proceso quedan en la URL.
2. La vista previa muestra los grupos a cambiar, a cancelar y excluidos, con el aviso cuando lo hay, y sin secciones vacías.
3. Solo se ejecutan los grupos elegidos, después de la confirmación; los cancelados solo en Iniciar clases y con la confirmación reforzada.
4. El resultado muestra cambiados, cancelados y omitidos con su motivo, y la vista previa se actualiza.
5. El `409 CONCURRENCIA` ofrece actualizar la vista previa, sin cambios en los grupos.
6. Profesor y estudiante no ven la entrada ni pueden usar la vista.
7. `V-39` funciona a 360 px y en los dos modos.
8. `V-39`, RFF-42 y RF-61 están en los requerimientos, con su wireframe (decisión 2).
9. `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit` sin errores; la carga inicial dentro de la meta de 550 kB, sin código de `V-39`.

## Supuestos

1. **Todos los grupos de `aCambiar` y `aCancelar` empiezan marcados.** Lo normal es ejecutar el proceso completo; quitar es la excepción (RF-61: "quita los que no quiera incluir").
2. **Se pueden desmarcar los grupos a cancelar en Iniciar clases.** Si se desmarcan, siguen Cerrados; la API los volverá a proponer en la próxima vista previa.
3. **Una sola petición por ejecución**, aunque un periodo tenga más de 500 grupos en un estado: el instituto tiene decenas por periodo (supuesto 2 de la spec de la API). Si se eligen más de 500, el botón se deshabilita y explica el límite.
4. **Las listas de la vista previa no se ordenan ni filtran en el SPA:** se muestran en el orden de la API (curso y NRC).
5. **El NRC enlaza a `V-30` en la misma pestaña.** Al volver atrás, la vista previa se pide de nuevo y la selección se reinicia.
6. **La versión sube a `1.2.0` al cerrar**, como acordó el usuario al cerrar `filtro-estado`.

## Decisiones

Se aplican las decisiones del usuario del 2026-12-10 (mapa v2: la vista `V-39`, el menú y la acción de `V-23`) y las decisiones 2, 3, 5, 7 y 8 del mapa.

1. **Ruta y área** (2026-12-10, pregunta 1): `/grupos/cambios-estado` en el área `grupos`.
2. **Wireframe primero** (2026-12-10, pregunta 2): `docs/wireframes/admin/V-39-cambios-estado.html` es la primera tarea, con sus estados, y el usuario lo revisa antes del código.
3. **Ícono del menú** (2026-12-10, pregunta 4): uno nuevo de Material Symbols, `published_with_changes` (`public/icons/published-with-changes.svg`).
4. **Proceso inicial** (2026-12-10, pregunta 3): si la URL no trae proceso, el que sugieren las fechas del periodo elegido, comparadas con hoy en la zona del instituto: desde `finClases`, Finalizar; desde `inicioClases`, Iniciar clases; después de `finMatricula`, Cerrar matrícula; antes, Abrir matrícula. Coincide con los avisos de la API: el proceso sugerido nunca trae aviso, salvo Abrir matrícula antes de `inicioMatricula`. El administrador puede cambiarlo, y el elegido queda en la URL. Al cambiar de periodo sin proceso en la URL, se vuelve a sugerir.

## Preguntas abiertas

Ninguna.

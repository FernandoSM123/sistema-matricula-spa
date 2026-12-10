# Plan: cambios-estado

Módulo `cambios-estado` del [mapa](../../specs/mapa-modulos.md), el 11. Spec: [`specs/SPEC-18-cambios-estado.md`](../../specs/SPEC-18-cambios-estado.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-12-10)

## Enfoque

Una vista nueva en un área que ya existe, con dos accesos. Primero el wireframe y los requerimientos, que el usuario revisa antes del código (decisión 2). Después, lo que no tiene vista. Al final, la vista en dos partes: primero lo que se consulta y después lo que se ejecuta.

1. **Qué se construye** (T1): el wireframe de `V-39` con sus estados, y `V-39`, RFF-42 y RF-61 en `docs/requerimientos.md`.
2. **Lo que no tiene vista** (T2): el cliente de la API, los alias de los tipos y las reglas puras de los procesos (el orden, la etiqueta del botón y el proceso sugerido por las fechas).
3. **`V-39`, la consulta** (T3): la ruta, el menú con su ícono, "Cambiar estados" en `V-23`, la selección de periodo y proceso en la URL, y la vista previa de solo lectura, con el aviso, las tres secciones, el vacío y los errores.
4. **`V-39`, la ejecución** (T4): las casillas, el botón, la confirmación, el resultado con los omitidos y el `409 CONCURRENCIA`.
5. **Cierre** (T5): la arquitectura, `AGENTS.md`, la verificación manual completa de la spec, la versión `1.2.0` y el mapa.

Las funciones puras (`procesos.ts`, `cambio-estado-params.ts`, la selección) se escriben con las pruebas primero. El cliente se prueba con `HttpTestingController`, la vista con `TestBed`, y todo se revisa contra el wireframe con la API en marcha.

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la revisión del usuario en escritorio y a 360 px, en los dos modos, con la API en marcha;
- un commit en la rama `cambios-estado` (decisión 5 del mapa).

## Decisiones de implementación

- **El wireframe** sigue a los de `admin/` (`V-23`, `V-30`): `data-wf-estados` con "Con datos (Abrir matrícula)", "Iniciar clases con cancelados", "Con aviso", "Vacío", "Resultado con omitidos", "Concurrencia", "Cargando", "Error" y "Periodo inexistente". Se agrega al índice de los wireframes y pasa `verificar-enlaces.sh`.
- **El cliente** (`api/cambios-estado-api.ts`), como `grupos-api.ts`:
  - `previewResource(params: () => { periodoId: number; proceso: ProcesoCambioEstado } | undefined)` con `httpResource` sobre `periodos/{id}/cambios-estado/{proceso en minúsculas}`.
  - `execute(periodoId, proceso, grupoIds)` con `HttpClient.post`, que devuelve el `Observable`, como las demás acciones.
- **Los procesos** (`features/grupos/cambio-estado/procesos.ts`): la tabla `PROCESOS` del *Code Style* de la spec, con el estado de origen y de destino, el verbo (`Abrir`) y el participio del aviso (`Se abrieron`). También:
  - `executeLabel(info, cambiar, cancelar)` para el botón.
  - `suggestProceso(periodo, hoy)` (decisión 4), con `hoy` como parámetro para probar cada límite.
  - `toProceso(value)` acepta el valor de la URL en minúsculas.
- **Hoy en la zona del instituto:** `shared/forms/validators.ts` ya tiene un `today()` privado. Se mueve a `shared/formatting` como `todayIso()`, que exporta, y los validadores lo importan de ahí, sin cambiar su comportamiento.
- **La URL** (`cambio-estado-params.ts`): `periodoId` (entero positivo) y `proceso` (uno de los cuatro, en minúsculas). La vista los recibe con `input()` (`withComponentInputBinding`).
  - Elegir periodo o proceso navega con `replaceUrl: false`, para que volver atrás regrese al anterior.
  - Sin `periodoId`, la vista usa el vigente sin escribirlo en la URL, como `V-28`.
  - Sin `proceso`, usa `suggestProceso` y tampoco lo escribe.
- **Los periodos del selector:** `PeriodosApi` con `pageSize: 100` y `vigenteResource()`, como `V-28`. Si el `periodoId` de la URL no está en la lista, la vista previa da `404` y se muestra "El periodo que busca no existe".
- **La selección** (`cambio-estado-selection.ts`): una clase pequeña con signals (`selected: Set<number>`), creada de nuevo con cada respuesta de la vista previa (supuesto 1). Ofrece `toggle(id)`, `toggleAll(ids)`, `allSelected(ids)`, `someSelected(ids)` y `ids()`, y el botón y las casillas del encabezado la leen.
- **Las tablas:** `mat-table` dentro de un componente del área, `CambioEstadoTable` (`features/grupos/cambio-estado/cambio-estado-table`), con `selectable` y `showMotivo`. No usa `PaginatedList`, porque no hay paginación (fuera de alcance de la spec). En celular, las filas pasan a tarjetas con la misma clase de §6.2 que usan los listados.
- **La confirmación:** `ConfirmService.confirm` con `run`, como RFF-26 en `grupo-actions.ts`:
  - `irreversible` cuando hay grupos a cancelar o aviso.
  - Con `409 CONCURRENCIA`, el error se muestra dentro de la confirmación (`ActionError`) y la vista ofrece "Actualizar la vista previa". `ConfirmOptions` tiene `alternative` y `errorHeading`, pero `alternative` se muestra siempre, no solo después de un error. En T4 se decide cuál de las dos piezas sirve sin cambiar `ConfirmDialog`; si ninguna sirve, se pregunta antes de cambiarlo.
  - El resultado se guarda en un signal `result`, que se borra al cambiar de periodo o de proceso. Después se llama a `preview.reload()`.
- **El ícono** `published-with-changes.svg`: Material Symbols Outlined, 24 px, como los demás de `public/icons/`, registrado en `core/config/icons.ts` (`IconName`).
- **La ruta** va en `grupos.routes.ts` antes de `:id`, con `rolGuard('Administrador')` y el título "Cambios de estado · Sistema de Matrícula".

## Riesgos

| Riesgo | Mitigación |
|---|---|
| La base sembrada no tiene grupos en todos los estados de origen | En T3 se consulta la vista previa de los cuatro procesos en cada periodo de prueba. Para probar la ejecución (T4) se usa un periodo futuro o Planificado, y se anota qué grupos cambiaron, porque la API no los devuelve a su estado anterior |
| Ejecutar en la verificación manual deja la base cambiada | Se avisa al usuario antes, y se puede volver a sembrar la base con el comando de la API (su `README`) |
| `mat-button-toggle-group` no se ajusta a 360 px | En celular pasa a `vertical` con un `@media`. Si no queda bien, se usa un `mat-select` y se anota |
| La carga inicial crece | Todo va en el área `grupos`, cargada en diferido. Solo el ícono y la entrada del menú van en el código inicial |

## Puntos de control

- Después de T1: el usuario aprueba el wireframe antes del código.
- Después de T3: la vista previa de los cuatro procesos contra la API, sin ejecutar nada.
- Después de T4: una ejecución real sobre la base sembrada.

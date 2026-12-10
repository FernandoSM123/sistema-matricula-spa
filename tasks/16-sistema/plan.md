# Plan: sistema

Módulo `sistema` del [mapa](../../specs/mapa-modulos.md), el último. Spec: [`specs/SPEC-16-sistema.md`](../../specs/SPEC-16-sistema.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-12-08)

## Enfoque

Tres vistas propias, un enlace en seis detalles de otras áreas y las verificaciones heredadas del final. Primero la auditoría, porque los errores enlazan a ella ("Ver cambios de esta operación"); después los errores; al final las mediciones y el cierre.

1. **Lo que no tiene vista** (T1, T2): los clientes de la API, las etiquetas nuevas, los datos de prueba, y las reglas puras de la auditoría (las entidades y la tabla de cambios).
2. **Auditoría:**
   - El área y `V-36` con su lista y sus filtros (T3).
   - Los registros expandidos, sus acciones y los avisos de filtro (T4).
   - "Ver historial de cambios" y "Ver historial de la cuenta" en los detalles (T5).
3. **Errores:** `V-37` (T6) y `V-38` (T7), con el recorrido de un error de correo hasta sus cambios.
4. **Verificaciones heredadas:** Lighthouse (T8) y Firefox y Safari (T9).
5. **Cierre** (T10), con la versión `1.0.0`.

Las funciones puras (los parámetros de cada lista en la URL, `toChangeRows`, el formato de cada valor, la vista de cada entidad, el texto de los avisos) se escriben con las pruebas primero. Las vistas se prueban con `TestBed`, los clientes con `HttpTestingController`, y todo se revisa a mano contra los wireframes con la API en marcha.

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial medida;
- la revisión de la vista contra su wireframe, en escritorio y a 360 px, en los dos modos, con la API en marcha;
- un commit en la rama `sistema` (decisión 5 del mapa).

## Decisiones de implementación

- **El área** (supuesto 1): `AREA_SEGMENTS.sistema = ['auditoria', 'errores']`, y en `app.routes.ts` la ruta con `matcher: firstSegmentIn(...)`, `canMatch: [rolGuard('Administrador')]` y `loadChildren`. Se copia la forma de `personas`, que ya es de un solo rol con `canMatch`.
- **Los parámetros en la URL**, como `grupo-params.ts`: `auditoria-params.ts` y `error-params.ts` convierten la query (`entidad`, `entidadId`, `usuarioId`, `accion`, `desde`, `hasta`, `operacionId`, `search`, `page`, `pageSize`; y `origen`, `traceId`…) en los filtros del cliente y al revés, descartando los valores inválidos (un `entidadId` sin entidad, una acción desconocida, una fecha mal escrita). La vista los recibe con `input()` gracias a `withComponentInputBinding()` y navega con `replaceUrl` solo en los cambios que no merecen una entrada en el historial, como `GrupoList`.
- **Las fechas de los filtros:** `mat-datepicker` con `AppDateAdapter` (§7.3), que ya entrega y recibe `yyyy-MM-dd` sin `new Date('yyyy-MM-dd')` (supuesto 9). `Desde` posterior a `Hasta` es un error del grupo de los dos campos, como `periodoDates`, y mientras exista no se navega.
- **El `400` de un filtro:** el error del `httpResource` llega como `ApiError` con `errors` por campo. Una función pura, `filterErrors(error, fields)`, toma el mensaje de cada filtro, buscando la clave sin distinguir mayúsculas (los parámetros se declaran con mayúscula inicial en el OpenAPI, y en T1 se comprueba qué clave devuelve la API). El campo lo muestra con `FieldError` y un `ErrorStateMatcher` que lo marca aunque no se haya tocado. La lista se reemplaza por "Corrija el filtro marcado para ver los resultados."
- **La lista de `V-36`** (supuesto 4): `mat-accordion multi` con un `mat-expansion-panel` por registro; la fila resumida va en `mat-expansion-panel-header` y la tabla de cambios en el contenido, que se crea al expandir (`matExpansionPanelContent`). `ContentState` envuelve la lista igual que en los listados, y `mat-paginator` va debajo, con `MatPaginatorIntl` de `provideMaterialDefaults()`. No usa `PaginatedList`, que es una tabla; §6.2 de la arquitectura anota la excepción.
- **Las entidades** (`audit-entities.ts`): una tabla `AUDIT_ENTITIES` con el nombre de la API (`Matricula`), su etiqueta ("Matrícula") y, si tiene vista, la función que da su ruta (`(id) => ['/estudiantes', id]`). Es la lista fija de B-03, ordenada por la etiqueta, y la usan el filtro, la fila resumida y "Abrir registro".
- **Los cambios** (`audit-changes.ts`, el *Code Style* de la spec): `AUDIT_PROPERTIES[entidad][propiedad] = { label, format }`, con `format` uno de `'text' | 'date' | 'dateTime' | 'time' | 'currency' | 'boolean' | 'id' | { label: LabelType }`. Los formateadores son los de `shared/formatting` (no los pipes), así `toChangeRows` devuelve texto listo y se prueba sin `TestBed`. `AuditChanges` (componente del área) solo dibuja las filas. "Valor protegido" se resuelve antes de cualquier formato.
- **Los avisos de filtro** (`auditFilterNotice(filters, state, firstItem)`, pura): devuelve el texto del aviso según los parámetros (registro, cuenta, operación o autor) y el nombre del estado de la navegación. Con más de uno, se muestran todos, uno por aviso. "Quitar el filtro" quita solo el suyo (con el registro, también la entidad).
- **El nombre en el estado de la navegación** (supuesto 2): `{ auditName: 'María Fernanda Quesada Rojas' }` en `routerLink` con `[state]`, como la marca "Nueva" de `matricula`. `AuditoriaList` lo lee con `Router.lastSuccessfulNavigation` al crearse, y lo descarta si cambian `entidad` o `entidadId`.
- **Los enlaces de los detalles** (T5): un `<a detailActions mat-stroked-button>` con el ícono `history`, en cada detalle, solo con `session.rol() === 'Administrador'` (las vistas de `personas` ya son solo del administrador, pero `V-22`, `V-27` y `V-30` no). Una función de `features/` (fuera de un área, como `toId`), `auditLink(entidad, id)`, arma los `queryParams`, para que las seis áreas no repitan los nombres de los parámetros; `sistema` no la importa de nadie ni nadie importa de `sistema`.
- **Copiar** (`V-38`): `Clipboard.copy()` del CDK, como `ActionError`, y `NotificationService.success()` con "Código copiado" o "Detalle copiado". Si `copy()` devuelve `false`, el aviso es "No se pudo copiar." (decisión de implementación, sin cambio de alcance).
- **El detalle técnico:** `<pre>` con `overflow: auto`, un alto máximo y `tabindex="0"` (para desplazarlo con el teclado) y `aria-label="Detalle técnico"`. El texto va con interpolación.
- **Lighthouse** (T8): el build de producción, servido desde `dist/` con compresión gzip en el puerto 5173 (el origen que permite el CORS de la API), con la API en marcha. Se mide `/oferta` (sin sesión) y una vista con listado y sesión (`/errores` o `/grupos`). El servidor estático se elige en el plan de T8 sin agregarlo al proyecto (`pnpm dlx`), como en `componentes`; si hace falta otra cosa, se pregunta.

## Componentes y orden

| # | Componente | Depende de | Notas |
|---|---|---|---|
| 1 | **Clientes de la API**, alias, `LABELS` (`motivoTemporal`, `origenRegistro`) y datos de prueba | — | Sin vista. Con la API en marcha: parámetros en minúscula, la clave del `400`, la forma real de `cambios` y lo que tiene `datos-prueba` |
| 2 | **Reglas de la auditoría:** `audit-entities.ts`, `audit-changes.ts` y `AuditChanges` | 1 | Pruebas primero; se ven en la vista en T4 |
| 3 | **Área y `V-36`:** rutas, filtros en la URL, la fila resumida, vacíos, el `400` | 1, 2 | Desde aquí "Auditoría" del menú abre la vista |
| 4 | **Registros expandidos:** la tabla de cambios, "Abrir registro", los filtros de fila y los avisos | 3 | §6.2 de la arquitectura: la excepción de `V-36` |
| 5 | **"Ver historial de cambios"** en los seis detalles y **"Ver historial de la cuenta"** en los tres de personas | 4 | Punto de verificación: la auditoría de punta a punta |
| 6 | **`V-37` Errores** | 1 | Reutiliza `filterErrors` y las fechas de T3 |
| 7 | **`V-38` Detalle de error** | 4, 6 | Punto de verificación: un error de correo hasta sus cambios |
| 8 | **Lighthouse** (verificación heredada de §8.3) | 1 a 7 | LCP y CLS; si el CLS pasa de 0,1, se decide antes de seguir |
| 9 | **Firefox y Safari** (verificación heredada de `nucleo`) | 1 a 7 | Recorrido del usuario con la lista de la tarea; las correcciones van en la misma tarea |
| 10 | **Cierre:** versión `1.0.0`, comandos, `pnpm audit`, criterios de éxito y documentos | 1 a 9 | Deja el PR listo y el mapa completo |

Nada se hace en paralelo: el proyecto lo construye una sola persona.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| Los parámetros de `/auditoria` y `/errores` no se aceptan en minúscula (el OpenAPI los declara con mayúscula inicial: `EntidadId`) | Se comprueba en T1 con la API en marcha, como en los módulos anteriores. Si falla, se detiene y se pregunta |
| La clave del `400` de un filtro no coincide con el nombre del parámetro (por ejemplo, `EntidadId` o `entidadId`) | Se comprueba en T1; `filterErrors` busca sin distinguir mayúsculas. Si es otra cosa, se detiene y se pregunta |
| `cambios` llega con otra forma que la de `SPEC-08-auditoria` (claves, `antes`/`despues`, formato de fechas) | Se revisan en T1 registros reales de las diez entidades. Una forma desconocida muestra el mensaje de la spec sin romper la lista |
| `datos-prueba` no tiene registros de auditoría de todas las entidades, ni errores | Se generan en T1 con las vistas: crear, editar y eliminar desde el administrador, matricular y retirar; un error de correo deteniendo smtp4dev. Un `500` real puede no ser posible: se anota |
| Una propiedad de la API sin etiqueta en `AUDIT_PROPERTIES` | Se muestra con su nombre; la prueba de T2 compara la tabla con las propiedades de `SPEC-08-auditoria`, y la revisión de T1 con las reales |
| `mat-expansion-panel` entra en la carga inicial, o la sube | Solo lo importa el área `sistema`. Se mide en cada tarea; la carga inicial no debería cambiar |
| La lista expandible no es accesible con el teclado o en lectores de pantalla | `mat-expansion-panel` ya da el botón con `aria-expanded`; se prueba Enter y Espacio, y que la operación abreviada lleve el valor completo para el lector |
| El detalle técnico desplaza la página a lo ancho a 360 px | `<pre>` con su propio desplazamiento y `min-width: 0` en la grilla; se revisa a 360 px en T7 |
| El CLS de una vista con listado pasa de 0,1 (en `componentes` dio 0,124) | Se mide en T8; si pasa, se busca la causa (por ejemplo, reservar el alto de `ContentState` mientras carga) y, si el arreglo toca la arquitectura, se pregunta |
| Firefox o Safari muestran un problema que exige cambiar la arquitectura | Se detiene y se pregunta; lo demás se corrige en T9 |
| El usuario no tiene un Safari a mano (escritorio con macOS o un iPhone) | Se pregunta en T9 cómo hacerlo; si no se puede, se anota en el cierre como pendiente, no como cumplido |
| La carga inicial pasa de 550 kB (513,02 kB al cerrar `matricula`) | Se mide en cada tarea; si se acerca a la meta, se decide antes de seguir |

## Puntos de verificación

- **Después de T1:** los dos endpoints filtran con sus parámetros en minúscula; se sabe la clave del `400` y la forma real de `cambios`; hay datos para revisar cada acción y cada entidad, y al menos un error.
- **Después de T5:** la auditoría de punta a punta: filtrar, expandir, abrir un registro, ver el autor y la operación, y llegar desde los seis detalles (también a la cuenta).
- **Después de T7:** un error de correo se encuentra por el código completo y por sus 32 caracteres, su detalle se copia y "Ver cambios de esta operación" muestra lo que sí se guardó.
- **Después de T9:** las verificaciones heredadas cumplidas o anotadas con su decisión.
- **Después de T10:** se cumplen los 14 criterios de éxito de la spec y el mapa queda completo.

## Fuera de este plan

- Lo que la spec deja fuera: el historial de los registros relacionados, filtrar por varias entidades o por el Sistema, marcar o eliminar errores, exportar, y las pruebas e2e.

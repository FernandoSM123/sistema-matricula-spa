# Tareas: sistema

Módulo `sistema` del [mapa](../../specs/mapa-modulos.md), el último. Spec: [`specs/SPEC-16-sistema.md`](../../specs/SPEC-16-sistema.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-12-08)

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la verificación indicada, en los dos modos (decisión 8 del mapa);
- un solo commit en la rama `sistema`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas unitarias | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Clientes de la API | Completada | ✅ | ✅ | ✅ | ✅ |
| T2. Reglas de la auditoría | Completada | ✅ | ✅ | ➖ | ✅ |
| T3. Área y `V-36` Auditoría | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. Registros expandidos y avisos | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. Historial desde los detalles | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. `V-37` Errores | Completada | ✅ | ✅ | ✅ | ✅ |
| T7. `V-38` Detalle de error | Completada | ✅ | ✅ | ✅ | ✅ |
| T8. Lighthouse | Completada | ✅ | ➖ | ✅ | ✅ |
| T9. Firefox y Safari | Completada | ✅ | ➖ | ✅ | ✅ |
| T10. Cierre | Completada | ✅ | ➖ | ✅ | ✅ |

**Estados de tarea:**
- **Pendiente:** no se ha empezado.
- **En progreso:** se está trabajando en ella.
- **Implementada:** el código está hecho, pero falta alguna columna o la revisión del usuario.
- **Bloqueada:** no puede avanzar; se indica el motivo debajo de la tabla.
- **Completada:** todas las columnas en ✅ o ➖.

**Columnas:** ✅ hecho · ⬜ pendiente · ➖ no aplica

## Verificaciones heredadas

Copiadas del [mapa](../../specs/mapa-modulos.md) al crear esta lista:

| Origen | Verificación | Tarea |
|---|---|---|
| `nucleo` | La aplicación funciona en las dos últimas versiones de Firefox y Safari, en escritorio y en celular. `nucleo` solo probó navegadores con Chromium (decisión 2 de `SPEC-05-nucleo`). Desde `apariencia`, también en modo oscuro: la paleta oscura, el modo recordado al recargar sin destello y el modo del sistema sin valor guardado (Safari en celular, con su `localStorage` más restringido) | T9 |
| `arquitectura` §8.3 | Lighthouse al cerrar: carga inicial de 550 kB o menos sin comprimir y LCP menor a 2,5 s, con el perfil de escritorio y el build de producción, sobre `dist/` servido como estático con compresión (no sobre `ng serve`). En `componentes` dio LCP 0,8 s con un CLS de 0,124, por los listados de ejemplo del catálogo: se mide también el CLS de una vista con listado | T8 |
| `componentes` | La carga inicial quedó en 513,02 kB al cerrar `matricula`, con la meta de 550 kB (§8.3). Cada módulo mide el build al cerrar y, si pasa de 550 kB, se decide antes de seguir | Cada tarea; T10 |

## Detalle

### T1. Clientes de la API
- Acceptance:
  - `api/models.ts`: alias de `RegistroAuditoriaResponse`, `RegistroErrorResponse`, `RegistroErrorDetailResponse`, `AccionAuditoria` y `OrigenError`.
  - `api/auditoria-api.ts` (nuevo): `AuditoriaApi.listResource(filters)`, con `AuditoriaFilters` (`page`, `pageSize`, `entidad`, `entidadId`, `usuarioId`, `accion`, `desde`, `hasta`, `operacionId`, `search`).
  - `api/errores-api.ts` (nuevo): `ErroresApi.listResource(filters)`, con `ErroresFilters` (`page`, `pageSize`, `desde`, `hasta`, `origen`, `traceId`, `search`), y `detailResource(id)`.
  - Los recursos con filtros `undefined` o un id `null` no piden nada; los parámetros vacíos no se envían.
  - `shared/formatting/labels.ts`: `motivoTemporal` (`CuentaNueva` → "Cuenta nueva", `Olvido` → "Olvido de contraseña", `ReenvioAdministrador` → "Reenvío del administrador") y `origenRegistro` (`RegistroPublico` → "Registro público", `Administrador` → "Administrador").
  - `src/testing/sistema.ts`: registros de auditoría de las tres acciones (con un autor y con el Sistema; con `"***"`, una fecha, un enum, un costo y un id), su página, errores de solicitud y de correo (uno sin usuario), su página y un detalle.
- Verify:
  - Pruebas con `HttpTestingController`: cada método con su URL y parámetros (sin los vacíos); sin filtros o con id `null`, nada. Las dos tablas nuevas de `LABELS`.
  - Con la API en marcha:
    - Los parámetros de `/auditoria` y `/errores` en minúscula filtran igual que con mayúscula inicial.
    - La clave de `errors` en el `400` de `entidadId` sin `entidad`, `entidad=Inexistente`, `desde > hasta` y un `traceId` inválido.
    - La forma real de `cambios` en registros de las diez entidades (se generan con las vistas si faltan), y las propiedades que traen, para la tabla de etiquetas de T2.
    - Un error de correo (smtp4dev detenido y "Reenviar temporal"), y si se puede provocar un `500`.
    - Si algo difiere de `SPEC-08-auditoria` o `SPEC-09-errores`, se detiene y se pregunta.
- Files: `src/app/api/models.ts`, `auditoria-api.ts`, `errores-api.ts` (+ sus `.spec.ts`), `src/app/shared/formatting/labels.ts` (+ `labels.spec.ts`), `src/testing/registros.ts`
- **Resultado (2026-12-08):**
  - Los alias, `AuditoriaApi.listResource` y `ErroresApi.listResource` y `getResource`. El detalle se llama `getResource`, no `detailResource`, como en los demás clientes. Sin filtros (`undefined`) o con un id `null`, no piden nada.
  - `LABELS`: `motivoTemporal` y `origenRegistro`.
  - Datos de prueba en `src/testing/registros.ts` (no `sistema.ts`, para que la regla de ESLint entre áreas no lo tome por la carpeta del área), con la forma de `cambios` de la API.
  - Pruebas: `AuditoriaApi` (2), `ErroresApi` (3) y las dos tablas de `LABELS`. 138 archivos, 1579 pruebas. Carga inicial 513,02 kB, sin cambios.
  - **Revisado en el código de la API** (`../sistema-matricula-api/src`):
    - Las claves de `errors` en el `400` son el nombre de la propiedad del validador, con mayúscula inicial: `Entidad`, `EntidadId` (también sin `entidad`), `UsuarioId`, `Hasta` (`desde > hasta`, en los dos listados), `OperacionId` y `TraceId`. `applyServerErrors` ya compara sin distinguir mayúsculas; `filterErrors` (T3) hará lo mismo.
    - `cambios` (`AuditRules`): claves en camelCase, enums como texto, `{ antes, despues }` en las modificaciones, `"***"` en `passwordHash` y `tempPasswordHash` con valor; sin `id`, `fechaCreacion`, `fechaModificacion`, `ultimoIngreso`, `securityStamp` ni `version`. Las propiedades de las diez entidades salen de `Domain/Entities` y se usan en T2.
  - **Pendiente, con la API en marcha:** la sesión de administrador desde la terminal quedó bloqueada por el control de permisos (pide leer la contraseña de user-secrets), así que faltan: los parámetros en minúscula (el enlace de modelos de ASP.NET no distingue mayúsculas, como en los módulos anteriores), un `400` real de cada filtro, registros reales de las diez entidades y un error de correo (smtp4dev detenido y "Reenviar temporal"). Se hacen en la revisión de T3, T4 y T6, con el usuario.
  - **Comprobado con la API en marcha (2026-12-08, revisión de T3 por el usuario):** los filtros en minúscula, el `400` en su campo y los registros reales expandidos. El error de correo se revisa en T6 y T7.

### T2. Reglas de la auditoría
- Acceptance:
  - `features/sistema/audit-entities.ts`: `AUDIT_ENTITIES` con las diez entidades de B-03 (nombre de la API, etiqueta y la ruta de su vista en las seis que la tienen), ordenadas por la etiqueta, y `auditEntity(nombre)` (una entidad desconocida devuelve su nombre como etiqueta y sin vista).
  - `features/sistema/audit-changes.ts`: `AUDIT_PROPERTIES` con las propiedades auditadas de las diez entidades (punto 3 de `SPEC-08-auditoria`, con lo visto en T1), sus etiquetas y su formato; `formatAuditValue` y `toChangeRows`, como en el *Code Style* de la spec y la decisión del plan.
  - `features/sistema/audit-changes/`: `AuditChanges`, que recibe `entidad`, `accion` y `cambios` y dibuja la tabla de dos o tres columnas (Propiedad, Valor anterior, Valor nuevo; o Propiedad y Valor), o "No se pueden mostrar los cambios de este registro.". Es una tabla HTML simple con encabezados (`th scope="col"`), no `PaginatedList`; a 360 px conserva sus columnas con el texto partido.
- Verify:
  - Pruebas (primero): modificación, creación y eliminación; etiquetas de cada entidad y una propiedad desconocida; cada formato (`DateOnly`, marca de tiempo, hora, moneda, enum, booleano, id, `null`, `"***"` en las tres acciones); `cambios` que no es objeto; una modificación sin `antes` y `despues`; las rutas de las seis entidades con vista y ninguna en las otras cuatro.
  - `AuditChanges`: las dos tablas y el mensaje.
  - Sin vista aún: se revisa en T4.
- Files: `src/app/features/sistema/audit-entities.ts`, `audit-changes.ts`, `audit-changes/` (+ sus `.spec.ts`)
- **Resultado (2026-12-08):**
  - `audit-entities.ts`: `AUDIT_ENTITIES` (la ruta del detalle como `path`), `auditEntity` y `auditRecordLink`, que devuelve `['/estudiantes', 12]` o `null`.
  - `audit-changes.ts`: `AUDIT_PROPERTIES` con las propiedades de las diez entidades, sacadas de `Domain/Entities` de la API (sin las que excluye `AuditRules`), y en el orden en que se muestran; `propertyLabel`, `formatAuditValue` y `toChangeRows`. Se agrega el formato `'number'` (capacidad, cupos, duración), con el separador de miles.
  - Decisiones de implementación, sin cambio de alcance:
    - Las filas van en el orden de `AUDIT_PROPERTIES` y las propiedades desconocidas al final: la API guarda `cambios` en `jsonb`, que reordena las claves.
    - Un `cambios` vacío (`{}`) cuenta como forma desconocida y muestra el mensaje.
    - En una modificación, un valor sin `antes` y `despues` se muestra como valor nuevo, con "—" como anterior.
    - Un valor con otro tipo que el de su formato (por ejemplo, un costo en texto), o de una propiedad desconocida, se muestra tal como llega: los números como texto, los booleanos como "Sí" o "No" y los objetos como JSON.
  - `AuditChanges`: una tabla HTML con `th scope="col"` y la propiedad como `th scope="row"`, `table-layout: fixed` y el texto partido (`overflow-wrap: anywhere`), para que a 360 px no desplace la página.
  - Pruebas: `audit-entities` (14), `audit-changes` (29) y `AuditChanges` (4). 141 archivos, 1626 pruebas. Carga inicial 513,02 kB, sin cambios.

### T3. Área y `V-36` Auditoría
- Acceptance:
  - `app.routes.ts`: `AREA_SEGMENTS.sistema` y la ruta del área con `matcher`, `canMatch: [rolGuard('Administrador')]` y `loadChildren`. `sistema.routes.ts`: `provideMaterialDefaults()` y las tres rutas con sus títulos (`V-37` y `V-38` caen en `V-10` hasta T6 y T7, o se agregan con su componente en esas tareas).
  - `features/sistema/auditoria-list/auditoria-params.ts`: la query de la URL ↔ `AuditoriaFilters`, descartando lo inválido.
  - `AuditoriaList` (`V-36`): encabezado, la card con `FilterBar` (en grilla) y los filtros de la spec (punto 3), con el id deshabilitado sin entidad y quitado al quitarla, y `Desde`/`Hasta` con el error del grupo; la lista en `mat-accordion`, con la fila resumida de cada registro (fecha y hora, acción, registro, autor o "Sistema", operación abreviada con tooltip), todavía sin expandir el contenido; `mat-paginator`; los vacíos con y sin filtros; el `400` en su campo con `filterErrors` y "Corrija el filtro marcado para ver los resultados."; filtros y página en la URL.
  - `filterErrors(error, fields)` en `features/sistema/filter-errors.ts`, que usará también `V-37`.
- Verify:
  - Pruebas: rutas (cada una con su título, el `canMatch`, cada ruta en `AREA_SEGMENTS.sistema`); `auditoria-params` (ida y vuelta, valores inválidos); `filterErrors` (con la clave de T1, sin distinguir mayúsculas, sin error); `AuditoriaList`: filtros en la URL y su lectura, el id y la entidad, `Desde` > `Hasta` sin pedir la lista, la fila resumida con autor y con "Sistema", los vacíos, el `400`, la página.
  - A mano, con la API: cada filtro y combinaciones; un `400` real; a 360 px la fila en una columna; recargar y volver atrás conservan los filtros. Como estudiante, `/auditoria` muestra `V-09` y el área no se descarga.
- Files: `src/app/app.routes.ts` (+ `.spec.ts`), `src/app/features/sistema/sistema.routes.ts` (+ `.spec.ts`), `auditoria-list/` (+ `auditoria-params.ts`), `filter-errors.ts` (+ sus `.spec.ts`)
- **Resultado (2026-12-08):**
  - `AREA_SEGMENTS.sistema = ['auditoria']` (`errores` se agrega en T6, con su vista) y la ruta del área con `canMatch: [rolGuard('Administrador')]`. `sistema.routes.ts` con `provideMaterialDefaults()` y `/auditoria`. Las pruebas de las rutas van en `app.routes.spec.ts`, como las de las demás áreas.
  - `auditoria-params.ts` y `date-filter.ts` (las fechas `yyyy-MM-dd` de los filtros, que usará también `V-37`): una entidad fuera de la lista fija, el id sin entidad, una acción desconocida o una fecha que no existe se descartan de la URL.
  - `filter-errors.ts`: el primer mensaje de cada filtro, sin distinguir mayúsculas en la clave; sin el de ningún filtro, el `detail`, que se muestra en lugar de "Corrija el filtro marcado…".
  - `AuditoriaList`: los filtros de la spec en la grilla de 3 columnas de `FilterBar` (Correo del autor, Entidad, Id del registro; Acción, Desde, Hasta; Operación), el encabezado de columnas (oculto a los lectores de pantalla y en celular) y la lista con `mat-expansion-panel`.
  - Decisiones de implementación, sin cambio de alcance:
    - Los filtros son `FormControl` sueltos que siguen a la URL, como los de curso y profesor de `V-28`: `MatInput` y `MatSelect` solo recalculan su estado de error si tienen un control.
    - "Desde" posterior a "Hasta" se navega igual (queda en la URL), pero no se pide la lista: se marca "Hasta" y se muestra "Corrija el filtro marcado…".
    - El id del registro que no es un número se marca en el cliente con el mensaje de la API ("El id del registro debe ser un número mayor que 0."), sin navegar.
    - El panel ya muestra la tabla de cambios al expandirse (`AuditChanges`); las acciones del registro y los avisos de filtro llegan en T4.
  - Pruebas: `auditoria-params` (6), `date-filter` (4), `filter-errors` (3), `AuditoriaList` (15) y 5 de rutas. 145 archivos, 1660 pruebas.
  - Carga inicial 513,70 kB (+0,68 kB): `rolGuard`, que antes solo usaban las rutas de las áreas diferidas, entra en `main` con el `canMatch` del área. Ningún archivo inicial tiene código de `mat-expansion-panel` ni de `V-36`; el área va en su chunk (`auditoria-list`, 45,35 kB).
  - Revisada por el usuario con la API en marcha (2026-12-08): la lista, los filtros, el `400`, 360 px, los dos modos y los demás roles.

### T4. Registros expandidos y avisos
- Acceptance:
  - El contenido de cada panel (creado al expandir): `AuditChanges` y las acciones "Abrir registro" (solo con vista), "Ver los cambios de este autor" (no con el Sistema) y "Ver toda la operación", que reemplazan los filtros por el suyo en la página 1.
  - Los avisos de filtro (`Banner` `info` con "Quitar el filtro"): registro (con y sin nombre en el estado), cuenta (`entidad=Usuario` con nombre), operación y autor (el correo del primer registro, o "el usuario #7"), con `auditFilterNotice`.
  - El vacío de una operación sin cambios ("Esta operación no dejó cambios." y su explicación).
  - El nombre del estado de la navegación se lee al crear la vista y se descarta al cambiar la entidad o el id.
  - `docs/arquitectura.md` §6.2: la excepción de `V-36`, una lista que se expande con las acciones dentro del panel (supuesto 4 de la spec).
- Verify:
  - Pruebas: `auditFilterNotice` (los cuatro avisos, con y sin nombre, con y sin resultados, varios a la vez); `AuditoriaList`: expandir muestra la tabla; las tres acciones y cuándo aparecen; los filtros de fila reemplazan los demás; "Quitar el filtro"; el vacío de la operación; expandir con Enter y Espacio.
  - A mano, con la API: un registro de cada acción expandido (una contraseña con "Valor protegido", un costo, fechas, un enum); "Abrir registro" de un registro existente y de uno eliminado (el detalle dice que no existe); "Ver toda la operación" de un cambio de grupo (cuatro registros); "Ver los cambios de este autor"; los avisos; a 360 px y en los dos modos.
- Files: `src/app/features/sistema/auditoria-list/` (+ `audit-filter-notice.ts`), `docs/arquitectura.md`
- **Resultado (2026-12-08):**
  - El panel expandido: `AuditChanges` y, debajo, "Abrir registro" (solo si la entidad tiene vista), "Ver los cambios de este autor" (no con el Sistema) y "Ver toda la operación". Las dos últimas reemplazan los filtros por el suyo, en la página 1 y con el mismo tamaño de página.
  - `audit-filter-notice.ts` (`auditFilterNotices` e `isOnlyOperacion`): los avisos del registro (con el nombre si el estado de la navegación es del mismo registro, así que se descarta al cambiar la entidad o el id), de la cuenta, de la operación y del autor. Cada uno es un `Banner` `info` con "Quitar el filtro"; el del registro quita la entidad y el id.
  - Con solo una operación filtrada, el vacío es "Esta operación no dejó cambios." con su explicación, en lugar del de los filtros.
  - Adelantado de T5: `features/audit-link.ts` (+ `.spec.ts`), porque define el estado que lee `V-36`. En T5 solo se usa desde los detalles.
  - `docs/arquitectura.md` §6.2: la excepción de `V-36`.
  - Pruebas: `auditFilterNotices` (9), `auditLink` (1) y 8 más de `AuditoriaList` (acciones, filtros de fila, avisos con y sin nombre, "Quitar el filtro", el vacío de la operación, Espacio). 147 archivos, 1677 pruebas. Carga inicial sin cambios (513,70 kB).
  - Revisada por el usuario con la API en marcha (2026-12-08).

### T5. Historial desde los detalles
- Acceptance:
  - `features/audit-link.ts` (fuera de un área, como `route-id.ts`): `auditLink(entidad, id, name)` arma `queryParams` y `state` del enlace.
  - "Ver historial de cambios" (`mat-stroked-button` con el ícono `history`, en `detailActions`) en `V-13`, `V-16`, `V-19`, `V-22`, `V-27` y `V-30`, solo para el administrador, con el nombre: la persona con su nombre completo, "ING-101 · Inglés conversacional I", "Aula A-101" y "Grupo 1007".
  - "Ver historial de la cuenta" en `V-13`, `V-16` y `V-19` (decisión 1), con `entidad=Usuario`, el `usuarioId` y el nombre de la persona.
  - En el orden de las acciones del encabezado, los enlaces del historial van después de "Editar" y antes de las acciones de estado, según el wireframe de cada detalle; a 360 px, las acciones siguen sin desplazar la página.
- Verify:
  - Pruebas: `auditLink`; en cada detalle, el enlace con su entidad, id y nombre, solo para el administrador (en `V-22`, `V-27` y `V-30`, no para el estudiante ni el profesor); "Ver historial de la cuenta" solo en los tres de personas. Las pruebas actuales de los seis detalles siguen pasando.
  - A mano, con la API (punto de verificación: la auditoría de punta a punta): desde cada detalle llega `V-36` con el aviso y el nombre; recargar quita el nombre; la cuenta de un estudiante después de desactivarlo y reactivarlo muestra los dos cambios de `activo`.
- Files: `src/app/features/audit-link.ts` (+ `.spec.ts`), los seis detalles en `personas/`, `catalogos/` y `grupos/` (`.html`, `.ts` y `.spec.ts`)
- **Resultado (2026-12-08):**
  - `audit-link.ts` se adelantó a T4.
  - En cada detalle, un `computed` `historial` arma los enlaces con `auditLink` (no crea objetos en cada ciclo de detección): en `V-22`, `V-27` y `V-30`, solo con `isAdmin()`. Son `mat-stroked-button` con el ícono `history`, que abren `/auditoria` con `queryParams` y `state`.
  - Nombres: el nombre completo de la persona, "EXC-110 · Excel para la oficina", "Aula B-201" y "Grupo 1001".
  - **Orden:** los enlaces van al final de las acciones del encabezado, después de "Eliminar", como en los seis wireframes. La aceptación decía "después de Editar y antes de las acciones de estado, según el wireframe", y los wireframes los ponen al final. El encabezado ya hace `flex-wrap`, así que a 360 px bajan de línea.
  - Pruebas: las listas de acciones del administrador de los seis detalles incluyen los enlaces, y cada detalle suma una prueba con la dirección y el estado de la navegación de cada enlace. Las pruebas del estudiante y del profesor (sin acciones en el encabezado, o solo "Matricular") siguen cubriendo que no los ven. 147 archivos, 1683 pruebas. Carga inicial sin cambios (513,70 kB).
  - Revisada por el usuario con la API en marcha (2026-12-08): la auditoría de punta a punta desde los seis detalles.

### T6. `V-37` Errores
- Acceptance:
  - `features/sistema/error-list/error-params.ts`: la query ↔ `ErroresFilters`.
  - `ErrorList` (`V-37`): encabezado; la card con el código de error primero (con su ayuda), origen, desde, hasta y la búsqueda; `PaginatedList` con las columnas de la spec ("—" sin ruta, "Sin sesión" sin usuario) y el menú con "Ver detalle" (`visibility`); los vacíos; el `400` en su campo con `filterErrors`; filtros y página en la URL. Los textos largos se parten.
  - La ruta `/errores` en `sistema.routes.ts`.
- Verify:
  - Pruebas: `error-params`; `ErrorList`: columnas, el menú, los filtros en la URL, `Desde` > `Hasta`, los vacíos, el `400` del código.
  - A mano, con la API: el error de T1 por su código completo y por sus 32 caracteres, por origen y por texto; un código inválido; a 360 px (tarjetas, sin desplazamiento horizontal), en los dos modos.
- Files: `src/app/features/sistema/error-list/` (+ `error-params.ts` y sus `.spec.ts`), `sistema.routes.ts` (+ `.spec.ts`)
- **Resultado (2026-12-08):**
  - `error-params.ts`: un origen desconocido o una fecha que no existe se descartan de la URL. El código va como se escribió, sin los espacios de los lados.
  - `ErrorList`: los filtros en la grilla de 3 columnas de `FilterBar` (Buscar, Código de error y Origen; Desde y Hasta). La tabla tiene las columnas de la spec: "—" sin ruta, "Sin sesión" sin usuario, y el tipo y la ruta en ancho fijo, partidos en cualquier punto. El menú lleva "Ver detalle", que apunta a `/errores/:id`: la ruta llega en T7. Tiene los dos vacíos, y el `400` y "Desde" > "Hasta" se manejan como en `V-36`, con `filterErrors`. El mensaje del código reemplaza su ayuda.
  - `/errores` en `sistema.routes.ts`, y `'errores'` en `AREA_SEGMENTS.sistema`. Las pruebas de las rutas van en `app.routes.spec.ts`, como en T3.
  - **El código de error queda segundo, no primero:** `FilterBar` siempre pone la búsqueda en la primera celda, como en todos los listados. El código va justo después.
  - **La "x" en los filtros de texto** (`docs/arquitectura.md` §5.1) va en el código de `V-37` y, como faltaba en T3, también en el id del registro y la operación de `V-36`. Al borrar quita el filtro, como la "x" de la búsqueda (con un `(click)` sobre `sm-clear-button`). Los controles avisan del valor que llega de la URL, para que la "x" aparezca con él.
  - Pruebas: `error-params` (6), `ErrorList` (10), 1 de `V-36` (las dos "x") y 3 de rutas. 149 archivos, 1703 pruebas. Carga inicial 513,71 kB (+0,01 kB, el segmento `errores`).
  - Revisada por el usuario con la API en marcha (2026-12-08). El código de error queda segundo, después de la búsqueda, sin cambiar `FilterBar`.

### T7. `V-38` Detalle de error
- Acceptance:
  - `ErrorDetail` (`V-38`), en `/errores/:id`: `DetailHeader` con la descripción, las migas y "Ver cambios de esta operación"; los datos del error; el código con "Copiar código"; el detalle técnico en `<pre>` con su desplazamiento y "Copiar detalle"; los avisos de copiar; el `404` con "Volver a Errores".
- Verify:
  - Pruebas: los datos de una solicitud y de un correo (sin ruta, sin usuario); el detalle como texto (un `<script>` en el detalle se ve como texto); los dos "Copiar" con su aviso y el fallo de `copy()`; el enlace con `operacionId`; el `404`.
  - A mano, con la API (punto de verificación): desde `V-37`, el error de correo; copiar el código y pegarlo en el filtro de `V-37`; "Ver cambios de esta operación" muestra los cambios guardados (o el vacío de la operación); un id que no existe; a 360 px el detalle largo no desplaza la página; en los dos modos.
- Files: `src/app/features/sistema/error-detail/` (+ `.spec.ts`), `sistema.routes.ts`
- **Resultado (2026-12-08):**
  - `ErrorDetail` en `/errores/:id`, con el título "Detalle de error · Sistema de Matrícula":
    - `DetailHeader` con la descripción, las migas "Errores / Detalle" y "Ver cambios de esta operación", que lleva a `/auditoria?operacionId=<traceId>`.
    - "Datos del error", con el código en ancho fijo y "Copiar código", y "Detalle técnico", con "Copiar detalle".
  - El detalle va en un `<pre>` por interpolación, con `overflow: auto` en las dos direcciones (hasta 24rem de alto) y `tabindex="0"`, para desplazarlo con el teclado.
  - Los dos "Copiar" usan `Clipboard` del CDK y `NotificationService.success()`. Si `copy()` falla, avisan "No se pudo copiar." (decisión del plan).
  - El `404` y el id inválido muestran "Este error ya no existe." con la explicación de los 90 días y "Volver a Errores".
  - Pruebas: `ErrorDetail` (9: solicitud, correo sin sesión, detalle como texto con `<script>`, los dos "Copiar", el fallo, el enlace, el `404` y dos ids inválidos) y 1 de rutas. 150 archivos, 1713 pruebas. Carga inicial sin cambios (513,71 kB).
  - Revisada por el usuario con la API en marcha (2026-12-08): el error de correo de punta a punta, copiar y filtrar, la operación, el `404`, 360 px y los dos modos.

### T8. Lighthouse
- Acceptance:
  - El build de producción servido desde `dist/` con compresión en `http://localhost:5173`, con la API en marcha (el comando queda anotado aquí).
  - Lighthouse, perfil de escritorio, ventana de incógnito: `/oferta` sin sesión, y una vista con listado y sesión (`/grupos` o `/errores`).
  - LCP menor a 2,5 s y CLS menor a 0,1 en las dos. Si el CLS no se cumple, se busca la causa y se propone el arreglo; si toca la arquitectura, se pregunta antes.
- Verify: los resultados (rendimiento, FCP, LCP, TBT, CLS, Speed Index) anotados aquí, y la carga inicial sin comprimir de `pnpm build`. Se quita la fila de Lighthouse del mapa si se cumple.
- Files: este archivo; los de la corrección, si hace falta
- **Resultado (2026-12-08):**
  - Build de producción (`pnpm build`): carga inicial de 513,71 kB sin comprimir (131,86 kB comprimida), dentro de la meta de 550 kB.
  - Servido con `pnpm dlx serve -s dist/sistema-matricula-spa/browser -l 5173`: gzip (comprobado con `Content-Encoding: gzip`) y la redirección de SPA (`-s`), sin agregarlo al proyecto. Hay que detener antes `pnpm start`, que ocupa el mismo puerto.
  - Lighthouse, perfil de escritorio, ventana de incógnito, medido por el usuario con la API en marcha:

    | Vista | FCP | LCP | TBT | CLS | Speed Index |
    |---|---|---|---|---|---|
    | `/oferta` (sin sesión) | 0,5 s | 1,0 s | 0 ms | 0,08 | 0,6 s |
    | `/errores` (administrador) | 0,5 s | 1,0 s | 0 ms | 0,017 | 0,5 s |

    El puntaje de rendimiento no se ve en las capturas; las cinco métricas están en verde.
  - LCP menor a 2,5 s y CLS menor a 0,1 en las dos: se cumple la verificación heredada de §8.3. El CLS de 0,124 de `componentes` lo causaban los listados de ejemplo del catálogo; en una vista real con listado es de 0,017. Se quita la fila del mapa.

### T9. Firefox y Safari
- Acceptance:
  - El usuario recorre la aplicación en las dos últimas versiones de Firefox y Safari, en escritorio y en celular, con esta lista:
    1. Visitante: `V-01` con filtros, el inicio de sesión, el olvido y el registro (las cards de acceso, con su degradado).
    2. Estudiante: `V-31`, matricular desde `V-01`, `V-34` con la grilla (escritorio) y la lista por día (celular).
    3. Profesor: `V-35` y los inscritos de `V-30`.
    4. Administrador: un listado con filtros y su menú de acciones, un formulario con fechas y horas (`V-24` o `V-29`), una confirmación, `V-36` expandiendo un registro y `V-38` con el detalle técnico y "Copiar".
    5. Modo oscuro: la paleta en las vistas anteriores; el modo recordado al recargar, sin destello; sin valor guardado, el modo del sistema (Safari en celular, con su `localStorage` restringido, incluida la navegación privada).
    6. La sesión: recargar conserva la sesión; una pestaña duplicada empieza sin sesión; cerrar sesión.
  - Lo que falle se corrige en esta tarea, con su prueba si aplica. Si exige un cambio de la arquitectura, se pregunta.
- Verify: el recorrido anotado aquí por navegador y dispositivo, con sus versiones. Se quita la fila de Firefox y Safari del mapa si se cumple; si un navegador no se pudo probar, se anota sin darlo por cumplido.
- Files: este archivo; los de las correcciones, si hacen falta
- **Resultado (2026-12-08):** el usuario hizo el recorrido de los seis puntos en Firefox y Safari, en escritorio y en celular, y no encontró fallas. No hizo falta ninguna corrección. No se anotaron las versiones exactas: el usuario probó las vigentes de cada navegador. Se quita la fila de Firefox y Safari del mapa.

### T10. Cierre
- Acceptance:
  - La versión sube a `1.0.0` (decisión 2), y `docs/arquitectura.md` §11.3 lo anota.
  - `pnpm install --frozen-lockfile`, `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`; la carga inicial anotada, sin el área `sistema`.
  - Se cumplen los 14 criterios de éxito de la spec.
  - Documentos: la spec, este archivo y el mapa (el módulo completado, 10/10, sin verificaciones heredadas y la decisión 2 hecha para `sistema`); `docs/arquitectura.md` y `docs/requerimientos.md` si algo cambió en la implementación.
- Verify: la tabla de criterios de éxito, uno por uno.
- Files: `package.json`, `specs/SPEC-16-sistema.md`, `specs/mapa-modulos.md`, `tasks/16-sistema/todo.md`, `docs/*`
- **Resultado (2026-12-08):**
  - Versión `1.0.0`; `docs/arquitectura.md` §11.3 lo anota.
  - `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde: 150 archivos, 1713 pruebas.
  - `pnpm audit`: "No known vulnerabilities found".
  - La carga inicial queda en 513,71 kB (131,86 kB comprimida), dentro de la meta de 550 kB: 0,69 kB más que al cerrar `matricula`, por `rolGuard` y los segmentos del área en `app.routes.ts`. Revisado con `--stats-json`: `main` y los 8 chunks que importa no tienen ningún archivo de `features/sistema` ni `audit-link.ts`; los chunks del área son diferidos. Se cumple y se quita la verificación de la carga inicial de `componentes`, que era para todos los módulos.
  - Documentos:
    - `docs/arquitectura.md`: §6.2, la excepción de `V-36` (T4), y §11.3, la versión.
    - `docs/requerimientos.md` no cambia.
    - La spec: el código de error de `V-37` va después de la búsqueda (T6).
    - El mapa: el módulo completado, sin verificaciones heredadas y con la decisión 2 hecha.
  - **Criterios de éxito de la spec:**
    1. ✅ `V-36`, `V-37` y `V-38` en sus rutas del área diferida, con `canMatch` del administrador; los demás roles van a `V-09` sin descargar el área (pruebas de las rutas; a mano en T3).
    2. ✅ El comando de cierre en verde; la carga inicial en 513,71 kB, sin el área `sistema`.
    3. ✅ Las pruebas de la estrategia: clientes (T1), reglas de la auditoría y `AuditChanges` (T2), `auditoria-params`, `date-filter` y `filter-errors` (T3), `auditFilterNotices` y `auditLink` (T4), los enlaces de los seis detalles (T5), `error-params` y `ErrorList` (T6), y `ErrorDetail` (T7).
    4. ✅ Con la API, `V-36` filtra por cada filtro, combinados, y por autor y operación desde una fila; los registros se expanden con su tabla de cambios y "Valor protegido" (T3, T4, revisados por el usuario).
    5. ✅ "Abrir registro" en las seis entidades con vista, y no en las otras cuatro (`auditRecordLink`, T2 y T4).
    6. ✅ "Ver historial de cambios" en los seis detalles y "Ver historial de la cuenta" en los tres de personas, solo para el administrador, con el aviso del registro (T5).
    7. ✅ `V-37` encuentra el error por el código completo y por sus 32 caracteres; `V-38` con sus datos, "Copiar" y "Ver cambios de esta operación"; el `404` (T6, T7, revisados por el usuario).
    8. ✅ El `400` en su campo, en `V-36` y `V-37` (`filterErrors`, T3 y T6).
    9. ✅ Filtros y páginas en la URL (pruebas de cada vista).
    10. ✅ Escritorio y 360 px, los dos modos y el teclado (Enter y Espacio en los registros): revisados por tarea por el usuario.
    11. ✅ Lighthouse: LCP 1,0 s; CLS 0,08 en `/oferta` y 0,017 en `/errores` (T8).
    12. ✅ Firefox y Safari, en escritorio y en celular, sin fallas (T9).
    13. ✅ `pnpm audit` sin hallazgos.
    14. ✅ Versión `1.0.0`; el mapa con los 10 módulos completados y sin verificaciones heredadas.

# Spec: sistema

Módulo `sistema` del [mapa de módulos](mapa-modulos.md), el último. Depende de `catalogos`, `personas` y `grupos` (y, a través de ellos, de `acceso`, `componentes`, `nucleo` y las correcciones [`sesiones`](SPEC-07-sesiones.md) y [`apariencia`](SPEC-14-apariencia.md)). Es un área de un solo rol, el administrador, protegida con `canMatch` (§2.5 de la arquitectura). No importa de ninguna otra área ni otras la importan: los enlaces "Ver historial de cambios" de los detalles solo navegan (§2.3).

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Completada** | [Aprobado](../tasks/16-sistema/plan.md) | [Aprobadas](../tasks/16-sistema/todo.md) | 10/10 tareas completadas |

**Historial:**
- 2026-12-08: v1 en revisión, en la rama `sistema`. Dos preguntas abiertas: el historial de la cuenta en `V-13`, `V-16` y `V-19` (pregunta 1) y la versión del cierre (pregunta 2).
- 2026-12-08: el usuario resuelve las dos preguntas con la opción recomendada: "Ver historial de la cuenta" en `V-13`, `V-16` y `V-19` (decisión 1) y la versión `1.0.0` (decisión 2). v1 aprobada. Plan y tareas en revisión (10 tareas).
- 2026-12-08: plan y tareas aprobados (10 tareas).
- 2026-12-08: T1 implementada (clientes de la API, `LABELS` y datos de prueba). La clave del `400` y la forma de `cambios` se revisaron en el código de la API; la comprobación con la API en marcha queda para las revisiones de T3, T4 y T6.
- 2026-12-08: T2 completada: las entidades auditadas, las etiquetas y los formatos de cada propiedad, y `AuditChanges`. Se ven en la vista en T4.
- 2026-12-08: T3 completada: el área `sistema` con `canMatch` y `V-36` con sus filtros en la URL y la lista que se expande, revisada por el usuario con la API (también la comprobación pendiente de T1, que queda completada).
- 2026-12-08: T4 completada: los registros expandidos con sus acciones, los avisos de filtro y el vacío de una operación; la excepción de `V-36` en `docs/arquitectura.md` §6.2. `audit-link.ts` se adelantó de T5.
- 2026-12-08: T5 completada: "Ver historial de cambios" en los seis detalles y "Ver historial de la cuenta" en los de personas, al final de las acciones del encabezado como en los wireframes.
- 2026-12-08: T6 completada: `V-37` Errores. El código de error va segundo, después de la búsqueda de `FilterBar`, como en todos los listados. La "x" de los filtros de texto se agregó también en `V-36`.
- 2026-12-08: T7 completada: `V-38` Detalle de error, revisado por el usuario con la API.
- 2026-12-08: T8 completada: Lighthouse (escritorio, `dist/` con gzip): LCP 1,0 s en `/oferta` y en `/errores`, CLS 0,08 y 0,017; carga inicial 513,71 kB.
- 2026-12-08: T9 completada: el recorrido en Firefox y Safari, en escritorio y en celular, sin fallas.
- 2026-12-08: T10 completada: versión `1.0.0`, los comandos de cierre y `pnpm audit` en verde, y los 14 criterios de éxito cumplidos. Módulo completado.
- 2026-12-11: [COR-SPA-02](../correcciones/COR-SPA-02-ajustes-interfaz.md), después del cierre: en `V-36`, el autor sin usuario es el texto "Sistema", sin la marca, que sale de `StatusBadge` (C-02); y las acciones de un registro expandido son botones de contorno (C-05).

## Objetivo

Construir las vistas técnicas del administrador: la auditoría de los cambios de datos (`V-36`), el registro de errores inesperados (`V-37`) y su detalle (`V-38`), y el enlace "Ver historial de cambios" en los detalles de las otras áreas. Así, cuando una persona reporta "me salió un error" con su código, el administrador lo encuentra, ve el detalle técnico y, con el mismo código, los cambios que sí se guardaron en esa operación. Cierra además las verificaciones heredadas que quedaron para el final: Firefox y Safari, y Lighthouse.

**Usuarios:**
- **Administrador:** el único que usa estas vistas. Consulta, sin modificar nada (RN-43; los errores no se marcan ni se eliminan, §1.3 de los requerimientos).
- **Estudiante y profesor:** no llegan al área (`canMatch`, `V-09`), ni ven "Ver historial de cambios" en `V-22`, `V-27` y `V-30`.

**Requerimientos que cubre:** RFF-39 a RFF-41. Reglas de interfaz: RUI-03 (el código que reporta el usuario), RUI-05 (única excepción, `V-38`), RUI-10 a RUI-14, RUI-16, RUI-19, RUI-21, RUI-22 (vistas técnicas), RUI-24. Backend: RF-57, RF-59, RN-42 a RN-45, RN-47, RN-49, consultas 11 y 12 ([`SPEC-08-auditoria`](../../sistema-matricula-api/specs/SPEC-08-auditoria.md), [`SPEC-09-errores`](../../sistema-matricula-api/specs/SPEC-09-errores.md)). Además, las verificaciones heredadas de `nucleo` (Firefox y Safari), de §8.3 (Lighthouse) y de `componentes` (la carga inicial), y la decisión 2 del mapa para `sistema`.

### Alcance

1. **Clientes de `api/`** (§3.3), con sus alias en `models.ts`. Parámetros en minúscula, como en los módulos anteriores:
   - `AuditoriaApi` (nuevo, `auditoria-api.ts`): `listResource(filters)` (`GET /auditoria`). `AuditoriaFilters` = `page`, `pageSize`, `entidad`, `entidadId`, `usuarioId`, `accion`, `desde`, `hasta`, `operacionId` y `search` (correo del autor).
   - `ErroresApi` (nuevo, `errores-api.ts`): `listResource(filters)` (`GET /errores`) y `detailResource(id)` (`GET /errores/{id}`). `ErroresFilters` = `page`, `pageSize`, `desde`, `hasta`, `origen`, `traceId` y `search`.
   - Alias: `RegistroAuditoriaResponse`, `RegistroErrorResponse`, `RegistroErrorDetailResponse`, `AccionAuditoria` y `OrigenError`. `cambios` llega como `JsonElement`; el SPA lo trata como `unknown` y lo lee con una función que comprueba su forma (punto 4), sin `any`.
2. **Rutas** (§2.4, §2.5): el área `sistema` en `app.routes.ts`, con `canMatch: [rolGuard('Administrador')]`, y en `sistema.routes.ts`, con `provideMaterialDefaults()` y el título de cada vista:

   | Ruta | Vista |
   |---|---|
   | `/auditoria` | `V-36` Auditoría |
   | `/errores` | `V-37` Errores |
   | `/errores/:id` | `V-38` Detalle de error |

   Las rutas no comparten prefijo, así que el área usa `matcher: firstSegmentIn(AREA_SEGMENTS.sistema)`, como `catalogos` y `personas`. Las dos entradas del menú ("Sistema": Auditoría y Errores) ya existen en `nav-items.ts`; dejan de caer en `V-10`.
3. **`V-36` Auditoría** (RFF-39):
   - **Encabezado:** "Auditoría" y "Los cambios de datos, del más reciente al más antiguo. Expanda un registro para ver qué cambió."
   - **Filtros** (`FilterBar`, en una grilla como `V-28`): Entidad (`mat-select` con "Todas" y la lista fija de B-03, con sus etiquetas: Administrador, Aula, Curso, Estudiante, Grupo, Horario, Matrícula, Periodo, Profesor, Usuario), Id del registro (deshabilitado hasta elegir una entidad, con la ayuda "Elija primero una entidad."; se aplica con Enter, RUI-12), Acción ("Todas", Creación, Modificación, Eliminación), Desde y Hasta (`mat-datepicker`, fechas locales, RUI-15), Operación y Correo del autor (la búsqueda, `search`). Quitar la entidad quita también el id.
   - **Avisos de filtro** (`Banner` informativo, con "Quitar el filtro"), según los parámetros de la URL:
     - Con `entidad` y `entidadId`: "Historial de cambios del registro Estudiante #12 (María Fernanda Quesada Rojas)." El nombre llega en el estado de la navegación desde el detalle; sin él (al recargar o con un enlace directo), "Historial de cambios del registro Estudiante #12." (supuesto 2).
     - Con `operacionId`: "Cambios de una operación: todos los registros que guardó una misma petición."
     - Con `usuarioId`: "Cambios hechos por sofia.mendez@correo.test." El correo es el del primer registro de la página; sin resultados, "Cambios hechos por el usuario #7." (supuesto 3).
   - **La lista** (supuesto 4): un registro por fila, expandible (`mat-accordion` con `mat-expansion-panel`, varios abiertos a la vez), dentro de la card de filtros, con `mat-paginator` (RUI-10). La fila resumida muestra Fecha y hora (`smDateTime`), Acción (`smLabel` `accionAuditoria`), Registro ("Matrícula #2047", con la etiqueta de la entidad), Autor (correo y rol del momento; sin autor, la marca "Sistema", RN-45) y Operación (los 8 primeros caracteres y "…", con el valor completo en un tooltip y para los lectores de pantalla). En celular, la fila resumida pasa a una columna.
   - **El registro expandido** (punto 4): la tabla de cambios y las acciones:
     - "Abrir registro", si la entidad tiene vista: Administrador (`V-13`), Estudiante (`V-16`), Profesor (`V-19`), Curso (`V-22`), Aula (`V-27`) y Grupo (`V-30`). Usuario, Periodo, Horario y Matrícula no tienen (supuesto 5). Un registro eliminado se abre igual: el detalle muestra que no existe (§2.5 de los requerimientos).
     - "Ver los cambios de este autor" (filtra por `usuarioId`), salvo si el autor es el Sistema.
     - "Ver toda la operación" (filtra por `operacionId`).
     Las dos últimas reemplazan los filtros de la URL por ese único filtro, en la página 1.
   - **Vacíos** (RUI-13): con filtros, "No hay resultados para los filtros aplicados." y "Limpiar filtros"; filtrado solo por una operación, "Esta operación no dejó cambios." / "Una operación que falla no guarda nada, así que un error inesperado no tiene cambios asociados."; sin filtros, "Todavía no hay cambios registrados."
   - **Filtro inválido** (`400`): el mensaje de la API en el campo del filtro (`entidad`, `entidadId`, `usuarioId`, `desde`, `hasta`, `operacionId`), y en lugar de la lista, "Corrija el filtro marcado para ver los resultados." (RFF-39). `Desde` posterior a `Hasta` se marca también en el cliente ("Debe ser igual o posterior a la fecha "Desde"."), sin pedir la lista.
   - Filtros y página en la URL (RUI-11), con los nombres de la API.
4. **Los cambios de un registro** (RFF-39, RN-44), la pieza `AuditChanges` del área y sus reglas puras en `audit-changes.ts`:
   - **Modificación:** una tabla de Propiedad, Valor anterior y Valor nuevo, con las propiedades que trae `cambios` (`{ "estado": { "antes": "Activa", "despues": "Retirada" } }`).
   - **Creación y eliminación:** una tabla de Propiedad y Valor.
   - **Etiquetas** de las propiedades, por entidad (`AUDIT_PROPERTIES`): por ejemplo `cuposOcupados` → "Cupos ocupados", `passwordHash` → "Contraseña", `tempPasswordHash` → "Contraseña temporal", `fechaLimiteRetiro` → "Límite de retiro", `usuarioId` → "Usuario". Cubre las propiedades auditadas de las diez entidades (punto 3 de `SPEC-08-auditoria`). Una propiedad desconocida se muestra con su nombre tal como llega, para que una entidad o propiedad nueva no rompa la vista.
   - **Formatos** (§5 de los requerimientos), por propiedad: fechas `DateOnly` con `smDate`; marcas de tiempo (`tempPasswordExpira`, `fechaCambioContrasena`) con `smDateTime`; horas (`horaInicio`, `horaFin`) con `smTime`; `costo` con `smCurrency`; los enums con `smLabel` (`rol`, `nivelCurso`, `modalidad`, `estadoGrupo`, `estadoMatricula`, `motivoRetiro`, `dia`, y dos tablas nuevas: `motivoTemporal` y `origenRegistro`); los booleanos "Sí" o "No"; los ids de otro registro (`grupoId`, `cursoId`, `usuarioId`, `creadoPorId`…) como "#5"; `null` como "—"; `"***"` como "Valor protegido" (RN-44); lo demás, como texto.
   - Un `cambios` con otra forma (por ejemplo, vacío o no objeto) muestra "No se pueden mostrar los cambios de este registro.", sin romper la lista.
5. **`V-37` Errores** (RFF-41):
   - **Encabezado:** "Errores" y "Los errores inesperados de la API y los correos que no se pudieron enviar, del más reciente al más antiguo."
   - **Filtros:** Código de error primero (después de la búsqueda, que `FilterBar` pone siempre en la primera celda: T6) (`traceId`, con la ayuda "Completo, como lo ve el usuario, o sus 32 caracteres centrales."; se aplica con Enter), Origen ("Todos", Solicitud, Correo), Desde, Hasta y la búsqueda (mensaje, tipo o ruta). El código se envía como lo escribe el usuario: la API lo normaliza.
   - **Lista** (`PaginatedList`): Fecha y hora, Origen (`smLabel` `origenError`), Descripción (la columna principal), Tipo de error, Método y ruta ("GET /api/v1/aulas", o "—" en los correos), Rol (`smLabel`, o "Sin sesión" si no hay usuario) y Acciones (menú de tres puntos con "Ver detalle", §6.2). Los textos largos (tipo, ruta) se parten sin desplazar la página a lo ancho.
   - **Vacíos:** sin filtros, "No hay errores registrados." / "Los errores se conservan 90 días."; con filtros, el de RUI-13.
   - **Filtro inválido** (`400`): como en `V-36` ("El código de error no tiene un formato válido." llega en el campo del código).
   - Filtros y página en la URL.
6. **`V-38` Detalle de error** (RFF-41):
   - **Encabezado** (`DetailHeader`): la descripción como título, las migas "Errores / Detalle" y la acción "Ver cambios de esta operación" (abre `V-36` con `operacionId`).
   - **Datos del error:** Fecha y hora, Origen, Tipo de error, Método y ruta (o "—"), Usuario ("Usuario #3 · Profesor", o "Sin sesión"; sin enlace, porque la API no dice a qué persona corresponde), Código de error (el `traceId`, en ancho fijo, con "Copiar código") y Mensaje.
   - **Detalle técnico:** el `detalle` en texto de ancho fijo (`<pre>`, con interpolación de texto, nunca `innerHTML`), con desplazamiento propio en las dos direcciones para que la página no se desplace a lo ancho en celular, y "Copiar detalle". Los dos "Copiar" usan `Clipboard` del CDK y avisan "Código copiado" o "Detalle copiado" (RUI-21).
   - **`404`** (no existe o ya se depuró, RN-49): "Este error ya no existe." / "Los errores se depuran a los 90 días, o el enlace no es válido." y "Volver a Errores", con `smNotFound` de `ContentState`.
7. **"Ver historial de cambios"** (RFF-40, decisión 2 del mapa): un botón de contorno en las acciones del encabezado (`detailActions`) de `V-13`, `V-16`, `V-19`, `V-22`, `V-27` y `V-30`, solo para el administrador, con el ícono `history`, que abre `/auditoria?entidad=<Entidad>&entidadId=<id>` con el nombre del registro en el estado de la navegación (supuesto 2): el nombre completo de la persona, "ING-101 · Inglés conversacional I", "Aula A-101" o "Grupo 1007". En los listados (menú de tres puntos) no se agrega. `V-13`, `V-16` y `V-19` llevan además "Ver historial de la cuenta" (decisión 1), que abre `/auditoria?entidad=Usuario&entidadId=<usuarioId>` con el aviso "Historial de cambios de la cuenta de María Fernanda Quesada Rojas (Usuario #58)." (sin el nombre al recargar: "Historial de cambios del registro Usuario #58.").
8. **`shared/` y `core/`:**
   - `LABELS` agrega `motivoTemporal` y `origenRegistro` (`shared/formatting`).
   - `StatusBadge` ya tiene la marca "Sistema", y `Banner` el tono `info` para los avisos de filtro; no cambian.
9. **Cierre** (el último módulo del mapa):
   - **La carga inicial:** se mide y queda en 550 kB o menos, sin el área `sistema` (verificación heredada de `componentes`, que se quita del mapa).
   - **Lighthouse** (verificación heredada de §8.3): con el perfil de escritorio, sobre `dist/` servido como estático con compresión. LCP menor a 2,5 s, y el CLS de una vista con listado (por ejemplo, `V-28` o `V-37`) menor a 0,1. Si el CLS no se cumple, se decide antes de cerrar.
   - **Firefox y Safari** (verificación heredada de `nucleo`): las dos últimas versiones, en escritorio y en celular, también en modo oscuro (la paleta, el modo recordado al recargar sin destello y el modo del sistema sin valor guardado, con el `localStorage` más restringido de Safari en celular). La hace el usuario, con una lista de recorrido que se deja en `tasks/16-sistema/todo.md`; los hallazgos se corrigen en el módulo.
   - Revisión manual de `V-36` a `V-38` y de los enlaces contra sus wireframes, en los dos modos (decisión 8 del mapa), en escritorio y a 360 px.
   - `pnpm audit` sin críticos ni altos, o anotados con su justificación.
   - La versión sube a `1.0.0` (decisión 2), y §11.3 de la arquitectura lo anota.
   - El mapa queda con los 10 módulos completados y sin verificaciones heredadas pendientes.
10. **Pruebas** (§9): las de *Testing Strategy*.

### Fuera de alcance
- **Historial de los registros relacionados.** El historial de un grupo no incluye sus horarios ni sus matrículas, y el de un curso no incluye sus grupos: `GET /auditoria` filtra por una entidad y un id, y la relación está dentro de `cambios`. Se llega a ellos con "Ver toda la operación" (supuesto 6).
- **Filtrar por más de una entidad** a la vez, o por el autor "Sistema": la API no lo ofrece.
- **Marcar errores como revisados o eliminarlos** (§1.3 de los requerimientos, decisión 12 del backend).
- **Exportar** la auditoría o los errores.
- **Una vista de matrícula, usuario, periodo u horario** para "Abrir registro" (supuesto 5).
- Pruebas e2e: siguen diferidas.

## Tech Stack

Lo de `docs/arquitectura.md` §1, **sin dependencias nuevas**. Usa `httpResource`, `MatExpansionModule` (de `@angular/material`, nuevo en el SPA pero sin dependencia nueva, supuesto 4), `mat-datepicker`, `mat-select`, `mat-menu`, `mat-paginator`, `Clipboard` del CDK, y las piezas de `shared/`: `PaginatedList`, `FilterBar`, `ContentState`, `StatusBadge`, `DetailHeader`, `Banner`, `NotificationService`, `FieldError`, `ClearButton` y los pipes `smDate`, `smDateTime`, `smTime`, `smCurrency` y `smLabel`.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm start                         # http://localhost:5173/auditoria, con la API en http://localhost:5022
pnpm test --watch=false
pnpm lint
pnpm format:check
pnpm build
pnpm audit
npx serve -s dist/<proyecto>/browser   # Lighthouse sobre el build, con compresión (el comando exacto se fija en el plan)
```

**Cierre del módulo:** `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`. Después, Lighthouse, la revisión de las vistas contra sus wireframes con la API en marcha y la base sembrada por `datos-prueba`, y el recorrido en Firefox y Safari.

## Project Structure

```
src/app/
  api/
    auditoria-api.ts           nuevo
    errores-api.ts             nuevo
    models.ts                  + los alias de la auditoría y los errores
  shared/formatting/
    labels.ts                  + motivoTemporal y origenRegistro
  features/
    sistema/
      sistema.routes.ts
      auditoria-list/          V-36
      audit-changes/           la tabla de cambios de un registro (componente)
      audit-changes.ts         reglas puras: forma de cambios, etiquetas y formatos (AUDIT_PROPERTIES)
      audit-entities.ts        la lista fija de entidades (B-03), sus etiquetas y su vista
      error-list/              V-37
      error-detail/            V-38
    personas/
      administrador-detail/    + "Ver historial de cambios"
      estudiante-detail/       + "Ver historial de cambios"
      profesor-detail/         + "Ver historial de cambios"
    catalogos/
      curso-detail/            + "Ver historial de cambios"
      aula-detail/             + "Ver historial de cambios"
    grupos/grupo-detail/       + "Ver historial de cambios"
  app.routes.ts                + el área sistema y AREA_SEGMENTS.sistema
src/testing/                   + un RegistroAuditoriaResponse y un RegistroErrorDetailResponse de ejemplo
```

Nombres (§10.1): `AuditoriaList` (`V-36`), `ErrorList` (`V-37`) y `ErrorDetail` (`V-38`), como `CursoList` y `CursoDetail`: la entidad en español y lo técnico en inglés. "Error" es la misma palabra en los dos idiomas, y la API llama al recurso `errores`. `AuditChanges` es la pieza técnica de los cambios, como `ActionError`. Se confirman en la revisión de la spec.

## Code Style

El de `docs/arquitectura.md` §3.3, §5 y §6, y el de los módulos anteriores. `cambios` es un `unknown` que se lee comprobando su forma, y cada propiedad se presenta con su etiqueta y su formato:

```ts
// features/sistema/audit-changes.ts
export interface AuditChangeRow {
  label: string;
  before?: string; // solo en las modificaciones
  value: string;   // el valor nuevo, o el único en creación y eliminación
}

/** Las filas de la tabla de cambios, o null si `cambios` no tiene la forma esperada. */
export function toChangeRows(
  entidad: string,
  accion: AccionAuditoria,
  cambios: unknown,
): AuditChangeRow[] | null {
  if (!isRecord(cambios)) return null;
  return Object.entries(cambios).map(([property, raw]) => {
    const show = (v: unknown) => formatAuditValue(entidad, property, v); // "***" → "Valor protegido"
    const label = propertyLabel(entidad, property);                      // desconocida → tal como llega
    return accion === 'Modificacion' && isBeforeAfter(raw)
      ? { label, before: show(raw.antes), value: show(raw.despues) }
      : { label, value: show(raw) };
  });
}
```

## Testing Strategy

- **Unitarias (Vitest, `TestBed`)**:
  - **Clientes de `api/`** (`HttpTestingController`): cada método con su URL y sus parámetros (sin los vacíos).
  - **`audit-changes.ts`:** modificación, creación y eliminación; la etiqueta de cada entidad y una propiedad desconocida; cada formato (fecha, marca de tiempo, hora, moneda, enum, booleano, id, `null`, `"***"`); un `cambios` que no es objeto; una modificación con un valor que no trae `antes` y `despues`.
  - **`audit-entities.ts`:** las diez entidades con su etiqueta; la ruta de "Abrir registro" de las seis con vista y ninguna para las otras cuatro.
  - **`AuditChanges`:** las dos tablas y el mensaje de la forma desconocida.
  - **`AuditoriaList` (`V-36`):** los filtros en la URL y su lectura; el id deshabilitado sin entidad y quitado al quitarla; `Desde` posterior a `Hasta` no pide la lista; los tres avisos de filtro (con y sin nombre en el estado, con y sin resultados para el autor) y "Quitar el filtro"; la fila resumida (autor "Sistema", la operación abreviada); expandir; "Abrir registro" solo con vista; "Ver los cambios de este autor" no aparece para el Sistema; los dos filtros de fila reemplazan los demás; los tres vacíos; el `400` en su campo.
  - **`ErrorList` (`V-37`):** columnas ("—" sin ruta, "Sin sesión" sin usuario); el menú con "Ver detalle"; filtros en la URL; los vacíos; el `400` del código.
  - **`ErrorDetail` (`V-38`):** los datos de una solicitud y de un correo; el detalle en `<pre>` como texto; los dos "Copiar" con su aviso; "Ver cambios de esta operación" con el `operacionId`; el `404`.
  - **"Ver historial de cambios"** en los seis detalles y **"Ver historial de la cuenta"** en los tres de personas: solo para el administrador, con la entidad, el id y el nombre; sus pruebas actuales siguen pasando.
  - **Rutas:** cada ruta con su título; el área con `canMatch` del administrador; cada ruta está en `AREA_SEGMENTS.sistema`.
  - **`LABELS`:** las dos tablas nuevas.
- **Manual**, con la API en marcha y los datos de `datos-prueba`, contra los wireframes, en escritorio y a 360 px, en los dos modos:
  - `V-36`: cada filtro y sus combinaciones; un registro de cada acción expandido, con una contraseña ("Valor protegido"), un costo, fechas y un enum; "Abrir registro" de un registro existente y de uno eliminado; "Ver los cambios de este autor" y "Ver toda la operación" (por ejemplo, un cambio de grupo con sus cuatro registros); `entidadId` sin entidad y `desde > hasta` contra la API (`400`).
  - "Ver historial de cambios" desde los seis detalles y "Ver historial de la cuenta" desde los tres de personas (por ejemplo, después de desactivar y reactivar un estudiante): llega con el aviso y el nombre; al recargar, sin el nombre.
  - `V-37` y `V-38`: provocar un error de correo (detener smtp4dev y reenviar una temporal) y buscarlo por el código completo que muestra la ventana; "Ver cambios de esta operación" muestra los cambios que sí se guardaron. Un `500` real, si los datos lo permiten; si no, se comprueba con el de correo. `V-38` con un id que no existe (`404`). El detalle largo no desplaza la página a lo ancho a 360 px.
  - Como estudiante y profesor: `/auditoria` y `/errores` muestran `V-09`, sin descargar el área, y `V-22`, `V-27` y `V-30` no muestran "Ver historial de cambios".
  - Recargar y volver atrás conservan filtros y página.
  - Lighthouse y Firefox y Safari, del punto 9.

## Boundaries

- **Siempre:**
  - Las reglas de `AGENTS.md` y de la arquitectura §2.3: solo `api/` usa `HttpClient`; `sistema` no importa de ninguna área; los detalles enlazan a `/auditoria` con un `routerLink`, sin importar nada de `sistema`.
  - Los textos de la API (`detail`, los mensajes del `400`) tal como llegan; los propios, los del wireframe.
  - El detalle técnico, el mensaje y los valores de `cambios` siempre como texto (interpolación), nunca con `innerHTML` (§1 de `AGENTS.md`).
  - Commit después de cada tarea, en la rama `sistema` (decisión 5 del mapa).
- **Preguntar antes:**
  - Cambiar `SessionService`, los interceptores, las guardas o las piezas de `shared/` más allá de `LABELS`.
  - Cambiar un color de la paleta o una regla de §6.2 de la arquitectura (por ejemplo, si la lista de `V-36` no cabe en la card).
  - Si Lighthouse, la carga inicial o Firefox y Safari piden un cambio que toque la arquitectura.
  - Si la API responde algo que esta spec no prevé (decisión 4 del mapa).
- **Nunca:**
  - Modificar la API desde este proyecto (decisión 4 del mapa).
  - Mostrar el contenido de un valor `"***"`, ni el detalle técnico fuera de `V-38` (RUI-05).
  - Ofrecer acciones que modifiquen la auditoría o los errores.

## Success Criteria

1. `V-36`, `V-37` y `V-38` se abren en sus rutas, cargadas en diferido en el área `sistema`, solo para el administrador; los demás roles ven `V-09` sin descargar el área.
2. `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` pasan; la carga inicial queda en 550 kB o menos, sin el área `sistema`.
3. Las pruebas de la estrategia pasan.
4. Con la API en marcha, `V-36` filtra por cada filtro de RFF-39, combinados, y desde una fila por autor y por operación; cada registro se expande con su tabla de cambios, con etiquetas legibles, los formatos de §5 y "Valor protegido".
5. "Abrir registro" lleva a la vista de las seis entidades que la tienen, y no aparece en las otras cuatro.
6. "Ver historial de cambios" está en `V-13`, `V-16`, `V-19`, `V-22`, `V-27` y `V-30`, y "Ver historial de la cuenta" en `V-13`, `V-16` y `V-19`, solo para el administrador; los dos abren `V-36` con el aviso del registro.
7. `V-37` encuentra un error por su código completo o por sus 32 caracteres, y `V-38` muestra sus datos, el detalle técnico con "Copiar" y "Ver cambios de esta operación"; un error inexistente muestra el `404`.
8. Un filtro inválido muestra el mensaje de la API en su campo, en `V-36` y `V-37`.
9. Filtros y páginas viven en la URL (RUI-11).
10. Las vistas coinciden con sus wireframes en escritorio y a 360 px, sin desplazamiento horizontal (también con el detalle técnico), en los dos modos, y se usan con el teclado (los registros se expanden con Enter o Espacio).
11. Lighthouse sobre el build: LCP menor a 2,5 s y el CLS de una vista con listado menor a 0,1, o anotado con su decisión.
12. La aplicación funciona en las dos últimas versiones de Firefox y Safari, en escritorio y en celular, en los dos modos, según el recorrido del usuario.
13. `pnpm audit` no tiene hallazgos críticos ni altos, o quedan anotados con su justificación.
14. La versión es `1.0.0`, y el mapa queda con los 10 módulos completados y sin verificaciones heredadas.

## Supuestos

1. **El área `sistema` usa un `matcher`** (`firstSegmentIn`), porque `/auditoria` y `/errores` no comparten prefijo, y `canMatch` con `rolGuard('Administrador')`, como `personas`.
2. **El nombre del registro en el aviso de `V-36` viaja en el estado de la navegación**, como la marca "Nueva" de `matricula`: no se pide el registro a la API (una petición por entidad y la posibilidad de que se haya eliminado). Al recargar o con un enlace directo, el aviso queda sin el nombre.
3. **El correo del aviso "Cambios hechos por…" sale del primer registro de la página**, que es el más reciente: así funciona al recargar, sin pedir la cuenta. El correo es el del momento del cambio (RN-45), así que puede diferir del actual.
4. **`V-36` es una lista que se expande, no una tabla con menú de acciones**, como decide su wireframe: cada registro lleva su propia tabla de cambios. Se arma con `mat-expansion-panel`, que ya trae `@angular/material` (sin dependencia nueva), dentro de la card de los filtros (§6.2). Las acciones del registro van dentro del panel expandido, no en un menú de tres puntos. Es una excepción a la regla de los listados de §6.2, que se anota allí.
5. **"Abrir registro" solo en las entidades con vista de detalle:** Administrador, Estudiante, Profesor, Curso, Aula y Grupo. Usuario, Periodo y Matrícula no tienen detalle (el wireframe lo dice), y Horario tampoco: su grupo solo está en `cambios` cuando se crea o se elimina, así que no se ofrece.
6. **El historial de un registro muestra solo ese registro.** El de un grupo no trae sus horarios ni sus matrículas; los cambios relacionados se ven con "Ver toda la operación". No se anota como brecha: RFF-40 pide "esa entidad y ese id", y es lo que la API ofrece.
7. **Las propiedades se etiquetan por entidad** (`AUDIT_PROPERTIES`), con los nombres de las entidades de la API (punto 3 de `SPEC-08-auditoria`), porque una misma clave puede necesitar otra etiqueta (`nombre` de un curso o de una persona es igual, pero `codigo` es "Código" en curso y aula, y `activo` es "Activo" o "Activa"). Un nombre que no está en la tabla se muestra como llega.
8. **Los ids de otros registros en `cambios` se muestran como "#5", sin enlace:** convertirlos en enlaces exigiría saber la vista de cada FK, y "Abrir registro" ya cubre el registro de la fila.
9. **Las fechas de los filtros se envían como `yyyy-MM-dd` locales** (§7, RUI-16), con `AppDateAdapter`, sin pasar por `new Date('yyyy-MM-dd')`.

## Decisiones

1. **"Ver historial de la cuenta" en `V-13`, `V-16` y `V-19`** (2026-12-08, decidido por el usuario, opción A). El correo, el estado, la contraseña y la temporal de una persona se auditan en su `Usuario`, aparte de la persona. Los tres detalles llevan, junto a "Ver historial de cambios", el enlace a `/auditoria?entidad=Usuario&entidadId=<usuarioId>`, con el aviso "Historial de cambios de la cuenta de <nombre> (Usuario #58).". Se descartó dejar solo el enlace de RFF-40 (opción B).
2. **La versión del cierre es `1.0.0`** (2026-12-08, decidido por el usuario, opción A): `sistema` es el último módulo del mapa, y con él el SPA cubre las 38 vistas y los 41 RFF. §11.3 de la arquitectura lo anota. Se descartó `0.10.0` (opción B).

## Preguntas abiertas

Ninguna.

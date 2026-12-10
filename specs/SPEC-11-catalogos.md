# Spec: catalogos

Módulo `catalogos` del [mapa de módulos](mapa-modulos.md). Depende de `acceso` (y, a través de él, de `componentes`, `nucleo` y la corrección [`sesiones`](SPEC-07-sesiones.md)). Reutiliza el formateador de horarios de `oferta` y extiende `PeriodosApi`.

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Aprobada** | [Aprobado](../tasks/11-catalogos/plan.md) | [Aprobadas](../tasks/11-catalogos/todo.md) | 11/11 tareas completadas. Módulo completado |

**Historial:**
- 2026-11-30: v1 en revisión, en la rama `catalogos`. Encuentra la brecha B-08 (los grupos de un curso no traen sus horarios), anotada en `docs/requerimientos.md` §8 (pregunta abierta 1).
- 2026-11-30: v1 aprobada por el usuario, que resuelve las dos preguntas abiertas: B-08 se resuelve en la API (decisión 1) y los enlaces a `V-28` y `V-30` se ponen ya (decisión 2). Siguiente paso: plan y tareas.
- 2026-11-30: B-08 resuelta en la API con [COR-05](../../sistema-matricula-api/correcciones/COR-05-horarios-listados-grupos.md): `GrupoResponse` trae `horarios`. La sección "Grupos" de `V-22` ya no está bloqueada; los tipos se regeneran en T1.
- 2026-11-30: plan y tareas aprobados (11 tareas). T1 completada: los tipos con los horarios de COR-05 y los clientes de cursos, aulas y periodos; la API acepta sus parámetros en minúscula.
- 2026-11-30: T2 completada: los parámetros comunes de los listados (`list-query.ts`, que también usa `V-01`), el área `catalogos` y `V-20` Cursos; la celda principal es el Nombre, como el wireframe.
- 2026-11-30: T3 completada: `V-22` con los datos y las acciones del administrador (`toId` para el `:id`); cumple la verificación heredada del `404` de `nucleo`.
- 2026-11-30: T4 completada: la sección "Grupos" de `V-22` (`CursoGrupos`), con los filtros de periodo y estado en la URL del detalle; el filtro de estado tiene los seis estados de RUI-19.
- 2026-11-30: T5 completada: `V-21` con `uppercase` y dos validadores genéricos nuevos en `shared/forms` (`integer` y `decimalDigits`), aprobados por el usuario.
- 2026-11-30: T6 completada: `V-25` Aulas y, en `StatusBadge`, el tipo `activa` y la marca `nuevo`.
- 2026-11-30: T7 completada: `V-27` Detalle de aula; `RN-37` solo con el mensaje (supuesto 8).
- 2026-11-30: T8 completada: `V-26` formulario de aula, con `RN-39` ("Reactivar aula") y `RN-09`.
- 2026-11-30: T9 completada: `V-23` Periodos, con "Vigente", "Nuevo" (`router.currentNavigation()`) y eliminar.
- 2026-11-30: T10 completada: `V-24` formulario de periodo, con `periodoDates` (RN-16) y las fechas como `yyyy-MM-dd`.
- 2026-12-01: ajustes pedidos por el usuario al revisar el módulo (decisión 3): la grilla de los tres formularios (16 px y `align-items: start`); en `V-20`, `V-25` y `V-23`, la columna Acciones con un menú de tres puntos y sus íconos, sin enlace en la columna principal; y todas las columnas de los listados alineadas a la izquierda. Además, el margen de las vistas sin duplicar (24 px) y la densidad -1 en el tema, para toda la aplicación, y los filtros y la tabla de cada listado en una card, como los formularios; el resaltado de la fila bajo el puntero; la "x" que borra lo escrito en cada campo de texto (`ClearButton`); la lupa pegada al buscador de `FilterBar` y la "x" dentro de él, con "Limpiar filtros" vaciando también lo escrito sin aplicar (era un error); los íconos del menú lateral; las migas de pan en 16 px en lugar de 14; y, en `V-21`, los filtros y la tabla de los grupos del curso en una card, como los listados.
- 2026-12-01: T11 completada: módulo cerrado, versión 0.6.0. Se cumplen los 11 criterios de éxito. La carga inicial queda en 499,80 kB, a 0,2 kB de la meta. `pnpm audit` tiene un crítico nuevo, solo de desarrollo (`cross-spawn` por ESLint), cuya corrección bloquea `minimumReleaseAge` hasta el 2026-12-06; queda anotado.

## Objetivo

Construir las ocho vistas de los catálogos sobre los que se abren los grupos: cursos (`V-20`, `V-21`, `V-22`), periodos (`V-23`, `V-24`) y aulas (`V-25`, `V-26`, `V-27`). Es el primer módulo con formularios de registro y edición de un catálogo, vistas de detalle con acciones de estado (desactivar, reactivar, eliminar) y los rechazos de RUI-04 con su acción alternativa (`RN-39`, `RN-34`, `RN-37`). Los patrones que fija (listado → detalle → formulario, confirmaciones con `run`, "Reactivar" de `RN-39`) los repite `personas`.

**Usuarios:**
- **Administrador:** registra, edita, desactiva, reactiva y elimina cursos y aulas; registra, edita y elimina periodos.
- **Profesor:** consulta cursos (activos, con sus grupos abiertos) y aulas (activas, solo sus datos).
- **Estudiante:** consulta cursos (activos, con sus grupos abiertos). No ve aulas ni periodos.

**Requerimientos que cubre:** RFF-18 a RFF-22 (sin la ocupación de `V-27`, que agrega `grupos`). Reglas de interfaz: RUI-01 a RUI-04 (presentación con las piezas de `componentes`), RUI-06 a RUI-15, RUI-18 a RUI-22. Backend: RF-29 a RF-41, RN-09, RN-13, RN-16, RN-34, RN-37, RN-39, RN-41 y la consulta 4. Además, la verificación heredada de `nucleo`: el `404` de un registro (§2.5, situación 7).

### Alcance

1. **Clientes de `api/`** (§3.3), con sus alias en `models.ts`:
   - `CursosApi` (nuevo, `cursos-api.ts`): `listResource(filters)`, `getResource(id)`, `gruposResource(id, filters)`, `create`, `update`, `deactivate`, `reactivate` y `delete`. `CursosFilters` = `ListParams` + `nivel`; `CursoGruposFilters` = `page`, `pageSize`, `periodoId`, `estado`.
   - `AulasApi` (nuevo, `aulas-api.ts`): `listResource(filters)`, `getResource(id)`, `create`, `update`, `deactivate`, `reactivate` y `delete`. `GET /aulas/{id}/ocupacion` lo agrega `grupos`.
   - `PeriodosApi` (se amplía): `listResource(filters)` (`search`, `page`, `pageSize`), `getResource(id)`, `create`, `update` y `delete`. `vigenteResource()` ya existe.
   - Alias: `CursoResponse`, `CreateCursoRequest`, `UpdateCursoRequest`, `NivelCurso`, `AulaResponse`, `CreateAulaRequest`, `UpdateAulaRequest`, `CreatePeriodoRequest`, `UpdatePeriodoRequest`, `GrupoResponse` y `EstadoGrupo`.
2. **Rutas** (§2.4, §2.5): el área `catalogos` en `app.routes.ts` con `matcher: firstSegmentIn(AREA_SEGMENTS.catalogos)` (`cursos`, `periodos`, `aulas`), y en `catalogos.routes.ts`, con `provideMaterialDefaults()` y el título de cada vista:

   | Ruta | Vista | Guarda | Cambios sin guardar |
   |---|---|---|---|
   | `/cursos` | `V-20` | `authGuard` | — |
   | `/cursos/nuevo` | `V-21` | `rolGuard('Administrador')` | ✔ |
   | `/cursos/:id` | `V-22` | `authGuard` | — |
   | `/cursos/:id/editar` | `V-21` | `rolGuard('Administrador')` | ✔ |
   | `/periodos` | `V-23` | `rolGuard('Administrador')` | — |
   | `/periodos/nuevo`, `/periodos/:id/editar` | `V-24` | `rolGuard('Administrador')` | ✔ |
   | `/aulas`, `/aulas/:id` | `V-25`, `V-27` | `rolGuard('Administrador', 'Profesor')` | — |
   | `/aulas/nueva`, `/aulas/:id/editar` | `V-26` | `rolGuard('Administrador')` | ✔ |

   Un `:id` que no es un entero positivo muestra "no existe" sin llamar a la API (supuesto 4).
3. **Listados `V-20`, `V-25` y `V-23`** (RFF-18, RFF-21), con `FilterBar`, `ContentState` y `PaginatedList`, y el estado en la URL con los nombres de la API, como `V-01` (supuesto 3 de `SPEC-10-oferta`: los valores inválidos se normalizan):
   - **`V-20` Cursos:** búsqueda ("Nombre o código") y nivel (`mat-select`: "Todos", Básico, Intermedio, Avanzado). Columnas: Código, Nombre (principal, sin enlace), Nivel (`smLabel`), Duración ("48 horas"), Costo (`smCurrency`), solo para el administrador Estado ("Inactivo" con `StatusBadge`), y Acciones: un menú de tres puntos con "Ver detalle" para todos y, para el administrador, Editar, Desactivar o Reactivar, y Eliminar, con las mismas confirmaciones que `V-22` (`CursoActions`). "Ver sus grupos" de `409 RN-37` abre el detalle en `#grupos` (decisión 3).
   - **`V-25` Aulas:** búsqueda ("Código o ubicación"). Columnas: Código (principal, sin enlace), Ubicación (o "—"), Capacidad, para el administrador Estado en femenino ("Activa", "Inactiva"), y Acciones, como en `V-20` (`AulaActions`, decisión 3).
   - **Solo el administrador** ve "Registrar curso" / "Registrar aula", "Incluir inactivos" y la columna Estado. Para estudiante y profesor, `incluirInactivos` de la URL se ignora (supuesto 5).
   - **`V-23` Periodos** (solo administrador): búsqueda ("Nombre"), sin "Incluir inactivos". Columnas: Nombre (principal, con la etiqueta "Vigente" según `vigenteResource()`, y "Nuevo" en el que se acaba de registrar, supuesto 7), Matrícula y Clases ("dd/mm/aaaa – dd/mm/aaaa") y Límite de retiro. Acciones por fila, en el menú de tres puntos (decisión 3): Editar, "Ver grupos" (`/grupos?periodoId=<id>`, supuesto 6) y Eliminar (reforzada, con `run`; `409 RN-34` muestra el mensaje).
   - **Estados** (RUI-13): cargando, error con "Reintentar", vacío con filtros y vacío sin filtros con el texto del wireframe ("No hay cursos registrados.") y, para el administrador, la acción de registrar el primero.
4. **Formularios `V-21`, `V-26` y `V-24`** (RFF-19, RFF-21), un componente por catálogo para registrar y editar, con `HasUnsavedChanges` y el patrón de §5 (`FieldError`, `FormErrors`, `SubmitButton`, `applyServerErrors`, `focusFirstError`):
   - **Curso:** código (en mayúsculas al escribir, "Se guarda en mayúsculas"), nivel (`mat-select`, "Elija un nivel"), nombre, duración en horas (> 0), costo en colones (≥ 0, hasta dos decimales) y descripción (opcional, `textarea`). Límites de `LIMITS.curso`.
   - **Aula:** código (en mayúsculas), capacidad (> 0, con la ayuda del wireframe) y ubicación (opcional). Límites de `LIMITS.aula`.
   - **Periodo:** nombre (en mayúsculas, supuesto 1 de `SPEC-05-catalogos` de la API) y las cinco fechas con `mat-datepicker`, agrupadas en Matrícula, Clases y Retiro. El validador `periodoDates` (en `features/catalogos`, decisión 2 de `SPEC-08-componentes`) aplica las cuatro condiciones de RN-16 (decisión 5 de la spec de la API) y marca la fecha que falla con el mensaje del wireframe. La API vuelve a validarlas (`400` por campo).
   - **Edición:** carga el registro con `getResource(id)` (`ContentState`, con su `404`), rellena el formulario y lo marca como limpio. Se pueden editar los inactivos.
   - **Éxito:** curso y aula abren su detalle con "Curso registrado" / "Aula registrada" o "Cambios guardados" (RUI-21). El periodo vuelve a `V-23` con "Periodo registrado" o "Cambios guardados".
   - **Rechazos:** `400` por campo (RUI-02); `409 RN-13` con el `detail` arriba, sin perder lo escrito; `409 RN-39` con "Reactivar curso" / "Reactivar aula" y la aclaración del wireframe, que llama a `reactivate(cursoId | aulaId)` de `data` y abre el detalle con "Curso reactivado" / "Aula reactivada"; `409 RN-09` (capacidad del aula) con el `detail`.
   - **Cancelar** vuelve al detalle (edición) o al listado (registro), con la confirmación de cambios sin guardar (RUI-09).
5. **Detalles `V-22` y `V-27`** (RFF-20, RFF-22), con `DetailHeader` y `ContentState` (`404`: "El curso que busca no existe." / "El aula que busca no existe.", con "Ir a Cursos" / "Ir a Aulas"):
   - **Encabezado:** "EXC-110 · Excel para la oficina" / "Aula B-201", miga al listado y, para el administrador, la etiqueta de estado y las acciones según el estado: Editar, Desactivar (activo) o Reactivar (inactivo), y Eliminar.
   - **Datos:** curso: código, nivel, duración, costo y descripción (o "—"); aula: código, capacidad ("18 estudiantes") y ubicación (o "—").
   - **Acciones** con `ConfirmService` y `run`, con los textos del wireframe:
     - Desactivar (simple). Con `409 RN-37`, el `detail` y, en `V-22`, "Ver sus grupos", que cierra la ventana y lleva a la sección "Grupos" con el filtro de estado vacío. En `V-27` solo el mensaje (supuesto 8).
     - Reactivar (simple).
     - Eliminar (reforzada). Con éxito (`204`), vuelve al listado con "Curso eliminado" / "Aula eliminada". Con `409 RN-34`, el `detail` y "Desactivar en su lugar", que ejecuta la desactivación en la misma ventana.
     - Tras desactivar o reactivar, el detalle se recarga y avisa "Curso desactivado", "Curso reactivado" (o en femenino, para el aula).
   - **`V-22`, sección "Grupos"** (`gruposResource`), para todos los roles: columnas NRC (principal, enlace a `/grupos/:id`, supuesto 6), Periodo, Profesor, Modalidad (con el aula: "Presencial · B-201"), Horario (`smSchedule`, con los `horarios` que agrega B-08, decisión 1), Cupos disponibles ("6 de 18") y, solo para el administrador, Estado (`StatusBadge`). Filtros (supuesto 2): periodo, para todos, y estado, solo para el administrador, en la URL del detalle (`periodoId`, `estado`, `page`, `pageSize`). Vacíos del wireframe: "Este curso todavía no tiene grupos." y "No hay grupos de este curso en <periodo>.". La acción "Matricular" la agrega `matricula` (decisión 2 del mapa).
   - **`V-27`:** el profesor ve solo los datos. La sección "Ocupación" la agrega `grupos` (decisión 2 del mapa); este módulo no deja nada visible en su lugar.
6. **`shared/ui`:** `StatusBadge` agrega el tipo `activa` (femenino: "Activa", "Inactiva") y la marca `nuevo`, con sus ejemplos en el catálogo de componentes (decisión 7 del mapa).
7. **Menú:** las entradas "Cursos", "Periodos" y "Aulas" ya existen en `nav-items.ts`; dejan de caer en `V-10`.
8. **Cierre:**
   - La carga inicial sigue en 500 kB o menos, y el área `catalogos` no entra en ella (verificación heredada).
   - Verificación heredada de `nucleo`: el `404` de un registro con una sesión real. Se quita del mapa.
   - Revisión manual de las ocho vistas contra sus wireframes, con los roles y estados de cada uno.
   - La versión sube a `0.6.0` (§11.3).
9. **Pruebas** (§9): las de *Testing Strategy*.

### Fuera de alcance
- **Ocupación del aula en `V-27`** (`GET /aulas/{id}/ocupacion`, `WeeklySchedule`, `PeriodoSelect`) y el enlace "Ver la ocupación" del `409 RN-37` del aula: `grupos` (decisión 2 del mapa).
- **"Matricular" y "Ya matriculado"** en los grupos de `V-22`: `matricula`.
- **"Ver historial de cambios"** en `V-22` y `V-27`: `sistema`.
- **`V-28` y `V-30`:** los enlaces "Ver grupos" de `V-23` y de cada grupo de `V-22` apuntan a sus rutas, que construye `grupos` (supuesto 6).
- Lighthouse y el CLS de una vista con listado: siguen en la verificación heredada de `sistema`.
- Pruebas e2e: siguen diferidas.

## Tech Stack

Lo de `docs/arquitectura.md` §1, ya instalado. **No agrega dependencias.** Usa `httpResource`, Reactive Forms tipados, `mat-select`, `mat-datepicker` con `AppDateAdapter`, y las piezas de `shared/`: `PaginatedList`, `FilterBar`, `ContentState`, `StatusBadge`, `DetailHeader`, `ConfirmService`, `ActionError`, `NotificationService`, `SubmitButton`, `FieldError`, `FormErrors`, `applyServerErrors`, `focusFirstError`, los validadores (`greaterThan`…) y los pipes `smDate`, `smCurrency`, `smLabel` y `smSchedule`.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm start                         # http://localhost:5173/cursos, con la API en http://localhost:5022
pnpm test --watch=false
pnpm lint
pnpm format:check
pnpm build
pnpm audit
pnpm api:types                     # en T1: trae los horarios de GrupoResponse (COR-05, decisión 1)
```

**Cierre del módulo:** `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`. Después, la revisión de las ocho vistas contra sus wireframes con la API en marcha y la base sembrada por `datos-prueba`.

## Project Structure

```
src/app/
  api/
    cursos-api.ts              nuevo
    aulas-api.ts               nuevo
    periodos-api.ts            + list, get, create, update, delete
    models.ts                  + los alias de los catálogos y del grupo
  shared/ui/status-badge/      + tipo `activa` y marca `nuevo`
  core/pages/component-catalog/examples/
                               + sus ejemplos
  features/catalogos/
    catalogos.routes.ts
    catalogos-params.ts        normalizar y construir los parámetros de los listados
    curso-list/                V-20
    curso-form/                V-21
    curso-detail/              V-22 (+ curso-grupos/: la sección "Grupos")
    periodo-list/              V-23
    periodo-form/              V-24 (+ periodo-dates.ts: el validador de RN-16)
    aula-list/                 V-25
    aula-form/                 V-26
    aula-detail/               V-27
  app.routes.ts                + el área catalogos y AREA_SEGMENTS.catalogos
src/testing/                   + un CursoResponse, un AulaResponse, un PeriodoResponse y un GrupoResponse de ejemplo
```

Los nombres siguen §10.1: la entidad en español y la parte técnica en inglés (`CursoList`, `CursoForm`, `CursoDetail`, `CursoGrupos`, `PeriodoList`, `PeriodoForm`, `AulaList`, `AulaForm`, `AulaDetail`, `periodoDates`).

## Code Style

El de `docs/arquitectura.md` §3.3, §5 y §6, y el de `V-01`. Una acción de un detalle con `run` y la alternativa de RUI-04:

```ts
// features/catalogos/curso-detail/curso-detail.ts
protected async remove(curso: CursoResponse): Promise<void> {
  const deleted = await this.confirm.confirm({
    title: `¿Eliminar el curso ${curso.codigo}?`,
    message: 'Solo es posible si el curso nunca tuvo grupos, por ejemplo si se registró por error. Para dejar de ofrecerlo, desactívelo.',
    action: 'Eliminar curso',
    running: 'Eliminando…',
    irreversible: true,
    run: () => firstValueFrom(this.cursosApi.delete(curso.id)),
    alternative: { code: 'RN-34', label: 'Desactivar en su lugar', run: () => this.deactivateNow(curso) },
  });
  if (!deleted) return;
  this.notifications.success('Curso eliminado');
  void this.router.navigate(['/cursos']);
}
```

## Testing Strategy

- **Unitarias (Vitest, `TestBed`)**:
  - **Clientes de `api/`** (`HttpTestingController`): cada método con su verbo, URL, cuerpo y parámetros (sin los vacíos).
  - **`periodoDates`:** cada una de las cuatro condiciones de RN-16 marca su fecha; las fechas en el límite (iguales) son válidas donde la regla es `≤`; matrícula que termina después del inicio de clases es válida (matrícula tardía); sin errores mientras falte una fecha.
  - **Parámetros:** la normalización de `nivel`, `incluirInactivos`, `periodoId` y `estado`, y los `queryParams` sin los valores por defecto.
  - **Listados:** columnas y filas; lo que ve cada rol (registrar, inactivos, Estado); `incluirInactivos` ignorado para estudiante y profesor; los vacíos; filtros y página en la URL. `V-23`: "Vigente" en el periodo del recurso y en ninguno con `404`; "Nuevo"; eliminar con éxito y con `409 RN-34`.
  - **Formularios:** registrar y editar con el cuerpo correcto (código en mayúsculas, descripción y ubicación vacías como `null`, fechas como `'yyyy-MM-dd'` sin pasar por `new Date('yyyy-MM-dd')`); validación en el cliente; `400` por campo; `409 RN-13`; `409 RN-39` con "Reactivar" y el id de `data`; `409 RN-09`; el destino y el aviso de cada éxito; cambios sin guardar.
  - **Detalles:** datos y "—"; acciones según rol y estado; desactivar, reactivar y eliminar con éxito; `409 RN-37` ("Ver sus grupos" en `V-22`); `409 RN-34` con "Desactivar en su lugar"; `404` y `:id` inválido. Sección "Grupos": columnas, Estado y filtro de estado solo para el administrador, el periodo vigente por defecto y "Todos los periodos", sus vacíos.
  - **`StatusBadge`:** `activa` y `nuevo`.
  - **Rutas:** cada ruta con su guarda, su título y su `canDeactivate`; cada ruta del área está en `AREA_SEGMENTS.catalogos`.
- **Manual**, con la API en marcha y los datos de `datos-prueba`, contra los wireframes de las ocho vistas, en escritorio y a 360 px:
  - Cada vista con sus roles y estados (incluidos los rechazos `409` en las ventanas).
  - El estudiante que entra a `/aulas` o `/periodos` ve `V-09`; un id inexistente muestra "no existe" (verificación heredada de `nucleo`).
  - Recargar y volver atrás conservan filtros y página.

## Boundaries

- **Siempre:**
  - Las reglas de `AGENTS.md` y de la arquitectura §2.3: solo `api/` usa `HttpClient`; las vistas usan los clientes directamente (§2.1).
  - El estado de los listados en la URL, con los nombres de la API (§3.4).
  - Los textos de la API (`detail`) tal como llegan (RUI-01); los propios, los del wireframe.
  - Commit después de cada tarea, en la rama `catalogos` (decisión 5 del mapa).
- **Preguntar antes:**
  - Cambiar `SessionService`, los interceptores, las guardas o las piezas de `shared/` más allá de lo listado en el alcance (punto 6).
  - Una dependencia o un ícono nuevo.
  - Si la API responde algo que esta spec no prevé (decisión 4 del mapa).
- **Nunca:**
  - Modificar la API desde este proyecto (decisión 4 del mapa; B-08 se resolvió en la API con COR-05).
  - Pedir `GET /aulas/{id}/ocupacion` o mostrar "Matricular" en este módulo.
  - Reimplementar en el cliente reglas que no sean de validación de formulario (RN-34, RN-37 y RN-09 las decide la API).

## Success Criteria

1. Las ocho vistas se abren en sus rutas, cargadas en diferido en el área `catalogos`, con las guardas de la tabla del alcance; el estudiante que entra a `/periodos` o `/aulas` ve `V-09`.
2. `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` pasan; la carga inicial sigue en 500 kB o menos, y el área `catalogos` no entra en ella.
3. Las pruebas de la estrategia pasan.
4. Con la API en marcha, el administrador registra, edita, desactiva, reactiva y elimina un curso y un aula, y registra, edita y elimina un periodo, con los avisos de éxito y los destinos del alcance.
5. Los rechazos se muestran junto a la acción con su alternativa: `409 RN-13`, `RN-39` ("Reactivar"), `RN-09`, `RN-34` ("Desactivar en su lugar"), `RN-37` y el `400` de RN-16 en su fecha.
6. Estudiante y profesor ven solo los cursos activos, sin acciones ni Estado; el detalle del curso les muestra solo sus grupos abiertos. El profesor ve las aulas activas y sus datos, sin acciones.
7. La búsqueda, los filtros y la página de los listados y de la sección "Grupos" viven en la URL (RUI-11).
8. Un id inexistente muestra "no existe" con el enlace al listado (verificación heredada de `nucleo`, que se quita del mapa).
9. Las vistas coinciden con sus wireframes en escritorio y a 360 px (tarjetas, sin desplazamiento horizontal), y se usan con el teclado.
10. `pnpm audit` no tiene hallazgos altos ni críticos, o quedan anotados con su justificación.
11. La versión es `0.6.0`.

## Supuestos

1. **Los formularios convierten el código (y el nombre del periodo) a mayúsculas al escribir**, como pide RFF-19 ("el campo lo muestra así al escribir"). La API también lo hace (supuesto 1 de su `SPEC-05-catalogos`), así que es solo presentación.
2. **Filtros de la sección "Grupos" de `V-22`:**
   - El periodo es un `mat-select` con los periodos de `GET /periodos` (`pageSize=100`, los más recientes primero, el vigente marcado "(vigente)") y "Todos los periodos". Sin `periodoId` en la URL, empieza en el vigente; con `periodoId=todos`, todos; sin periodo vigente (`404`), todos. No es `PeriodoSelect`, que llega con `grupos` junto a `WeeklySchedule` (§6.3); si `grupos` lo hace reutilizable, puede reemplazar este.
   - El estado ("Todos" y los seis de RUI-19) solo lo ve el administrador. Para estudiante y profesor, `estado` de la URL se ignora: la API ya devuelve solo los `Abierto` (supuesto 7 de su `SPEC-06-grupos`).
3. **Costo:** un `input type="number"` con `min="0"` y `step="0.01"`, con el prefijo "₡". Se envía como número.
4. **Un `:id` que no es un entero positivo** (`/cursos/abc`) muestra el estado "no existe" sin llamar a la API, igual que un `404`.
5. **"Incluir inactivos" es del administrador.** La API lo permite a todo rol con lectura (supuesto 3 de su `SPEC-05-catalogos`), pero RFF-18 dice que estudiante y profesor ven solo los activos. El detalle de un curso inactivo, abierto por su dirección, sí se les muestra (la API lo permite), sin etiqueta de estado.
6. **Los enlaces a `V-28` y `V-30` se ponen ya** (`/grupos?periodoId=<id>` y `/grupos/:id`): navegar no es depender (§2.3), y RFF-20 y RFF-21 los piden. Hasta que `grupos` construya esas rutas, llevan a `V-10`. Se agrega al mapa la verificación heredada para `grupos`: que los dos enlaces abran su vista con el filtro correcto (decisión 2).
7. **"Nuevo" en `V-23`** marca el periodo recién registrado, como el wireframe. El id viaja en el estado de la navegación (no en la URL), así que desaparece al recargar o al cambiar de página.
8. **`409 RN-37` del aula** solo muestra el mensaje: el enlace "Ver la ocupación" lleva a una sección que todavía no existe, y lo agrega `grupos` con ella. **Nota (2026-12-04):** `grupos` (T10) agregó la sección "Ocupación" de `V-27` (`AulaOcupacion`) y la alternativa "Ver la ocupación": en `V-27` cierra la ventana y lleva a la sección; desde `V-25`, abre `/aulas/<id>#ocupacion`, que recibe el foco.

## Decisiones

1. **B-08 se resuelve en la API** (2026-11-30, decidido por el usuario, opción A). `GrupoResponse` no trae `horarios`, y RFF-20 los pide en la sección "Grupos" de `V-22` (también RFF-37, para `V-35` y `V-19`). Se descartaron mostrar `V-22` sin la columna Horario y pedir el detalle de cada grupo (hasta 50 peticiones por página). **Resuelta** en la API con [COR-05](../../sistema-matricula-api/correcciones/COR-05-horarios-listados-grupos.md) (2026-11-30): `GrupoResponse.horarios` es un arreglo de `HorarioResponse`, no anulable, en los cuatro listados de grupos, ordenado de lunes a domingo y por hora de inicio (`[]` sin bloques). T1 regenera los tipos con `pnpm api:types`.
2. **Los enlaces a `V-28` y `V-30` se ponen ya** (2026-11-30, decidido por el usuario): "Ver grupos" de `V-23` (`/grupos?periodoId=<id>`) y cada grupo de `V-22` (`/grupos/:id`). Llevan a `V-10` hasta que `grupos` construya esas vistas. La comprobación queda como verificación heredada de `grupos` en el mapa.
3. **Acciones en las filas de `V-20`, `V-25` y `V-23`** (2026-12-01, decidido por el usuario al revisar el módulo). Cada fila lleva al final la columna "Acciones": un botón de tres puntos que abre un menú con todas las acciones, cada una con su ícono. En `V-20` y `V-25`, "Ver detalle" para todos y, para el administrador, Editar, Desactivar (o Reactivar si está inactivo) y Eliminar; en `V-23`, Editar, "Ver grupos" y Eliminar. Se descartaron los botones con texto (saturaban la columna) y los botones de ícono con tooltip (sin texto en pantallas táctiles). Los íconos nuevos (`more`, `deactivate`, `reactivate`, `groups`) son de Material Symbols, como los demás. Los menús usan 13 px, íconos de 18 px y el fondo `--sm-secondary-soft`. También se quitó el padding duplicado de las vistas (el margen lo da `main` del layout: 24 px) y el tema pasó a densidad -1 (campos de 52 px, botones de 36 px; se probó también -2), los dos probados primero en el catálogo de componentes. Como el tema y el layout son de toda la aplicación, el cambio alcanza también a `acceso`, `cuenta` y `oferta`. La columna principal deja de ser un enlace. El wireframe solo tiene "Ver detalle". Las confirmaciones son las del detalle, en `CursoActions` y `AulaActions`. Desde el listado, "Ver sus grupos" de `409 RN-37` abre `V-22` en `#grupos`, que recibe el foco. Además, todas las columnas de los listados van alineadas a la izquierda, también la de acciones, y la grilla de los formularios usa 16 px y `align-items: start`. Las reglas quedan en `docs/arquitectura.md` §5.1 y §6.2 y en `AGENTS.md`.

## Preguntas abiertas

Ninguna.

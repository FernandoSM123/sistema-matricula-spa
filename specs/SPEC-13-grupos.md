# Spec: grupos

Módulo `grupos` del [mapa de módulos](mapa-modulos.md). Depende de `catalogos` y `personas` (y, a través de ellos, de `acceso`, `componentes`, `nucleo` y la corrección [`sesiones`](SPEC-07-sesiones.md)). Repite los patrones de `catalogos` (listado → detalle → formulario, acciones con `run`, la alternativa de `RN-34`, el menú de acciones en las filas) y usa los clientes de cursos, aulas, periodos y profesores para los selectores. Instala FullCalendar, la única dependencia que la arquitectura dejó para un módulo.

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Completada** | [Aprobado](../tasks/13-grupos/plan.md) | [Aprobadas](../tasks/13-grupos/todo.md) | 11/11 tareas completadas |

**Historial:**
- 2026-12-04: v1 en revisión, en la rama `grupos`. Cuatro preguntas abiertas: las acciones del menú de `V-28` y sus íconos (pregunta 1), los filtros de curso y profesor de `V-28` (pregunta 2), el `404` de un dato referenciado en `V-29` (pregunta 3) y "Cancelar el grupo en su lugar" ante el `409 RN-34` (pregunta 4).
- 2026-12-04: el usuario resuelve dos preguntas: el menú de `V-28` lleva todas las acciones, con cinco íconos nuevos (decisión 1), y el `404` de un dato referenciado en `V-29` se muestra arriba del formulario (decisión 2). Siguen abiertas las preguntas 2 y 4.
- 2026-12-04: el usuario resuelve las dos preguntas restantes: los filtros de curso y profesor de `V-28` son selectores con búsqueda que buscan al presionar Enter, con la "x" y sin botón "Buscar" (decisión 3), y "Cancelar el grupo en su lugar" abre la confirmación de cancelar (decisión 4). Sin preguntas abiertas.
- 2026-12-04: v1 aprobada por el usuario. Plan y tareas en revisión (11 tareas).
- 2026-12-04: plan y tareas aprobados (11 tareas).
- 2026-12-04: T1 completada: `GruposApi` y la ocupación del aula; los filtros en minúscula y los `code` de los rechazos coinciden con la API en marcha.
- 2026-12-04: T2 completada: `PeriodoSelect` (también en `V-22`), `SearchSelect` con `searchOn: 'enter'` y la "x" al escribir, y los cinco íconos de la decisión 1.
- 2026-12-04: T3 completada: `WeeklySchedule`, con FullCalendar instalado. Por decisión del usuario, los estilos de FullCalendar van en una hoja aparte (`fullcalendar.css`, sin inyectar), porque no cabían en el presupuesto de un componente. La grilla funciona en Chrome, Edge y Brave.
- 2026-12-04: T4 completada: el área `grupos` y `V-28`, con `CursosApi.list()` y `ProfesoresApi.list()` para las búsquedas de los filtros.
- 2026-12-04: T5 completada: `V-30` con los datos del grupo, de solo lectura. Se cumple la verificación heredada de los enlaces de `catalogos`.
- 2026-12-04: T6 completada: `V-29` en modo registro. El aula se deshabilita en virtual en lugar de un validador cruzado (`grupo-aula.ts`), y el `404` de un dato referenciado va arriba del formulario (RFF-24).
- 2026-12-04: T7 completada: `V-29` en modo edición, con los campos según el estado (`editableFields`) y "Editar" en `V-30`. Punto de verificación cumplido: registrar, ver y editar.
- 2026-12-04: T8 completada: `GrupoActions` (cambios de estado, cancelar y eliminar) en `V-30` y en el menú de `V-28`. Cancelar con una sola matrícula usa el singular, y "Cancelar el grupo en su lugar" no se ofrece en un grupo Finalizado o Cancelado.
- 2026-12-04: T9 completada: `HorarioDialog` y quitar un bloque en `V-30`. RN-15 usa el validador compartido `endAfterStart` en lugar de un `horarioRange` nuevo. Punto de verificación cumplido: un grupo de punta a punta.
- 2026-12-04: T10 completada: la sección "Ocupación" de `V-27` (`AulaOcupacion`) y "Ver la ocupación" del `409 RN-37`, desde `V-27` y `V-25`. FullCalendar sigue solo en su chunk diferido.
- 2026-12-04: T11 completada: cierre del módulo, versión 0.8.0. Se cumplen los 12 criterios de éxito. La carga inicial queda en 507,68 kB, sin el área `grupos` ni FullCalendar. Antes del cierre, tres ajustes de diseño pedidos por el usuario: la barra y el menú lateral fijos, los filtros de `V-28` en una grilla de 3 columnas y las cards de `V-30` del mismo alto. La verificación de `cross-spawn` pasa a `matricula`, con dos altos nuevos del mismo paquete.
- 2026-12-11: [COR-SPA-02](../correcciones/COR-SPA-02-ajustes-interfaz.md), después del cierre: en `V-29`, el periodo vigente lleva "(vigente)" en las opciones y en el campo, al registrar y al editar (C-06).

## Objetivo

Construir las tres vistas de los grupos: el listado (`V-28`, la página de inicio del administrador), el formulario de registro y edición (`V-29`) y el detalle (`V-30`), con los cambios de estado, los horarios y la eliminación. Agrega las dos piezas compartidas del horario, `WeeklySchedule` (la grilla semanal de RFF-29, con FullCalendar) y `PeriodoSelect`, y con ellas la sección "Ocupación" de `V-27` (decisión 2 del mapa). Es el primer módulo con un formulario dentro de una ventana (el bloque de horario), con selectores con búsqueda (`SearchSelect`) en un formulario y con campos que se habilitan según el estado del registro.

**Usuarios:**
- **Administrador:** lista, registra, edita y elimina grupos; los lleva por sus estados (abrir, cerrar, iniciar clases, finalizar, cancelar); agrega y quita sus bloques de horario; consulta la ocupación de un aula.
- **Profesor:** consulta el detalle de sus grupos, sin acciones (RN-18). Los inscritos los agrega `matricula`.
- **Estudiante:** consulta el detalle de los grupos abiertos (RN-18). "Matricular" y "Ya matriculado" los agrega `matricula`.

**Requerimientos que cubre:** RFF-23 a RFF-29, la sección "Ocupación" de RFF-22 y el enlace "Ver la ocupación" del `409 RN-37` del aula (supuesto 8 de `SPEC-11-catalogos`). Reglas de interfaz: RUI-01 a RUI-04 (presentación con las piezas de `componentes`), RUI-06 a RUI-14, RUI-17, RUI-19 a RUI-22. Backend: RF-41 a RF-48, RN-07, RN-08, RN-09, RN-12, RN-13, RN-14, RN-15, RN-17, RN-18, RN-34 y la consulta 8. Además, las verificaciones heredadas de `catalogos` y de la arquitectura (§1).

### Alcance

1. **Dependencias** (`docs/arquitectura.md` §1, §10.4): `fullcalendar` y `@fullcalendar/angular` 7.1.5, y `temporal-polyfill` 1.0.8, las versiones que fijó la arquitectura, exactas. Ya están aprobadas en §1; si `pnpm` las rechaza (`minimumReleaseAge`, `trustPolicy`, scripts de instalación) o `pnpm audit` les encuentra un hallazgo alto o crítico, se pregunta antes de seguir.
2. **Clientes de `api/`** (§3.3), con sus alias en `models.ts`. Parámetros en minúscula, como en `catalogos`:
   - `GruposApi` (nuevo, `grupos-api.ts`): `listResource(filters)`, `getResource(id)`, `create`, `update`, `delete`, `changeEstado(id, estado)`, `addHorario(id, body)` (`201` con el `GrupoDetailResponse`) y `removeHorario(id, horarioId)`. `GruposFilters` = `page`, `pageSize`, `search` (NRC), `periodoId`, `cursoId`, `profesorId`, `estado` y `modalidad`. `GET /grupos/{id}/estudiantes` lo agrega `matricula`.
   - `AulasApi` (se amplía): `ocupacionResource(id, periodoId)` (`GET /aulas/{id}/ocupacion`; sin `periodoId`, el vigente; `404` sin vigente).
   - Alias: `GrupoDetailResponse`, `CreateGrupoRequest`, `UpdateGrupoRequest`, `ChangeEstadoRequest`, `AddHorarioRequest`, `HorarioResponse`, `BloqueHorarioResponse`, `Modalidad` y `DiaSemana`.
3. **Rutas** (§2.4, §2.5): el área `grupos` en `app.routes.ts` (`path: 'grupos'`, un solo prefijo, sin `matcher`), y en `grupos.routes.ts`, con `provideMaterialDefaults()` y el título de cada vista:

   | Ruta | Vista | Guarda | Cambios sin guardar |
   |---|---|---|---|
   | `/grupos` | `V-28` | `rolGuard('Administrador')` | — |
   | `/grupos/nuevo` | `V-29` | `rolGuard('Administrador')` | ✔ |
   | `/grupos/:id` | `V-30` | `authGuard` (RN-18 la decide la API) | — |
   | `/grupos/:id/editar` | `V-29` | `rolGuard('Administrador')` | ✔ |

   Un `:id` que no es un entero positivo muestra "no existe" sin llamar a la API, con `toId` de `features/route-id.ts`.
4. **`V-28` Grupos** (RFF-23), con `FilterBar`, `ContentState` y `PaginatedList`, el estado en la URL con los nombres de la API y los filtros y la tabla en una card (§6.2):
   - **Filtros:** búsqueda por NRC; periodo (`PeriodoSelect`, con "Todos"); curso y profesor (`SearchSelect` que busca al presionar Enter, con la "x", decisión 3); estado ("Todos" y los seis de RUI-19); modalidad ("Todas", Presencial, Virtual, Híbrida). En la URL: `search`, `periodoId` (`todos` para todos los periodos), `cursoId`, `profesorId`, `estado`, `modalidad`, `page` y `pageSize`.
   - **Periodo al entrar:** sin `periodoId` en la URL, el vigente; sin vigente (`404`), todos los periodos, con el aviso informativo "No hay un periodo vigente. Se muestran los grupos de todos los periodos." (`Banner`). "Ver grupos" de `V-23` llega con `periodoId=<id>`.
   - **Columnas:** NRC (principal, sin enlace), Curso ("ING-101 · Inglés conversacional I"), Profesor, Periodo, Modalidad (`smLabel`), Aula (o "—"), Cupos (ocupados de total: "18 de 25"), Estado (`StatusBadge` `estadoGrupo`) y Acciones.
   - **Acciones** (§6.2, decisión 1): el menú de tres puntos con todas las acciones del administrador según el estado, cada una con su ícono: "Ver detalle" (`visibility`), Editar (`edit`, salvo en Finalizado y Cancelado), la de avance ("Abrir grupo" `lock-open`, deshabilitada sin horarios; "Cerrar grupo" `lock`; "Iniciar clases" `play`; "Finalizar grupo" `flag`), "Cancelar grupo" (`cancel`, salvo en Finalizado y Cancelado) y, al final y en rojo, Eliminar (`delete`). Usan las mismas confirmaciones que el detalle (`GrupoActions`), y el listado se recarga después de cada una.
   - **"Registrar grupo"** arriba a la derecha.
   - **Estados** (RUI-13): cargando; error con "Reintentar"; vacío con filtros ("No hay resultados para los filtros aplicados.", con "Limpiar filtros"); vacío sin filtros (el periodo no cuenta como filtro, como en el wireframe): "No hay grupos en el periodo 2026-III." (o "No hay grupos registrados." con todos los periodos) y "Registrar grupo".
   - Después de eliminar, "Grupo eliminado" (RUI-21).
5. **`V-29` Registrar o editar grupo** (RFF-24), un componente para registrar y editar, con `HasUnsavedChanges`, el patrón de §5 (`FieldError`, `FormErrors`, `SubmitButton`, `applyServerErrors`, `focusFirstError`), la grilla de §5.1 y `ClearButton` en el NRC:
   - **Campos**, en los grupos del wireframe:
     - "Grupo": NRC (obligatorio, hasta 10, en mayúsculas al escribir, "Único en todo el sistema."), periodo, curso y profesor.
     - "Modalidad y cupo": modalidad (`mat-select`, "Elija una modalidad", "Presencial e híbrida usan aula; virtual, no."), aula y cupo (entero mayor que 0).
   - **Selectores con búsqueda** (`SearchSelect`, RN-17), cada uno con su texto de ayuda:
     - Periodo: `GET /periodos?search=`. Al registrar, empieza en el vigente, si lo hay ("Empieza en el periodo vigente.").
     - Curso: `GET /cursos?search=`, solo activos. La opción es "ING-101 · Inglés conversacional I", con el detalle "Básico · 48 horas".
     - Profesor: `GET /profesores?search=`, solo activos. La opción es el nombre completo, con la cédula de detalle.
     - Aula: `GET /aulas?search=`, solo activas. La opción es el código, con "Capacidad 18" y la ubicación de detalle.
   - **Aula según la modalidad** (supuesto 2 de `SPEC-06-grupos` de la API): en virtual, el campo desaparece y se envía `null`; en presencial o híbrida es obligatorio. El validador `grupoAula` (en `features/grupos`, decisión 2 de `SPEC-08-componentes`) lo aplica.
   - **Capacidad junto al cupo** (RN-09): "Capacidad del aula B-201: 18.", "Elija un aula para ver su capacidad." o "Sin aula: el cupo no depende de una capacidad." La capacidad sale de la opción elegida; al editar, de `GET /aulas/{id}` del aula del grupo. Al editar con matrículas, se agrega "No puede ser menor que los 12 cupos ocupados." RN-09 y el mínimo de RF-45 los decide la API (`409`); el cliente solo valida que el cupo sea un entero mayor que 0 (RUI-06).
   - **Registro:** el aviso "El grupo se crea en estado Planificado. Después de crearlo, agregue sus horarios para poder abrirlo." Con `201`, abre `V-30` con "Grupo registrado".
   - **Edición** (supuesto 4 de `SPEC-06-grupos` de la API): carga el grupo con `getResource(id)` (`ContentState`, con su `404`), rellena el formulario (con `initialText` en los selectores) y lo marca como limpio. En `Abierto`, `Cerrado` y `EnCurso`, NRC, periodo y curso quedan deshabilitados, con el aviso "El grupo está Abierto: solo se pueden cambiar el profesor, la modalidad, el aula y el cupo." Un grupo `Finalizado` o `Cancelado` abierto por su dirección no muestra el formulario (supuesto 3). Con éxito, vuelve a `V-30` con "Cambios guardados".
   - **Rechazos:** `400` por campo (RUI-02); `409` (`RN-07`, `RN-08`, `RN-09`, `RN-13`, `RN-17`, `RF-45`) con el `detail` arriba, sin perder lo escrito; `404` de un curso, profesor, periodo o aula, con el `detail` arriba ("No existe el profesor 12."), sin perder lo escrito (decisión 2).
   - **Cancelar** vuelve al detalle (edición) o al listado (registro), con la confirmación de cambios sin guardar (RUI-09).
6. **`V-30` Detalle de grupo** (RFF-25 a RFF-28), con `DetailHeader` y `ContentState` (`404`: "El grupo que busca no existe.", con el enlace a la página de inicio del rol; `403 RN-18`: el aviso de `V-09`):
   - **Encabezado:** "Grupo 1001 · Inglés conversacional I", la etiqueta de estado y la miga según el rol: "Grupos" (administrador, `V-28`), "Mis grupos" (profesor, `/mis-grupos`, que construye `matricula`) o el nombre del curso (estudiante, `V-22`).
   - **Acciones del administrador**, según el estado (RFF-26):
     - Una sola acción de avance: "Abrir grupo" (Planificado; deshabilitada sin horarios), "Cerrar grupo" (Abierto), "Iniciar clases" (Cerrado) o "Finalizar grupo" (En curso).
     - "Editar" y "Cancelar grupo", salvo en Finalizado y Cancelado.
     - "Eliminar", en todos los estados (la API decide con RN-34).
   - **Profesor y estudiante:** sin acciones.
   - **Avisos fijos** (`Banner`):
     - Planificado sin horarios: "El grupo se creó en estado Planificado." / "Para abrirlo a matrícula, agréguele al menos un horario.", con "Agregar horario" (administrador). Sale del estado del grupo, así que sigue al recargar (supuesto 4).
     - Cancelado: "Este grupo fue cancelado. Sus matrículas se retiraron."
   - **"Datos del grupo":** NRC, curso ("ING-101 · Inglés conversacional I"), profesor, periodo, modalidad y aula (o "—"; sin la capacidad, supuesto 5).
   - **"Cupos":** total, ocupados y disponibles.
   - **"Horarios":** una tabla (no la grilla, como el wireframe) con Día (`smLabel`), Inicio y Fin (`smTime`), en el orden de la API, y "Quitar" solo en Planificado. Vacío: "El grupo todavía no tiene horarios." "Agregar horario" en todos los estados salvo Finalizado y Cancelado. La explicación de lo que no se ofrece: "Los horarios solo se pueden quitar mientras el grupo está Planificado." y "Un grupo Finalizado o Cancelado no admite cambios de horario."
   - **Confirmaciones**, con `ConfirmService`, `run` y los textos del wireframe:
     - Cambios de estado (RFF-26, simple): "¿Abrir el grupo 1001?" ("Los estudiantes podrán matricularse. No se puede volver a Planificado."), "¿Cerrar…?", "¿Iniciar las clases…?" y "¿Finalizar…?". Con `409 RF-47`, el `detail`.
     - Cancelar (RFF-26, reforzada, RN-12): "¿Cancelar el grupo 1001?", con "Se retirarán las 18 matrículas activas del grupo (RN-12)." (los cupos ocupados) o "El grupo no tiene matrículas activas.", y "Volver" en lugar de "Cancelar".
     - Eliminar (RFF-28, reforzada): "¿Eliminar el grupo 1001?", "También se eliminan sus horarios." y la recomendación de cancelarlo. Con `204`, vuelve a `V-28` con "Grupo eliminado". Con `409 RN-34`, el `detail` y "Cancelar el grupo en su lugar", que cierra la ventana y abre la confirmación de cancelar (decisión 4).
     - Quitar un bloque (RFF-27, simple): "¿Quitar el horario del lunes?", "Se quita el bloque de lunes de 6:00 p. m. a 8:00 p. m. del grupo 1001." Con `409 RF-48`, el `detail`.
     - Con éxito, el detalle se recarga y avisa: "Grupo abierto", "Grupo cerrado", "Clases iniciadas", "Grupo finalizado", "Grupo cancelado", "Horario quitado" (supuesto 6).
   - **Agregar horario** (RFF-27): la ventana `HorarioDialog` ("Agregar horario al grupo 1001"), un formulario dentro de un `MatDialog`:
     - Campos: día (`mat-select`, de lunes a domingo), hora de inicio y hora de fin (`mat-timepicker` de 12 horas, cada 15 minutos, §7).
     - El validador `horarioRange` (RN-15, en `features/grupos`) marca la hora de fin: "Debe ser posterior a la hora de inicio."
     - Las horas se envían como `'HH:mm:ss'`.
     - Los rechazos `409` (`RN-14`, `RN-07`, `RN-08`, `RN-06`) muestran el `detail`, que nombra el NRC con que choca, sin cerrar la ventana ni perder lo elegido; `400`, por campo.
     - Con `201`, cierra, el detalle toma el `GrupoDetailResponse` de la respuesta sin otra petición, y avisa "Horario agregado".
   - **Sin secciones de otros módulos:** los inscritos, "Matricular", "Ya matriculado" y el historial los agregan `matricula` y `sistema` (decisión 2 del mapa).
7. **`V-27`, sección "Ocupación"** (RFF-22, RF-41), solo para el administrador, en `features/catalogos/aula-detail/` (es una sección de una vista de `catalogos`, y las áreas no se importan entre sí, §2.3):
   - `PeriodoSelect` sin "Todos", que empieza en el vigente. Sin vigente, pide elegir un periodo (RFF-29). El periodo elegido va en la URL del detalle (`periodoId`).
   - `WeeklySchedule` con los bloques de `ocupacionResource`: NRC, curso y profesor. Cada bloque abre `V-30`.
   - Vacío: "El aula no tiene clases en 2026-III." / "Cambie el periodo para ver la ocupación de otros periodos."
   - **"Ver la ocupación"** del `409 RN-37` al desactivar el aula (supuesto 8 de `SPEC-11-catalogos`): en `V-27`, cierra la ventana y lleva a la sección; desde `V-25`, abre `V-27` en `#ocupacion`, que recibe el foco. Es como "Ver sus grupos" de `V-22`.
8. **`shared/ui`** (§6.2, §6.3), con su ejemplo en el catálogo de componentes, sección 10 (decisión 7 del mapa):
   - **`WeeklySchedule`:** de presentación pura. Recibe los bloques (`ScheduleBlock`: `dia`, `horaInicio`, `horaFin`, `grupoId`, `nrc`, `curso` y un `detail` con el aula o el profesor) y el texto del vacío, y avisa `grupoSelect(grupoId)`.
     - Desde 600 px: FullCalendar (`timeGridWeek`), cargado con `@defer` solo en pantallas anchas, con la configuración de §6.3.
     - Por debajo de 600 px: la lista propia por día. La misma lista queda, oculta a la vista, para los lectores de pantalla.
     - La configuración y la lista salen de funciones puras en su propio archivo (`weekly-schedule-config.ts`): días, rango de horas y domingo.
     - Las variables `--fc-classic-*` se mapean a la paleta en los estilos globales (§6.6), sin selectores de las clases internas.
   - **`SearchSelect`:** la opción `searchOn: 'enter'` y la "x" que quita la elección, para los filtros de `V-28` (decisión 3).
   - **`PeriodoSelect`:** un `mat-select` con los periodos que le pasa la vista (`PeriodoResponse[]`), el vigente marcado "(vigente)" y, opcional, "Todos los periodos". Sin valor, "Elija un periodo". No pide nada a la API (`shared` solo usa los tipos de `api`). Reemplaza el `mat-select` de periodo de la sección "Grupos" de `V-22`, como previó el supuesto 2 de `SPEC-11-catalogos`.
9. **Menú:** la entrada "Grupos" ya existe en `nav-items.ts` y es la página de inicio del administrador (`home-route.ts`); deja de caer en `V-10`.
10. **Cierre:**
    - La carga inicial: se mide y queda en 550 kB o menos (verificación heredada de `componentes`). Ni el área `grupos` ni FullCalendar entran en ella; FullCalendar tampoco entra en el chunk de `V-27`, solo en su bloque `@defer`.
    - Verificaciones heredadas, que se quitan del mapa al cumplirse:
      - **Arquitectura §1:** `WeeklySchedule` funciona en Chrome, Edge y Brave (Firefox y Safari siguen en `sistema`).
      - **`catalogos`:** "Ver grupos" de `V-23` abre `V-28` filtrado por el periodo, y cada grupo de `V-22` abre su `V-30`.
      - **`catalogos`:** si el cierre es el 2026-12-06 o después, `pnpm update cross-spawn`, los comandos de cierre y `pnpm audit` sin críticos; si es antes, pasa a `matricula`.
    - Revisión manual de las tres vistas y de la ocupación de `V-27` contra sus wireframes, con los tres roles en `V-30`.
    - La versión sube a `0.8.0` (§11.3).
11. **Pruebas** (§9): las de *Testing Strategy*.

### Fuera de alcance
- **Estudiantes inscritos de `V-30`** (RFF-38, `GET /grupos/{id}/estudiantes`, el retiro): `matricula`.
- **"Matricular" y "Ya matriculado"** en `V-30` (y en `V-01` y `V-22`): `matricula`.
- **Los horarios de las personas** (`V-34`, y las pestañas de `V-16` y `V-19`), que reutilizan `WeeklySchedule` y `PeriodoSelect`: `matricula`.
- **`V-35` Mis grupos**: `matricula`. La miga "Mis grupos" del profesor apunta a su ruta y lleva a `V-10` hasta entonces.
- **"Ver historial de cambios"** en `V-30` y `V-27`: `sistema`.
- **`WeeklySchedule` en Firefox y Safari**: la verificación heredada de `sistema`.
- Lighthouse y el CLS de una vista con listado: siguen en la verificación heredada de `sistema`.
- Pruebas e2e: siguen diferidas.

## Tech Stack

Lo de `docs/arquitectura.md` §1. **Agrega las dependencias que §1 ya fijó:** `fullcalendar` y `@fullcalendar/angular` 7.1.5 y `temporal-polyfill` 1.0.8, solo para `WeeklySchedule`. Usa `httpResource`, Reactive Forms tipados, `mat-select`, `mat-timepicker` con `AppDateAdapter`, `mat-menu`, `MatDialog`, `BreakpointObserver` de la CDK y las piezas de `shared/`: `PaginatedList`, `FilterBar`, `ContentState`, `StatusBadge`, `DetailHeader`, `Banner`, `ConfirmService`, `ActionError`, `NotificationService`, `SubmitButton`, `FieldError`, `FormErrors`, `ClearButton`, `SearchSelect`, `applyServerErrors`, `focusFirstError`, los validadores (`integer`, `greaterThan`) y los pipes `smTime`, `smLabel` y `smSchedule`.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm add fullcalendar@7.1.5 @fullcalendar/angular@7.1.5 temporal-polyfill@1.0.8   # una sola vez, en la tarea de WeeklySchedule
pnpm start                         # http://localhost:5173/grupos, con la API en http://localhost:5022
pnpm test --watch=false
pnpm lint
pnpm format:check
pnpm build
pnpm audit
```

**Cierre del módulo:** `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`. Después, la revisión de las tres vistas y de la ocupación de `V-27` contra sus wireframes con la API en marcha y la base sembrada por `datos-prueba`. En `V-29` y en la ventana del horario, provocar el error de un campo y comprobar que los demás de su fila no cambian de alto.

## Project Structure

```
src/app/
  api/
    grupos-api.ts              nuevo
    aulas-api.ts               + ocupacionResource
    models.ts                  + los alias del grupo, el horario y el bloque
  shared/ui/
    weekly-schedule/           nuevo: WeeklySchedule, weekly-schedule-config.ts (funciones puras) y el calendario diferido
    periodo-select/            nuevo: PeriodoSelect
    search-select/             + searchOn: 'enter' (decisión 3)
  core/pages/component-catalog/
    catalog-sections.ts        la sección 10 deja de estar pendiente
    examples/                  + el ejemplo de la grilla y del selector de periodo
  features/
    catalogos/
      aula-detail/             + aula-ocupacion/: la sección "Ocupación" de V-27
      aula-actions.ts          + "Ver la ocupación" en el 409 RN-37
      curso-detail/curso-grupos/
                               el filtro de periodo pasa a PeriodoSelect
    grupos/
      grupos.routes.ts
      grupo-list/              V-28 (+ grupo-params.ts: normalizar y construir los parámetros)
      grupo-form/              V-29 (+ grupo-aula.ts: el validador de la modalidad y el aula)
      grupo-detail/            V-30
      horario-dialog/          la ventana "Agregar horario" (+ horario-range.ts: el validador de RN-15)
      grupo-actions.ts         las confirmaciones de los cambios de estado, cancelar y eliminar
  app.routes.ts                + el área grupos
src/styles/                    + las variables --fc-classic-* mapeadas a la paleta
src/testing/                   + un GrupoDetailResponse y un BloqueHorarioResponse de ejemplo
```

Los nombres siguen §10.1: la entidad en español y la parte técnica en inglés (`GrupoList`, `GrupoForm`, `GrupoDetail`, `GrupoActions`, `HorarioDialog`, `AulaOcupacion`, `PeriodoSelect`, `grupoAula`, `horarioRange`, `changeEstado`, `addHorario`).

## Code Style

El de `docs/arquitectura.md` §3.3, §5 y §6, y el de `catalogos`. Un cambio de estado, con la acción que corresponde a cada estado en una tabla:

```ts
// features/grupos/grupo-actions.ts
/** La acción de avance de cada estado (RFF-26, supuesto 5 de SPEC-06-grupos de la API). */
export const NEXT_ESTADO: Partial<Record<EstadoGrupo, EstadoTransition>> = {
  Planificado: { estado: 'Abierto', action: 'Abrir grupo', done: 'Grupo abierto' },
  Abierto: { estado: 'Cerrado', action: 'Cerrar grupo', done: 'Grupo cerrado' },
  Cerrado: { estado: 'EnCurso', action: 'Iniciar clases', done: 'Clases iniciadas' },
  EnCurso: { estado: 'Finalizado', action: 'Finalizar grupo', done: 'Grupo finalizado' },
};

async advance(grupo: GrupoResponse): Promise<boolean> {
  const next = NEXT_ESTADO[grupo.estado];
  if (!next) return false;
  const done = await this.confirm.confirm({
    title: TRANSITION_TITLE[next.estado](grupo.nrc),
    message: TRANSITION_MESSAGE[next.estado],
    action: next.action,
    running: 'Guardando…',
    run: () => firstValueFrom(this.gruposApi.changeEstado(grupo.id, next.estado)),
  });
  if (done) this.notifications.success(next.done);
  return done;
}
```

## Testing Strategy

- **Unitarias (Vitest, `TestBed`)**:
  - **Clientes de `api/`** (`HttpTestingController`): cada método de `GruposApi` y `ocupacionResource` con su verbo, URL, cuerpo y parámetros (sin los vacíos).
  - **Validadores:** `grupoAula` (aula obligatoria en presencial e híbrida, ninguna en virtual); `horarioRange` (RN-15: fin igual al inicio es inválido, un minuto después es válido, sin error mientras falte una hora).
  - **`WeeklySchedule`** (§9): la configuración (el domingo oculto salvo con bloques ese día, el rango de horas redondeado a la hora, la traducción de `Lunes`…`Domingo` a 1…0) y la lista por día (agrupada y ordenada); en pantalla angosta dibuja la lista, sin cargar el calendario; el vacío; `grupoSelect` desde la lista. FullCalendar no se prueba.
  - **`PeriodoSelect`:** "(vigente)", "Todos los periodos" solo si se pide, "Elija un periodo" sin valor y el aviso del cambio.
  - **`SearchSelect` con `searchOn: 'enter'`:** no busca mientras se escribe; busca con Enter; elegir avisa el id; la "x" borra el texto y la elección. Con `'typing'`, sus pruebas actuales siguen pasando.
  - **Parámetros de `V-28`:** la normalización de cada filtro (ids, `estado`, `modalidad`, `periodoId=todos`) y los `queryParams` sin los valores por defecto.
  - **`V-28`:** los filtros de curso y profesor (aplicar al elegir, quitar con la "x", el nombre pedido con un id en la URL, un id inexistente que se quita); columnas y filas ("18 de 25", "—" sin aula); el periodo vigente por defecto y, sin vigente, todos con el aviso; el menú según el estado; los vacíos (el periodo no cuenta como filtro); filtros y página en la URL; el aviso después de eliminar.
  - **`V-29`:** registrar y editar con el cuerpo correcto (NRC en mayúsculas, `aulaId: null` en virtual); el vigente por defecto al registrar; el aula que aparece y desaparece con la modalidad; la capacidad junto al cupo; los campos deshabilitados según el estado y el formulario ausente en Finalizado y Cancelado; validación en el cliente; `400` por campo; `409` arriba; el `404` de un dato referenciado, arriba (decisión 2); el destino y el aviso de cada éxito; cambios sin guardar.
  - **`V-30`:** datos, cupos y horarios; la miga según el rol; acciones según el estado (una sola de avance, "Abrir" deshabilitada sin horarios, sin "Editar" ni "Cancelar grupo" en Finalizado y Cancelado) y ninguna para profesor y estudiante; cada cambio de estado; cancelar con la cantidad de matrículas activas; eliminar con éxito y con `409 RN-34`, cuya alternativa abre la confirmación de cancelar (decisión 4); quitar un bloque solo en Planificado, con `409 RF-48`; los avisos fijos; `404`, `403 RN-18` y `:id` inválido.
  - **`HorarioDialog`:** el cuerpo con las horas en `'HH:mm:ss'`; RN-15 en el cliente; un `409` con el `detail` sin cerrar la ventana; el detalle actualizado con la respuesta.
  - **`V-27`:** la ocupación solo para el administrador; el vigente por defecto; sin vigente, "Elija un periodo"; el vacío; un bloque abre `V-30`; "Ver la ocupación" del `409 RN-37`, en `V-27` y desde `V-25`.
  - **`V-22`:** la sección "Grupos" sigue pasando sus pruebas con `PeriodoSelect`.
  - **Rutas:** cada ruta con su guarda, su título y su `canDeactivate`.
- **Manual**, con la API en marcha y los datos de `datos-prueba`, contra los wireframes, en escritorio y a 360 px:
  - Un grupo de punta a punta: registrarlo, agregarle horarios (con un choque `409 RN-07` u `RN-08`), abrirlo, cerrarlo, iniciar clases y finalizarlo; editar uno abierto; cancelar uno con matrículas; eliminar uno recién creado y rechazar la eliminación de uno con matrículas.
  - `V-30` como profesor (un grupo suyo y uno ajeno, `403`) y como estudiante (un grupo abierto y uno que no, `403`).
  - La ocupación de un aula en la grilla (Chrome, Edge y Brave) y en la lista por día a 360 px; un bloque abre su grupo; sin vigente, pide elegir un periodo.
  - Las verificaciones heredadas de `catalogos`: los enlaces de `V-23` y `V-22`.
  - Recargar y volver atrás conservan los filtros y la página de `V-28` y el periodo de la ocupación.

## Boundaries

- **Siempre:**
  - Las reglas de `AGENTS.md` y de la arquitectura §2.3: solo `api/` usa `HttpClient`; las vistas usan los clientes directamente (§2.1); `shared/` no pide datos.
  - El estado de los listados y de los filtros de periodo en la URL, con los nombres de la API (§3.4).
  - Los textos de la API (`detail`) tal como llegan (RUI-01); los propios, los del wireframe.
  - Las horas se muestran con los formateadores de §7 y se envían como `'HH:mm:ss'`.
  - Commit después de cada tarea, en la rama `grupos` (decisión 5 del mapa).
- **Preguntar antes:**
  - Cambiar `SessionService`, los interceptores, las guardas o las piezas de `shared/` más allá de `WeeklySchedule`, `PeriodoSelect` y la opción `searchOn` de `SearchSelect`.
  - Una dependencia distinta de las tres de §1, otra versión de ellas, o un ícono distinto de los cinco de la decisión 1.
  - Si la API responde algo que esta spec no prevé (decisión 4 del mapa).
- **Nunca:**
  - Modificar la API desde este proyecto (decisión 4 del mapa).
  - Estilar FullCalendar con selectores de sus clases internas (§6.3).
  - Descargar FullCalendar en la carga inicial, en pantallas angostas o en vistas sin grilla.
  - Pedir los inscritos de un grupo o mostrar "Matricular" en este módulo.
  - Reimplementar en el cliente reglas que no sean de validación de formulario (RN-07, RN-08, RN-09, RN-12, RN-14, RN-17, RN-18, RN-34, RF-45, RF-47 y RF-48 las decide la API). Ocultar o deshabilitar una acción según el estado es solo una ayuda (§4.4).

## Success Criteria

1. Las tres vistas se abren en sus rutas, cargadas en diferido en el área `grupos`, con las guardas de la tabla del alcance; el estudiante o el profesor que entra a `/grupos` ve `V-09`.
2. `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` pasan; la carga inicial queda en 550 kB o menos, y ni el área `grupos` ni FullCalendar entran en ella.
3. Las pruebas de la estrategia pasan.
4. Con la API en marcha, el administrador registra, edita (con los campos que permite cada estado), lleva por todos sus estados, cancela y elimina grupos, y agrega y quita bloques de horario, con los avisos y los destinos del alcance.
5. Los rechazos se muestran junto a la acción: `409 RN-07`, `RN-08`, `RN-09`, `RN-13`, `RN-14`, `RN-17`, `RF-45`, `RF-47`, `RF-48`, `RN-34` (con su alternativa), el `400` de RN-15 en la hora de fin y el `404` de un dato referenciado.
6. `V-30` muestra a cada rol lo suyo: el administrador, las acciones según el estado; el profesor y el estudiante, solo los datos; `403 RN-18`, el aviso de `V-09`.
7. La ocupación de `V-27` muestra la grilla del periodo elegido en pantallas anchas y la lista por día a 360 px; un bloque abre `V-30`; sin vigente pide elegir un periodo; "Ver la ocupación" lleva a ella.
8. Los filtros y la página de `V-28` y el periodo de la ocupación viven en la URL (RUI-11); "Ver grupos" de `V-23` abre `V-28` filtrado y cada grupo de `V-22` abre su `V-30` (verificación heredada de `catalogos`).
9. `WeeklySchedule` funciona en Chrome, Edge y Brave (verificación heredada de la arquitectura).
10. Las vistas coinciden con sus wireframes en escritorio y a 360 px (tarjetas, sin desplazamiento horizontal), y se usan con el teclado.
11. `pnpm audit` no tiene hallazgos altos ni críticos, o quedan anotados con su justificación (`cross-spawn`, según la fecha del cierre).
12. La versión es `0.8.0`.

## Supuestos

1. **El área `grupos` usa `path: 'grupos'`**, no un `matcher`: sus cuatro rutas comparten el prefijo, como `oferta`. No es un área de un solo rol (`V-30` es para todos con sesión), así que filtra por rol en cada ruta (§2.5).
2. **El NRC se convierte a mayúsculas al escribir**, como el código del curso (supuesto 1 de `SPEC-11-catalogos`). La API también lo hace (supuesto 1 de su `SPEC-06-grupos`), así que es solo presentación.
3. **Un grupo `Finalizado` o `Cancelado` abierto en `/grupos/:id/editar`** muestra "Un grupo Finalizado o Cancelado no se puede editar." con el enlace a su detalle, sin formulario. Ninguna acción lleva ahí; solo se llega escribiendo la dirección.
4. **El aviso del grupo sin horarios sale del estado del grupo** (Planificado sin bloques), no del estado de la navegación como el `correoEnviado: false` de `personas`. Así sigue al recargar y desaparece al agregar el primer bloque, y explica por qué "Abrir grupo" está deshabilitado.
5. **`V-30` muestra el aula sin su capacidad.** El wireframe dice "A-101 (capacidad 25)", pero RFF-25 no la pide y `GrupoDetailResponse` no la trae; pedirla exigiría `GET /aulas/{id}`, que el estudiante no puede usar. La capacidad se ve en `V-29`, junto al cupo, que es donde importa (RN-09).
6. **Avisos de éxito de los cambios de estado y de los horarios** ("Grupo abierto", "Horario agregado"…), como pide RUI-21, aunque el wireframe solo muestra "Grupo registrado".
7. **El periodo de la ocupación va en la URL de `V-27`** (`periodoId`), como el de la sección "Grupos" de `V-22`, para conservarlo al recargar y al volver de `V-30`.
8. **El `PeriodoSelect` de la ocupación y de `V-28` recibe hasta 100 periodos** (`GET /periodos?pageSize=100`, los más recientes primero), como la sección "Grupos" de `V-22`. Un instituto abre pocos periodos al año.
9. **Los selectores de `V-29` muestran hasta 10 opciones** por búsqueda (el `SearchSelect` de §6.2) y solo los registros activos (`incluirInactivos` sin enviar). Al editar, el valor actual se muestra con `initialText` aunque esté inactivo; si se mantiene, la API decide (`409 RN-17` solo si cambió, según su supuesto 4).

## Decisiones

1. **El menú de `V-28` lleva todas las acciones del administrador** (2026-12-04, decidido por el usuario, opción A). Como pide §6.2: "Ver detalle", Editar, la acción de avance según el estado, "Cancelar grupo" y Eliminar, con las mismas confirmaciones del detalle. Se agregan cinco íconos de Material Symbols a `public/icons/` y a `provideIcons()`: `lock-open` (`lock_open`), `lock`, `play` (`play_arrow`), `flag` y `cancel`. Se anotan en §6.6 de la arquitectura. Se descartó dejar los cambios de estado solo en el detalle (opción B).
2. **El `404` de un dato referenciado en `V-29` se muestra arriba del formulario** (2026-12-04, decidido por el usuario, opción A). La API responde el `404` de un curso, profesor, periodo o aula sin `code` ni campo, con un texto que ya nombra el dato ("No existe el profesor 12."). Se muestra como los `409`, arriba y sin perder lo escrito. Se aparta de RFF-24 ("en su campo"), que se ajusta en `docs/requerimientos.md`. Se descartaron ubicarlo leyendo el texto de la API (opción B) y pedir una corrección a la API (opción C).

3. **Los filtros de curso y profesor de `V-28` son selectores con búsqueda que buscan al presionar Enter** (2026-12-04, decidido por el usuario). Una lista (`mat-select`) llega a 100 registros como máximo (el `pageSize` máximo de la API) y, con más, los demás no aparecen y no se pueden filtrar, sin ningún aviso; con los inactivos, que el filtro necesita para los grupos de periodos anteriores, el límite se alcanza antes. El selector:
   - Busca al presionar Enter, no mientras se escribe, como la búsqueda de `FilterBar` (RUI-11), y sin botón "Buscar". Las coincidencias (hasta 10, incluidos los inactivos) se muestran en el panel del autocompletado; elegir una aplica el filtro y vuelve a la página 1.
   - Lleva dentro la "x" (`ClearButton`), que borra lo escrito y quita el filtro.
   - Es `SearchSelect` con una opción nueva, `searchOn: 'enter'` (por defecto, `'typing'`, que no cambia para los formularios), con su ejemplo en el catálogo de componentes. Se anota en §6.2 de la arquitectura, y RUI-11 se ajusta en `docs/requerimientos.md`.
   - Con `cursoId` o `profesorId` en la URL (al recargar, al volver atrás o desde un enlace), la vista pide `GET /cursos/{id}` o `GET /profesores/{id}` para mostrar su nombre. Un id que no existe (`404`) se quita del filtro.
   - Se descartó la lista (opción A), que no escala.
4. **"Cancelar el grupo en su lugar" abre la confirmación de cancelar** (2026-12-04, decidido por el usuario, opción A). La API solo elimina un grupo que nunca tuvo matrículas (RN-34). Ante el `409 RN-34`, la ventana de eliminar muestra el `detail` y "Cancelar el grupo en su lugar", que la cierra y abre la confirmación reforzada de cancelar, con "Se retirarán las N matrículas activas del grupo (RN-12)." (o "El grupo no tiene matrículas activas."). Al confirmarla, el grupo pasa a Cancelado, la API retira sus matrículas activas con el motivo "Cancelación del grupo", el detalle (o el listado) se recarga y avisa "Grupo cancelado". Se descartó cancelar en la misma ventana (opción B), que retiraba matrículas sin mostrar cuántas.

## Preguntas abiertas

Ninguna.

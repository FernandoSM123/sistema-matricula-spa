# Spec: matricula

Módulo `matricula` del [mapa de módulos](mapa-modulos.md). Depende de `oferta`, `catalogos`, `personas` y `grupos` (y, a través de ellos, de `acceso`, `componentes`, `nucleo` y las correcciones [`sesiones`](SPEC-07-sesiones.md) y [`apariencia`](SPEC-14-apariencia.md)). Es la única área que otras importan (§2.3, §2.4 de la arquitectura): sus ventanas y el retiro se abren desde `V-01`, `V-16`, `V-22` y `V-30`. Reutiliza `WeeklySchedule` y `PeriodoSelect` de `grupos`.

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Completada** | [Aprobado](../tasks/15-matricula/plan.md) | [Aprobadas](../tasks/15-matricula/todo.md) | 14/14 tareas completadas |

**Historial:**
- 2026-12-07: v1 en revisión, en la rama `matricula`. Tres preguntas abiertas: qué exporta el `index.ts` del área (pregunta 1), la búsqueda de grupos por curso del administrador en `V-32`, brecha B-09 (pregunta 2), y "Cambiar de grupo" ante el `409 RN-05` (pregunta 3).
- 2026-12-07: el usuario resuelve las tres preguntas con la opción recomendada y aprueba los nombres: el `index.ts` exporta también las secciones (decisión 1); B-09 se resuelve en la API con COR-06, ya implementada y pendiente de su verificación con sesión (decisión 2); "Cambiar de grupo" ante el `409 RN-05` (decisión 3); los nombres (decisión 4). Sin preguntas abiertas.
- 2026-12-07: COR-06 cerrada en la API (PR #17), verificada por el usuario con sesión: B-09 queda resuelta. La búsqueda distingue tildes (decisión 2).
- 2026-12-07: v1 aprobada por el usuario. Plan y tareas en revisión (14 tareas).
- 2026-12-07: plan y tareas aprobados (14 tareas).
- 2026-12-07: T1 implementada (clientes de la API, `cross-spawn` 7.1.2, `typescript-eslint` 8.73.0). Su comprobación contra la API en marcha queda para las revisiones de las tareas siguientes.
- 2026-12-07: T2 completada: el título del rechazo (`heading`, `errorHeading`, `matriculaErrorHeading`) y la marca "Nueva", revisados por el usuario en `/componentes`.
- 2026-12-07: T3 completada: el área y `V-31` Mis matrículas con `MatriculaTable`, revisada por el usuario como estudiante.
- 2026-12-07: T4 completada: el retiro (`WithdrawAction`) y "Retirarme" en `V-31`. El usuario cambia "habría que matricularla de nuevo" por "habría que hacer la matrícula de nuevo" en la ventana del administrador en `V-16` (punto 6), también en su wireframe.
- 2026-12-07: T5 completada: `V-32` del estudiante (`EnrollDialog`), `EnrollButton` y "Matricular" en `V-01`, revisados por el usuario.
- 2026-12-07: T6 completada: "Matricular" en `V-22` y `V-30`, revisado por el usuario. En `V-30`, "Ya matriculado" va en el encabezado, como pide la spec.
- 2026-12-07: T7 completada: `V-33` Cambiar de grupo, desde "Actuales" de `V-31` y desde el rechazo `RN-05` de `V-32`; revisado por el usuario (punto de verificación de T3 a T7). Tras el cambio desde `RN-05` se abre `V-31` con la matrícula nueva marcada.
- 2026-12-07: T8 completada: `V-34` Mi horario con `HorarioSection`, revisado por el usuario. El profesor de cada bloque va con su nombre completo.
- 2026-12-07: T9 completada: `V-35` Mis grupos con `ProfesorGrupos`, revisado por el usuario.
- 2026-12-07: T10 completada: los inscritos de `V-30` con `GrupoInscritos`, revisado por el usuario (punto de verificación como profesor y administrador). "Retiradas" sin ninguna: "No hay matrículas retiradas en este grupo.".
- 2026-12-07: T11 completada: las pestañas de `V-16` (Datos, Matrículas y Horario) y "Ver sus matrículas" del `409 RN-36`, revisado por el usuario.
- 2026-12-07: T12 completada: `V-32` del administrador ("Matricular" en `V-16`, con el periodo y el buscador de grupos), revisado por el usuario.
- 2026-12-07: T13 completada: las pestañas de `V-19` (Datos, Grupos y Horario) y "Ver sus grupos" del `409 RN-37`, revisado por el usuario.
- 2026-12-08: T14 completada: cierre del módulo, versión 0.9.0. Se cumplen los 13 criterios de éxito, con la revisión final del usuario. `minimatch` en 11.0.10: `pnpm audit` sin hallazgos. La carga inicial queda en 513,02 kB, sin el área `matricula` ni FullCalendar.
- 2026-12-11: [COR-SPA-02](../correcciones/COR-SPA-02-ajustes-interfaz.md), después del cierre: el historial de `V-31` y la pestaña "Matrículas" de `V-16` empiezan en el periodo vigente, marcado "(vigente)", como `V-28` y `V-35`; "Todos los periodos" va en la URL como `periodoId=todos` (C-03).

## Objetivo

Construir la matrícula en el SPA: que el estudiante matricule, se retire y cambie de grupo por su cuenta, y consulte sus matrículas, su historial y su horario; que el profesor consulte sus grupos, su horario y los estudiantes de cada grupo; y que el administrador haga la matrícula de cualquier estudiante desde su detalle y consulte los inscritos de un grupo. Agrega las secciones que la decisión 2 del mapa dejó pendientes en `V-01`, `V-16`, `V-19`, `V-22` y `V-30`.

**Usuarios:**
- **Estudiante:** matricula desde la oferta, los grupos de un curso o el detalle de un grupo; consulta sus matrículas actuales y su historial; se retira y cambia de grupo; consulta su horario.
- **Profesor:** consulta sus grupos (su página de inicio), su horario y los estudiantes inscritos en sus grupos, sin acciones.
- **Administrador:** matricula, retira y cambia de grupo a un estudiante desde su detalle (`V-16`), sin las restricciones de estado del grupo ni de fechas (supuesto 1 de `SPEC-07-matriculas` de la API); consulta las matrículas y el horario del estudiante, los grupos y el horario del profesor, y los inscritos de un grupo, donde también retira.

**Requerimientos que cubre:** RFF-30 a RFF-38, y los enlaces "Ver sus matrículas" (`409 RN-36`) y "Ver sus grupos" (`409 RN-37`) de RFF-16, pendientes desde `personas` (supuesto 5 de [`SPEC-12-personas`](SPEC-12-personas.md)). Reglas de interfaz: RUI-01 a RUI-04 (con el título por `code` de RFF-30), RUI-07, RUI-08, RUI-10 a RUI-17, RUI-19 a RUI-22, RUI-24. Backend: RF-20, RF-21, RF-27, RF-28, RF-49, RF-51 a RF-54, RN-01 a RN-06, RN-10, RN-11, RN-18, consultas 2, 3, 5, 6, 7 y 10. Además, la verificación heredada de `catalogos` (`cross-spawn` y `minimatch`) y la de la carga inicial.

### Alcance

1. **Clientes de `api/`** (§3.3), con sus alias en `models.ts`. Parámetros en minúscula, como en `catalogos`:
   - `MatriculasApi` (nuevo, `matriculas-api.ts`): `enroll(estudianteId, grupoId)` (`POST /matriculas`), `withdraw(id)` (`POST /matriculas/{id}/retiro`) y `changeGrupo(id, grupoDestinoId)` (`POST /matriculas/{id}/cambio-grupo`). `GET /matriculas/{id}` queda fuera (§7.1 de los requerimientos).
   - `MeApi` (se amplía): `matriculasResource(filters)`, `enroll(grupoId)` (`POST /me/matriculas`), `gruposResource(filters)` y `horarioResource(periodoId)`.
   - `EstudiantesApi` (se amplía): `matriculasResource(id, filters)` y `horarioResource(id, periodoId)`.
   - `ProfesoresApi` (se amplía): `gruposResource(id, filters)` y `horarioResource(id, periodoId)`.
   - `GruposApi` (se amplía): `estudiantesResource(id, filters)` (`GET /grupos/{id}/estudiantes`).
   - `MatriculasFilters` = `page`, `pageSize`, `search` (curso o NRC), `periodoId` y `estado`. `EstudiantesGrupoFilters` = `page`, `pageSize`, `search` (nombre, apellidos o cédula) y `estado`. Los grupos de un profesor usan `page`, `pageSize` y `periodoId`.
   - Alias: `MatriculaResponse`, `EstudianteGrupoResponse`, `EnrollRequest`, `ChangeGrupoRequest`, `EstadoMatricula` y `MotivoRetiro`. `BloqueHorarioResponse` ya existe.
2. **Rutas** (§2.4, §2.5): el área `matricula` en `app.routes.ts`, con `matcher: firstSegmentIn(AREA_SEGMENTS.matricula)`, porque sus tres rutas no comparten prefijo (como `acceso` y `cuenta`), y en `matricula.routes.ts`, con `provideMaterialDefaults()` y el título de cada vista:

   | Ruta | Vista | Guarda |
   |---|---|---|
   | `/mis-matriculas` | `V-31` | `rolGuard('Estudiante')` |
   | `/mi-horario` | `V-34` | `rolGuard('Estudiante', 'Profesor')` |
   | `/mis-grupos` | `V-35` | `rolGuard('Profesor')` |

   `V-32` y `V-33` son ventanas, sin ruta (§2.4). Las tres entradas del menú y las páginas de inicio del estudiante y del profesor ya apuntan a estas rutas (`nav-items.ts`, `home-route.ts`); dejan de caer en `V-10`.
3. **`V-31` Mis matrículas** (RFF-32), la página de inicio del estudiante:
   - **Encabezado:** "Mis matrículas", "Sus cursos del periodo y su historial." y "Ver la oferta académica".
   - **Barra del periodo vigente** (`GET /periodos/vigente`): "Periodo 2026-III", "Matrícula del 09/11/2026 al 28/11/2026" y "Retiros hasta el 11/12/2026". Sin vigente (`404`), no se muestra.
   - **Pestañas** (`mat-tab-group`, la activa en la URL: `?pestana=historial`):
     - **Actuales:** `GET /me/matriculas?estado=Activa&periodoId=<vigente>`. Columnas: Curso ("ING-101 · Inglés conversacional I"), NRC, Profesor, Modalidad (`smLabel`), Estado del grupo (`StatusBadge` `estadoGrupo`), Matriculado el (`smDate`) y Acciones: "Ver grupo" (`V-30`), "Cambiar de grupo" (`V-33`) y "Retirarme" (RFF-33), en el menú de tres puntos (§6.2). Vacío: "No tiene matrículas en el periodo 2026-III." y "Ver la oferta académica". Sin vigente: "No hay un periodo vigente." / "Sus matrículas anteriores están en la pestaña Historial."
     - **Historial:** `GET /me/matriculas`, con `FilterBar`: búsqueda (curso o NRC), periodo (`PeriodoSelect` con "Todos los periodos", que empieza en todos) y estado ("Todos", Activa, Retirada). Columnas: Curso, NRC, Periodo, Profesor, Estado del grupo, Matrícula (`StatusBadge` `estadoMatricula` y la fecha), Retiro ("19/11/2026 · Cambio de grupo", o "—") y Acciones: solo "Ver grupo". Vacío sin filtros: "Todavía no tiene matrículas." y "Ver la oferta académica"; con filtros, el de RUI-13.
   - Filtros, página y pestaña en la URL (RUI-11), con los nombres de la API.
   - **Después de matricular** (desde `V-01`, `V-22` o `V-30`), abre "Actuales" con "Matrícula registrada en el grupo 1007" y la marca "Nueva" en esa fila (supuesto 5).
4. **`V-32` Matricular en un grupo** (RFF-30, RFF-31), la ventana `EnrollDialog`, con `MatDialog`:
   - **Estudiante** (sobre `V-01`, `V-22` o `V-30`): recibe el id del grupo y lo pide con `GET /grupos/{id}` (supuesto 2). Muestra el resumen: curso, NRC, profesor, modalidad y aula, horario (`smSchedule`) y "Cupos disponibles 6 de 15". "Matricular" llama a `POST /me/matriculas`. Con `201`, cierra, avisa "Matrícula registrada en el grupo 1007" y abre `V-31`.
   - **Administrador** (sobre `V-16`): "Matricular a María Fernanda Quesada Rojas", el aviso informativo "Como administrador, no se le aplican las restricciones del estado del grupo ni de las fechas del periodo. Se aplican las demás reglas.", el periodo (`PeriodoSelect` sin "Todos", que empieza en el vigente) y el grupo (`SearchSelect` sobre `GET /grupos?periodoId=&search=`, de todos los estados: la opción es "1007 · FOT-300 Fotografía digital avanzada", con el detalle "Abierto · Sábado 9:00 a. m. – 12:00 p. m. · 6 cupos disponibles"). Sin grupo elegido: "Elija un grupo para ver su resumen." Al elegirlo, el mismo resumen. "Matricular" llama a `POST /matriculas`. Con `201`, cierra, avisa "Matrícula registrada en el grupo 1007", y `V-16` recarga sus matrículas en la pestaña "Matrículas". El buscador encuentra por NRC o por el código o el nombre del curso (decisión 2).
   - **Rechazos** (RUI-04), arriba del resumen, con un título según el `code` y el `detail` de la API; "Matricular" desaparece:

     | `code` | Título |
     |---|---|
     | `RN-01` | Estudiante inactivo |
     | `RN-02`, `RN-11` | El grupo no está abierto |
     | `RN-03` | Sin cupo |
     | `RN-04` | Fuera de las fechas de matrícula |
     | `RN-05` | Ya matriculado en el curso |
     | `RN-06` | Choque de horario |
     | `CONCURRENCIA` | Otra persona tomó el cupo |

     Con `CONCURRENCIA`, "Intentar de nuevo" vuelve a pedir el grupo y muestra sus cupos actuales, con "Matricular" otra vez. Un `code` sin título (o sin `code`) muestra solo el `detail`. Con `RN-05`, "Cambiar de grupo" (decisión 3).
   - Confirmación simple (RUI-07): la ventana es la confirmación. "Matriculando…" mientras se envía (RUI-08).
5. **`V-33` Cambiar de grupo** (RFF-34), la ventana `ChangeGrupoDialog`, desde una matrícula `Activa` en `V-31` (estudiante) o `V-16` (administrador):
   - Título: "Cambiar de grupo en ING-101 · Inglés conversacional I".
   - **Grupo actual:** "1001 · Laura Jiménez Mora · Presencial, A-101 · Lunes y miércoles, 6:00 p. m. – 8:00 p. m." (supuesto 3).
   - **Grupo destino:** los otros grupos del mismo curso y periodo (`GET /cursos/{cursoId}/grupos?periodoId=`, hasta 100), como opciones (`mat-radio-group`) con su profesor, modalidad y aula, horario, "15 de 25 cupos disponibles" y el estado. Un destino sin cupo se ve con "Sin cupo" y no se puede elegir. Al estudiante solo le llegan los `Abierto`; el administrador ve todos los estados. Sin destinos: "No hay otros grupos de ING-101 con cupo en el periodo 2026-III."
   - El aviso "El cambio se hace completo o no se hace: si no se puede matricular en el grupo destino, conserva su matrícula en el grupo 1001."
   - Desde el rechazo `RN-05` de `V-32`, el destino llega ya elegido (decisión 3).
   - "Cambiar al grupo 1008" (deshabilitado sin destino elegido) llama a `POST /matriculas/{id}/cambio-grupo`. Con `201`, cierra, avisa "Cambio al grupo 1008 realizado" y la lista se recarga: la anterior queda retirada con "Cambio de grupo" y la nueva, activa.
   - **Rechazos:** como en `V-32`, con los títulos de su tabla más `RN-10` ("Fuera de la fecha límite de retiro") y `RF-53` (solo el `detail`). Con `CONCURRENCIA`, "Volver a cargar los grupos" pide los destinos de nuevo.
6. **Retirar una matrícula** (RFF-33), `WithdrawAction` con `ConfirmService` (confirmación simple, `run`):
   - **Estudiante** (`V-31`): "¿Retirarse de ING-101, grupo 1001?", "Se libera su cupo y no se puede deshacer." / "Para volver, tendría que matricularse de nuevo, si todavía hay cupo y está en fechas de matrícula." Botón "Retirarme". Con `204`, "Se retiró del grupo 1004".
   - **Administrador** (`V-16`, `V-30`): "¿Retirar a María Fernanda de EXC-110, grupo 1004?" (en `V-30`: "¿Retirar a José Pablo Araya Brenes del grupo 1001?"), "Se libera su cupo y no se puede deshacer." / "Para volver, habría que hacer la matrícula de nuevo." (solo en `V-16`) / "Como administrador, no se le aplican la fecha límite de retiro ni el estado del grupo." Botón "Retirar". Con `204`, "Matrícula del grupo 1004 retirada" (`V-16`) o "Matrícula retirada" (`V-30`).
   - **Rechazos** en la ventana, con título: `RN-10` ("Fuera de la fecha límite de retiro"), `RN-11` ("El grupo no está abierto"), `RF-52` ("La matrícula ya no está activa"). La lista se recarga después del éxito.
7. **`V-34` Mi horario** (RFF-36), para el estudiante y el profesor:
   - "Mi horario", con "Sus clases de la semana. Cada bloque abre el grupo." (estudiante) o "Las clases que imparte en la semana. Cada bloque abre el grupo." (profesor).
   - La sección `HorarioSection`: `PeriodoSelect` sin "Todos" (hasta 100 periodos, el vigente por defecto, el elegido en la URL como `periodoId`) y `WeeklySchedule` con `GET /me/horario?periodoId=`. Los bloques del estudiante muestran "A-101 · Laura Jiménez"; los del profesor, el aula o "Virtual" (supuesto 4). Cada bloque abre `V-30`.
   - Sin vigente: "No hay un periodo vigente." / "Elija un periodo para ver el horario.", con el selector en "Elija un periodo" (RFF-29).
   - Vacío: "No hay clases en el periodo 2026-III.", y, para el estudiante, "Ver la oferta académica".
8. **`V-35` Mis grupos** (RFF-37), la página de inicio del profesor:
   - "Mis grupos", "Los grupos que imparte. Cada uno abre su detalle con los estudiantes inscritos." y "Ver mi horario".
   - Barra del periodo vigente: "Periodo 2026-III" y "Clases del 30/11/2026 al 26/02/2027".
   - La sección `ProfesorGrupos`: el filtro de periodo (`PeriodoSelect` con "Todos los periodos"), que empieza en el vigente o, sin vigente, en todos; una lista paginada (`GET /me/grupos`) con NRC, Curso, Periodo, Modalidad, Aula (o "—"), Horario (`smSchedule`), Cupos ocupados ("18 de 25"), Estado (`StatusBadge`) y Acciones ("Ver grupo"). Vacío: "No tiene grupos en el periodo 2026-III." / "Elija "Todos los periodos" para ver sus grupos anteriores."
   - Periodo y página en la URL.
9. **Secciones en vistas de otras áreas** (decisión 2 del mapa). Las vistas las importan del `index.ts` de `matricula` (decisión 1):
   - **`V-01` Oferta académica** (RFF-30): para el estudiante, "Matricular" en los grupos con cupo, que abre `V-32`, y la etiqueta "Ya matriculado" en los grupos con matrícula activa, sin "Matricular" (supuesto 6). Nada en los grupos sin cupo.
   - **`V-22` Detalle de curso**, sección "Grupos" (RFF-30): lo mismo, para el estudiante.
   - **`V-30` Detalle de grupo:**
     - Para el estudiante, "Matricular" en el encabezado si el grupo está `Abierto`, con cupo y sin matrícula activa suya, o la etiqueta "Ya matriculado".
     - Sección "Estudiantes inscritos" (RFF-38), para el administrador y el profesor (el profesor solo llega a `V-30` de sus grupos, RN-18): `GET /grupos/{id}/estudiantes`, con búsqueda (nombre, apellidos o cédula) y el filtro de matrículas ("Activas", por defecto, o "Retiradas", supuesto 7). Columnas: Cédula, Nombre, Apellidos, Correo y Matriculado el; con "Retiradas", además Retiro ("19/11/2026 · Cancelación del grupo"). El administrador tiene Acciones: "Ver estudiante" (`V-16`) y "Retirar" (en las activas). El profesor, ninguna. Vacíos: "Todavía no hay estudiantes inscritos." y, en un grupo `Cancelado`, "No hay matrículas activas: se retiraron al cancelar el grupo." / "Elija "Retiradas" para verlas, con el motivo "Cancelación del grupo"." Filtros y página en la URL del detalle.
     - Después de cambiar el estado del grupo (por ejemplo, cancelarlo), la sección se recarga.
   - **`V-16` Detalle de estudiante:** tres pestañas, Datos (lo actual), Matrículas y Horario, con la activa en la URL (`?pestana=matriculas`, fila 11 de §6.2 de la arquitectura):
     - **Matrículas** (RFF-35): la lista del historial de `V-31` con `GET /estudiantes/{id}/matriculas`, los mismos filtros, "Matricular" (abre `V-32` del administrador) y, por matrícula activa, "Cambiar de grupo" (`V-33`) y "Retirar". Vacío: "Este estudiante todavía no tiene matrículas."
     - **Horario:** `HorarioSection` con `GET /estudiantes/{id}/horario`, con el aula y el profesor en los bloques.
     - "Ver sus matrículas" del `409 RN-36` al desactivar: cierra la ventana y abre la pestaña "Matrículas" (en `V-14`, abre `V-16` con `?pestana=matriculas`).
   - **`V-19` Detalle de profesor:** tres pestañas, Datos, Grupos y Horario (`?pestana=grupos`):
     - **Grupos** (RFF-37): `ProfesorGrupos` con `GET /profesores/{id}/grupos`. Vacío: "Este profesor todavía no tiene grupos."
     - **Horario:** `HorarioSection` con `GET /profesores/{id}/horario`, con el aula en los bloques.
     - "Ver sus grupos" del `409 RN-37` al desactivar: abre la pestaña "Grupos" (en `V-17`, abre `V-19` con `?pestana=grupos`).
   - Al cambiar de pestaña, los parámetros de la pestaña anterior salen de la URL (supuesto 8).
10. **`shared/ui`**: `ActionError` y `ConfirmService` aceptan un título opcional para el error (`heading`), que `matricula` calcula con el `code` (tabla del punto 4), con su ejemplo en el catálogo de componentes (decisión 7 del mapa). `StatusBadge` ya tiene `estadoMatricula` y la marca `yaMatriculado`; agrega la marca `nueva` ("Nueva"), porque la que existe, `nuevo`, es masculina.
11. **Cierre:**
    - La carga inicial: se mide y queda en 550 kB o menos (verificación heredada de `componentes`). El área `matricula` no entra en ella.
    - Verificación heredada de `catalogos` (el cierre es después del 2026-12-06): `pnpm update cross-spawn`, que también revisa los dos avisos de `minimatch`; los comandos de cierre y `pnpm audit` sin críticos ni altos, o anotados con su justificación. Se hace en la primera tarea, y se quita del mapa al cumplirse.
    - Revisión manual de `V-31` a `V-35` y de las secciones contra sus wireframes, con los tres roles, en los dos modos (decisión 8 del mapa), en escritorio y a 360 px.
    - La versión sube a `0.9.0` (§11.3).
12. **Pruebas** (§9): las de *Testing Strategy*.

### Fuera de alcance
- **`GET /matriculas/{id}`**: no hay vista de detalle de matrícula (§7.1 de los requerimientos).
- **"Ver historial de cambios"** en `V-16`, `V-19` y `V-30`: `sistema`.
- **Firefox y Safari**, Lighthouse y el CLS de una vista con listado: siguen en las verificaciones heredadas de `sistema`.
- **Una entrada de menú para la matrícula del administrador:** no existe (§2.3 de los requerimientos); se hace desde `V-16`.
- Pruebas e2e: siguen diferidas.

## Tech Stack

Lo de `docs/arquitectura.md` §1, **sin dependencias nuevas**. Usa `httpResource`, `MatDialog`, `mat-tab-group`, `mat-radio-group`, `mat-menu`, y las piezas de `shared/`: `PaginatedList`, `FilterBar`, `ContentState`, `StatusBadge`, `DetailHeader`, `Banner`, `ConfirmService`, `ActionError`, `NotificationService`, `SubmitButton`, `SearchSelect`, `PeriodoSelect`, `WeeklySchedule` y los pipes `smDate`, `smTime`, `smLabel` y `smSchedule`.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm update cross-spawn            # una sola vez, en la primera tarea (verificación heredada de catalogos)
pnpm start                         # http://localhost:5173/mis-matriculas, con la API en http://localhost:5022
pnpm test --watch=false
pnpm lint
pnpm format:check
pnpm build
pnpm audit
```

**Cierre del módulo:** `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`. Después, la revisión de las vistas y las secciones contra sus wireframes con la API en marcha y la base sembrada por `datos-prueba`.

## Project Structure

```
src/app/
  api/
    matriculas-api.ts          nuevo
    me-api.ts                  + matrículas, enroll, grupos y horario de la sesión
    estudiantes-api.ts         + matrículas y horario de un estudiante
    profesores-api.ts          + grupos y horario de un profesor
    grupos-api.ts              + estudiantesResource
    models.ts                  + los alias de la matrícula
  shared/ui/
    action-error/              + heading
    confirm-service.ts         + el título del error
  core/pages/component-catalog/
    examples/                  + el error con título
  features/
    matricula/
      index.ts                 lo que importan las otras áreas (decisión 1)
      matricula.routes.ts
      my-matriculas/           V-31
      my-horario/              V-34
      my-grupos/               V-35
      enroll-dialog/           V-32
      change-grupo-dialog/     V-33
      withdraw-action.ts       el retiro (RFF-33)
      matricula-error.ts       el título de cada code (tabla del punto 4)
      matricula-table/         la lista de matrículas (V-31 Historial y V-16)
      profesor-grupos/         la lista de grupos de un profesor (V-35 y V-19)
      horario-section/         el selector de periodo y la grilla (V-34, V-16 y V-19)
      grupo-inscritos/         los estudiantes inscritos (V-30)
      enroll-button/           "Matricular" o "Ya matriculado" (V-01, V-22 y V-30)
    oferta/oferta-list/        + "Matricular" y "Ya matriculado"
    catalogos/curso-detail/    + "Matricular" y "Ya matriculado" en "Grupos"
    grupos/grupo-detail/       + "Matricular" y los inscritos
    personas/
      estudiante-detail/       + las pestañas Matrículas y Horario
      profesor-detail/         + las pestañas Grupos y Horario
      estudiante-actions.ts    + "Ver sus matrículas" (RN-36)
      profesor-actions.ts      + "Ver sus grupos" (RN-37)
  app.routes.ts                + el área matricula y AREA_SEGMENTS.matricula
src/testing/                   + un MatriculaResponse, un EstudianteGrupoResponse y un BloqueHorarioResponse de ejemplo
```

Los nombres siguen §10.1 (decisión 4): `MyMatriculas` (`V-31`), `MyHorario` (`V-34`), `MyGrupos` (`V-35`), `EnrollDialog` (`V-32`) y `ChangeGrupoDialog` (`V-33`), como fija la arquitectura; `WithdrawAction`, `MatriculaTable`, `ProfesorGrupos`, `HorarioSection`, `GrupoInscritos`, `EnrollButton`, `enroll`, `withdraw` y `changeGrupo`.

## Code Style

El de `docs/arquitectura.md` §3.3, §5 y §6, y el de `grupos`. El título de un rechazo sale de una tabla, y un `code` sin título muestra solo el `detail`:

```ts
// features/matricula/matricula-error.ts
/** El título de cada rechazo de matrícula (RFF-30, RUI-04). */
const HEADINGS: Readonly<Record<string, string>> = {
  'RN-01': 'Estudiante inactivo',
  'RN-02': 'El grupo no está abierto',
  'RN-11': 'El grupo no está abierto',
  'RN-03': 'Sin cupo',
  'RN-04': 'Fuera de las fechas de matrícula',
  'RN-05': 'Ya matriculado en el curso',
  'RN-06': 'Choque de horario',
  'RN-10': 'Fuera de la fecha límite de retiro',
  'RF-52': 'La matrícula ya no está activa',
  CONCURRENCIA: 'Otra persona tomó el cupo',
};

export function matriculaErrorHeading(error: ApiError | null): string | null {
  return error?.code ? (HEADINGS[error.code] ?? null) : null;
}
```

## Testing Strategy

- **Unitarias (Vitest, `TestBed`)**:
  - **Clientes de `api/`** (`HttpTestingController`): cada método nuevo con su verbo, URL, cuerpo y parámetros (sin los vacíos).
  - **`matriculaErrorHeading`:** cada `code` de la tabla, un `code` desconocido y un error sin `code`.
  - **`ActionError` y `ConfirmService`:** el título cuando se da, y nada nuevo cuando no (sus pruebas actuales siguen pasando).
  - **`EnrollDialog`:** estudiante (pide el grupo, el resumen, `POST /me/matriculas`, el aviso y `V-31`); administrador (el aviso, el vigente por defecto, sin grupo "Elija un grupo…", la búsqueda, el resumen al elegir, `POST /matriculas` con el estudiante, el cierre con éxito); cada rechazo con su título y sin "Matricular"; `CONCURRENCIA` vuelve a pedir el grupo; `RN-05` ofrece "Cambiar de grupo", que abre `V-33` con el grupo como destino, y no lo ofrece si no encuentra la matrícula activa del curso (decisión 3).
  - **`ChangeGrupoDialog`:** el grupo actual; los destinos sin el de origen; uno sin cupo no se elige; sin destinos; el botón con el NRC elegido; el destino ya elegido al venir de `V-32` (decisión 3); el cuerpo; el éxito; un rechazo con título; `CONCURRENCIA` recarga los destinos.
  - **`WithdrawAction`:** los textos del estudiante y del administrador (`V-16` y `V-30`); el aviso de cada caso; `409 RN-10` y `RF-52` con título.
  - **`MatriculaTable`:** columnas, "—" sin retiro, retiro con fecha y motivo, las acciones solo en las activas (y solo "Ver grupo" en el historial del estudiante).
  - **`V-31`:** las dos pestañas y la pestaña en la URL; "Actuales" con el vigente y sin vigente; los vacíos; los filtros del historial en la URL; la marca "Nueva" y el aviso después de matricular; retirarse y cambiar de grupo recargan.
  - **`HorarioSection` y `V-34`:** el vigente por defecto; sin vigente, "Elija un periodo"; el periodo en la URL; los bloques del estudiante (aula y profesor) y del profesor (aula o "Virtual"); el vacío con y sin "Ver la oferta académica".
  - **`ProfesorGrupos` y `V-35`:** el vigente por defecto y, sin vigente, todos; las columnas ("18 de 25", "—" sin aula); el vacío; periodo y página en la URL.
  - **`EnrollButton`:** "Matricular" en un grupo abierto con cupo; "Ya matriculado" con una matrícula activa en el grupo; nada sin cupo; nada para los demás roles.
  - **`V-01`, `V-22` y `V-30`:** "Matricular" abre `V-32` con el grupo; "Ya matriculado"; sus pruebas actuales siguen pasando.
  - **`GrupoInscritos`:** solo para el administrador y el profesor; "Activas" por defecto; "Retiradas" agrega el retiro; las acciones del administrador y ninguna del profesor; los vacíos (también el de un grupo cancelado); filtros en la URL; retirar recarga.
  - **`V-16` y `V-19`:** las tres pestañas y la pestaña en la URL; "Matricular" abre `V-32` del administrador; "Ver sus matrículas" (`RN-36`) y "Ver sus grupos" (`RN-37`), en el detalle y desde el listado.
  - **Rutas:** cada ruta con su guarda y su título; cada ruta del área está en `AREA_SEGMENTS.matricula`.
- **Manual**, con la API en marcha y los datos de `datos-prueba`, contra los wireframes, en escritorio y a 360 px, en los dos modos:
  - Estudiante: matricular desde `V-01`, `V-22` y `V-30`, con un rechazo `RN-05` y uno `RN-06`; "Ya matriculado" después; retirarse (y el `RN-10` fuera de fecha, si los datos lo permiten); cambiar de grupo; el historial con filtros; su horario.
  - Profesor: `V-35` con y sin "Todos los periodos"; `V-30` de un grupo suyo con los inscritos; su horario.
  - Administrador: en `V-16`, matricular en un grupo `Cerrado` (permitido), retirar y cambiar de grupo; el horario; en `V-19`, grupos y horario; en `V-30`, los inscritos y retirar; "Ver sus matrículas" y "Ver sus grupos".
  - `CONCURRENCIA` se prueba solo en las unitarias: provocarla a mano exige dos sesiones simultáneas sobre el último cupo, y se intenta si los datos lo permiten.
  - Recargar y volver atrás conservan pestaña, filtros, periodo y página.

## Boundaries

- **Siempre:**
  - Las reglas de `AGENTS.md` y de la arquitectura §2.3: solo `api/` usa `HttpClient`; `shared/` no pide datos; las otras áreas importan de `matricula` solo su `index.ts`, y `matricula` no importa de ninguna área.
  - Los textos de la API (`detail`) tal como llegan (RUI-01); los propios, los del wireframe.
  - El estudiante nunca elige estudiante: `POST /me/matriculas` lleva solo el grupo (RN-18).
  - Commit después de cada tarea, en la rama `matricula` (decisión 5 del mapa).
- **Preguntar antes:**
  - Cambiar `SessionService`, los interceptores, las guardas o las piezas de `shared/` más allá del título del error y de la marca `nueva` de `StatusBadge`.
  - Cambiar lo que exporta el `index.ts` de `matricula` más allá de la decisión 1, o las reglas de ESLint entre áreas.
  - Una dependencia nueva, o una versión de `cross-spawn` o `minimatch` fuera del rango que ya pide ESLint.
  - Si la API responde algo que esta spec no prevé (decisión 4 del mapa).
- **Nunca:**
  - Modificar la API desde este proyecto (decisión 4 del mapa).
  - Reimplementar en el cliente las reglas de matrícula (RN-01 a RN-06, RN-10, RN-11, RN-18, RF-52, RF-53). Ocultar "Matricular" en un grupo sin cupo, cerrado o ya matriculado, o deshabilitar un destino sin cupo, es solo una ayuda (§2.7); la API decide.
  - Reintentar una matrícula sin que el usuario lo pida (`CONCURRENCIA`).

## Success Criteria

1. `V-31`, `V-34` y `V-35` se abren en sus rutas, cargadas en diferido en el área `matricula`, con las guardas de la tabla del alcance; son las páginas de inicio del estudiante y del profesor, y otro rol ve `V-09`.
2. `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` pasan; la carga inicial queda en 550 kB o menos, sin el área `matricula`.
3. Las pruebas de la estrategia pasan.
4. Con la API en marcha, el estudiante matricula desde `V-01`, `V-22` y `V-30`, se retira y cambia de grupo; el administrador lo hace desde `V-16`; los avisos, los destinos y las listas actualizadas son los del alcance.
5. Los rechazos se muestran en la ventana con su título y el `detail`: `RN-01` a `RN-06`, `RN-10`, `RN-11`, `RF-52`, `RF-53` y `CONCURRENCIA` (con "Intentar de nuevo" o "Volver a cargar los grupos").
6. "Ya matriculado" aparece en los grupos con matrícula activa del estudiante en `V-01`, `V-22` y `V-30`, sin "Matricular".
7. El horario (`V-34`, `V-16`, `V-19`) muestra la grilla del periodo elegido en pantallas anchas y la lista por día a 360 px; sin vigente pide elegir un periodo; cada bloque abre `V-30`.
8. Los inscritos de `V-30` se ven como administrador (con "Ver estudiante" y "Retirar") y como el profesor del grupo (sin acciones).
9. `V-16` y `V-19` tienen sus tres pestañas, con la activa en la URL; "Ver sus matrículas" y "Ver sus grupos" llevan a la suya.
10. Pestañas, filtros, periodos y páginas viven en la URL (RUI-11).
11. Las vistas y las secciones coinciden con sus wireframes en escritorio y a 360 px (tarjetas, sin desplazamiento horizontal), en los dos modos, y se usan con el teclado.
12. `pnpm audit` no tiene hallazgos críticos ni altos, o quedan anotados con su justificación; `cross-spawn` está en 7.1.2 o posterior.
13. La versión es `0.9.0`.

## Supuestos

1. **El área `matricula` usa un `matcher`** (`firstSegmentIn`), como `acceso` y `cuenta`: `/mis-matriculas`, `/mi-horario` y `/mis-grupos` no comparten un prefijo. No es de un solo rol, así que filtra por rol en cada ruta (§2.5).
2. **`V-32` del estudiante pide el grupo con `GET /grupos/{id}`**, en lugar de recibir la fila de la vista de origen. Las tres vistas (`V-01`, `V-22`, `V-30`) traen tipos distintos, y "Intentar de nuevo" (`CONCURRENCIA`) tiene que volver a pedirlo de todos modos. El estudiante puede ver el detalle de un grupo `Abierto` (RN-18).
3. **El grupo actual de `V-33` sale de la lista de destinos.** `MatriculaResponse` no trae el aula ni los horarios, pero `GET /cursos/{cursoId}/grupos?periodoId=` incluye el grupo de origen (para el administrador, siempre; para el estudiante, si sigue `Abierto`). Si no está, se muestra con lo que trae la matrícula: "1001 · Laura Jiménez Mora · Presencial". El grupo de origen no se ofrece como destino.
4. **La columna "Modalidad" de las matrículas muestra solo la modalidad.** El wireframe dice "Presencial · A-101", pero `MatriculaResponse` no trae el aula y RFF-32 no la pide.
5. **La marca "Nueva" en `V-31`** viaja en el estado de la navegación (el id de la matrícula del `201`), como el `correoEnviado: false` de `personas`: desaparece al recargar. El aviso "Matrícula registrada en el grupo 1007" es el de RUI-21.
6. **"Ya matriculado" sale de `GET /me/matriculas?estado=Activa`**, con el periodo de la vista (el vigente en `V-01`; el del grupo en `V-30`; el elegido en `V-22`) y `pageSize=100`. Un estudiante tiene pocas matrículas activas por periodo.
7. **Los inscritos de `V-30` filtran por "Activas" o "Retiradas", sin "Todas".** El wireframe tiene "Todas", pero `GET /grupos/{id}/estudiantes` usa `Activa` cuando no recibe `estado` (supuesto 8 de `SPEC-07-matriculas` de la API), así que no hay forma de pedirlas todas.
8. **Cada pestaña de `V-16` y `V-19` tiene sus propios parámetros en la URL**, con los nombres de la API (`periodoId`, `estado`, `search`, `page`, `pageSize`). Matrículas y Horario usan los dos `periodoId`, así que al cambiar de pestaña salen los de la anterior. La pestaña "Datos" no tiene parámetros.
9. **Los nombres de las vistas del rol en primera persona llevan `My`** (`MyMatriculas`, `MyHorario`, `MyGrupos`), con la entidad en español (§10.1), como `Profile` para "Mi perfil". Aprobado por el usuario (decisión 4).
10. **El título del error es una opción de `ActionError` y de `ConfirmService`** (`heading`), no un componente nuevo: la ventana de confirmación del retiro y las ventanas de `V-32` y `V-33` lo muestran igual. Se anota en §3.5 de la arquitectura.

## Decisiones

1. **El `index.ts` de `matricula` exporta también las secciones que se repiten** (2026-12-07, decidido por el usuario, opción A). Además de `EnrollDialog`, `ChangeGrupoDialog` y `WithdrawAction`, exporta `MatriculaTable` (la lista del historial de `V-31`, que reutiliza la pestaña "Matrículas" de `V-16`), `ProfesorGrupos` (`V-35` y la pestaña "Grupos" de `V-19`), `HorarioSection` (`V-34` y las pestañas "Horario" de `V-16` y `V-19`), `GrupoInscritos` (`V-30`) y `EnrollButton` (`V-01`, `V-22` y `V-30`). Cada vista los pone en su lugar, sin repetir código. Las reglas de ESLint no cambian: `oferta`, `personas`, `catalogos` y `grupos` ya pueden importar el `index.ts`. La frase de §2.3 y §2.4 de la arquitectura ("solo esas ventanas y la acción de retiro") se ajusta en la primera tarea. Se descartó que cada área construyera su copia (opción B).
2. **B-09 se resuelve en la API** (2026-12-07, decidido por el usuario, opción A), con [COR-06](../../sistema-matricula-api/correcciones/COR-06-busqueda-grupos-curso.md): `search` de los listados de grupos busca en el NRC y en el código o el nombre del curso, como la oferta. El buscador de `V-32` es uno solo, sobre `GET /grupos?periodoId=&search=`. No distingue mayúsculas, pero sí tildes: "ingles" no encuentra "Inglés", igual que en la oferta. El contrato del OpenAPI no cambia, así que `schema.d.ts` tampoco. COR-06 quedó cerrada el 2026-12-07 (PR #17 de la API), verificada por el usuario. Se descartaron un selector de curso aparte (opción B) y buscar solo por NRC (opción C).
3. **"Cambiar de grupo" ante el `409 RN-05`** (2026-12-07, decidido por el usuario, opción A), como el wireframe de `V-32`. El rechazo "Ya matriculado en el curso" lleva el botón "Cambiar de grupo", que cierra `V-32` y abre `V-33` sobre la matrícula activa del mismo curso y periodo, con el grupo de `V-32` ya elegido como destino. La matrícula sale de las que ya se pidieron para "Ya matriculado" (estudiante) o de `GET /estudiantes/{id}/matriculas?estado=Activa&periodoId=` (administrador). Si no se encuentra (por ejemplo, se retiró mientras tanto), el botón no aparece. Se descartó mostrar solo el mensaje (opción B).
4. **Los nombres de los componentes** (2026-12-07, aprobados por el usuario): los del supuesto 9 y de *Project Structure*.

## Preguntas abiertas

Ninguna.

# Plan: matricula

Módulo `matricula` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-15-matricula.md`](../../specs/SPEC-15-matricula.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-12-07)

## Enfoque

Tres vistas propias, dos ventanas, el retiro y siete secciones en vistas de otras áreas. Se construye por recorridos de un rol, de punta a punta, para que cada tarea se pueda probar con la API: primero el del estudiante (sus matrículas, retirarse, matricular, cambiar de grupo, su horario), después el del profesor (sus grupos y los inscritos) y al final el del administrador (las pestañas de `V-16` y `V-19`). Cada pieza que se comparte (decisión 1) nace en la vista propia de `matricula` y después se reutiliza en la de otra área.

1. **Lo que no tiene vista** (T1, T2): los clientes de la API, los datos de prueba, `cross-spawn`, el título del error en `ActionError` y `ConfirmService`, y la marca "Nueva".
2. **Estudiante:**
   - `V-31` con `MatriculaTable` (T3) y el retiro (T4).
   - `EnrollDialog` del estudiante y `EnrollButton` en `V-01` (T5), después en `V-22` y `V-30` (T6).
   - `ChangeGrupoDialog` y "Cambiar de grupo" ante `RN-05` (T7).
   - `HorarioSection` y `V-34` (T8).
3. **Profesor:** `ProfesorGrupos` y `V-35` (T9); los inscritos de `V-30`, con el retiro del administrador (T10).
4. **Administrador:** las pestañas de `V-16` con las matrículas y el horario (T11); `EnrollDialog` del administrador, con la búsqueda de COR-06 (T12); las pestañas de `V-19` (T13).
5. **Cierre** (T14).

Las funciones puras (los parámetros de cada lista, `matriculaErrorHeading`, la conversión de `BloqueHorarioResponse` a `ScheduleBlock`, "Ya matriculado", los destinos de `V-33`) se escriben con las pruebas primero. Las vistas y las ventanas se prueban con `TestBed`, los clientes con `HttpTestingController`, y todo se revisa a mano contra los wireframes con la API en marcha.

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial medida;
- la revisión de la vista contra su wireframe, en escritorio y a 360 px, en los dos modos, con la API en marcha (T2 en `/componentes`);
- un commit en la rama `matricula` (decisión 5 del mapa).

## Decisiones de implementación

- **El `index.ts` de `matricula`** (decisión 1) exporta solo lo que usan otras áreas: `EnrollDialog`, `ChangeGrupoDialog`, `WithdrawAction`, `MatriculaTable`, `ProfesorGrupos`, `HorarioSection`, `GrupoInscritos` y `EnrollButton`, y sus tipos de entrada. Cada uno se agrega al `index.ts` en la tarea en que lo usa otra área por primera vez. ESLint ya permite a `oferta`, `personas`, `catalogos` y `grupos` importar solo el `index.ts`, y `matricula` no importa de ninguna área.
- **Las secciones reciben su estado por entradas**, como `CursoGrupos` en `V-22`: la vista que las contiene pasa los parámetros de su URL (`periodoId`, `estado`, `search`, `page`, `pageSize`, gracias a `withComponentInputBinding()`), y la sección navega con `queryParamsHandling: 'merge'`. Así una sección no sabe en qué ruta está.
- **Una sección, dos fuentes de datos:** `MatriculaTable` y `ProfesorGrupos` reciben el id de la persona (`estudianteId` o `profesorId`) o nada, y con él eligen el endpoint: sin id, `MeApi` (`/me/matriculas`, `/me/grupos`); con id, `EstudiantesApi` o `ProfesoresApi`. `HorarioSection` recibe la fuente (`'me'`, `{ estudianteId }` o `{ profesorId }`) y el modo de los bloques (aula y profesor, o solo el aula). Las acciones de cada fila las decide la vista que contiene la tabla, con una entrada `actions` (`'historial'`, `'actuales'` o `'admin'`).
- **El título de los rechazos** (supuesto 10): `ActionError` agrega la entrada `heading`, que se muestra arriba del `detail` en negrita; sin ella, nada cambia. `ConfirmOptions` agrega `errorHeading?: (error: ApiError) => string | null`, que `ConfirmDialog` pasa a su `ActionError`. `matriculaErrorHeading` (`features/matricula/matricula-error.ts`) es la tabla del *Code Style* de la spec.
- **`WithdrawAction`** (`features/matricula/withdraw-action.ts`), como `GrupoActions`: un servicio con `withdraw(matricula, context)`, donde `context` es `'estudiante'`, `'estudiante-admin'` (`V-16`) o `'grupo-admin'` (`V-30`). Cada contexto da su título, sus párrafos, el texto del botón y el aviso de éxito. Usa `ConfirmService` con `run` y `errorHeading`, y devuelve `true` si retiró.
- **`EnrollDialog`** recibe `{ grupoId }` (estudiante) o `{ estudiante }` (administrador, con id y nombre). Pide el grupo con `GruposApi.getResource(id)` (supuesto 2), que se vuelve a pedir con `reload()` tras `CONCURRENCIA`. Devuelve la `MatriculaResponse` del `201`, o `{ changeGrupo: matricula }` si el usuario eligió "Cambiar de grupo" ante `RN-05`: quien abrió la ventana abre entonces `ChangeGrupoDialog`, así `EnrollDialog` no conoce a `ChangeGrupoDialog`. La navegación a `V-31` después del éxito del estudiante la hace `EnrollButton`, con la matrícula nueva en el estado de la navegación (supuesto 5).
- **"Ya matriculado"** (supuesto 6): `EnrollButton` recibe el grupo (`grupoId`, `estado`, `cuposDisponibles`) y el conjunto de grupos con matrícula activa, que la vista pide una vez por página con `MeApi.matriculasResource({ estado: 'Activa', periodoId, pageSize: 100 })`. Una función pura, `enrollState(grupo, activos)`, decide entre `'enroll'`, `'enrolled'` y `'none'`. Solo se pide para el estudiante.
- **`ChangeGrupoDialog`** recibe la `MatriculaResponse` de origen y, opcional, el `grupoDestinoId` ya elegido (decisión 3). Pide `CursosApi.gruposResource(cursoId, { periodoId, pageSize: 100 })`. Una función pura, `toDestinos(grupos, origenGrupoId)`, separa el grupo actual (supuesto 3) de los destinos y marca los que no tienen cupo.
- **El horario** (`HorarioSection`): `PeriodoSelect` sin "Todos" y `WeeklySchedule`. Mientras se sabe si hay vigente, no se pide el horario. Sin `periodoId` en la URL y sin vigente, no se pide nada y se muestra "Elija un periodo". La conversión a `ScheduleBlock` es una función pura con el modo (`detail`: "A-101 · Laura Jiménez" para el estudiante; "A-101" o "Virtual" para el profesor). `toScheduleBlock` de `AulaOcupacion` queda en `catalogos`: muestra el profesor, no el aula, y `matricula` no importa de `catalogos`.
- **Las pestañas de `V-16` y `V-19`**: `mat-tab-group` con la pestaña en `?pestana=`, como el ejemplo de `/componentes` (`detail-example.ts`). Al cambiar de pestaña se navega solo con `pestana`, sin los demás parámetros (supuesto 8). El contenido de cada pestaña se crea al abrirla (`matTabContent`), así no se piden las matrículas ni el horario si no se abren.
- **"Ver sus matrículas" y "Ver sus grupos"**: la alternativa de `RN-36`/`RN-37` en `EstudianteActions` y `ProfesorActions`, con la bandera de la alternativa como "Cancelar el grupo en su lugar" de `GrupoActions`. En el detalle cambia la pestaña; desde el listado navega al detalle con `?pestana=`.
- **Los inscritos de `V-30`** (`GrupoInscritos`): se muestra solo si el rol es administrador o profesor (un profesor solo llega al `V-30` de sus grupos, RN-18). El detalle le pasa sus parámetros y la recarga después de un cambio de estado del grupo (con un contador de versión como entrada).
- **`cross-spawn`** (verificación heredada de `catalogos`), en T1: `pnpm update cross-spawn` y `pnpm audit`. Si quedan los avisos de `minimatch`, se revisa si `pnpm update minimatch` dentro del rango de ESLint los corrige. Si hace falta una versión fuera del rango o un `override`, se pregunta.

## Componentes y orden

| # | Componente | Depende de | Notas |
|---|---|---|---|
| 1 | **Clientes de la API**, alias, datos de prueba, `cross-spawn` y §2.3/§2.4 de la arquitectura | — | Sin vista. Con la API en marcha, la comprobación de los parámetros, los `code` y los datos |
| 2 | **Título del error** (`ActionError`, `ConfirmService`, `matriculaErrorHeading`) y la marca "Nueva" | — | Con su ejemplo en `/componentes` |
| 3 | **Área y `V-31`** con `MatriculaTable`: pestañas, barra del periodo, Actuales e Historial | 1 | Desde aquí "Mis matrículas" (la página de inicio del estudiante) abre la vista |
| 4 | **`WithdrawAction`** y "Retirarme" en `V-31` | 2, 3 | |
| 5 | **`EnrollDialog` del estudiante** y `EnrollButton` en `V-01`; la marca "Nueva" en `V-31` | 2, 3 | Primera ventana de `matricula` abierta desde otra área |
| 6 | **`EnrollButton` en `V-22` y `V-30`** | 5 | |
| 7 | **`ChangeGrupoDialog`** en `V-31` y desde `RN-05` | 5 | Punto de verificación: el ciclo del estudiante |
| 8 | **`HorarioSection` y `V-34`** | 1 | Grilla con FullCalendar, solo en su `@defer` |
| 9 | **`ProfesorGrupos` y `V-35`** | 1 | Desde aquí "Mis grupos" (la página de inicio del profesor) abre la vista |
| 10 | **`GrupoInscritos`** en `V-30`, con el retiro del administrador | 4 | |
| 11 | **Pestañas de `V-16`:** Matrículas (cambiar y retirar) y Horario; "Ver sus matrículas" | 3, 4, 7, 8 | |
| 12 | **`EnrollDialog` del administrador** en `V-16`, con la búsqueda de COR-06 | 5, 11 | Punto de verificación: el ciclo del administrador |
| 13 | **Pestañas de `V-19`:** Grupos y Horario; "Ver sus grupos" | 8, 9 | |
| 14 | **Cierre:** versión `0.9.0`, comandos de cierre, `pnpm audit`, criterios de éxito y documentos | 1 a 13 | Deja el PR listo |

Nada se hace en paralelo: el proyecto lo construye una sola persona.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| `datos-prueba` no permite matricular hoy: el periodo vigente fuera de su rango de matrícula (`RN-04`), sin grupos `Abierto` con cupo, o sin matrículas para retirar o cambiar | Se revisa en T1 qué hay. Lo que falte se prepara con las vistas del administrador (abrir un grupo, matricular desde `V-16` en T12, que no tiene la restricción de fechas) o se cubre con las pruebas unitarias, y se anota. Un `RN-04` o `RN-10` real sirve para revisar los rechazos |
| Las cuentas de prueba del profesor o del estudiante ya no entran con la contraseña de `datos-prueba` (pasó con `profesor1` en `grupos`) | Se revisa en T1. Si hace falta, el administrador reenvía una temporal desde `V-16` o `V-19`, y el usuario entra con ella |
| Los parámetros de los endpoints nuevos no se aceptan en minúscula (el OpenAPI los declara con mayúscula inicial: `PeriodoId`) | Se comprueba en T1 con la API en marcha, como en `catalogos` y `grupos`. Si falla, se detiene y se pregunta |
| Un rechazo llega con un `code` distinto del previsto | Se comprueba en T1 y en cada tarea con la API; si difiere, se detiene y se pregunta (decisión 4 del mapa) |
| Las secciones exportadas acoplan `personas`, `grupos`, `oferta` y `catalogos` a `matricula` | Solo por el `index.ts`, que ESLint vigila. Las secciones reciben todo por entradas y no conocen la ruta en que están |
| Las pestañas de `V-16` y `V-19` piden datos al cargar el detalle | El contenido de cada pestaña se crea al abrirla (`matTabContent`); se prueba que la pestaña "Datos" no pide matrículas ni horario |
| El área `matricula` entra en la carga inicial, o FullCalendar en un chunk sin grilla | Solo `app.routes.ts` conoce el área, con `import()`. FullCalendar sigue en el `@defer` de `WeeklySchedule`. Se mide en cada tarea y con `--stats-json` en T8 y T14 |
| La carga inicial pasa de 550 kB (512,29 kB al cerrar `apariencia`) | Se mide en cada tarea; si se acerca a la meta, se decide antes de seguir |
| `pnpm update cross-spawn` no corrige los avisos de `minimatch`, o exige una versión fuera del rango de ESLint | Se revisa en T1. Si hace falta un `override` o una versión fuera del rango, se pregunta |
| `CONCURRENCIA` no se puede provocar a mano | Se cubre con las pruebas unitarias; a mano solo si los datos lo permiten, con dos sesiones sobre el último cupo |

## Puntos de verificación

- **Después de T1:** los endpoints nuevos filtran con sus parámetros en minúscula; los rechazos traen el `code` previsto; `pnpm audit` sin críticos; se sabe qué permite `datos-prueba`.
- **Después de T7:** el ciclo del estudiante: ver sus matrículas, matricular desde `V-01`, `V-22` y `V-30` (con un rechazo), "Ya matriculado", retirarse y cambiar de grupo.
- **Después de T10:** el profesor ve sus grupos, su horario y los inscritos de un grupo suyo.
- **Después de T12:** el ciclo del administrador en `V-16`: matricular (también en un grupo `Cerrado`), cambiar de grupo, retirar y ver el horario.
- **Después de T14:** se cumplen los 13 criterios de éxito de la spec.

## Fuera de este plan

- Lo que la spec deja fuera: `GET /matriculas/{id}`, "Ver historial de cambios" (`sistema`) y las pruebas e2e.
- Firefox y Safari, Lighthouse y el CLS: heredados por `sistema`.

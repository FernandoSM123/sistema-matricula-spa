# Mapa de módulos — Frontend (SPA) Sistema de Matrícula

Índice de los módulos del SPA. Cada módulo tiene su spec en `specs/SPEC-<id>.md`, su plan y sus tareas en `tasks/<id>/plan.md` y `tasks/<id>/todo.md`, y se construye en el orden indicado (Specify → Plan → Tasks → Implement). Los ids son estables: no se renombran.

Se arma con los tres documentos de la [fase 0](fase-0.md):
- Las vistas y los RFF de `docs/requerimientos.md`.
- Los wireframes de `docs/wireframes/`.
- El orden de `docs/arquitectura.md` §12.

| Estado | Avance |
|---|---|
| **Aprobado** | 7/10 módulos completados |

**Historial:**
- 2026-11-23: v1 en revisión.
- 2026-11-23: v1 aprobada, con un cambio del usuario en la decisión 5: commit después de cada tarea, no solo al cerrar el módulo. Siguiente paso: la spec de `fundacion` (sin empezar, a la espera del usuario).
- 2026-11-23: empieza `fundacion`, en la rama `fundacion`, con su spec en revisión.
- 2026-11-24: `fundacion` completado e integrado a `main` (PR #1). Empieza `nucleo`, en la rama `nucleo`, con su spec en revisión.
- 2026-11-24: spec de `nucleo` aprobada; plan y tareas en revisión. Los cambios al mapa de sus decisiones (`cambiosSinGuardarGuard` a `componentes`, Firefox y Safari a `sistema`) se aplican en su T1.
- 2026-11-24: plan y tareas de `nucleo` aprobados. T1 queda bloqueada: los tipos generados traen los enums como `number` (B-07) y los números como `number | string` (B-06). Por decisión del usuario se corrigen en la API con COR-03 (decisión 4 del mapa), y `nucleo` sigue cuando esté hecha.
- 2026-11-24: COR-03 aplicada en la API, y `nucleo` T1 completada: los tipos generados traen `number` y uniones de textos. Además, por decisión del usuario, el adaptador de fechas y la duración de los avisos salen de la carga inicial, que baja de 500 kB a 302 kB. Se aplican los cambios de las decisiones de `nucleo`: `cambiosSinGuardarGuard` pasa a `componentes`, y Firefox y Safari a `sistema`.
- 2026-11-24: `nucleo` completado (7/7 tareas, versión 0.2.0), en la rama `nucleo`; el pull request a `main` lo abre el usuario. Se quita la fila de Chrome, Edge y Brave, ya verificados. Lighthouse queda para `componentes` y `sistema`, medido sobre `dist/`. El `401` con un token invalidado y el cambio pendiente con una cuenta real se prueban a mano en `acceso`. Siguiente módulo: `componentes`.
- 2026-11-24: `nucleo` integrado a `main` (PR #2). Antes de `componentes`, el usuario cambia la regla de nombres: el dominio en español y lo técnico en inglés. La corrección [`nombres`](SPEC-nombres.md), en la rama `nombres`, renombra lo construido en `fundacion` y `nucleo`. Spec, plan y tareas aprobados. T1 completada: la regla está en §10.1 de la arquitectura y en `AGENTS.md`.
- 2026-11-24: corrección [`nombres`](SPEC-nombres.md) completada (7/7 tareas), en la rama `nombres`; el pull request a `main` lo abre el usuario. Lo construido en `fundacion` y `nucleo` ya usa la regla nueva, sin cambios para quien usa la aplicación. Siguiente módulo: `componentes`.
- 2026-11-26: corrección `nombres` integrada a `main` (PR #3). La API agregó el refresh token (su módulo `sesiones`: RF-60, RN-50 a RN-52) y renombró 32 esquemas del OpenAPI (su corrección `nombres`). Antes de `componentes`, la corrección [`sesiones`](SPEC-sesiones.md), en la rama `sesiones`, adapta la sesión y los interceptores de `nucleo`. Spec aprobada, con las decisiones recomendadas para la pestaña duplicada y el cierre de sesión. Plan y tareas aprobados. T1 a T5 completadas (5/6): tipos regenerados, `AuthApi.refresh()`, la renovación en `SessionService`, la pestaña duplicada, los interceptores, el cierre de sesión y los documentos (decisión 6).
- 2026-11-26: corrección [`sesiones`](SPEC-sesiones.md) completada (6/6 tareas), en la rama `sesiones`; el pull request a `main` lo abre el usuario. El SPA renueva el token de acceso sin intervención del usuario y aplica RFF-03 solo cuando la sesión no se puede renovar. La prueba de punta a punta con un formulario queda en la verificación heredada de `acceso`. Siguiente módulo: `componentes`.
- 2026-11-27: corrección `sesiones` integrada a `main` (PR #4). Empieza `componentes`, en la rama `componentes`, con su spec en revisión.
- 2026-11-27: spec de `componentes` aprobada, con dos decisiones del usuario: un catálogo de componentes permanente en `/componentes`, sin sesión y sin enlaces, para la revisión visual; y los validadores de un solo formulario llegan con su módulo (`catalogos`, `grupos`). Plan y tareas en revisión.
- 2026-11-27: plan y tareas de `componentes` aprobados. T1 completada: el catálogo de componentes en `/componentes` (decisión 7). T2 completada: la lógica de los formularios. T3 completada: avisos y confirmaciones. T4 completada: cambios sin guardar. T5 completada: controles de formulario. T6 completada: errores de una acción. T7 completada: estados de contenido. T8 completada: listados. T9 completada: detalle y selección.
- 2026-11-27: `componentes` completado (10/10 tareas, versión 0.3.0), en la rama `componentes`; el pull request a `main` lo abre el usuario. El catálogo de componentes se revisó en Chrome, Edge y Brave. Se quitan las verificaciones cumplidas: la duración de 5 s de los avisos y Lighthouse de `componentes` (LCP 0,8 s). Se agregan dos: el margen de la carga inicial (9,5 kB) para todos los módulos, y `withComponentInputBinding()` para `oferta`. Siguiente módulo: `acceso`.
- 2026-11-27: `componentes` integrado a `main` (PR #5). Empieza `acceso`, en la rama `acceso`, con su spec en revisión.
- 2026-11-27: spec de `acceso` aprobada, con tres decisiones del usuario: "Editar mis datos" del administrador en `V-06` llega con `personas` (anotado en la decisión 2), los nombres de los componentes, y `V-06` vuelve a pedir `GET /me` después de `V-08`. Plan y tareas en revisión.
- 2026-11-27: plan y tareas de `acceso` aprobados (11 tareas). T1 completada: los clientes de la API; la consulta de `GET /me` va en `ProfileApi` para que `httpResource` no entre en la carga inicial (490,86 kB). T2 completada: las rutas de las áreas `acceso` y `cuenta` y la vuelta después del login (491,69 kB). T3 completada: `V-02` Inicio de sesión (492,08 kB). T4 completada: `V-03` Cambio obligatorio. T5 completada: `V-04` Olvido de contraseña. T6 completada: `V-05` Registro de estudiante. T7 completada: `V-06` Mi perfil; `ProfileApi` se une a `MeApi` (492,98 kB). T8 completada: `V-07` Cambiar contraseña. T9 completada: `V-08` Datos de contacto. T10 completada: las verificaciones con una sesión real, sin correcciones; el `404` de un registro pasa a `catalogos`.
- 2026-11-30: `acceso` completado (11/11 tareas, versión 0.4.0), en la rama `acceso`; el pull request a `main` lo abre el usuario. Las siete vistas se revisaron en Chrome, Edge y Brave. Se quitan las verificaciones cumplidas: la sesión real de `nucleo` y `sesiones`, y el `429` de COR-02. La del margen de la carga inicial sigue, con 492,77 kB. Siguiente módulo: `oferta`.
- 2026-11-30: `acceso` integrado a `main` (PR #6). Empieza `oferta`, en la rama `oferta`, con su spec en revisión.
- 2026-11-30: spec de `oferta` aprobada, con dos decisiones del usuario: la barra del periodo se muestra siempre que haya periodo vigente, y el componente se llama `OfertaList`. Plan y tareas en revisión.
- 2026-11-30: plan y tareas de `oferta` aprobados (6 tareas). T1 completada: los clientes de la API (492,77 kB). T2 completada: el formateador de horarios (492,78 kB). T3 completada: `V-01` con datos (496,62 kB, por `withComponentInputBinding()` y las funciones de `@angular/core` que usa por primera vez una vista diferida). El usuario decide mantener `withComponentInputBinding()` y considera subir la meta de 500 kB si hiciera falta. T4 completada: filtros y paginación en la URL. T5 completada: las acciones del visitante y el aviso "Cerró sesión".
- 2026-11-30: `oferta` completado (6/6 tareas, versión 0.5.0), en la rama `oferta`; el pull request a `main` lo abre el usuario. `V-01` se revisó con los cuatro roles. Se quita la verificación cumplida de `withComponentInputBinding()`. La del margen de la carga inicial sigue, con 496,62 kB. Siguiente módulo: `catalogos`.
- 2026-11-30: `oferta` integrado a `main` (PR #7). Empieza `catalogos`, en la rama `catalogos`, con su spec en revisión. La spec encuentra la brecha B-08 (los grupos de un curso no traen sus horarios), anotada en `docs/requerimientos.md` §8 y pendiente de decisión.
- 2026-11-30: spec de `catalogos` aprobada, con dos decisiones del usuario: B-08 se resuelve en la API, y los enlaces a `V-28` y `V-30` se ponen ya, con su verificación heredada para `grupos`. B-08 queda resuelta en la API con COR-05: `GrupoResponse` trae los horarios en los cuatro listados de grupos. Plan y tareas aprobados (11 tareas). T1 completada: los tipos con los horarios de COR-05 y los clientes de cursos, aulas y periodos (496,62 kB). T2 completada: el área `catalogos` y `V-20` Cursos, con los parámetros comunes de los listados (496,84 kB). T3 completada: `V-22` datos y acciones; la verificación heredada del `404` de `nucleo` queda cumplida. T4 completada: la sección "Grupos" de `V-22`, con los horarios de COR-05. T5 completada: `V-21` formulario de curso, con los validadores `integer` y `decimalDigits` en `shared/forms` (496,81 kB). T6 completada: `V-25` Aulas, con `activa` y `nuevo` en `StatusBadge`. T7 completada: `V-27` Detalle de aula. T8 completada: `V-26` formulario de aula. T9 completada: `V-23` Periodos. T10 completada: `V-24` formulario de periodo, con `periodoDates` (RN-16).
- 2026-12-01: `catalogos` completado (11/11 tareas, versión 0.6.0), en la rama `catalogos`; el pull request a `main` lo abre el usuario. Antes del cierre, ajustes de diseño pedidos por el usuario, varios de toda la aplicación (decisión 3 de `SPEC-catalogos`): menú de acciones en los listados, card de filtros y tabla, margen de las vistas, densidad -1, `ClearButton`, la lupa de `FilterBar` y los íconos del menú lateral. Se quita la verificación cumplida de `nucleo` (el `404` de un registro). La carga inicial queda en 499,80 kB, a 0,2 kB de la meta. Se agrega la verificación de `cross-spawn` para `personas`. Siguiente módulo: `personas`.
- 2026-12-02: `catalogos` integrado a `main` (PR #8). Empieza `personas`, en la rama `personas`, con su spec en revisión y dos preguntas abiertas: la identidad del administrador de la sesión y el reenvío de la temporal cuando el correo no sale.
- 2026-12-02: spec de `personas` aprobada, con dos decisiones del usuario: `SessionService` guarda la identidad del administrador de la sesión (`usuarioId` y `personaId` de `GET /me`), y `ConfirmDialog` admite un error propio del SPA con "Intentar de nuevo", para el reenvío de la temporal con `correoEnviado: false`. Plan y tareas en revisión (11 tareas).
- 2026-12-02: plan y tareas de `personas` aprobados (11 tareas). T1 completada: los clientes de la API (499,80 kB). T2 completada: la identidad en la sesión; la carga inicial pasa a 500,33 kB y el usuario sube la meta a 550 kB (`docs/arquitectura.md` §8.3). T3 completada: `ActionFailure` en `ConfirmDialog`, la marca "Usted" y `toId` fuera de `catalogos`. T4 completada: el área `personas` y `V-14` Estudiantes (500,49 kB). T5 completada: `V-16` y el menú completo de `V-14`; "Desactivar en su lugar" desactiva en la misma ventana y se agrega el ícono `mail` (500,50 kB). T6 completada: `V-15` y la confirmación del cambio de correo; punto de verificación con el ciclo completo de un estudiante (500,47 kB). T7 completada: `V-17` y `V-19` Profesores, generados desde los del estudiante. T8 completada: `V-18`; punto de verificación con el ciclo completo de un profesor. T9 completada: `V-11` y `V-13`, con "Usted" y la desactivación de la propia cuenta. T10 completada: `V-12` y "Editar mis datos" desde `V-06`; punto de verificación con el ciclo completo de un administrador.
- 2026-12-03: `personas` completado (11/11 tareas, versión 0.7.0), en la rama `personas`; el pull request a `main` lo abre el usuario. Se cumplen los 12 criterios de éxito. La carga inicial queda en 500,48 kB, dentro de la meta de 550 kB. La verificación de `cross-spawn` pasa a `grupos`, porque el cierre es antes del 2026-12-06, con el identificador del crítico corregido (GHSA-ghv9-86vm-4v8m). Siguiente módulo: `grupos`.
- 2026-12-04: `personas` integrado a `main` (PR #9). Empieza `grupos`, en la rama `grupos`, con su spec en revisión y cuatro preguntas abiertas: las acciones del menú de `V-28`, sus filtros de curso y profesor, el `404` de un dato referenciado en `V-29` y "Cancelar el grupo en su lugar" ante el `409 RN-34`. El usuario las resuelve el mismo día (decisiones 1 a 4 de `SPEC-grupos`): el menú con todas las acciones y cinco íconos nuevos, los filtros de curso y profesor como selectores con búsqueda que buscan al presionar Enter, el `404` arriba del formulario, y "Cancelar el grupo en su lugar" que abre la confirmación de cancelar. Spec en revisión, sin preguntas abiertas.
- 2026-12-04: spec de `grupos` aprobada. Plan y tareas aprobados (11 tareas). T1 completada: los clientes de la API (500,48 kB). T2 completada: `PeriodoSelect`, la búsqueda con Enter de `SearchSelect` y los cinco íconos (500,63 kB). T3 completada: `WeeklySchedule` con FullCalendar diferido y su hoja de estilos aparte, por decisión del usuario; la grilla funciona en Chrome, Edge y Brave (507,24 kB, por unos 5 kB de código de Angular que usa `@fullcalendar/angular`). T4 completada: el área `grupos` y `V-28`; el administrador ya llega a su página de inicio (507,43 kB). T5 completada: `V-30` con los datos del grupo; se cumple y se quita la verificación heredada de los enlaces de `catalogos`. T6 completada: `V-29` en modo registro; `uppercase` sale de `catalogos` a `features/` (507,31 kB). T7 completada: `V-29` en modo edición; punto de verificación de registrar, ver y editar. T8 completada: cambios de estado, cancelar y eliminar en `V-30` y en el menú de `V-28`. T9 completada: agregar y quitar horarios; punto de verificación de un grupo de punta a punta. T10 completada: la ocupación de `V-27` y "Ver la ocupación" (507,31 kB); la grilla, verificada con datos reales en Chrome, Edge y Brave.

## Módulos

| # | Id | Responsabilidad | Vistas | RFF | RUI que construye | Depende de |
|---|---|---|---|---|---|---|
| 1 | `fundacion` | Proyecto creado con el CLI y pnpm, `pnpm-workspace.yaml`, ESLint con las reglas entre carpetas, Prettier, carpetas de §2.2 y `environments/`. Tema de Material, paleta `--sm-*`, tipografía e íconos (§6.6). Locale `es-CR`, `AppDateAdapter`, formateadores y pipes (§7) | — | — | RUI-15 a RUI-19 | — |
| 2 | `nucleo` | `api/` base: tipos generados, `models.ts`, paginación, `ApiError` y `API_URL`. `SessionService`, interceptores y guardas (§4). Layout con el menú por rol, el menú de la cuenta y el pie. Rutas y página de inicio por rol (§2.2 a §2.5 de los requerimientos) | `V-09`, `V-10` | RFF-03, RFF-04 | RUI-01 a RUI-05 (interpretación del error), RUI-23 | `fundacion` |
| 3 | `componentes` | `shared/ui` y `shared/forms`: `ContentState`, `ActionError`, `NotificationService`, `Banner`, `ConfirmService`, `SubmitButton`, `PasswordField`, validadores, `applyServerErrors`, `PaginatedList`, `FilterBar`, `StatusBadge`, `DetailHeader` y `SearchSelect` (§5, §6). `unsavedChangesGuard` y `HasUnsavedChanges` (§4.3, decisión 1 de `SPEC-nucleo`) | — | — | RUI-01 a RUI-05 (presentación), RUI-06 a RUI-14, RUI-20, RUI-21 | `nucleo` |
| 4 | `acceso` | Inicio de sesión, cambio obligatorio, olvido de contraseña y registro público. Mi perfil, cambiar contraseña y datos de contacto | `V-02` a `V-08` | RFF-01, RFF-02, RFF-05, RFF-06, RFF-08 a RFF-10 | — | `componentes` |
| 5 | `oferta` | La oferta académica pública. La acción "Matricular" la agrega `matricula` | `V-01` | RFF-07 | — | `componentes` |
| 6 | `catalogos` | Cursos, periodos y aulas. La ocupación del aula la agrega `grupos` | `V-20` a `V-27` | RFF-18 a RFF-22 | — | `acceso` |
| 7 | `personas` | Administradores, estudiantes y profesores, con las acciones sobre la cuenta. Las secciones de matrícula, grupos y horario de `V-16` y `V-19` las agrega `matricula` | `V-11` a `V-19` | RFF-11 a RFF-17 | — | `acceso` |
| 8 | `grupos` | Grupos, horarios y estados. `WeeklySchedule` (FullCalendar) y `PeriodoSelect` (§6.3), y con ellos la ocupación de `V-27` | `V-28` a `V-30` | RFF-23 a RFF-29 | — | `catalogos`, `personas` |
| 9 | `matricula` | Mis matrículas, matricular, cambiar de grupo y retirar. Mi horario y mis grupos. Las secciones que agrega a vistas anteriores (decisión 2) | `V-31` a `V-35` | RFF-30 a RFF-38 | — | `oferta`, `catalogos`, `personas`, `grupos` |
| 10 | `sistema` | Auditoría y errores. El enlace "Ver historial de cambios" de los detalles (RFF-40) | `V-36` a `V-38` | RFF-39 a RFF-41 | — | `catalogos`, `personas`, `grupos` |

**Orden de construcción:** `fundacion` → `nucleo` → `componentes` → `acceso` → `oferta` → `catalogos` → `personas` → `grupos` → `matricula` → `sistema`

- Es el orden de `docs/arquitectura.md` §12. Algunos pares se podrían intercambiar, porque no dependen entre sí: `oferta` con los que le siguen hasta `grupos`, y `catalogos` con `personas`. Se mantiene el orden lineal porque el proyecto lo construye una sola persona.
- Las 38 vistas y los 41 RFF quedan en un solo módulo cada uno. Las RUI 22 (trato de usted) y la accesibilidad de §6 de los requerimientos las aplican todos los módulos.

## Estado de los módulos

| Módulo | Spec | Plan | Tareas | Avance | Estado del módulo |
|---|---|---|---|---|---|
| `fundacion` | [Aprobada](SPEC-fundacion.md) | [Aprobado](../tasks/fundacion/plan.md) | [Aprobadas](../tasks/fundacion/todo.md) | 6/6 | Completado |
| `nucleo` | [Aprobada](SPEC-nucleo.md) | [Aprobado](../tasks/nucleo/plan.md) | [Aprobadas](../tasks/nucleo/todo.md) | 7/7 | Completado |
| `componentes` | [Aprobada](SPEC-componentes.md) | [Aprobado](../tasks/componentes/plan.md) | [Aprobadas](../tasks/componentes/todo.md) | 10/10 | Completado |
| `acceso` | [Aprobada](SPEC-acceso.md) | [Aprobado](../tasks/acceso/plan.md) | [Aprobadas](../tasks/acceso/todo.md) | 11/11 | Completado |
| `oferta` | [Aprobada](SPEC-oferta.md) | [Aprobado](../tasks/oferta/plan.md) | [Aprobadas](../tasks/oferta/todo.md) | 6/6 | Completado |
| `catalogos` | [Aprobada](SPEC-catalogos.md) | [Aprobado](../tasks/catalogos/plan.md) | [Aprobadas](../tasks/catalogos/todo.md) | 11/11 | Completado |
| `personas` | [Aprobada](SPEC-personas.md) | [Aprobado](../tasks/personas/plan.md) | [Aprobadas](../tasks/personas/todo.md) | 11/11 | Completado |
| `grupos` | [Aprobada](SPEC-grupos.md) | [Aprobado](../tasks/grupos/plan.md) | [Aprobadas](../tasks/grupos/todo.md) | 10/11 | En implementación |
| `matricula` | — | — | — | — | Sin empezar |
| `sistema` | — | — | — | — | Sin empezar |

**Estados de un documento** (spec, plan o lista de tareas):
- **Borrador:** se está escribiendo.
- **En revisión:** espera la aprobación del usuario.
- **Aprobado/a:** aprobado y vigente.
- **Obsoleto/a:** reemplazado; queda solo como historial.

**Estados de un módulo:**
- **Sin empezar.**
- **Planificación:** spec, plan o tareas sin aprobar.
- **En implementación:** tareas aprobadas y al menos una iniciada.
- **Completado:** todas las tareas completadas y los criterios de éxito de la spec cumplidos.

**Avance** = tareas completadas / total de tareas del `todo.md` del módulo.

## Verificaciones heredadas

Verificaciones que un módulo no puede hacer por falta de vistas o de datos. Se copian al `todo.md` del módulo destino cuando se crea.

| Origen | Destino | Verificación |
|---|---|---|
| `nucleo` | `sistema` | La aplicación funciona en las dos últimas versiones de Firefox y Safari, en escritorio y en celular. `nucleo` solo probó navegadores con Chromium (decisión 2 de `SPEC-nucleo`) |
| `arquitectura` §1 | `grupos` | La grilla de `WeeklySchedule` (FullCalendar con `temporal-polyfill`) funciona en Chrome, Edge y Brave. Firefox y Safari, con `sistema` |
| `arquitectura` §8.3 | `sistema` | Lighthouse al cerrar: carga inicial de 550 kB o menos sin comprimir y LCP menor a 2,5 s, con el perfil de escritorio y el build de producción. Se mide sobre `dist/` servido como estático con compresión, no sobre `ng serve`, que agrega los mapas de fuentes y no comprime (`nucleo` T7). En `componentes` dio LCP 0,8 s con un CLS de 0,124, causado por los listados de ejemplo del catálogo que cargan después del primer pintado: se mide también el CLS de una vista con listado |
| `componentes` | todos | La carga inicial quedó en 490,50 kB al cerrar `componentes`, en 492,77 kB al cerrar `acceso` (por `httpResource`), en 496,62 kB al cerrar `oferta` (por `withComponentInputBinding()`) y en 499,80 kB al cerrar `catalogos` (por los ajustes de diseño: densidad -1, menús e íconos del menú lateral), a 0,2 kB de la meta de 500 kB (§8.3). En `personas` T2 pasó a 500,33 kB (por la identidad de la sesión), y el usuario subió la meta a 550 kB (2026-12-02), en lugar de sacar el menú lateral de la carga inicial. Al cerrar `personas` quedó en 500,48 kB. Lo que usan las vistas diferidas de los módulos que ya están en la carga inicial (Angular, la CDK) queda ahí. Cada módulo mide el build al cerrar y, si pasa de 550 kB, se decide antes de seguir |
| `catalogos` | `grupos` | `pnpm audit` del cierre de `catalogos` tiene un crítico solo de desarrollo: `cross-spawn` 7.0.6 por ESLint (GHSA-ghv9-86vm-4v8m; `catalogos` lo anotó con GHSA-c859-jr93-m5j4, que es un moderado de `minimatch`). El usuario decidió actualizarlo en el lockfile (7.1.2 cabe en el `^7.0.6` de ESLint), pero `minimumReleaseAge` lo bloquea hasta el 2026-12-06. Desde esa fecha, `pnpm update cross-spawn`, los comandos de cierre y `pnpm audit` sin críticos. Pasó de `personas`, que cerró el 2026-12-03 |

## Decisiones aprobadas

1. **Módulos por capa técnica al inicio y por área después.** `fundacion`, `nucleo` y `componentes` no tienen vistas de negocio (salvo `V-09` y `V-10`). Así cada área usa piezas ya probadas, en lugar de que la primera área cargue con todo lo transversal.
2. **Las secciones que una vista recibe de un área posterior las agrega el área posterior**, como en el backend (decisión 4 de su mapa) y en los wireframes. El módulo dueño de la vista deja el lugar de la sección, sin mostrarla:
   - `grupos` agrega la ocupación a `V-27`.
   - `matricula` agrega:
     - a `V-01`, la acción "Matricular" y la marca "Ya matriculado";
     - a `V-16`, las matrículas y el horario, y el enlace "Ver sus matrículas" del rechazo `409 RN-36` al desactivar o eliminar, que hoy solo muestra el mensaje (supuesto 5 de [`SPEC-personas`](SPEC-personas.md));
     - a `V-19`, los grupos y el horario, y el enlace "Ver sus grupos" del rechazo `409 RN-37`, que hoy solo muestra el mensaje (supuesto 5 de `SPEC-personas`);
     - a `V-22` y `V-30`, la acción "Matricular";
     - a `V-30`, los estudiantes inscritos (§3.7 de los requerimientos).
   - `personas` agregó a `V-06` la acción "Editar mis datos" del administrador, que lleva a `V-12` (decisión 1 de [`SPEC-acceso`](SPEC-acceso.md); hecho en T10 de `personas`).
   - `sistema` agrega "Ver historial de cambios" a `V-13`, `V-16`, `V-19`, `V-22`, `V-27` y `V-30`.
3. **Pruebas:** las unitarias de `docs/arquitectura.md` §9 en cada módulo. Cada módulo se verifica también a mano, con la API en marcha y la base de desarrollo sembrada por el módulo `datos-prueba` del backend, revisando sus vistas contra los wireframes. Las pruebas e2e siguen diferidas.
4. **La API no se modifica desde el SPA.** Si un módulo encuentra algo que la API no ofrece, se detiene, lo anota como brecha en `docs/requerimientos.md` §8 y se decide aparte, como B-05 (COR-02).
5. **Un commit después de cada tarea** (2026-11-23, pedido por el usuario), que incluye el código y la actualización del `todo.md`, la spec y el mapa. En la columna "Commit" de la tabla de estado del `todo.md` se marca ✅, sin el hash (decisión del usuario, 2026-11-23: el hash obligaba a un segundo commit solo para anotarlo). Se aparta de la fase 0, que hacía un solo commit por entregable. Cada módulo se trabaja en su propia rama (`<id>`) y se integra a `main` con un pull request, como en el backend.
6. **La sesión se renueva con el refresh token** (2026-11-26, corrección [`sesiones`](SPEC-sesiones.md), por el módulo `sesiones` de la API: RF-60, RN-50 a RN-52). El token de acceso dura 15 minutos y el SPA lo renueva sin intervención del usuario; la sesión dura hasta 8 horas desde el inicio de sesión. El refresh token se guarda con la sesión en `sessionStorage` y una pestaña duplicada empieza sin sesión. RFF-03 se aplica solo cuando la sesión no se puede renovar. La regla está en §4 de `docs/arquitectura.md`.
7. **Catálogo de componentes** (2026-11-27, decisión 1 de [`SPEC-componentes`](SPEC-componentes.md)). Las piezas de `shared/` se revisan a mano en `/componentes`, con datos de ejemplo, contra `docs/wireframes/componentes.html`. La página no pide sesión, ningún menú ni enlace lleva a ella y está en todos los ambientes. Los módulos que agregan piezas a `shared/` (por ejemplo, `grupos` con `WeeklySchedule` y `PeriodoSelect`) les agregan su ejemplo ahí.

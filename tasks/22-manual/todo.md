# Tareas: manual

Spec de documentación `manual` (ver el [mapa](../../specs/mapa-modulos.md)). Spec: [`specs/SPEC-22-manual.md`](../../specs/SPEC-22-manual.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-12-18). Completadas: 7/7 tareas

Cada tarea termina con:
- `grep -nE '\b(RN|RF|RFF|RUI|V)-[0-9]+' docs/manual.md` sin resultados, y sin datos de la seed, credenciales, la URL de la API publicada ni vocabulario técnico;
- la revisión del usuario de su parte del manual, recorriéndola en el SPA con el rol de la tarea;
- un solo commit en la rama `correciones-documentacion`, con la parte del manual y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Redacción | Revisión contra las fuentes | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Esqueleto, introducción, conceptos y roles | Completada | ✅ | ✅ | ✅ | ✅ |
| T2. Visitante | Completada | ✅ | ✅ | ✅ | ✅ |
| T3. Estudiante | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. Profesor | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. Administrador: académico | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. Administrador: personas y sistema | Completada | ✅ | ✅ | ✅ | ✅ |
| T7. Lo común, preguntas frecuentes y cierre | Completada | ✅ | ✅ | ✅ | ✅ |

**Estados de tarea:**
- **Pendiente:** no se ha empezado.
- **En progreso:** se está trabajando en ella.
- **Implementada:** la parte está escrita, pero falta alguna columna o la revisión del usuario.
- **Bloqueada:** no puede avanzar; se indica el motivo debajo de la tabla.
- **Completada:** todas las columnas en ✅, ➖ o ⏳.

**Columnas:** ✅ hecho · ⬜ pendiente · ➖ no aplica · ⏳ parte diferida (anotada)

## Verificaciones heredadas

Ninguna: el mapa no tiene verificaciones heredadas.

## Desfases encontrados

Lo que no coincide entre los documentos y el SPA, para decidirlo aparte (plan, sección *Fuentes*). Ninguno por ahora.

## Detalle

### T1. Esqueleto, introducción, conceptos y roles
- Acceptance:
  - `docs/manual.md` con el título, una línea sobre a quién va dirigido y el índice de todas las secciones del alcance de la spec (las de T2 a T7, con "Pendiente" en el cuerpo).
  - **Introducción:** qué es el sistema, qué resuelve y cómo está compuesto en términos generales (la aplicación web y el servidor), con los enlaces a los repositorios del SPA y de la API.
  - **Conceptos:** curso, periodo, aula, grupo, horario, cupo, matrícula, los estados de un grupo y de una matrícula, la contraseña temporal y el cambio obligatorio.
  - **Roles:** los cuatro, con su página de inicio y su menú, y que cada cuenta tiene un solo rol.
- Verify: el `grep` de códigos; comparar con `docs/requerimientos.md` §1 y §2 y con los estados de la API. Revisión del usuario del índice, el tono y el nivel de detalle (punto de verificación del plan).
- Files: `docs/manual.md`.
- Resultado (2026-12-18): `docs/manual.md` con el índice de nueve secciones (Administrador en dos subsecciones, 7.1 y 7.2), la introducción (qué es, qué resuelve, cómo está compuesto y qué no incluye), los conceptos con los estados de un grupo, y los roles. Fuentes: `docs/requerimientos.md` §1 y §2, los requerimientos de la API (§1, §2, §3.9, §3.10, §4.1, §5 y el glosario), el periodo vigente de su `SPEC-05-catalogos` y las excepciones del administrador de su `SPEC-07-matriculas` (supuesto 1: sin las restricciones de estado ni de fechas, salvo en grupos Finalizados o Cancelados, y con el cupo y los choques). Los nombres del menú, de `core/layout/nav-items.ts`. El `grep` de códigos y la búsqueda de datos y vocabulario técnico, sin resultados. Sin desfases. Revisada y aprobada por el usuario, sin el enlace al sitio publicado.

### T2. Visitante
- Acceptance:
  - **Oferta académica:** qué muestra, cómo se filtra y qué se ve de cada grupo, sin sesión.
  - **Acceso:** iniciar sesión, registrarse como estudiante (qué pide y qué pasa después), olvidé mi contraseña y el cambio obligatorio de la contraseña temporal. Los límites que el usuario puede encontrar (intentos, correo ya registrado), en lenguaje común.
- Verify: el `grep` de códigos; comparar con `docs/requerimientos.md` §3.1, §3.2, §4.1 y §4.2. El usuario recorre la oferta sin sesión, el registro y el olvido de contraseña.
- Files: `docs/manual.md`.
- Resultado (2026-12-18): sección 4 con cinco subsecciones: la oferta académica, registrarse como estudiante, iniciar sesión, olvidó su contraseña y el cambio obligatorio. Fuentes: `docs/requerimientos.md` §3.1, §3.2, §4.1 y §4.2, y las reglas de acceso de la API (§4.1 de sus requerimientos). Los textos de los botones, enlaces y títulos, de las plantillas de `features/acceso/` y `features/oferta/`. Los límites de peticiones (registros e intentos de inicio de sesión) se describen sin cifras, porque son configuración de la API. El `grep` de códigos y la búsqueda de datos y vocabulario técnico, sin resultados. Sin desfases. Aprobada por el usuario.

### T3. Estudiante
- Acceptance:
  - **Mis matrículas:** las del periodo vigente y el historial.
  - **Matricular, cambiar de grupo y retirar:** desde dónde, y cuándo no se puede (cupo, choque de horario, estado del grupo o del periodo).
  - **Mi horario**, y la oferta y los cursos (solo lo que cambia con sesión respecto de T2).
- Verify: el `grep` de códigos; comparar con `docs/requerimientos.md` §3.7, §4.7 y §4.8 y las reglas de matrícula de la API. El usuario recorre las vistas con la cuenta de estudiante de la seed.
- Files: `docs/manual.md`.
- Resultado (2026-12-18): sección 5 con siete subsecciones: mis matrículas, matricular, cambiar de grupo, retirarse, mi horario, cursos y oferta, y sus datos. La 5.7 (editar el teléfono y la dirección) se agrega aquí porque solo la tiene el estudiante; el resto de la cuenta queda para T7. Fuentes: `docs/requerimientos.md` §3.7, §4.7 y §4.8 (RFF-30, RFF-32 a RFF-34, RFF-36), RFF-18, RFF-20, RFF-25 y RFF-29, y las reglas de matrícula de la API (§4 de sus requerimientos y su `SPEC-07-matriculas`: en un cambio de grupo, el origen sigue las reglas del retiro y el destino las de matricular, salvo las fechas de matrícula). Los textos, de las plantillas de `features/matricula/` y `features/cuenta/`, y de `shared/formatting/labels.ts` (motivos de retiro). El `grep` de códigos y la búsqueda de datos y vocabulario técnico, sin resultados. Sin desfases. Aprobada por el usuario.

### T4. Profesor
- Acceptance:
  - **Mis grupos:** los del periodo vigente y los anteriores, y los estudiantes inscritos de cada grupo.
  - **Mi horario**, y la oferta, los cursos y las aulas (solo lo que cambia respecto de T2 y T3).
- Verify: el `grep` de códigos; comparar con `docs/requerimientos.md` §3.7 y §4.8. El usuario recorre las vistas con la cuenta de profesor de la seed.
- Files: `docs/manual.md`.
- Resultado (2026-12-18): sección 6 con cuatro subsecciones: mis grupos, el detalle de sus grupos y sus estudiantes, mi horario, y cursos, aulas y oferta. Fuentes: `docs/requerimientos.md` §3.5, §3.7 y §4.8 (RFF-36 a RFF-38), RFF-18, RFF-20, RFF-22 y RFF-25. Los textos, de las plantillas de `features/matricula/` (`my-grupos`, `profesor-grupos`, `grupo-inscritos`) y `features/catalogos/aula-list`, y de `shared/ui/periodo-select`. Mi horario y los cursos remiten a la sección del Estudiante y solo dicen lo que cambia (riesgo 3 de la spec). El `grep` de códigos y la búsqueda de datos y vocabulario técnico, sin resultados. Sin desfases. Aprobada por el usuario.

### T5. Administrador: académico
- Acceptance:
  - **Grupos y horarios:** crear y editar un grupo, sus horarios, su profesor y su aula, y sus estados (qué permite cada uno y cuándo cambia), con los límites (choques de aula o de profesor, cupo).
  - **Cambios de estado:** el cambio en lote de los grupos de un periodo, con la vista previa.
  - **Cursos, periodos y aulas:** qué se registra de cada uno, desactivar o reactivar, eliminar, y la ocupación de un aula.
  - **Oferta académica:** lo que cambia para el administrador.
- Verify: el `grep` de códigos; comparar con `docs/requerimientos.md` §3.5, §3.6, §4.5 y §4.6 y las reglas de grupos de la API. El usuario recorre las vistas con la cuenta del administrador inicial.
- Files: `docs/manual.md`.
- Resultado (2026-12-18): la introducción de la sección 7 (el rol, cómo funcionan los listados y la diferencia entre desactivar y eliminar, que vale también para T6) y la 7.1 con grupos (registrar y editar según el estado, horarios, cambios de estado, cancelar y eliminar), cambios de estado, cursos, periodos, aulas y oferta. Fuentes: `docs/requerimientos.md` §3.5, §3.6, §4.5 y §4.6 (RFF-18 a RFF-29 y RFF-42), y las reglas de catálogos y grupos de la API (§3.6 a §3.9, §4.2 de sus requerimientos). Los textos, de las plantillas de `features/grupos/` y `features/catalogos/`, de `grupo-actions.ts`, `cambio-estado/procesos.ts` y `periodo-form/periodo-dates.ts` (las cuatro condiciones de las fechas de un periodo). Las subsecciones de la 7.1 van en encabezados de cuarto nivel, sin número, para no alargar el índice. Los enlaces a `#estudiantes` (matricular y retirar desde el detalle del estudiante) apuntan a la subsección de T6. El `grep` de códigos y la búsqueda de datos y vocabulario técnico, sin resultados. Sin desfases. Aprobada por el usuario.

### T6. Administrador: personas y sistema
- Acceptance:
  - **Estudiantes, profesores y administradores:** registrar, editar, desactivar o reactivar, y las acciones sobre la cuenta (como reenviar una contraseña temporal); la matrícula desde el detalle del estudiante; el propietario del sistema y las cuentas protegidas.
  - **Auditoría y errores:** qué registra el sistema, quién lo consulta y para qué; el historial de cambios desde un detalle.
- Verify: el `grep` de códigos; comparar con `docs/requerimientos.md` §3.4, §3.8, §4.4 y §4.9. El usuario recorre las vistas con la cuenta del administrador inicial.
- Files: `docs/manual.md`.
- Resultado (2026-12-18): la 7.2 con lo común a las tres personas (listado, registrar con la temporal, cédula y correo únicos, reactivar, editar, reenviar temporal, desactivar, eliminar y el límite de correos), estudiantes (con la matrícula del administrador y sus excepciones), profesores, administradores, cuentas protegidas (Propietario y Demo), auditoría y errores (con el código que copia el usuario). Fuentes: `docs/requerimientos.md` §3.4, §3.8, §4.4, §4.9 y RFF-31, RFF-35 y RFF-37, y las reglas de la API (§3.3 a §3.5, §3.11, §3.12, §4.1 a §4.4 de sus requerimientos: RN-13, RN-23, RN-30, RN-35 a RN-37, RN-53, RN-54). Los textos, de las plantillas de `features/personas/`, `features/sistema/`, `features/cuenta/profile`, `shared/ui/action-error` y de `protected-note.ts`. El `grep` de códigos y la búsqueda de datos y vocabulario técnico, sin resultados. Sin desfases. Aprobada por el usuario.

### T7. Lo común, preguntas frecuentes y cierre
- Acceptance:
  - **Lo común a todos los roles:** el menú de la cuenta (mi perfil, cambiar contraseña y cerrar sesión), el modo claro y oscuro, los mensajes de error, los listados con filtros y paginación y el aviso del servidor que tarda en responder.
  - **Preguntas frecuentes:** al menos la sesión que vence, la contraseña olvidada, la temporal vencida y por qué no se puede matricular un grupo.
  - El índice sin "Pendiente"; el README enlaza el manual en "7. Documentación".
  - Revisión completa contra los siete criterios de éxito de la spec; spec, lista y mapa en "Completada".
- Verify: el `grep` de códigos y la búsqueda de datos y vocabulario técnico en todo el archivo; los enlaces en GitHub (o en la vista previa de Markdown). Lectura completa del usuario.
- Files: `docs/manual.md`, `README.md`, `specs/SPEC-22-manual.md`, `specs/mapa-modulos.md`.
- Resultado (2026-12-18): la sección 8 con ocho subsecciones (el menú de la cuenta, modo claro y oscuro, la sesión, listados, formularios y confirmaciones, mensajes de error, el aviso del servidor y el pie de página) y la 9 con once preguntas frecuentes. El README enlaza el manual en "7. Documentación". Fuentes: `docs/requerimientos.md` §2.5, RFF-03, RFF-04, RFF-08 a RFF-10 y §5 (RUI-01 a RUI-24). Los textos, de `core/layout/` (menú de la cuenta, aviso del servidor, pie), `core/pages/` (sin permiso y no encontrada), `shared/ui/action-error` y del aviso de cierre de sesión. Revisión de todo el archivo (unas 7400 palabras): el `grep` de códigos y la búsqueda de datos, vocabulario técnico y "Pendiente", sin resultados (el único "pendiente" es parte de una frase); los 39 enlaces internos apuntan a un título que existe (comprobado con un script, con la regla de GitHub para los anclas). Sin desfases.
  - Criterios de éxito de la spec: 1 (`docs/manual.md` con índice, enlazado en el README), 2 (los cuatro roles, con todas las entradas del menú de `docs/requerimientos.md` §2.3), 3 (cada módulo con lo que se consulta, se hace y sus límites, comparado con las plantillas del SPA), 4 (la sección de conceptos), 5 (sin códigos, capturas, vocabulario técnico, datos reales ni la URL de la API publicada) y 6 (los enlaces a los dos repositorios y los internos) se cumplen. El 7 se cumple: el usuario aprueba el manual completo (2026-12-19).

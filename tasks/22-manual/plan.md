# Plan: manual

Spec de documentación `manual`: el manual del sistema en `docs/manual.md` (ver el [mapa](../../specs/mapa-modulos.md)). Spec: [`specs/SPEC-22-manual.md`](../../specs/SPEC-22-manual.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-12-18)

## Enfoque

El manual se escribe de lo general a lo particular, una parte por tarea, y el usuario revisa cada una antes de seguir:
1. **El esqueleto y lo general:** el índice completo, la introducción, los conceptos y el resumen de los roles. Fija el vocabulario que usan las demás partes.
2. **Un rol por tarea**, del que menos hace al que más: Visitante, Estudiante, Profesor y Administrador. Así, un módulo compartido (la oferta, los cursos, la cuenta) se describe completo la primera vez, y los roles siguientes solo dicen lo que cambia (riesgo 3 de la spec).
3. **El Administrador en dos tareas**, por tamaño: lo académico (grupos, cambios de estado, catálogos y oferta) y lo de personas y sistema (estudiantes, profesores, administradores, auditoría y errores).
4. **Lo común, las preguntas frecuentes y el cierre:** al final, cuando ya se sabe qué se repite entre roles.

## Fuentes de cada parte

Cada tarea redacta a partir de, en este orden:
1. `docs/requerimientos.md`: §2 (roles, inicio y menús), §3 (las vistas del área) y §4 (lo que hace cada vista).
2. Las reglas de la API (`../sistema-matricula-api/docs/requerimientos.md`), traducidas a lenguaje común (decisión 6).
3. El código del SPA, para los nombres exactos de los menús, las vistas y los botones (las plantillas de `src/app/features/` y el menú de `core/layout`).
4. El SPA en marcha con la API y los datos de la seed, para comprobar lo escrito (*Testing Strategy* de la spec).

Si las fuentes no coinciden (un documento dice una cosa y el SPA hace otra), el manual describe lo que hace el SPA y el desfase se anota en el `todo.md` para decidirlo aparte (una COR-SPA), sin cambiar el código en esta spec.

## Componentes y orden

| # | Parte de `docs/manual.md` | Depende de | Notas |
|---|---|---|---|
| 1 | **Esqueleto:** título, índice con todas las secciones (las de las tareas siguientes, como "pendiente"), introducción con los enlaces a los dos repositorios, conceptos y resumen de los roles | — | El índice se fija aquí; las tareas siguientes solo llenan sus secciones |
| 2 | **Visitante:** la oferta académica, iniciar sesión, registrarse, olvidé mi contraseña y el cambio obligatorio | 1 | La oferta y el acceso se describen completos aquí |
| 3 | **Estudiante:** mis matrículas y el historial, matricular, cambiar de grupo y retirar, mi horario, la oferta y los cursos | 2 | Matricular, desde la oferta |
| 4 | **Profesor:** mis grupos y sus estudiantes, mi horario, la oferta, los cursos y las aulas | 3 | Solo lo que cambia en los módulos ya descritos |
| 5 | **Administrador, académico:** grupos y horarios, cambios de estado, cursos, periodos, aulas y oferta | 4 | Lo más extenso: los estados de un grupo y sus reglas |
| 6 | **Administrador, personas y sistema:** estudiantes (con la matrícula desde su detalle), profesores, administradores (el propietario y las cuentas protegidas), auditoría y errores | 5 | |
| 7 | **Lo común, preguntas frecuentes y cierre:** la cuenta, el modo claro y oscuro, los mensajes de error, los listados y el aviso del servidor; las preguntas frecuentes; el enlace en el README; la revisión completa contra los criterios de éxito | 6 | Cierra la spec |

Nada va en paralelo: cada rol se apoya en lo descrito por el anterior.

## Verificación de cada tarea

- **Sin códigos:** `grep -nE '\b(RN|RF|RFF|RUI|V)-[0-9]+' docs/manual.md` sin resultados (decisión 6).
- **Sin datos ni vocabulario técnico:** ningún correo, contraseña o URL de la API publicada; ni "token", "endpoint", "API REST" o "JWT" (criterio 5).
- **Contra el sistema:** el agente compara cada afirmación con los documentos y con las plantillas del SPA, y anota las dudas. El usuario recorre la parte en el SPA con el rol de la tarea (la columna "Verificación manual").
- **Revisión del usuario** de la parte antes de la siguiente tarea.

No hacen falta `pnpm test`, `lint` ni `build`: la spec no cambia código. `pnpm format:check` ignora los `.md` (`.prettierignore`).

## Ramas y commits

- **Rama:** `correciones-documentacion`, la de la spec (historial del 2026-12-18), con un pull request hacia `main` al cerrar. La CI corre igual, aunque solo cambien documentos.
- **Antes de T1:** dos commits con lo que ya está hecho en la rama y no es de esta spec:
  1. Los ajustes del README, la licencia (`LICENSE.md` y `package.json`) y el borrado de `docs/prompts.md`.
  2. La spec aprobada, este plan, el `todo.md` y el mapa.
- **Un commit por tarea**, con su parte del manual y la actualización del `todo.md`, la spec y el mapa.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| Un documento y el SPA no coinciden | El manual sigue al SPA; el desfase se anota y se decide aparte (sección *Fuentes*) |
| Una regla de la API no se ve igual en la interfaz (por ejemplo, un límite que solo aparece como mensaje de error) | Se describe por lo que el usuario ve. Si no está claro, se pregunta (*Boundaries* de la spec) |
| El manual crece demasiado | Cada subsección dice qué se consulta, qué se hace y con qué límites; sin campo por campo (riesgo 2 de la spec). Se revisa el largo en T1 con la primera sección completa |
| Un nombre de la interfaz cambia en una corrección futura | Supuesto 1 de la spec: el manual se actualiza con una COR-SPA |

## Puntos de verificación

- **Después de T1:** el usuario aprueba el índice, el tono y el nivel de detalle, que siguen las demás partes.
- **Después de T4:** los tres roles sin administración, completos.
- **Después de T7:** se cumplen los siete criterios de éxito de la spec.

## Fuera de este plan

Lo que la spec deja fuera de alcance: todo lo técnico, las capturas, los códigos de los documentos, cambios de código y otros idiomas.

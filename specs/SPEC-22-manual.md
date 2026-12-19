# Spec: manual

Spec de documentación, como [`requerimientos`](SPEC-01-requerimientos.md), [`wireframes`](SPEC-02-wireframes.md) y [`arquitectura`](SPEC-03-arquitectura.md). No es un módulo del [mapa](mapa-modulos.md): no agrega vistas ni cambia el código. Escribe un manual en Markdown para que cualquier persona que lo lea entienda qué hace el sistema de matrícula y qué puede hacer cada rol en cada módulo.

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Completada** | [Aprobado](../tasks/22-manual/plan.md) | [Aprobadas](../tasks/22-manual/todo.md) | 7/7 tareas |

**Historial:**
- 2026-12-18: v1 en revisión, en la rama `correciones-documentacion`. Antes de redactarla, el usuario decidió que el manual se haga con una spec, y que esta deje como preguntas abiertas las siete decisiones de diseño. Quedan siete preguntas abiertas.
- 2026-12-18: el usuario resuelve las siete preguntas (decisiones 1 a 7): un manual para quien quiere conocer qué hace el sistema, sin nada técnico; organizado por rol, con el alcance de cada módulo dentro de cada rol; sin capturas; en un solo archivo; las reglas en lenguaje común, sin códigos; y el producto completo, con enlaces a los repositorios de la API y del SPA. v2 en revisión, sin preguntas abiertas.
- 2026-12-18: el usuario confirma `docs/manual.md`, junto a `requerimientos.md` y `arquitectura.md` (supuesto 5), y aprueba la spec. Plan y tareas en revisión (7 tareas: el esqueleto, un rol por tarea, con el Administrador en dos, y lo común con el cierre). Plan y tareas aprobados; T1 en progreso. T1 completada: el índice, la introducción, los conceptos y los roles. T2 completada: el Visitante. T3 completada: el Estudiante. T4 completada: el Profesor. T5 completada: el Administrador, lo académico. T6 completada: el Administrador, personas y sistema.
- 2026-12-19: T7 completada (lo común a todos los roles, las preguntas frecuentes y el enlace en el README) y spec completada (7/7): el usuario aprueba el manual completo. `docs/manual.md`, con unas 7400 palabras y nueve secciones.

## Objetivo

Escribir el manual del sistema: un documento que se lee de principio a fin, sin conocimientos técnicos, y explica:
- **Qué es el sistema:** la matrícula de un instituto de cursos libres, y lo que resuelve.
- **Quién lo usa:** los roles (Visitante, Estudiante, Profesor y Administrador).
- **Qué puede hacer cada rol en cada módulo:** oferta académica, acceso y cuenta, personas, catálogos (cursos, periodos y aulas), grupos y horarios, matrícula, cambios de estado, auditoría y errores. Con lo que el sistema permite y lo que no.

**Lectores del manual** (decisión 1): personas que quieren conocer qué hace el sistema, como quien evalúa el proyecto o un futuro usuario. No necesitan saber programar.

**Éxito:** una persona que no participó en el proyecto lee el manual y puede explicar qué hace el sistema, qué puede hacer cada rol y qué límites tiene cada acción, sin abrir el código ni los demás documentos.

### Alcance

El contenido de `docs/manual.md`, en este orden (decisión 2):
1. **Introducción:** qué es el sistema, para qué sirve y cómo está compuesto, en términos generales: una aplicación web que se usa desde el navegador y un servidor que guarda los datos, aplica las reglas y envía los correos. Enlaces a los repositorios del SPA y de la API (decisión 7).
2. **Conceptos:** los términos del dominio que el lector necesita: curso, periodo, aula, grupo, horario, cupo, matrícula, estados de un grupo y de una matrícula, contraseña temporal y cambio obligatorio.
3. **Roles:** un resumen de los cuatro, con su página de inicio y su menú.
4. **Una sección por rol** (Visitante, Estudiante, Profesor y Administrador). Dentro de cada una, una subsección por módulo que el rol usa, con su alcance: qué puede consultar y hacer, y con qué límites. Las acciones principales se describen en una secuencia breve, sin ir clic por clic.
5. **Lo común a todos los roles:** el menú de la cuenta (perfil, cambiar contraseña y cerrar sesión), el modo claro y oscuro, los mensajes de error, los listados con filtros y el aviso del servidor que tarda en responder.
6. **Preguntas frecuentes:** por ejemplo, qué pasa cuando vence la sesión, qué hacer si se olvida la contraseña o por qué no se puede matricular un grupo.

### Fuera de alcance

- **Todo lo técnico** (decisiones 1 y 3): instalación, comandos, pruebas, arquitectura, tecnologías, despliegue, la API por dentro (endpoints, tokens) y la configuración. El manual no los enlaza uno por uno: lo técnico está en los README de los repositorios, enlazados en la introducción.
- **Capturas de pantalla** (decisión 4).
- **Códigos de los documentos** (`RN-xx`, `RF-xx`, `V-xx`, `RFF-xx`) (decisión 6).
- **Cambiar la interfaz o el código** para que encaje con el manual. Si al redactar aparece un desfase entre lo construido y los documentos, se anota y se decide aparte (una COR-SPA).
- **Otros idiomas.**

## Tech Stack

Markdown, legible en GitHub. Sin dependencias nuevas.

## Commands

```bash
# Levantar el sistema para recorrer las vistas mientras se redacta (con la API en marcha en http://localhost:5022)
pnpm start

# Buscar códigos de los documentos que no deben aparecer en el manual (decisión 6): sin resultados
grep -nE '\b(RN|RF|RFF|RUI|V)-[0-9]+' docs/manual.md
```

## Project Structure

```
docs/manual.md     El manual, con un índice al principio (decisión 5)
README.md          Lo enlaza desde "7. Documentación"
```

## Code Style (redacción)

- En español, con trato de usted, como la interfaz.
- Los nombres de las vistas, los menús y los botones, tal como aparecen en la interfaz y en negrita: **Mis matrículas**, **Matricular**.
- Las reglas, en lenguaje común (decisión 6): "no se puede matricular un grupo sin cupo", no "RN-12".
- Párrafos cortos. Cada subsección de módulo dice qué se puede consultar, qué se puede hacer y qué límites tiene:

```markdown
### Matrícula

Desde **Mis matrículas**, el estudiante ve los cursos que matriculó en cada periodo, con su grupo, su horario y su estado. Desde ahí también consulta su historial de periodos anteriores.

Para matricular, elige un grupo en la **Oferta académica**. El sistema no lo permite si el grupo no tiene cupo, si su horario choca con otra matrícula del mismo periodo o si el periodo ya no acepta matrículas.
```

- Sin datos reales ni credenciales: ni contraseñas, ni correos de la seed, ni la URL de la API publicada.
- Sin vocabulario técnico: "el servidor", no "la API REST"; "la sesión vence", no "el token expira".

## Testing Strategy (verificación)

- **Contra el sistema:** lo que dice cada subsección se comprueba en el SPA con la API en marcha y los datos de la seed, iniciando sesión con cada rol, y los nombres coinciden con la interfaz.
- **Contra los documentos:** cada funcionalidad descrita existe en `docs/requerimientos.md`, y cada regla coincide con las de la API (`docs/requerimientos.md` de la API).
- **Sin códigos:** el `grep` de *Commands* no encuentra nada.
- **Lectura:** el usuario revisa cada parte antes de pasar a la siguiente.
- **Enlaces:** los de los repositorios y los internos del índice funcionan en GitHub.

## Boundaries

- **Siempre:** describir lo que el sistema hace hoy (versión 1.4.0), no lo planeado; seguir los nombres de la interfaz; actualizar el estado de esta spec, su `todo.md` y el mapa.
- **Preguntar antes:** incluir algo fuera del alcance; describir una regla cuyo efecto en la interfaz no esté claro; cambiar la estructura aprobada.
- **Nunca:** incluir contraseñas, temporales, correos de la seed, secretos o la URL de la API publicada; cambiar el código o la API desde esta spec.

## Success Criteria

1. `docs/manual.md` existe, tiene un índice y el README lo enlaza.
2. Tiene una sección por cada uno de los cuatro roles, y cada una cubre todos los módulos que el rol usa: ninguna entrada del menú de `docs/requerimientos.md` §2.3 queda sin explicar.
3. Cada subsección de módulo dice qué puede consultar y hacer el rol, y con qué límites, y coincide con el SPA en marcha.
4. Un lector sin contexto entiende los conceptos del dominio con la sección de conceptos.
5. No contiene códigos de los documentos, capturas, vocabulario técnico, datos reales, credenciales ni la URL de la API publicada.
6. Enlaza los repositorios del SPA y de la API, y sus enlaces funcionan.
7. El usuario aprueba el manual completo.

**Revisión al cerrar (2026-12-19, T7):** los siete se cumplen. 1: `docs/manual.md` con índice, enlazado en "7. Documentación" del README. 2: secciones 4 a 7, con todas las entradas del menú de `docs/requerimientos.md` §2.3. 3: cada subsección de módulo, comparada con las plantillas del SPA, sin desfases. 4: la sección 2. 5: el `grep` de códigos y la búsqueda de datos y vocabulario técnico, sin resultados. 6: los dos repositorios en la introducción y los 39 enlaces internos, comprobados. 7: la aprobación del usuario.

## Supuestos

1. **El manual describe la versión publicada** (1.4.0), con la API de `main`. Si el sistema cambia después, el manual se actualiza con una COR-SPA.
2. **Un solo idioma:** español.
3. **El manual vive en este repositorio** (el del SPA), aunque describa el producto completo.
4. **Las fuentes** son `docs/requerimientos.md` (vistas, roles y reglas), los de la API, los wireframes y el SPA en marcha. No se inventan funcionalidades.
5. **El manual va en `docs/manual.md`**, junto a `requerimientos.md` y `arquitectura.md` (confirmado por el usuario, 2026-12-18).

## Decisiones

1. **Para quien quiere conocer qué hace el sistema** (usuario, 2026-12-18; pregunta 1). Todo lo técnico queda fuera.
2. **Organizado por rol** (usuario, 2026-12-18; pregunta 2). Dentro de cada rol, el alcance de cada módulo que usa. Lo común a todos los roles va en una sección propia, para no repetirlo cuatro veces.
3. **Fuera: instalación, comandos y todo lo técnico** (usuario, 2026-12-18; pregunta 3), que ya está en los README.
4. **Sin capturas de pantalla** (usuario, 2026-12-18; pregunta 4). Es más fácil de mantener.
5. **Un solo archivo**, `docs/manual.md`, junto a `requerimientos.md` y `arquitectura.md` (usuario, 2026-12-18; pregunta 5).
6. **Las reglas en lenguaje común, sin códigos** (usuario, 2026-12-18; pregunta 6).
7. **El producto completo** (usuario, 2026-12-18; pregunta 7): lo que hace el servidor (reglas, correos, seguridad de las cuentas) se explica desde lo que ve el usuario, con enlaces a los repositorios del SPA y de la API.

## Riesgos

1. **Desactualización:** un cambio de la interfaz puede dejar un nombre o una regla desactualizados. Sin capturas y sin pasos clic por clic, el riesgo es menor.
2. **Duplicar `docs/requerimientos.md`:** el manual explica qué se puede hacer, no especifica. Si una sección empieza a repetir los requerimientos campo por campo, se resume.
3. **Repetición entre roles:** varios roles usan el mismo módulo (los tres con sesión ven la oferta y los cursos). Se describe completo en el primer rol que lo usa y, en los demás, solo lo que cambia, con un enlace.
4. **Tamaño:** el sistema tiene 39 vistas. Se prioriza el alcance de cada módulo sobre el detalle de cada vista.

## Preguntas abiertas

Ninguna. Las siete de la v1 se resolvieron el 2026-12-18 (decisiones 1 a 7).

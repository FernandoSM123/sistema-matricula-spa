# Correcciones del SPA

Constancia de los ajustes **chicos** al SPA posteriores al cierre de sus módulos, como los de `correcciones/` de la API. Cada documento registra qué se encontró, qué se decidió y por qué, qué se cambió y cómo se verificó. No son specs: no llevan plan ni lista de tareas.

Regla aprobada por el usuario el 2026-12-10 (decisión 9 de [`specs/mapa-modulos.md`](../specs/mapa-modulos.md)).

## ¿Corrección o spec?

| Si el cambio… | Va como… |
|---|---|
| se hace en uno o dos commits y no tiene decisiones de diseño abiertas: un texto, un estilo, un desfase entre los documentos y el código, o un ajuste de la API que en el SPA solo hay que adaptar o verificar | Una corrección en esta carpeta: `COR-SPA-<nn>-<tema>.md` |
| necesita plan, varias tareas o decisiones de diseño (una pieza compartida, varias vistas, una vista nueva) | Una spec: `specs/SPEC-<nn>-<id>.md`, con `tasks/<nn>-<id>/plan.md` y `todo.md`, como [`sesiones`](../specs/SPEC-07-sesiones.md) o [`filtro-estado`](../specs/SPEC-17-filtro-estado.md) |
| agrega una funcionalidad nueva | Un módulo nuevo del mapa, con su spec |

- **En la duda, se pregunta al usuario** antes de escribir el documento.
- **Si una corrección crece** mientras se trabaja (más de dos commits, una decisión de diseño nueva o varias vistas), se detiene, se anota en su historial y se pasa a una spec. La corrección queda **Descartada**, con el enlace a la spec.
- **Las correcciones de la API** se citan con su número, sin prefijo ("COR-07 de la API" o "COR-07 C-01"). Las del SPA llevan siempre `COR-SPA`, para no confundirlas.

## Formato

- Un archivo por lote de correcciones: `COR-SPA-<nn>-<tema>.md` (por ejemplo, `COR-SPA-01-contraste-avisos.md`), con `<nn>` de dos cifras y el tema en kebab-case, sin tildes ni ñ. Los números no se reutilizan.
- Cabecera con una tabla: estado, fecha, origen (quién lo detectó y dónde: el usuario, una revisión, un cambio de la API) y módulos afectados del mapa.
- **Contexto:** qué pasó y una tabla con los puntos (`C-01`, `C-02`…): tema, decisión y estado.
- Una sección por punto, con: problema, verificación en el código (archivo y línea), decisión (y quién la aprobó), cambio, documentos afectados y estado.
- **Verificación:** las pruebas que se agregan o cambian y la tabla de la verificación manual, con la API en marcha.
- **Historial** al final, con fechas absolutas.

**Estados de un punto:**
- **En revisión:** propuesto; espera la aprobación del usuario.
- **Pendiente:** aprobado, sin implementar.
- **En progreso:** en implementación.
- **Implementado:** código listo; falta verificar.
- **Completado:** implementado, verificado y con commit.
- **Descartado:** no se hará; se deja la razón.

**Estados del documento:** **Abierto** (algún punto sin cerrar) o **Cerrado** (todos completados o descartados).

## Cómo se trabaja

1. Se escribe el documento con los puntos **En revisión** y se agrega su fila al índice. Si toca a la API, se detiene y se anota como brecha (`docs/requerimientos.md` §8; decisión 4 del mapa).
2. El usuario aprueba los puntos (pasan a **Pendiente**) o los descarta.
3. **Rama:**
   - Si no hay un módulo ni otra spec en curso, la corrección se trabaja en su rama, `cor-spa-<nn>`, y se integra a `main` con un pull request que abre el usuario.
   - Si surge durante un módulo o una spec en curso y no es parte de su alcance, se trabaja en esa misma rama, y el historial de esa spec la menciona (como COR-09 de la API, dentro de su `pruebas-integracion`).
4. **Un commit por punto**, con el código, las pruebas y la actualización del documento y del índice, como el commit por tarea de los módulos (decisión 5 del mapa). El mensaje cita el punto: `fix: … (COR-SPA-01 C-01)`.
5. Antes de cerrar: `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build`, y la verificación manual del documento.
6. Al cerrarla, se anota en el historial de `specs/mapa-modulos.md`. Si cambia el alcance o una decisión de un módulo, también en el historial de su spec y, si corresponde, en las decisiones del mapa, en `docs/requerimientos.md` o en `docs/arquitectura.md`. El documento queda como el registro detallado.

## Índice

| Id | Tema | Fecha | Estado | Puntos |
|---|---|---|---|---|
| [COR-SPA-01](COR-SPA-01-numeracion-specs.md) | Specs y carpetas de tareas numeradas por orden de implementación (dentro de `SPEC-17-filtro-estado`) | 2026-12-10 | Cerrado | 1 completado |
| [COR-SPA-02](COR-SPA-02-ajustes-interfaz.md) | Ajustes de interfaz: filtros, auditoría, periodo vigente, detalles, ventanas emergentes y favicon | 2026-12-11 | Cerrado | 9 completados |
| [COR-SPA-03](COR-SPA-03-tipos-eslint-config.md) | Tipos de `eslint.config.js`: los errores que marca el editor con `// @ts-check` | 2026-12-15 | Cerrado | 1 completado |
| [COR-SPA-04](COR-SPA-04-tope-de-correo.md) | El tope de correos (RN-54) no se distingue de un fallo de envío, por COR-12 de la API | 2026-12-16 | Cerrado | 2 completados |
| [COR-SPA-05](COR-SPA-05-resize-observer.md) | El aviso de `ResizeObserver` de FullCalendar llega a la consola como `ERROR` | 2026-12-16 | Abierto | 1 implementado |

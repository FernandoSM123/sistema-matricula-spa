# COR-SPA-01: Specs y carpetas de tareas numeradas por orden de implementación

| Estado | Fecha | Origen | Módulos afectados |
|---|---|---|---|
| **Cerrado** | 2026-12-10 | Pedido del usuario al aprobar `SPEC-17-filtro-estado`, como lo hizo la API (su commit `dac32e1`) | Ninguno en el código (solo comentarios); documentos de todos los módulos |

## Contexto

Las specs (`specs/SPEC-<id>.md`) y las carpetas de tareas (`tasks/<id>/`) se listaban en orden alfabético, no en el orden en que se trabajaron. El usuario pidió numerarlas por orden de implementación, como la API (`SPEC-01-fundacion` … `SPEC-14-pruebas-integracion`).

Es la primera corrección de `correcciones/`. Surge durante la spec `filtro-estado`, así que se trabaja en su rama (paso 3 de [`README.md`](README.md)).

| Punto | Tema | Decisión | Estado |
|---|---|---|---|
| C-01 | Numerar specs y carpetas de tareas | `SPEC-<nn>-<id>.md` y `tasks/<nn>-<id>/`, por orden de implementación, con la fase 0 | Completado |

---

## C-01: numeración de specs y carpetas de tareas

**Problema.** El orden alfabético de `specs/` y `tasks/` no dice qué se hizo antes: `acceso` aparece primero y `fundacion` en el medio.

**Verificación en el código.** 17 specs (`specs/SPEC-*.md`) y 16 carpetas de tareas (`filtro-estado` todavía no tiene la suya). Se citan en 186 archivos: documentos, wireframes, comentarios del código y nombres de pruebas. Seis ids existen también como specs de la API, que ya están numeradas: `fundacion`, `acceso`, `nombres`, `sesiones`, `catalogos` y `grupos`. Hay que distinguir en cada cita de cuál se trata.

**Decisión** (aprobada por el usuario, 2026-12-10):
- **Orden cronológico, con la fase 0 desde el 01:**

  | Nº | Spec | Nº | Spec | Nº | Spec |
  |---|---|---|---|---|---|
  | 01 | `requerimientos` (fase 0) | 07 | `sesiones` (corrección) | 13 | `grupos` |
  | 02 | `wireframes` (fase 0) | 08 | `componentes` | 14 | `apariencia` (corrección) |
  | 03 | `arquitectura` (fase 0) | 09 | `acceso` | 15 | `matricula` |
  | 04 | `fundacion` | 10 | `oferta` | 16 | `sistema` |
  | 05 | `nucleo` | 11 | `catalogos` | 17 | `filtro-estado` (corrección) |
  | 06 | `nombres` (corrección) | 12 | `personas` | 18 | `cambios-estado` (cuando empiece) |

- El número se asigna al crear la spec y no se reutiliza. Los ids, las ramas, las rutas y la columna `#` del mapa (número de módulo) no cambian.
- **Las citas a las specs de la API toman la numeración de la API** (`SPEC-06-grupos`, `SPEC-12-sesiones`), así ninguna cita sin número queda ambigua. Una cita es de la API si dice "de la API", "del backend" o "su `SPEC-…`"; si está en los documentos de la fase 0, escritos antes de las specs de módulo del SPA; si enlaza a `../sistema-matricula-api/`; o, en 15 casos sin marca, por el contenido citado (por ejemplo, el supuesto 7 de `SPEC-grupos` en RFF-20 es el de la API: "solo los grupos `Abierto`, que es lo que devuelve la API").
- Los enlaces a las specs de la API apuntaban a los nombres viejos (`SPEC-sesiones.md`, `SPEC-auditoria.md`, `SPEC-errores.md`) y estaban rotos desde que la API se numeró; quedan arreglados.

**Cambio.**
- `git mv` de las 17 specs y las 16 carpetas de tareas.
- 534 citas actualizadas en documentos, specs, tareas, wireframes, comentarios del código y nombres de las pruebas, con un script de un solo uso (fuera del repositorio), y la de `.prettierignore`.
- Las convenciones (`SPEC-<id>` → `SPEC-<nn>-<id>`, `tasks/<id>/` → `tasks/<nn>-<id>/`) en `AGENTS.md`, `specs/fase-0.md`, `specs/mapa-modulos.md`, `correcciones/README.md` y `docs/requerimientos.md` (la cita a las specs del backend).

**Documentos afectados:** `AGENTS.md` (Flujo de trabajo, con la regla de numeración), `specs/mapa-modulos.md` (introducción, nota de la tabla de módulos, decisión 10 e historial), `specs/fase-0.md`, `correcciones/README.md` y el historial de `SPEC-17-filtro-estado`.

**Estado:** Completado.

## Verificación

- Ningún enlace relativo roto en los `.md` del repositorio (revisados con un script: todo destino `](…)` existe). El script marca solo `TRANSITION_TITLE[next.estado](grupo.nrc)`, que es código de `SPEC-13-grupos`, no un enlace.
- 150 archivos y 1713 pruebas unitarias en verde, `pnpm lint` y `pnpm format:check` sin errores.
- Ninguna cita `SPEC-<id>` o `tasks/<id>` sin número, salvo en la skill de `.agents/` y `.claude/`, que no es del proyecto.
- Sin cambios de comportamiento: en el código solo cambian comentarios y nombres de pruebas.

## Historial

- 2026-12-10: pedido por el usuario al aprobar `SPEC-17-filtro-estado`, con la fase 0 numerada desde el 01. Implementado, verificado y cerrado en la rama `filtro-estado`.

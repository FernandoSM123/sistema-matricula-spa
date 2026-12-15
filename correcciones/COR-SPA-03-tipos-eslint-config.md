# COR-SPA-03: Tipos de `eslint.config.js`

| Estado | Fecha | Origen | Módulos afectados |
|---|---|---|---|
| **Cerrado** | 2026-12-15 | El usuario, en el editor (VS Code), después de integrar `modo-demo` | `fundacion` |

## Contexto

VS Code marca ocho errores de tipos en `eslint.config.js`, que siguen ahí al reabrir el editor. No afectan al proyecto: `pnpm lint` pasa y el build no lee ese archivo. Pero el archivo empieza con `// @ts-check`, así que el editor revisa sus tipos y los muestra como errores. Va como corrección, con un solo commit, en la rama `cor-spa-03` (no hay un módulo en curso).

| Punto | Tema | Decisión | Estado |
|---|---|---|---|
| C-01 | Errores de tipos de `eslint.config.js` en el editor | Tipos con JSDoc en `folder`, `restrict` y `areaRules`, sin cambiar las reglas | Completado |

---

## C-01: errores de tipos de `eslint.config.js`

**Problema.** El editor marca dos tipos de error:
- **TS7006**, tres veces: los parámetros `name`, `patterns` y `area` quedan como `any` implícito.
- **TS2322**, cinco veces: `restrict()` devuelve `['error', { patterns }]`, que TypeScript lee como un arreglo común (`(string | { patterns })[]`) y no como el par `[severidad, opciones]` que pide `RulesConfig` de ESLint. Los errores se repiten en cada bloque que usa `restrict()`: `api`, `shared`, `core` y las áreas.

**Verificación en el código.** `eslint.config.js`, línea 1 (`// @ts-check`) y líneas 10, 17 y 19 (las tres funciones, sin tipos). El archivo no está en ningún `tsconfig`, así que el editor lo revisa con su configuración por defecto. TypeScript 6 (el del proyecto es el 6.0.3) usa `strict` por defecto, y por eso los errores aparecen ahora y no antes. Se reproducen con `tsc --ignoreConfig --noEmit --allowJs --checkJs --strict --module nodenext --skipLibCheck eslint.config.js`.

**Decisión** (usuario, 2026-12-15): tipar las tres funciones con JSDoc y conservar `// @ts-check`. Las reglas no cambian.

**Cambio.** En `eslint.config.js`:
- `folder`: `@param {string} name`.
- `restrict`: `@param {object[]} patterns` y `@returns {import('eslint').Linter.RulesRecord}`, que da a la regla el tipo que pide ESLint.
- `areaRules`: `@param {string} area`.

**Documentos afectados:** ninguno. `docs/arquitectura.md` §10 remite a `eslint.config.js` para el patrón final.

**Estado:** Completado.

## Verificación

- `tsc` con la orden de arriba: sin errores (antes, los ocho).
- `pnpm format:check` y `pnpm lint` en verde. Las reglas no cambian, así que no hacen falta las pruebas ni el build.

**Verificación manual:**

| Punto | Qué revisar | Resultado |
|---|---|---|
| C-01 | Abrir `eslint.config.js` en VS Code: sin errores en el panel de problemas | Correcto (usuario, 2026-12-15) |

## Historial

- 2026-12-15: el usuario muestra los ocho errores del editor y aprueba el arreglo con JSDoc. C-01 implementado y completado, en la rama `cor-spa-03`, con `tsc`, `pnpm format:check` y `pnpm lint` en verde. Falta que el usuario confirme en VS Code que desaparecen; el pull request a `main` lo abre el usuario.
- 2026-12-15: el usuario confirma en VS Code que los errores ya no aparecen. Corrección cerrada; el pull request a `main` lo abre el usuario.

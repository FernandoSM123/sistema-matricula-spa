# Plan: e2e

Spec de corrección `e2e`: las pruebas e2e con Playwright (ver el [mapa](../../specs/mapa-modulos.md)). Spec: [`specs/SPEC-19-e2e.md`](../../specs/SPEC-19-e2e.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** En revisión (2026-12-11)

## Enfoque

Primero la base, y después las pruebas por área:
1. **Infraestructura** que corre una prueba trivial: la dependencia, la configuración, los scripts, ESLint y Prettier.
2. **Apoyo:** la sesión por rol (decisión 3), los datos por la API (decisión 2), los nombres únicos y la regla del alto de las filas.
3. **Las pruebas por área**, en el orden del mapa. Cada tarea deja sus archivos en verde y repetibles.
4. **Documentos y cierre,** con las comprobaciones de estabilidad de la spec.

Cada tarea de pruebas se escribe **viendo el flujo en el modo UI**, contra la API en marcha: cada prueba se ve fallar una vez antes de pasar. Por ejemplo, se cambia un texto esperado y se comprueba que la prueba lo detecta. Así no quedan pruebas que pasan siempre.

Si una prueba no encuentra un control por su rol y su nombre (decisión 1), se detiene, se anota el control en el `todo.md` y se le agrega el nombre accesible en la misma tarea, con su prueba unitaria si la tiene. Cualquier otro cambio en la aplicación se pregunta antes (Boundaries).

Cada tarea termina con:
- `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde;
- `pnpm e2e` en verde, con la API en marcha y la base sembrada, y una segunda corrida seguida, también en verde (decisión 2);
- un commit en la rama `e2e` (decisión 5 del mapa).

## Componentes y orden

| # | Componente | Depende de | Notas |
|---|---|---|---|
| 1 | **Infraestructura:** `@playwright/test`, Chromium, `playwright.config.ts` (con los proyectos de Firefox y WebKit a pedido), `tsconfig.e2e.json`, los tres scripts, `.gitignore`, ESLint y Prettier, la preparación global (la API responde y `E2E_PASSWORD` existe) y una prueba trivial (`V-01` sin sesión) | — | Se confirma la versión con `minimumReleaseAge` y que no pide `allowBuilds` |
| 2 | **Apoyo:** `session.ts`, `fixtures.ts`, `api-data.ts` (lo que necesitan T3 y T4), `unique.ts` y `form-checks.ts`, con una prueba de humo por rol que llega a su página de inicio | 1 | Valida la decisión 3 antes de escribir las pruebas que dependen de ella |
| 3 | **`acceso` y `permisos`** | 2 | `V-02` por la pantalla, `V-05`, el cierre de sesión con un estudiante registrado y `V-03` con `@semilla` |
| 4 | **`oferta` y `catalogos`** | 2 | El ciclo del curso es la primera prueba con validaciones y `expectStableRowHeights` |
| 5 | **`personas` y `grupos`** | 4 | `api-data.ts` suma el curso y el grupo para `grupos` |
| 6 | **`matricula`** | 5 | Necesita un grupo abierto con horario y cupo, y un estudiante nuevo |
| 7 | **`cambios-estado` y `sistema`** | 4 | `sistema` busca en `V-36` el curso que crea su propia prueba |
| 8 | **Documentos y cierre:** arquitectura, `AGENTS.md`, `README.md`, la decisión 3 del mapa, `--repeat-each=3`, la falla provocada, Firefox y WebKit, el modo UI con el usuario, `pnpm audit` y los criterios de éxito | 1 a 7 | Deja el PR listo |

Nada va en paralelo. T3 y T4 solo dependen de T2, pero se mantiene el orden del mapa.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| `minimumReleaseAge` (una semana) impide instalar la última versión de Playwright | Se instala la última que la cumpla y se anota en §1. No se usa `minimumReleaseAgeExclude`, que es solo para parches de seguridad (§10.4) |
| La sesión inyectada se toma por una pestaña duplicada o le falta un dato (`nombre`, `usuarioId`) | T2 la arma con `POST /auth/login` y `GET /me`, como `SessionService.start()`, y con `tabOpen: false`. La prueba de humo por rol lo comprueba antes de seguir |
| El límite de 10 inicios de sesión por minuto (`429`) | Tres inicios en la preparación global y pocos por la pantalla en `acceso`. La función de login espera lo que indica el `429` y reintenta una vez. Se cuentan los inicios de una corrida en T8 |
| Una prueba renueva el token y deja sin servir el refresh token de las demás (RN-51) | La suite en serie (supuesto 2) debería tardar menos de 15 minutos. Si no, cada archivo inicia su sesión (decisión 3). Se mide el tiempo en T8 |
| Pruebas inestables por esperas de Angular, animaciones de Material o FullCalendar diferido | Solo esperas con aserciones (`toBeVisible`, `toHaveURL`), nunca `waitForTimeout`; `--repeat-each=3` en T8 |
| Los datos de la siembra cambian con la fecha (el periodo vigente) | Las pruebas no usan nombres de la siembra: crean lo suyo o consultan a la API lo que necesitan, por ejemplo el periodo vigente |
| La suite deja muchos datos `E2E-…` en la base de desarrollo | Es aceptado (decisión 2). Se distinguen por el prefijo, y volver a sembrar los borra (`README`) |
| El trace o el reporte guardan el token y lo escrito en los campos | Los artefactos van a `.gitignore` y solo se guardan cuando una prueba falla. La contraseña se escribe con `fill`, y el reporte no se comparte fuera de la máquina |
| ESLint de Angular falla sobre los archivos de `e2e/` | Un bloque propio en `eslint.config.js` para `e2e/**`, sin las reglas de plantillas ni las de las carpetas, con `tsconfig.e2e.json` |

## Puntos de verificación

- **Después de T2:** cada rol entra a su página de inicio sin pasar por `V-02`, y `pnpm e2e:ui` muestra la prueba de humo.
- **Después de T4:** el primer flujo completo con validaciones (el ciclo del curso) es estable con `--repeat-each=3`.
- **Después de T8:** se cumplen los 8 criterios de éxito de la spec.

## Fuera de este plan

Lo que la spec deja fuera: CI, comparación de capturas, axe, ejecutar `V-39`, los correos, celular y modo oscuro, y volver a sembrar la base desde Playwright.

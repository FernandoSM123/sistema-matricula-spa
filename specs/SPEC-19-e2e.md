# Spec: e2e

Spec de corrección, como [`filtro-estado`](SPEC-17-filtro-estado.md). No es un módulo del [mapa](mapa-modulos.md): no agrega vistas ni cambia lo que ve el usuario. Retoma las **pruebas e2e**, que `docs/arquitectura.md` §9 dejó diferidas "cuando haya flujos completos", y la decisión 3 del mapa ("las pruebas e2e siguen diferidas"). Esa condición se cumple: los 11 módulos están cerrados (versión 1.2.0). Hace del lado del SPA lo que `SPEC-14-pruebas-integracion` de la API hizo con sus endpoints.

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Completada** | [Aprobado](../tasks/19-e2e/plan.md) | [Aprobadas](../tasks/19-e2e/todo.md) | 8/8 tareas completadas |

**Historial:**
- 2026-12-11: v1 en revisión, en la rama `e2e`. El usuario preguntó si se pueden automatizar las pruebas de las pantallas, los flujos y las validaciones, y correr un flujo por separado para verlo en vivo. Se le propuso Playwright y el usuario pidió empezar la spec. Quedan cuatro preguntas abiertas: los datos, la sesión, los navegadores y los flujos de la primera versión.
- 2026-12-11: v1 aprobada por el usuario, con la dependencia `@playwright/test`, la decisión 1, los supuestos y la opción recomendada en las cuatro preguntas (decisiones 2 a 5). Plan y tareas en revisión (8 tareas).
- 2026-12-11: plan y tareas aprobados. T1 implementada: Playwright 1.65.2 y Chromium, la configuración, los scripts, ESLint y Prettier, y la prueba trivial en verde (514,67 kB, sin cambios). El usuario aprueba agregar `@types/node` 24.19.4, que la spec no nombraba. Falta que el usuario abra `pnpm e2e:ui` y `pnpm e2e:report`.
- 2026-12-11: T1 completada: el usuario corrió la prueba trivial en el modo UI. T2 completada: la sesión por rol escrita en `sessionStorage` (una vez por pestaña), las funciones de datos y la prueba de humo de los tres roles, en verde dos veces seguidas.
- 2026-12-11: en T3 aparece el límite del registro público (10 por cada 15 minutos por IP). El usuario decide una cuenta de estudiante propia de las pruebas (decisión 6), que cambia el supuesto 4. T3 completada: `acceso` y `permisos` (21 pruebas en verde dos veces seguidas) y `V-03` con `@semilla`.
- 2026-12-11: T4 completada: `oferta` y `catalogos` (27 pruebas en verde dos veces seguidas). La oferta estaba vacía: la prueba crea sus grupos abiertos con un profesor propio de las pruebas y los cancela al terminar, así que crear un grupo abierto pasa de T6 a T4.
- 2026-12-11: T5 completada: `personas` y `grupos` (29 pruebas en verde dos veces seguidas). El registro de un estudiante por el administrador tarda unos 12 s, por el envío del correo en la API.
- 2026-12-11: T6 completada: `matricula` (30 pruebas en verde dos veces seguidas). Los comandos anotan que el filtro `matricula` coincide con todas las pruebas: se usa `matricula.spec`.
- 2026-12-11: T7 completada: `cambios-estado` (solo la vista previa) y `sistema` (33 pruebas en verde dos veces seguidas). Se corrigieron dos fallas intermitentes de las pruebas: abrir un menú antes de que llegara una búsqueda, y buscar el aviso de éxito después de que se fuera.
- 2026-12-11: T8 completada y spec completada. Los documentos describen las pruebas e2e (criterio 8). Se corrigieron la configuración de `--project` (de T1) y las claves de la siembra (`TestData:…`). Por la lentitud intermitente de la API de desarrollo, el usuario decide un reintento por prueba (decisión 7). Chromium: 33 en verde dos veces seguidas y 90 con `--repeat-each=3`; WebKit en verde; Firefox, sin diferencias propias. El usuario revisó el modo UI y el reporte. Los 8 criterios de éxito se cumplen; la aplicación no cambió (514,67 kB, ningún nombre accesible agregado).

## Objetivo

Una suite de pruebas que recorre el SPA en un navegador real, contra la API en marcha, como lo haría una persona: escribe en los campos, hace clic, espera las respuestas y revisa lo que muestra la pantalla. Hoy eso se hace a mano al cerrar cada módulo (decisión 3 del mapa).

**Para quién:** el desarrollador del proyecto, y cualquier agente que trabaje en él. Le sirve para tres cosas:
1. **Detectar regresiones** de los flujos principales después de un cambio, sin recorrer la aplicación a mano.
2. **Ver un flujo en vivo:** correr una sola prueba con el navegador visible, o en el modo UI de Playwright, que deja avanzar y retroceder paso a paso con capturas del DOM.
3. **Revisar una falla:** el *trace* de Playwright guarda cada paso con su captura, la red y la consola.

**Qué comprueba:** pantallas, flujos completos de cada rol, validaciones de los formularios (del cliente y de la API), permisos por rol y el estado de los listados en la URL.

### Alcance

1. **Playwright** (`@playwright/test`) como dependencia de desarrollo (Tech Stack), con su configuración en `playwright.config.ts` y las pruebas en `e2e/`, fuera de `src/`. No entra al build ni a la carga inicial.

2. **Configuración** (`playwright.config.ts`):
   - `baseURL` `http://localhost:5173`. `webServer` arranca `pnpm start` si no está en marcha (`reuseExistingServer: true`).
   - La API no la arranca Playwright: una preparación global (`globalSetup`) comprueba que responde en `http://localhost:5022` y, si no, falla con un mensaje claro ("Arranque la API…").
   - Zona horaria `America/Costa_Rica` y locale `es-CR` en el navegador, para que fechas y horas se vean como en uso real.
   - Trace, captura y video **solo cuando una prueba falla** (`retain-on-failure`). Reporte HTML local.
   - Los navegadores, según la pregunta abierta 3.

3. **Scripts del `package.json`:**

   | Script | Comando | Para qué |
   |---|---|---|
   | `pnpm e2e` | `playwright test` | Toda la suite, sin ventana |
   | `pnpm e2e:ui` | `playwright test --ui` | El modo UI: elegir una prueba y verla correr, paso a paso |
   | `pnpm e2e:report` | `playwright show-report` | Abrir el reporte de la última corrida, con los traces de las fallas |

   Con esto también funcionan, sin scripts propios: `pnpm e2e catalogos` (un archivo), `pnpm e2e -g "registra un curso"` (una prueba), `pnpm e2e --headed` (con ventana) y `pnpm e2e --debug` (pausa en cada paso). `pnpm exec playwright codegen localhost:5173` graba lo que hace el usuario y lo escribe como código.

4. **La contraseña de las cuentas de prueba** (`TestData:Password` de la API, en sus user-secrets) llega por la variable de entorno `E2E_PASSWORD`, o por un archivo `e2e/.env` que el repositorio ignora y que la configuración lee con `process.loadEnvFile` de Node, sin dependencias. Un `e2e/.env.example` muestra la clave sin el valor. Sin la contraseña, la preparación global falla con un mensaje claro.

5. **Apoyo de las pruebas** (`e2e/support/`):
   - **Sesión por rol** (pregunta abierta 2): un *fixture* que abre la página con la sesión del administrador, de `profesor1` o de `estudiante1`.
   - **Datos por la API** (pregunta abierta 1): funciones que preparan lo que una prueba necesita llamando a la API directamente, con el token del administrador, por ejemplo un curso, un grupo abierto con horario o un estudiante registrado. Así la prueba recorre por la pantalla solo el flujo que prueba, y no la preparación.
   - **Nombres únicos:** cada dato que crea una prueba lleva un sufijo único (por ejemplo, el código de curso `E2E-<marca>`), para que la suite se pueda repetir sin volver a sembrar y no choque con los datos de la siembra.
   - **`expectStableRowHeights`:** comprueba la regla de `AGENTS.md`: provoca el error de un campo y mide que los demás de su fila no cambian de alto.
   - **Inicios de sesión dentro del límite:** el login tiene un límite de 10 por minuto por IP (`SPEC-02-acceso` de la API). Ante un `429`, la función que inicia sesión por la API y la que llena `V-02` esperan lo que indica `Retry-After`, alargan el tiempo de la prueba y reintentan una vez.
   - **Registros dentro del límite:** el registro público acepta 10 por cada 15 minutos por IP (decisión 6). Solo `V-05` registra de verdad (2 por corrida); si se pasa, la prueba falla con ese motivo.

6. **Las pruebas** (pregunta abierta 4), un archivo por área, con las descripciones en español (§10.1):

   | Archivo | Flujos |
   |---|---|
   | `acceso.spec.ts` | `V-02` por la pantalla con cada rol, que llega a su página de inicio; credenciales inválidas; campos vacíos. Ruta protegida sin sesión → `V-02` con `volver`, y la vuelta después del login. `V-05`: validaciones (política RN-26, confirmación), registro correcto que abre `V-02` con el correo escrito, y `409 RN-21` al repetir la cédula. Cerrar sesión con la cuenta de estudiante de las pruebas (decisión 6). `V-03` con `estudiante2` (`@semilla`, supuesto 3) |
   | `permisos.spec.ts` | El menú de cada rol. La ruta de otro rol lleva a `V-10` |
   | `oferta.spec.ts` | El visitante ve `V-01`; filtros y página en la URL, que se conservan al recargar y al volver atrás; "Matricular" sin sesión lleva a `V-02` |
   | `catalogos.spec.ts` | El ciclo de un curso como administrador: registrar (validaciones del cliente y alto de las filas), código repetido (`409`, en su campo), editar, cambios sin guardar (RUI-09), desactivar, verlo con el filtro "Estado", reactivar y eliminar |
   | `personas.spec.ts` | El administrador registra un estudiante (validación de la cédula), ve su detalle, lo edita y lo desactiva |
   | `grupos.spec.ts` | El administrador registra un grupo de un curso creado por la prueba, le agrega un horario, provoca un traslape (el `409` y su mensaje) y lo abre |
   | `matricula.spec.ts` | Un estudiante registrado por la prueba se matricula desde `V-01` en un grupo abierto creado por la prueba, lo ve en `V-31` y en `V-34`, y lo retira |
   | `cambios-estado.spec.ts` | `V-39` desde "Cambiar estados" de `V-23`: la vista previa de cada proceso y quitar un grupo, **sin ejecutar** |
   | `sistema.spec.ts` | `V-36` muestra la creación del curso que hizo la prueba, con su autor; `V-37` abre el detalle de un error de prueba (`V-38`) |

   Los controles se buscan por su **rol y su nombre accesible** (`getByRole('button', { name: 'Guardar' })`), como los encuentra un lector de pantalla (decisión 1).

7. **ESLint y Prettier** revisan también `e2e/` y `playwright.config.ts`, con un `tsconfig.e2e.json` propio. Las reglas de dependencias entre carpetas (§2.3) no aplican: `e2e/` no importa nada de `src/`.

8. **`.gitignore`:** `/test-results`, `/playwright-report`, `/blob-report`, `/playwright/.cache` y `e2e/.env`.

9. **Documentos:**
   - `docs/arquitectura.md`: §1 (Playwright en el stack), §2.2 (la carpeta `e2e/`), §9 (las e2e dejan de estar diferidas: qué cubren, cómo se corren y la regla de los selectores), §10.4 (la dependencia y, si hiciera falta, `allowBuilds`) y §11.2 (los tres scripts).
   - `AGENTS.md`: los comandos, y "antes de cerrar un módulo" con `pnpm e2e`.
   - `README.md`: cómo preparar y correr las pruebas e2e (la API sembrada, `E2E_PASSWORD`, `pnpm exec playwright install`).
   - `specs/mapa-modulos.md`: la decisión 3 (las e2e se corren al cerrar un módulo, además de la revisión a mano) y el historial.

### Lo que no cambia
- **La aplicación:** ni vistas, ni comportamiento, ni la carga inicial. La única excepción es un control sin nombre accesible que una prueba no puede encontrar: se le agrega el nombre (decisión 1), que además corrige su accesibilidad (§6.5).
- **Las pruebas unitarias** con Vitest (§9) y la revisión a mano contra los wireframes, que sigue para lo visual (decisión 3 del mapa).
- **La API** (decisión 4 del mapa): las pruebas la usan, pero no la modifican ni la arrancan.

### Fuera de alcance
- **Integración continua:** el proyecto no tiene CI. Las pruebas se corren en la máquina del desarrollador.
- **Comparación de capturas** (`toHaveScreenshot`): dependen del navegador, la fuente y el sistema operativo; lo visual sigue a mano contra los wireframes.
- **Accesibilidad automática** (`@axe-core/playwright`): sería otra dependencia; Lighthouse ya se revisa a mano.
- **Ejecutar los cambios de estado en lote de `V-39`:** cambian los grupos de todo un periodo de la siembra. Se prueba la vista previa; la ejecución queda para cuando haya una forma de aislar el periodo.
- **Los correos** (olvido de contraseña con la temporal, cuentas creadas por el administrador): la temporal llega por correo y el SPA nunca la muestra.
- **Celular** (360 px) y **modo oscuro:** siguen en la revisión a mano.
- **Volver a sembrar la base desde Playwright:** es una operación de la API (`dotnet ef database drop` y arrancar). Se documenta en el `README`, no se automatiza.

## Tech Stack

**Una dependencia nueva, a aprobar por el usuario** (`AGENTS.md`, §10.4):

| Paquete | Versión | Licencia | Por qué |
|---|---|---|---|
| `@playwright/test` | **1.65.2**: la última que cumple `minimumReleaseAge` (la 1.66.0 salió el 2026-12-10) | Apache-2.0 | El corredor e2e de referencia, ya nombrado en §9. Trae el modo UI, el trace viewer y `codegen` |
| `@types/node` | **24.19.4**, la de Node 24 que cumple `minimumReleaseAge` | MIT | Los tipos de `process` y `node:fs` en `e2e/` y `playwright.config.ts`. Solo los ve `tsconfig.e2e.json`: `tsconfig.app.json` sigue con `"types": []`. Aprobada por el usuario en T1 (2026-12-11) |

- Trae `playwright` y `playwright-core`, sin scripts de instalación: no hace falta tocar `allowBuilds` (confirmado en T1).
- Playwright corre las pruebas sin revisar tipos: los revisa `pnpm lint`, que pasa a ser `ng lint && tsc -p tsconfig.e2e.json`.
- Los navegadores se descargan aparte, con `pnpm exec playwright install chromium` (o los de la pregunta abierta 3), a la caché del usuario, no al repositorio. No llegan al navegador del usuario final: la regla de "nada desde un CDN" (`AGENTS.md`) es sobre la aplicación.
- Sin `dotenv`: Node 24 lee `e2e/.env` con `process.loadEnvFile`.

## Commands

```bash
# Una vez
pnpm install --frozen-lockfile
pnpm exec playwright install chromium

# Antes de correr: la API en marcha (http://localhost:5022) con la base sembrada, y E2E_PASSWORD (o e2e/.env)
pnpm e2e                          # toda la suite
pnpm e2e:ui                       # modo UI: elegir una prueba y verla en vivo
pnpm e2e catalogos                # un archivo (el filtro se busca en la ruta completa)
pnpm e2e matricula.spec           # "matricula" y "sistema" solas coinciden con todas: la carpeta es sistema-matricula-spa
pnpm e2e -g "registra un curso"   # una prueba
pnpm e2e --headed                 # con el navegador visible
pnpm e2e --debug                  # paso a paso
pnpm e2e --grep @semilla          # las que necesitan la base recién sembrada (supuesto 3)
pnpm e2e:report                   # el reporte de la última corrida

pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build
pnpm audit
```

## Project Structure

```
playwright.config.ts            configuración (Alcance 2)
tsconfig.e2e.json               TypeScript estricto para e2e/
e2e/
  .env.example                  E2E_PASSWORD= (sin valor)
  global-setup.ts               la API responde, la contraseña existe, la sesión de cada rol
  support/
    fixtures.ts                 test extendido: asAdministrador, asProfesor, asEstudiante, api
    session.ts                  login por la API e inyección de la sesión (pregunta abierta 2)
    api-data.ts                 createCurso, createGrupoAbierto, registerEstudiante…
    unique.ts                   sufijos únicos para los datos de una prueba
    form-checks.ts              expectStableRowHeights
  acceso.spec.ts  permisos.spec.ts  oferta.spec.ts  catalogos.spec.ts  personas.spec.ts
  grupos.spec.ts  matricula.spec.ts  cambios-estado.spec.ts  sistema.spec.ts
package.json, eslint.config.js, .gitignore, .prettierignore
docs/arquitectura.md, AGENTS.md, README.md, specs/mapa-modulos.md
```

Los nombres siguen §10.1: archivos de prueba por área, en español, como las carpetas de `features/`; funciones y *fixtures* en inglés, con la entidad en español (`createCurso`, `asEstudiante`).

## Code Style

```ts
// e2e/catalogos.spec.ts
import { expect, test } from './support/fixtures';
import { unique } from './support/unique';
import { expectStableRowHeights } from './support/form-checks';

test.describe('Cursos (V-20 a V-22)', () => {
  test('registra un curso y rechaza un código repetido', async ({ asAdministrador: page }) => {
    const codigo = unique('E2E');
    await page.goto('/cursos/nuevo');

    await test.step('valida en el cliente sin cambiar el alto de la fila', async () => {
      await page.getByRole('button', { name: 'Guardar' }).click();
      await expect(page.getByText('El código es obligatorio.')).toBeVisible();
      await expectStableRowHeights(page.getByLabel('Código'));
    });

    await test.step('registra el curso', async () => {
      await page.getByLabel('Código').fill(codigo);
      await page.getByLabel('Nombre').fill(`Curso ${codigo}`);
      // …
      await page.getByRole('button', { name: 'Guardar' }).click();
      await expect(page.getByRole('heading', { name: `Curso ${codigo}` })).toBeVisible();
    });

    await test.step('el código repetido se marca en su campo (409)', async () => {
      // …
    });
  });
});
```

- Un `test.step` por paso con sentido para el usuario: en el modo UI y en el trace se ven con ese nombre.
- Esperas con las aserciones de Playwright (`expect(...).toBeVisible()`), nunca con pausas fijas (`waitForTimeout`).
- Los textos que se buscan son los de la interfaz (RUI-22), y los mensajes de la API, los de sus specs.
- Una prueba no depende del orden ni del resultado de otra.

## Testing Strategy

Las pruebas de esta spec **son** el entregable; se comprueba que corren, que son estables y que detectan una falla.

| Comprobación | Cómo |
|---|---|
| Corren | `pnpm e2e` en verde, con la API sembrada y en marcha |
| Se pueden repetir | `pnpm e2e` dos veces seguidas, sin volver a sembrar, en verde las dos (salvo `@semilla`) |
| Son estables | `pnpm e2e --repeat-each=3` en verde |
| Detectan una falla | Se rompe a propósito, sin commit, un texto o una validación (por ejemplo, el mensaje del código obligatorio), y la prueba correspondiente falla con un trace que muestra dónde |
| Se ven en vivo | El usuario corre `pnpm e2e:ui`, elige `matricula`, la ve correr y retrocede por sus pasos |
| Sin cambios en la aplicación | `pnpm build` con la misma carga inicial (514,67 kB) y `pnpm test --watch=false` en verde |

## Boundaries

- **Siempre:** buscar por rol y nombre accesible; preparar los datos por la API y con nombres únicos; esperar con aserciones; correr `pnpm e2e` antes de cerrar un módulo o una corrección que toque vistas (una vez aprobada esta spec).
- **Preguntar antes:** agregar `data-testid` a un componente; cambiar texto o comportamiento de la aplicación para que una prueba pase; agregar otra dependencia (por ejemplo, `@axe-core/playwright`); automatizar la resiembra de la base.
- **Nunca:** escribir la contraseña de prueba en el repositorio, en una prueba o en el log; versionar `test-results/`, `playwright-report/` ni los traces (llevan el token y lo escrito en los campos); modificar la API; usar `waitForTimeout`; saltar o borrar una prueba que falla sin la aprobación del usuario.

## Success Criteria

1. `pnpm e2e` corre los flujos de Alcance 6 en verde, contra la API sembrada y en marcha.
2. La suite se repite dos veces seguidas sin volver a sembrar, y `--repeat-each=3` queda en verde.
3. `pnpm e2e:ui` deja elegir una prueba, verla correr y recorrer sus pasos; `--headed`, `--debug`, `-g` y el nombre de un archivo funcionan.
4. Una falla provocada a propósito deja un trace con la captura, la red y la consola del paso que falló.
5. Ninguna prueba usa `waitForTimeout` ni `data-testid`, y la contraseña no aparece en el repositorio (`git grep`).
6. La aplicación no cambia: la misma carga inicial, salvo los nombres accesibles que se hayan agregado, anotados en el `todo.md`.
7. `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit` sin errores, con `e2e/` dentro de ESLint y Prettier.
8. `docs/arquitectura.md`, `AGENTS.md`, `README.md` y la decisión 3 del mapa describen las pruebas e2e y cómo correrlas.

## Supuestos

1. **La API la arranca el desarrollador**, con `TestData:Enabled` y la base sembrada, como para la revisión a mano. Playwright solo comprueba que responde.
2. **Las pruebas corren de a una** (`workers: 1`). Comparten las cuentas fijas de la siembra, y en serie el modo UI y el trace se siguen mejor. Si la suite se vuelve lenta, se paraleliza después.
3. **Lo que consume la siembra se marca `@semilla` y no corre por defecto.** Por ejemplo, el cambio obligatorio de `estudiante2` (RN-24), que solo se puede hacer una vez por siembra, y cuya temporal vence a las 72 horas. Se corren con `pnpm e2e --grep @semilla` después de volver a sembrar.
4. **Las cuentas de la siembra que se usan son `admin@instituto.local`, `profesor1@prueba.test` y `estudiante1@prueba.test`**, sin cambiarles la contraseña ni cerrarles la sesión: cerrar sesión termina todas las sesiones de la cuenta (RN-52). El cierre de sesión y lo que necesite un estudiante sin la historia de la siembra usan la cuenta de estudiante de las pruebas (decisión 6).
5. **Sin cambio de versión** al cerrar (sigue la 1.2.0): la aplicación no cambia para quien la usa. Si se agregan nombres accesibles, subiría a `1.2.1`.

## Decisiones

Decisiones del usuario del 2026-12-11 (historial): la 1, y de la 2 a la 5, las preguntas abiertas de la v1, resueltas con la opción recomendada.

1. **Selectores por rol y nombre accesible, sin `data-testid`.** Es como encuentra los controles un lector de pantalla, así que una prueba que no encuentra un control descubre también una falla de accesibilidad (§6.5). Si pasa, se le agrega el nombre al control y se anota. La alternativa, `data-testid` en los componentes, agrega atributos que solo sirven a las pruebas y no detecta esas fallas.

2. **Los datos: cada prueba crea lo que necesita por la API, con nombres únicos,** y nunca cuenta registros de la siembra. La suite se repite sin volver a sembrar. Lo que consume la siembra va aparte, con `@semilla` (supuesto 3). Se descartó volver a sembrar antes de cada corrida: es más lento y obliga a reiniciar la API.
3. **La sesión: un inicio de sesión por la API por rol, en la preparación global,** que un `addInitScript` escribe en `sessionStorage` con la forma que guarda `SessionService` (`matricula.session`, con `tabOpen: false` para que no se tome por una pestaña duplicada). `V-02` se prueba por la pantalla en `acceso.spec.ts`. Riesgos aceptados:
   - Las pruebas dependen de la forma interna de la sesión. Si `SessionService` la cambia, falla la preparación, no una prueba suelta, y se corrige en `e2e/support/session.ts`.
   - Cada renovación invalida el refresh token anterior (RN-51). El token de acceso dura 15 minutos: si la suite tarda más, cada archivo inicia su propia sesión, con la espera ante el `429` de Alcance 5.

   Se descartó iniciar sesión por la pantalla una vez por archivo, que se acerca al límite de 10 por minuto.
4. **Los navegadores: Chromium por defecto, y Firefox y WebKit como proyectos a pedido** (`pnpm e2e --project=firefox`), por ejemplo antes de cerrar un módulo. Se descartó correr los tres siempre, que triplica el tiempo.
5. **Los flujos de la primera versión son los nueve archivos de Alcance 6**, sin la ejecución de `V-39` (Fuera de alcance).
6. **Una cuenta de estudiante propia de las pruebas** (2026-12-11, decisión del usuario en T3): `e2e.estudiante@prueba.test`, con la cédula `E2E-ESTUDIANTE` y la contraseña `E2E_PASSWORD`. El registro público de la API acepta 10 por cada 15 minutos por IP (`RateLimitPolicies.SignUp`), y registrar un estudiante por prueba agotaba el límite en dos corridas. La cuenta se registra la primera vez (después de sembrar) y se reutiliza: el cierre de sesión y la matrícula la usan. Solo `V-05` registra: el registro correcto y el repetido, que usa la cédula de `estudiante1`. Se descartaron pedir a la API que suba el límite en Development (decisión 4 del mapa) y esperar los 15 minutos.
7. **Un reintento por prueba** (2026-12-11, decisión del usuario en T8): `retries: 1`. La API de desarrollo a veces tarda 8 s o más en responder (medido en los traces: un registro de 9,4 s, un listado de 8,4 s y peticiones sin respuesta a los 10 s); en reposo responde en milisegundos, y no es la aplicación. Eso hacía fallar de forma intermitente una prueba distinta en algunas corridas completas. Una prueba que pasa al segundo intento queda como "flaky" en la salida y en el reporte, con el trace del primero, así que no se esconde. Además, las comprobaciones esperan hasta 10 s en lugar de 5. Se descartaron subir las esperas a 20 s y dejarlo sin cambios; revisar la lentitud queda para el proyecto de la API.

## Preguntas abiertas

Ninguna.

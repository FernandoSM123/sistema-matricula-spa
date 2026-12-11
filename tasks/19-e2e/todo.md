# Tareas: e2e

Spec de corrección `e2e` (ver el [mapa](../../specs/mapa-modulos.md)). Spec: [`specs/SPEC-19-e2e.md`](../../specs/SPEC-19-e2e.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-12-11). Completadas: 8/8 tareas

Cada tarea termina con:
- `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde;
- `pnpm e2e` en verde dos veces seguidas, con la API en marcha y la base sembrada;
- un solo commit en la rama `e2e`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas e2e | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Infraestructura | Completada | ✅ | ✅ | ✅ | ✅ |
| T2. Apoyo: sesión, datos y reglas | Completada | ✅ | ✅ | ✅ | ✅ |
| T3. `acceso` y `permisos` | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. `oferta` y `catalogos` | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. `personas` y `grupos` | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. `matricula` | Completada | ✅ | ✅ | ✅ | ✅ |
| T7. `cambios-estado` y `sistema` | Completada | ✅ | ✅ | ✅ | ✅ |
| T8. Documentos y cierre | Completada | ✅ | ✅ | ✅ | ✅ |

**Estados de tarea:**
- **Pendiente:** no se ha empezado.
- **En progreso:** se está trabajando en ella.
- **Implementada:** el código está hecho, pero falta alguna columna o la revisión del usuario.
- **Bloqueada:** no puede avanzar; se indica el motivo debajo de la tabla.
- **Completada:** todas las columnas en ✅, ➖ o ⏳.

**Columnas:** ✅ hecho · ⬜ pendiente · ➖ no aplica · ⏳ parte diferida (anotada)

## Verificaciones heredadas

Ninguna: el mapa no tiene verificaciones heredadas.

## Nombres accesibles agregados

Controles de la aplicación a los que se les agregó un nombre accesible porque una prueba no los encontraba (decisión 1 de la spec). Si queda vacía, la aplicación no cambió (criterio 6).

| Tarea | Vista | Control | Cambio |
|---|---|---|---|

## Detalle

### T1. Infraestructura
- Acceptance:
  - `@playwright/test` en `devDependencies`, con versión exacta: la última que cumpla `minimumReleaseAge`. Se comprueba que la instalación no pide `allowBuilds`.
  - Chromium instalado con `pnpm exec playwright install chromium`.
  - `playwright.config.ts` (Alcance 2 de la spec): `testDir: 'e2e'`, `baseURL`, `webServer` con `pnpm start` y `reuseExistingServer`, `workers: 1`, `timezoneId: 'America/Costa_Rica'`, `locale: 'es-CR'`, trace, captura y video con `retain-on-failure`, y reporte HTML que no se abre solo. Proyectos `chromium` (por defecto), `firefox` y `webkit`; los dos últimos corren solo con `--project` (decisión 4). Pruebas `@semilla` excluidas por defecto (`grepInvert`), salvo que se pidan con `--grep @semilla`.
  - `e2e/global-setup.ts`: carga `e2e/.env` si existe (`process.loadEnvFile`); falla con un mensaje claro si no hay `E2E_PASSWORD` o si la API no responde en `http://localhost:5022`.
  - `e2e/.env.example` con `E2E_PASSWORD=` sin valor.
  - `tsconfig.e2e.json` estricto, con los tipos de Node y de Playwright.
  - Scripts `e2e`, `e2e:ui` y `e2e:report` en `package.json`.
  - ESLint revisa `e2e/**/*.ts` y `playwright.config.ts` con un bloque propio, sin las reglas de las carpetas de `src/`. Prettier también los revisa.
  - `.gitignore`: `/test-results`, `/playwright-report`, `/blob-report`, `/playwright/.cache` y `e2e/.env`.
  - `e2e/oferta.spec.ts` con una prueba trivial: un visitante abre `/oferta` y ve su título.
- Verify:
  - `pnpm e2e` en verde; `pnpm e2e:ui` abre y muestra la prueba; `pnpm e2e:report` abre el reporte.
  - Sin la API, o sin `E2E_PASSWORD`, la corrida falla al empezar, con su mensaje.
  - Una prueba con un texto esperado que no existe falla y deja su trace.
  - `pnpm lint` revisa `e2e/` (un error puesto a propósito lo detecta); `pnpm build` con la misma carga inicial (514,67 kB).
  - `pnpm audit` sin hallazgos nuevos.
- Files: `package.json`, `pnpm-lock.yaml`, `playwright.config.ts`, `tsconfig.e2e.json`, `eslint.config.js`, `.gitignore`, `e2e/global-setup.ts`, `e2e/.env.example`, `e2e/oferta.spec.ts`
- **Resultado (2026-12-11):**
  - **`@playwright/test` 1.65.2:** la 1.66.0 salió el 2026-12-10 y no cumple `minimumReleaseAge`. Se instaló sin pedir `allowBuilds`. Chromium, con `pnpm exec playwright install chromium`. Los avisos de dependencias *peer* de `pnpm install` ya estaban antes (`openapi-typescript` y `@emnapi/runtime`).
  - **`@types/node` 24.19.4, aprobado por el usuario:** sin esos tipos, TypeScript no reconoce `process` ni `node:fs`. Solo lo ve `tsconfig.e2e.json` (`"types": ["node"]`); `tsconfig.app.json` sigue con `"types": []`. El lockfile también lo enlaza como *peer* opcional de `vite` y `vitest`.
  - **`playwright.config.ts`:**
    - Lee `e2e/.env` con `process.loadEnvFile` si existe. `workers: 1`, `es-CR`, `America/Costa_Rica`, artefactos solo si la prueba falla, y reporte HTML que no se abre solo.
    - Proyectos: solo `chromium`, salvo que se pase `--project`. `@semilla` queda excluido salvo que aparezca en los argumentos. Playwright no tiene un "proyecto por defecto" ni un `grepInvert` que se anule con `--grep`, así que las dos cosas se resuelven leyendo `process.argv`.
  - **`e2e/global-setup.ts`:** comprueba `E2E_PASSWORD` y `GET /health` de la API.
  - **Revisión de tipos:** Playwright corre las pruebas sin revisar tipos, así que `pnpm lint` pasa a `ng lint && tsc -p tsconfig.e2e.json`. `angular.json` suma `e2e/**/*.ts` y `playwright.config.ts` a `lintFilePatterns`. No hizo falta un bloque propio en `eslint.config.js`: las reglas de las carpetas solo miran `src/app/…`.
  - **ESLint en `e2e/`:** encontró un error real en la preparación global (`preserve-caught-error`, corregido con `cause`), con lo que se comprueba que revisa la carpeta.
  - **Verificación:**
    - Sin `E2E_PASSWORD`, la corrida se detiene antes de la primera prueba con el mensaje.
    - Con la API y el SPA en marcha (`reuseExistingServer`), la prueba trivial pasa en Chromium (1,1 s).
    - Con un título que no existe, falla y deja captura, trace, video y `error-context.md` en `test-results/`, que git no muestra.
    - `--list` muestra solo `[chromium]`, y `--list --project=firefox`, `[firefox]`.
    - No se probó la API apagada: no la arrancó esta sesión y no se detiene.
  - **Pendiente del usuario:** abrir `pnpm e2e:ui` y `pnpm e2e:report` (ventanas), y crear `e2e/.env` con `E2E_PASSWORD` para T2. Hasta entonces, las corridas usan una contraseña de relleno, que la prueba trivial no usa.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (155 archivos, 1803 pruebas) y `pnpm build` (514,67 kB, sin cambios) en verde. `pnpm audit` sin hallazgos.
  - **Revisión del usuario (2026-12-11):** con `e2e/.env` creado, corrió `oferta.spec.ts` en el modo UI y pasó. Antes, sin `e2e/.env`, el modo UI solo mostraba `global-setup.ts`, porque la preparación falla sin `E2E_PASSWORD`. Se explicó también que la contraseña va en `e2e/.env` sin comillas, salvo que tenga `#`, espacios en los extremos o comillas dobles, y entonces entre comillas simples.

### T2. Apoyo: sesión, datos y reglas
- Acceptance:
  - `e2e/support/session.ts`: `login(rol)` por `POST /api/v1/auth/login` y `GET /api/v1/me`, con la espera y un reintento ante el `429`. Arma la sesión como `SessionService` (`matricula.session`, con `nombre`, `usuarioId`, `personaId` y `tabOpen: false`). La preparación global inicia sesión una vez por rol (administrador, `profesor1` y `estudiante1`) y deja las tres sesiones en un archivo de `test-results/`, que no se versiona.
  - `e2e/support/fixtures.ts`: `test` extendido con `asAdministrador`, `asProfesor` y `asEstudiante`, que abren la página con la sesión escrita por `addInitScript` antes de que arranque la aplicación, y con `api`, un cliente con el token del administrador para preparar datos.
  - `e2e/support/unique.ts`: `unique(prefijo)`, un texto corto y único por corrida y por prueba, que cumple las reglas de los campos donde se usa (largo y caracteres de un código de curso).
  - `e2e/support/api-data.ts`: lo que necesitan T3 y T4 (registrar un estudiante con `POST /estudiantes/registro` y crear un curso). Las tareas siguientes le agregan lo suyo.
  - `e2e/support/form-checks.ts`: `expectStableRowHeights(campo)`: mide el alto de los campos de la fila del campo antes y después de provocar su error, y falla si alguno cambia.
  - `e2e/humo.spec.ts`: con cada rol, la página de inicio de ese rol y su nombre en el menú de la cuenta, sin pasar por `V-02`.
- Verify:
  - `pnpm e2e humo` en verde con los tres roles, dos veces seguidas.
  - En el modo UI, la sesión no aparece como pestaña duplicada: recargar la página mantiene la sesión.
  - Una corrida usa tres inicios de sesión en la preparación (se cuentan en el log de la API o en el trace).
- Files: `e2e/global-setup.ts`, `e2e/support/session.ts`, `fixtures.ts`, `unique.ts`, `api-data.ts`, `form-checks.ts`, `e2e/humo.spec.ts`
- **Resultado (2026-12-11):**
  - **`e2e/support/api.ts`** (nuevo, no estaba en la lista de archivos): el origen de la API, `seedPassword()`, `apiFetch()` y los tipos mínimos de `TokenResponse` y `ProfileResponse`, copiados porque `e2e/` no importa de `src/` (Alcance 7).
  - **`session.ts`:** `login()` (con la espera de `Retry-After` y un reintento ante el `429`), `createSession()` (como `SessionService.start()`: el token y, sin cambio pendiente, nombre, `usuarioId` y `personaId` de `GET /me`) y `useSession()`.
    - `useSession()` escribe la sesión con `addInitScript` **una sola vez por pestaña**, con una marca propia (`e2e.session-injected`). Si la escribiera en cada carga, al recargar pisaría una sesión ya renovada con un refresh token viejo, y la API terminaría la sesión (RN-51).
    - Las sesiones de la preparación van en `playwright/.auth/sesiones.json`, que se agrega a `.gitignore`.
  - **`fixtures.ts`:** `sessions`, `asAdministrador`, `asProfesor`, `asEstudiante` y `adminToken`. La spec hablaba de un *fixture* `api`; basta el token, porque `api-data.ts` usa `fetch`.
  - **`api-data.ts`:** `registerEstudiante()` y `createCurso(token)`.
  - **`unique.ts`:** el prefijo y 7 caracteres en mayúsculas (10 con `E2E`, el largo del NRC).
  - **`form-checks.ts`:** `expectStableRowHeights(campo, provocarError)`. Se pone a prueba con el primer formulario, en T4.
  - **`humo.spec.ts`:** cada rol llega a su página de inicio sin pasar por `V-02`, ve su nombre en el menú de la cuenta y mantiene la sesión al recargar.
  - **Verificación:**
    - `pnpm e2e` en verde dos veces seguidas: 4 pruebas en 5,7 s.
    - **Falla provocada:** con `tabOpen: true` en la sesión escrita, la aplicación la toma por una pestaña duplicada y abre la oferta, y la prueba de humo falla en los tres roles.
    - **Las funciones de datos:** una prueba temporal, borrada antes del commit, creó un curso y registró un estudiante que después inició sesión por la API.
    - **El `429`:** las corridas de la verificación superaron los 10 inicios de sesión por minuto. En la siguiente, la preparación esperó lo que pedía `Retry-After` y siguió (1,1 min en total). Una corrida normal usa 3 inicios.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (1803 pruebas) y `pnpm build` (514,67 kB) en verde.

### T3. `acceso` y `permisos`
- Acceptance:
  - `e2e/acceso.spec.ts`:
    - `V-02` por la pantalla con los tres roles: cada uno llega a su página de inicio.
    - Credenciales inválidas: el mensaje de la API, sin datos de la cuenta.
    - Campos vacíos: los errores del cliente, sin llamar a la API.
    - Ruta protegida sin sesión → `V-02` con `volver`, y la vuelta a esa ruta después del login.
    - `V-05`: la política RN-26 y la confirmación de la contraseña; un registro correcto abre `V-02` con el correo escrito; repetir la cédula da `409 RN-21`, con los enlaces a `V-02` y `V-04`.
    - Cerrar sesión con un estudiante registrado por la prueba: vuelve a la oferta con el aviso "Cerró sesión", y una ruta protegida pide sesión de nuevo.
    - `V-03` con `estudiante2@prueba.test`, marcada `@semilla`: el cambio obligatorio y la llegada a su página de inicio.
  - `e2e/permisos.spec.ts`: las entradas del menú de cada rol; una ruta de otro rol (por ejemplo, `/cursos/nuevo` como estudiante) lleva a `V-10`.
- Verify:
  - `pnpm e2e acceso permisos` en verde dos veces seguidas. `pnpm e2e --grep @semilla` en verde una vez, después de volver a sembrar.
  - La suite completa no llega al `429` (cuenta de inicios de sesión de la corrida).
- Files: `e2e/acceso.spec.ts`, `e2e/permisos.spec.ts`, `e2e/support/api-data.ts`
- **Resultado (2026-12-11):**
  - `acceso.spec.ts`: 11 pruebas, más `V-03` con `@semilla`. `permisos.spec.ts`: 7 (el menú de los cuatro públicos y tres rutas de otro rol).
  - **Lo que encontraron las pruebas al escribirlas, todo en el apoyo de las pruebas y nada en la aplicación:**
    - `getByLabel('Confirmar contraseña')` también encuentra el botón "Mostrar confirmar contraseña". `form-checks.ts` suma `field(page, rótulo)`, que busca el campo con `getByRole('textbox', { name, exact: true })`.
    - `expectStableRowHeights` comparaba también los campos de la fila que mostraban su propio error. En `V-05`, Cédula, Fecha de nacimiento, Nombre y Apellidos van en una fila, y los dos últimos también son obligatorios. Ahora solo compara los campos sin error: Fecha de nacimiento mantuvo sus 52 px, así que la regla se cumple.
    - **El límite del login** (10 por minuto) se alcanzó entre corridas seguidas. El llenado de `V-02` (`submitLogin`) y `tryLogin` esperan lo que pide `Retry-After` y alargan el tiempo de la prueba. Una corrida usa 9 inicios de sesión: 3 en la preparación, 3 de `V-02` por rol, el inválido, el de `volver` y el del cierre de sesión.
    - **El límite del registro público** (10 por cada 15 minutos por IP, `RateLimitPolicies.SignUp`) no estaba en la spec, y con un estudiante por prueba se agotaba en dos corridas. Por decisión del usuario, hay una cuenta de estudiante propia de las pruebas (decisión 6 de la spec): `e2eEstudianteSession()` reemplaza a `registerEstudiante()`. El `409 RN-21` usa la cédula de `estudiante1` (`getEstudianteCedula`). Quedan 2 registros por corrida, unas 5 corridas cada 15 minutos. Si se pasa, `V-05` falla con el motivo y los minutos de espera.
  - **Fallas provocadas:**
    - Sin "Aulas" en el menú esperado del profesor y con otro título para `V-10`, fallan las 4 pruebas afectadas.
    - Las de `acceso` fallaron de verdad mientras se escribían (los rótulos, el alto y los dos límites).
  - **`V-03` (`@semilla`)** en verde con `pnpm e2e --grep @semilla`. Desde entonces, `estudiante2` tiene una contraseña definitiva y la prueba necesita volver a sembrar la base. Una corrida normal no la incluye (21 pruebas en `--list`, ninguna `@semilla`).
  - **Dos corridas seguidas de la suite completa,** después de los 15 minutos del límite del registro: 21 pruebas en verde las dos, en 52 s y en 1,7 min. La segunda tardó más porque esperó el `429` del login, que se alcanza con dos corridas en el mismo minuto.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (1803 pruebas) y `pnpm build` (514,67 kB) en verde.

### T4. `oferta` y `catalogos`
- Acceptance:
  - `e2e/oferta.spec.ts` (reemplaza la prueba trivial de T1): el visitante ve `V-01`; un filtro y una página quedan en la URL y se conservan al recargar y al volver atrás; "Matricular" sin sesión lleva a `V-02`.
  - `e2e/catalogos.spec.ts`, el ciclo de un curso como administrador:
    - registrar: errores del cliente y `expectStableRowHeights`;
    - código repetido: el `409` en su campo;
    - editar, y los cambios sin guardar al salir (RUI-09);
    - desactivar, verlo con el filtro "Estado" en Inactivos, y reactivar;
    - eliminar un curso sin grupos.
- Verify:
  - `pnpm e2e oferta catalogos` en verde dos veces seguidas, y `--repeat-each=3` en verde (punto de verificación del plan).
- Files: `e2e/oferta.spec.ts`, `e2e/catalogos.spec.ts`, `e2e/support/api-data.ts`
- **Resultado (2026-12-11):**
  - **La oferta estaba vacía** (ningún grupo `Abierto` en el periodo vigente), así que la prueba prepara sus grupos. Crear un grupo abierto pasa de T6 a T4, en `api-data.ts`:
    - `getPeriodoVigente()` y `e2eProfesorId()`: un profesor propio de las pruebas (`E2E-PROFESOR`, `e2e.profesor@prueba.test`), que se registra la primera vez, como la cuenta de estudiante (decisión 6). Así los horarios de las pruebas no chocan con los de los profesores de la siembra (RN-07).
    - `createGrupoAbierto()`: un grupo virtual (sin aula, RN-08 y RN-09 no aplican), con un bloque de horario, que después se abre.
    - `cancelE2eGrupos()`: cancela los grupos del profesor de las pruebas que no estén cancelados ni finalizados. Los cancelados salen de la oferta y no cuentan para los traslapes (supuesto 3 de SPEC-06-grupos de la API). La prueba lo llama antes de empezar, por si una corrida se interrumpió, y al terminar: la oferta queda como estaba.
  - `oferta.spec.ts` (2 pruebas, reemplaza la trivial de T1): un curso propio con 11 grupos abiertos, uno más que la página de 10.
    - La búsqueda, la modalidad, las filas por página y la página 2 quedan en la URL; recargar conserva la página, la búsqueda y la modalidad; volver atrás regresa a la página 1; "Limpiar filtros" los quita.
    - "Inicie sesión para matricular" abre `V-02` con `volver` a la oferta con su búsqueda.
  - `catalogos.spec.ts` (5 pruebas): registrar (los cuatro obligatorios, el código en mayúsculas, el detalle y su aviso); el código repetido; editar con "Seguir editando" y "Descartar cambios" (RUI-09); desactivar, verlo en "Inactivos" y reactivar desde el menú de la fila; eliminar desde el detalle.
  - **El `409 RN-13` no va "en su campo",** como decía el criterio: según RUI-04, el formulario de cursos lo muestra como un error destacado junto a la acción. La prueba comprueba eso y que lo escrito se conserva. La aplicación no cambió.
  - **`form-checks.ts` suma `chooseOption()`**, que abre un `mat-select` con el teclado: con el campo vacío, el rótulo flotante de Material queda encima y recibe el clic.
  - **El alto de las filas en el formulario de cursos:** con `align-items: stretch` (sin commit), la prueba siguió pasando. En las dos filas de dos campos, uno ya tiene su texto de ayuda ("Se guarda en mayúsculas", "En colones…"), que ocupa el lugar del error, así que la fila no crece. Con el mismo cambio en `sign-up.scss`, la prueba de `V-05` falla (52 → 71 px): la revisión funciona donde la regla se puede romper. La de cursos queda, con un comentario.
  - **Verificación:** `pnpm e2e oferta catalogos --repeat-each=3` en verde (21 pruebas en 1,3 min), y la suite completa dos veces seguidas: 27 pruebas en verde, en 1,5 min y 3,4 min (la segunda esperó el `429` del login).
  - `pnpm format`, `pnpm lint` en verde. La aplicación no cambió, así que `pnpm test` y `pnpm build` dan lo mismo que en T3.

### T5. `personas` y `grupos`
- Acceptance:
  - `e2e/personas.spec.ts`: el administrador registra un estudiante (la validación de la cédula, con su alto de fila), ve su detalle, lo edita y lo desactiva.
  - `e2e/grupos.spec.ts`: el administrador registra un grupo de un curso creado por la API en el periodo vigente (consultado a la API), le agrega un horario, provoca un traslape con otro grupo de la prueba (el `409` y su mensaje) y lo abre.
  - `api-data.ts` suma crear un curso listo para grupos y consultar el periodo vigente, un aula y un profesor activos.
- Verify:
  - `pnpm e2e personas grupos` en verde dos veces seguidas.
- Files: `e2e/personas.spec.ts`, `e2e/grupos.spec.ts`, `e2e/support/api-data.ts`
- **Resultado (2026-12-11):**
  - `personas.spec.ts` (1 prueba): la cédula con espacios y `/` da su error sin estirar la fila (Fecha de nacimiento, opcional, se compara), junto con los obligatorios; el registro abre el detalle con su aviso, la cédula y el teléfono; editar el teléfono; desactivar, con el estado "Inactivo" y el botón "Reactivar".
    - **El registro tarda unos 12 s:** la API responde después de intentar enviar la contraseña temporal por correo. La prueba espera la vuelta hasta 45 s y su límite es de 90 s. La aplicación no cambió; el tiempo es del envío del correo en la API de desarrollo.
  - `grupos.spec.ts` (1 prueba): el periodo empieza en el vigente; el grupo se registra eligiendo curso y profesor en los campos con sugerencias; sin horarios, "Abrir grupo" está deshabilitado; un bloque que se traslapa con otro grupo del mismo profesor da el `409 RN-07` con el NRC del otro, en la ventana y sin cerrarla; uno contiguo (RN-14) se agrega; el grupo se abre.
  - **`api-data.ts` no necesitó nada nuevo:** T4 ya agregó el periodo vigente, el profesor de las pruebas y crear un grupo abierto. El grupo es virtual, así que no hace falta un aula, y el profesor es el de las pruebas, no uno de la siembra. Los grupos se cancelan después de cada prueba.
  - **Verificación:** `pnpm e2e personas grupos --repeat-each=2` en verde, y la suite completa dos veces seguidas: 29 pruebas en verde, en 4,0 y 4,2 min (con las esperas del `429` del login y los registros de personas).
  - `pnpm format` y `pnpm lint` en verde. La aplicación no cambió.

### T6. `matricula`
- Acceptance:
  - `e2e/matricula.spec.ts`: la cuenta de estudiante de las pruebas (decisión 6 de la spec, `e2eEstudianteSession()`) se matricula desde `V-01` en un grupo abierto creado por la API, con horario y cupo. Lo ve en `V-31` y en `V-34`, y lo retira desde `V-31`, con su confirmación.
  - `api-data.ts` ya tiene crear un grupo abierto con horario (pasó a T4).
  - Antes de matricular, la prueba retira por la API las matrículas activas que la cuenta haya dejado una corrida que falló, para que no choquen por horario (RN-06).
- Verify:
  - `pnpm e2e matricula.spec` en verde dos veces seguidas.
- Files: `e2e/matricula.spec.ts`, `e2e/support/api-data.ts`, `e2e/support/fixtures.ts`
- **Resultado (2026-12-11):**
  - `matricula.spec.ts` (1 prueba), con la cuenta de estudiante de las pruebas y un grupo virtual del profesor de las pruebas, el lunes de 8:00 a 10:00 y con cupo 5:
    - `V-01`: "Matricular" abre la ventana con el resumen del grupo; al confirmar, el aviso con el NRC.
    - **Con éxito, la aplicación lleva a `V-31`** con la matrícula marcada "Nueva" (la prueba esperaba quedarse en la oferta; se ajustó a lo que hace la aplicación). De vuelta en `V-01`, el grupo muestra "Ya matriculado" y 4 de 5 cupos.
    - `V-34`: el bloque en la sección del lunes de la lista del horario, la que leen los lectores de pantalla.
    - `V-31`: "Retirarme" desde el menú de la fila, con su confirmación y su aviso; la matrícula sale de las actuales, y en la oferta vuelven los 5 cupos y "Matricular" (RF-52).
  - `api-data.ts` suma `withdrawMatriculasActivas(token)`: antes de matricular, retira las matrículas activas de la cuenta en grupos abiertos. Las de los grupos de las pruebas ya las retira `cancelE2eGrupos` (RN-12), que corre después de cada prueba. `fixtures.ts` no cambió: la prueba usa `useSession` con la sesión de `e2eEstudianteSession()`.
  - **`pnpm e2e matricula` corre toda la suite:** Playwright busca el filtro en la ruta completa, y la carpeta del proyecto es `sistema-matricula-spa`. Para un solo archivo, `pnpm e2e matricula.spec`. Queda anotado en los comandos de la spec, y se suma a la documentación de T8.
  - **Verificación:** `pnpm e2e matricula.spec --repeat-each=2` en verde, y la suite completa dos veces seguidas: 30 pruebas en verde, en 5,1 y 4,5 min. Casi todo ese tiempo son las esperas del límite de inicios de sesión: una corrida ya usa 11 (3 de la preparación, 6 de `acceso` y 2 de la cuenta de estudiante), más que los 10 por minuto.
  - `pnpm format` y `pnpm lint` en verde. La aplicación no cambió.

### T7. `cambios-estado` y `sistema`
- Acceptance:
  - `e2e/cambios-estado.spec.ts`: desde "Cambiar estados" de una fila de `V-23` se abre `V-39` con ese periodo. Se ve la vista previa de cada proceso y se quita un grupo, **sin ejecutar**.
  - `e2e/sistema.spec.ts`: el administrador crea un curso por la API y lo encuentra en `V-36`, con su autor y sus cambios; en `V-37` abre un error de prueba (`[DATO DE PRUEBA]`) y ve su detalle en `V-38`.
- Verify:
  - `pnpm e2e cambios-estado sistema.spec` en verde dos veces seguidas.
- Files: `e2e/cambios-estado.spec.ts`, `e2e/sistema.spec.ts`, `e2e/support/api-data.ts`
- **Resultado (2026-12-11):**
  - `cambios-estado.spec.ts` (1 prueba, **sin ejecutar ningún proceso**): la prueba prepara en el periodo vigente dos grupos planificados con horario, uno sin horario y uno abierto, del profesor de las pruebas. Desde "Cambiar estados" de la fila del periodo en `V-23` se abre `V-39` con ese periodo.
    - "Abrir matrícula": los dos planificados en "Grupos que pasarán a Abierto"; el que no tiene horario en "Grupos que no pueden cambiar", con su motivo. Quitar un grupo baja en uno la cuenta de elegidos y el número del botón "Abrir N grupos", que sigue habilitado.
    - "Cerrar matrícula": el abierto en "Grupos que pasarán a Cerrado". "Iniciar clases" y "Finalizar": la vista previa del periodo, o su vacío si no hay grupos en ese estado. Al volver a "Abrir matrícula", los planificados siguen ahí: nada se ejecutó.
    - El periodo puede tener otros grupos, así que la prueba solo cuenta los suyos. Elegir el proceso que ya sugieren las fechas del periodo no cambia la URL, así que en ese caso se comprueba que la opción quede elegida.
  - `sistema.spec.ts` (2 pruebas):
    - **`V-36`:** desde "Ver historial de cambios" de un curso creado por la API, el registro "Creación" de "Curso #id", con `admin@instituto.local` como autor; al abrirlo, el código y el nombre en sus cambios.
    - **`V-37` y `V-38`:** la búsqueda `[DATO DE PRUEBA]` encuentra los errores de prueba de la siembra; "Ver detalle" del primero abre su detalle, con su descripción como título y las secciones "Datos del error" y "Detalle técnico". Depende de la siembra, pero no la gasta: no lleva `@semilla`.
  - `api-data.ts` suma `createGrupoPlanificado()`, con horario opcional; `createGrupoAbierto()` lo usa.
  - **El filtro `sistema` también coincide con todas las pruebas,** como `matricula`: se usa `sistema.spec`.
  - **Dos fallas intermitentes en la primera corrida doble de la suite,** una en cada corrida, ninguna de la aplicación:
    - **`sistema`:** la prueba abría el menú de una fila antes de que llegara el resultado de la búsqueda. Sin filtro, la lista ya muestra errores de prueba (todos llevan la marca), y al llegar el resultado la lista se redibujó con el menú abierto. Ahora espera la respuesta de `GET /errores?search=`.
    - **`grupos`:** no se reprodujo aislada (15 de 15 con `--repeat-each=5`). La causa probable es el aviso de éxito, que dura 5 s desde que se guarda: las pruebas lo buscaban después del título del detalle, y si el detalle tarda en cargar, el aviso ya se fue. En `grupos`, `catalogos` (registrar y guardar) y `personas` (registrar), el aviso se comprueba ahora justo después de la acción.
  - **Verificación:** `pnpm e2e cambios-estado sistema.spec --repeat-each=2` en verde (6 pruebas), `grupos.spec sistema.spec --repeat-each=5` en verde (15), y después de las dos correcciones, la suite completa dos veces seguidas: 33 pruebas en verde, en 3,3 y 2,9 min.
  - `pnpm format` y `pnpm lint` en verde. La aplicación no cambió.

### T8. Documentos y cierre
- Acceptance:
  - `docs/arquitectura.md`: §1 (Playwright, su versión y su licencia), §2.2 (`e2e/`), §9 (las e2e dejan de estar diferidas: qué cubren, cómo se corren y la regla de los selectores), §10.4 (la dependencia) y §11.2 (los tres scripts).
  - `AGENTS.md`: los comandos, y `pnpm e2e` en "Antes de cerrar un módulo".
  - `README.md`: cómo preparar y correr las pruebas e2e (la API sembrada, `E2E_PASSWORD`, `pnpm exec playwright install`, `@semilla` y cómo volver a sembrar).
  - `specs/mapa-modulos.md`: la decisión 3 y el historial.
- Verify:
  - `pnpm e2e` dos veces seguidas en verde, y `pnpm e2e --repeat-each=3` en verde. Se anota el tiempo de la corrida (si pasa de 15 minutos, se aplica el plan B de la decisión 3).
  - `pnpm e2e --project=firefox` y `--project=webkit` en verde, o las diferencias anotadas.
  - Una falla provocada a propósito, sin commit, deja un trace con la captura, la red y la consola.
  - `git grep` no encuentra la contraseña, `waitForTimeout` ni `data-testid`.
  - `pnpm build` con la carga inicial anotada; `pnpm audit` sin hallazgos.
  - El usuario corre `pnpm e2e:ui`, elige `matricula`, la ve correr y recorre sus pasos.
  - Revisión de los 8 criterios de éxito de la spec, uno por uno.
- Files: `docs/arquitectura.md`, `AGENTS.md`, `README.md`, `specs/mapa-modulos.md`, `specs/SPEC-19-e2e.md`
- **Resultado (2026-12-11):**
  - **Documentos:** `docs/arquitectura.md` §1 (Playwright 1.65.2 y `@types/node` 24.19.4, Apache-2.0 y MIT), §2.2 (`e2e/`), §9 (qué cubren, cómo se corren, sesiones, datos, selectores, reintento, límites de la API y seguridad), §10.4 y §11.2 (los scripts, `pnpm lint` con `tsc -p tsconfig.e2e.json` y `pnpm e2e` antes de cerrar un módulo); `AGENTS.md` (los comandos y "Antes de cerrar un módulo"); `README.md` (la sección "Pruebas e2e"); la decisión 3 del mapa.
  - **Las claves de la siembra se llaman ahora `TestData:Password` y `TestData:Enabled`** (corrección `nombres` de la API). `e2e/.env.example`, `global-setup.ts`, `support/api.ts` y la spec citaban las viejas (`DatosPrueba:…`); se corrigieron.
  - **Error de T1 en `playwright.config.ts`:** con `--project=firefox`, ninguna prueba corría ("Project firefox not found in the worker process"). La lista de navegadores dependía de la línea de comandos, que los procesos de las pruebas no reciben; en T1 solo se comprobó con `--list`. Ahora la marca pasa por la variable `E2E_ALL_PROJECTS`, que sí heredan.
  - **La API de desarrollo, lenta a ratos:** los traces de varias fallas intermitentes muestran un registro de 9,4 s, un listado de 8,4 s y peticiones sin respuesta a los 10 s; en reposo responde en 17 a 201 ms, y un registro aislado tardó 335 ms. No es la aplicación. Las comprobaciones esperan ahora hasta 10 s, y por decisión del usuario hay un reintento por prueba (decisión 7 de la spec): una prueba que pasa al segundo intento sale como "flaky".
  - **Verificación:**
    - `pnpm e2e` dos veces seguidas en Chromium, con el reintento: 33 en verde las dos, en 2,4 y 3,6 min, ninguna "flaky".
    - `pnpm e2e --repeat-each=3 --grep-invert "Registro de estudiante"`: 90 en verde en 7,5 min. Sin las 3 de `V-05`, porque 6 registros más pasaban el límite de 10 cada 15 minutos; ya se repitieron en T3 y en cada corrida completa. El tiempo queda lejos de los 15 minutos del plan B de la decisión 3.
    - **WebKit:** 33 en verde (3,6 min). **Firefox:** 32 de 33 en dos corridas, antes del reintento, con una falla distinta cada vez (`matricula` y `grupos`), ambas por la lentitud de la API. Ninguna diferencia propia de Firefox.
    - **Falla provocada** (sin commit): con otro texto en el aviso de eliminar un curso, quedan la captura, el video, el contexto del error y un trace con 63 capturas, las peticiones a la API (incluido `DELETE /cursos/151`) y la consola.
    - `git grep` no encuentra la contraseña (comprobado sin imprimirla), `waitForTimeout` ni `data-testid`; `e2e/.env` está ignorado.
    - `pnpm test --watch=false` (1803), `pnpm build` (514,67 kB, la misma carga inicial de T1) y `pnpm audit` (sin vulnerabilidades). Las unitarias dieron 5 fallas una vez, corriendo al mismo tiempo que la suite e2e en Firefox; solas, en verde.
    - **Revisión del usuario:** corrió `pnpm e2e:ui`, eligió `matricula`, la vio correr y recorrió sus pasos, y abrió `pnpm e2e:report` ("todo bien").

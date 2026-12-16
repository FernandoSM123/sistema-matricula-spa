# Tareas: despliegue

Spec de corrección `despliegue` (ver el [mapa](../../specs/mapa-modulos.md)). Spec: [`specs/SPEC-21-despliegue.md`](../../specs/SPEC-21-despliegue.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-12-16). Completadas: 8/8 tareas

Cada tarea termina con:
- `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, y `pnpm audit` sin hallazgos desde T2;
- `pnpm e2e` en verde en T3 y T4, con la API local en marcha;
- un solo commit en la rama de la tarea (`despliegue` en T1 a T6, `despliegue-cierre` en T7 y T8), con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Alineación de `docs/arquitectura.md` | Completada | ✅ | ➖ | ✅ | ✅ |
| T2. `semver` 7.8.6 | Completada | ✅ | ✅ | ➖ | ✅ |
| T3. El aviso del arranque en frío | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. La configuración de producción | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. La CI | Completada | ✅ | ➖ | ✅ | ✅ |
| T6. La CD y la primera publicación | Completada | ✅ | ➖ | ✅ | ✅ |
| T7. La verificación en producción | Completada | ➖ | ✅ | ✅ | ✅ |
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

## Detalle

### T1. Alineación de `docs/arquitectura.md`
- Acceptance:
  - §12 lista los 12 módulos del mapa, con `cambios-estado` y `modo-demo`, y las specs de corrección (`nombres`, `sesiones`, `apariencia`, `filtro-estado`, `e2e` y `despliegue`), y dice que desde el cierre el orden y el estado los lleva `specs/mapa-modulos.md`.
  - Revisión de las demás secciones contra el código y los documentos de las specs cerradas: cada desfase del documento se corrige; lo que pida una decisión se anota en el historial de la spec y se pregunta.
  - §3.1 y §4.5 no se tocan todavía: se reescriben en T8.
- Verify: `pnpm format:check`. Revisión del usuario de la lista de cambios.
- Files: `docs/arquitectura.md`.
- Resultado (2026-12-16): §12 reescrita ("Orden de implementación": los 12 módulos, las specs de corrección y el mapa como fuente del orden). Desfases corregidos: el encabezado (COR-SPA-04 y esta tarea); §1, typescript-eslint 8.73.0 (`matricula` T1); §2.2, la identidad y `proteccion` en la sesión, los archivos sueltos de `features/` (`route-id.ts`, `audit-link.ts`, `uppercase.ts`), `E2E_DEMO_PASSWORD` y `modo-demo.spec.ts`; §2.4, 39 vistas (`grupos` tiene 4 con `V-39`); §2.6, el `401` renueva antes de RFF-03; §3.3, `CreateCursoRequest`; §4.5, la excepción de los íconos; §6.6, los íconos `swap-horiz` y `published-with-changes`; §8.1, la excepción de `ViewEncapsulation.None` en `WeeklyScheduleCalendar`; §9, las cuentas de demostración en las e2e; §10.3, los commits de las specs de corrección y de las correcciones; §11.2, `pnpm audit` antes de cerrar. Para T8: §10.4 dice que un hallazgo alto o crítico "se resuelve o se anota", y la decisión 8 de la spec pide cero hallazgos para mezclar. Revisada por el usuario (2026-12-16).

### T2. `semver` 7.8.6
- Acceptance:
  - `overrides: { semver: 7.8.6 }` en `pnpm-workspace.yaml`, con un comentario que cita GHSA-rfgr-cjwv-66j6.
  - `pnpm install` actualiza el lockfile sin otros cambios de versión; `pnpm audit` sin hallazgos.
- Verify: los cuatro comandos de cierre, `pnpm audit` y `git diff pnpm-lock.yaml` (solo `semver`).
- Files: `pnpm-workspace.yaml`, `pnpm-lock.yaml`.
- Resultado (2026-12-16): el lockfile solo cambia `semver` (7.8.5 sale; las tres dependencias que lo pedían usan 7.8.6) y `pnpm audit` queda sin hallazgos. Los tres avisos de `pnpm peers check` (`@emnapi/core` y `@emnapi/runtime` de `@napi-rs/wasm-runtime`, y `typescript` ^5 de `openapi-typescript`) ya estaban antes, sin efecto (§1). `docs/arquitectura.md` §10.4 suma `overrides`. Carga inicial: 515,07 kB.

### T3. El aviso del arranque en frío
- Acceptance:
  - `requestTimeout` en `environment.development.ts` (30 s) y en `environment.ts` (90 s); `errorInterceptor` lo usa en lugar de `REQUEST_TIMEOUT` (por un token, como `API_URL`).
  - Un servicio de `core/http` cuenta las peticiones a la API sin respuesta después de 5 s y expone si hay alguna, con signals. Lo alimenta el interceptor: cada petición a la API arranca su temporizador y lo cancela al terminar (respuesta, error o cancelación).
  - Un componente de `core/layout` muestra, arriba de la vista y con `role="status"`, "El servidor está tardando en responder. Si estuvo inactivo, puede tardar hasta un minuto." mientras haya una petición lenta. Va en `app.html`, así que se ve también en las vistas de acceso. Colores de la paleta, en los dos modos (decisión 8 del mapa).
  - Pruebas: el servicio con tiempos falsos (menos de 5 s, más de 5 s, respuesta, error, dos peticiones), el interceptor con el plazo del entorno y el componente.
- Verify: los cuatro comandos de cierre y `pnpm e2e`. Manual: con la red limitada en Chrome (latencia de 10 s), el aviso aparece a los 5 s y se va al responder, en `V-01` y en `V-02`, en los dos modos y a 360 px.
- Files: `src/environments/*.ts`, `src/app/core/http/error-interceptor.ts` y el servicio nuevo, el componente nuevo en `core/layout`, `src/app/app.html`, `app.config.ts` y sus pruebas.
- Resultado (2026-12-16): `REQUEST_TIMEOUT` pasa a ser un token (`core/http/slow-requests.ts`, 30 s por defecto) que `app.config.ts` toma de `environment.requestTimeout`. `SlowRequests.track()` envuelve cada petición a la API en `errorInterceptor`, también la renovación y la repetición de un `401`. `SlowServerNotice` (`core/layout/slow-server-notice/`) va en `layout.html`, arriba de `<ng-content />` dentro de `main`, y no en `app.html`: el layout envuelve todas las vistas, también las de acceso, y así el aviso respeta el margen de `main` y queda pegado arriba (`position: sticky`) si la vista se desplaza. Usa su propio marcado con los colores del tono de información, sin `Banner`, por la carga inicial. 9 pruebas nuevas (1859 en total) y las 36 e2e en verde. Carga inicial: 516,65 kB (+1,58 kB). Verificado por el usuario con una latencia de 10 s en Chrome: el aviso aparece y se quita. Por decisión del usuario, el texto pasa a "El servidor está tardando en responder. Si estuvo inactivo, puede tardar hasta un minuto.", que sirve también para una acción lenta por otro motivo (decisión 3 de la spec).

### T4. La configuración de producción
- Acceptance:
  - `environment.ts`: `apiUrl` `https://sistema-matricula-api.onrender.com/api/v1`, sin el comentario de "sin despliegue definido".
  - El script del modo oscuro pasa de `src/index.html` a `public/theme-init.js`, cargado con `<script src="theme-init.js">` en el mismo lugar, con su comentario.
  - `inlineCritical: false` en la configuración `production` de `angular.json`. El `index.html` del build queda sin scripts en línea.
  - `public/_headers`: la CSP de la spec (punto 5) con `script-src 'self'`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, y caché inmutable de un año para `main-*`, `chunk-*`, `polyfills-*` y `styles-*`.
- Verify: los cuatro comandos de cierre y `pnpm e2e`. Manual: `pnpm build` y `pnpm dlx wrangler pages dev dist/sistema-matricula-spa/browser --port 5173`, contra la API publicada: la oferta, el login de una cuenta demo, un enlace directo recargado, una ruta que no existe (`V-10`), el selector de fecha, FullCalendar y el modo oscuro sin destello, todo sin violaciones de la CSP en la consola; los encabezados con las herramientas del navegador.
- Files: `src/environments/environment.ts`, `src/index.html`, `public/theme-init.js`, `public/_headers`, `angular.json`.
- Resultado (2026-12-16): el `index.html` del build queda sin scripts ni `<style>` en línea (`theme-init.js` y `inlineCritical: false`), así que la CSP lleva `script-src 'self'`. Con `wrangler@4.172.1 pages dev` en local: la CSP y los demás encabezados en todas las respuestas, caché de un año solo en `main-*`, `chunk-*`, `polyfills-*` y `styles-*`, las rutas profundas (`/oferta`, `/grupos/5?pestana=horario`) responden `index.html` y `/_headers` no se sirve. `.wrangler/` (carpeta local de Wrangler) va al `.gitignore`. 1859 pruebas y las 36 e2e en verde. Carga inicial: 516,68 kB. Verificado por el usuario en el navegador, con Wrangler en el puerto 5173 contra la API publicada (2026-12-16).

### T5. La CI
- Acceptance:
  - `.github/workflows/ci.yml`: en cada pull request hacia `main` y cada push a `main`. Job `build-test` (Node 24, pnpm del `packageManager`, `pnpm install --frozen-lockfile`, `format:check`, `lint`, `test --watch=false`, `build` y la salida como artefacto) y job `audit` (`pnpm audit`). Una corrida nueva de un pull request cancela la anterior; en `main`, no.
  - Las versiones de las acciones, las vigentes que usen Node 24.
  - El usuario abre el pull request de `despliegue` y los dos checks quedan en verde.
- Verify: la corrida del pull request en verde, con el artefacto `dist` descargable.
- Files: `.github/workflows/ci.yml`.
- Resultado (2026-12-16): `checkout@v7`, `pnpm/action-setup@v6` (la versión de pnpm sale de `packageManager`), `setup-node@v7` (Node 24, caché de pnpm) y `upload-artifact@v7`, las cuatro vigentes y con Node 24; checkout y upload-artifact, las mismas que la API. La salida del build se sube como artefacto `dist` (7 días), que usará `deploy` en T6. `audit` no instala: `pnpm audit` lee el lockfile. Las e2e no corren en la CI (necesitan la API local sembrada). Primera corrida en el pull request #21 (2026-12-16): `build-test` (1 min 27 s) y `audit` (9 s) en verde, y el artefacto `dist` (678 kB) disponible.

### T6. La CD y la primera publicación
- Acceptance:
  - Job `deploy` en `ci.yml`: solo en un push a `main`, con `needs: [build-test, audit]` y sin cancelarse. Revisa que existan los secretos, descarga el artefacto, publica con `cloudflare/wrangler-action` (`pages deploy … --project-name=sistema-matricula --branch=main`) y verifica que `https://sistema-matricula.pages.dev/` y `/oferta` responden `200` y que el `index.html` publicado referencia el mismo `main-*.js` que el artefacto.
  - El usuario hace los cuatro pasos de "Lo que hace el usuario" del plan: la cuenta y el proyecto, el token y los secretos, el CORS de Render y el ruleset.
  - El usuario mezcla el pull request y la corrida de `main` publica y verifica sola.
- Verify: la corrida de `main` en verde, con los secretos como `***` en el log, y la URL publicada abre la oferta.
- Files: `.github/workflows/ci.yml`.
- Resultado (2026-12-16): job `deploy` con `if` de push a `main`, `needs: [build-test, audit]` y su propio grupo de concurrencia sin cancelar. Revisa los dos secretos sin mostrarlos, descarga el artefacto `dist` (`download-artifact@v8`), lee su `main-*.js`, publica con `cloudflare/wrangler-action@v4` (Wrangler 4.172.1 fijo, por npm, con `--commit-hash`) y reintenta hasta 2 minutos que `/` y `/oferta` respondan `200` y que `/` sirva ese `main-*.js`. El usuario hizo sus cuatro pasos (proyecto por carga directa, token con solo "Cloudflare Pages: Edit" por un año, los secretos, el CORS de Render y el ruleset `proteccion-main` con `build-test` y `audit`, sin bypass y 0 aprobaciones). Primera publicación al mezclar el pull request #21 (2026-12-16): `build-test`, `audit` y `deploy` en verde, secretos como `***` en el log y la verificación sirvió `main-2IAN7SKE.js` al segundo intento. La línea "npx canceled" del log es la acción buscando un Wrangler ya instalado; después instala y usa 4.172.1.

### T7. La verificación en producción
- Acceptance (en la rama `despliegue-cierre`, desde `main` publicado):
  - La lista manual de la spec (Testing Strategy) sobre `https://sistema-matricula.pages.dev`: la oferta, el login del propietario y de una cuenta demo de cada rol con una acción de cada uno, los enlaces directos, `V-10`, la consola sin violaciones de la CSP, el arranque en frío con la API dormida, Lighthouse (LCP, CLS y contraste) y `curl -I` con los encabezados.
  - Una prueba unitaria rota a propósito en el pull request de `despliegue-cierre`: `build-test` en rojo, `deploy` sin correr y el pull request bloqueado. Se revierte.
- Verify: lo anotado en la spec, con las corridas y lo que vio el usuario.
- Files: ninguno, salvo la prueba rota y su reversión, y este archivo.
- Resultado (2026-12-16):
  - Encabezados (`curl -I` sobre la URL publicada): la CSP en todas las respuestas; `index.html`, `theme-init.js` y `fullcalendar.css` con `max-age=0, must-revalidate`; `main-*` y `chunk-*` con un año e `immutable`; `/grupos`, `/estudiantes/21` y `/no-existe` responden la SPA; `/_headers` no se sirve.
  - Verificación manual del usuario en `https://sistema-matricula.pages.dev`: el arranque en frío, las cuentas, los enlaces directos, la consola sin violaciones de la CSP y Lighthouse, todo bien. En las vistas con el horario aparece el aviso `ResizeObserver loop completed with undelivered notifications`: no es de la CSP ni del despliegue, y se trabaja como COR-SPA-05.
  - Prueba rota a propósito en el pull request #22: `build-test` en rojo (`expected 'status' to be 'alert'`), `deploy` sin correr y el merge bloqueado. Revertida.
  - En la misma corrida, `audit` también quedó en rojo por un aviso nuevo, GHSA-p4f5-76q4-ffq7 (crítico, publicado el 2026-12-16 a las 17:26 UTC): `vite` >=8.3.0 <8.3.7, que llega fijo en 8.3.5 por `@angular/build` 22.2.7. Solo afecta al servidor de desarrollo expuesto a la red (`--host`), que el proyecto no usa; aun así bloquea el merge (decisión 8). Resuelto con la aprobación del usuario: `vite` 8.3.8 en los `overrides` de `pnpm-workspace.yaml`, como `semver` en T2. El lockfile solo cambia Vite y lo que trae: `rolldown` 1.2.19 (exacta en Vite 8.3.8; `@angular/build` sigue con la 1.2.16), `@napi-rs/wasm-runtime` 1.2.6, `@emnapi` 2.0.0-beta.2 y los binarios de `rolldown`, todos con más de un mes publicados. `pnpm audit` sin hallazgos; 1859 pruebas, el build (el mismo `main-NY3HM3XI.js` que en T4: Vite no entra en el bundle de producción) y las 36 e2e en verde, con el servidor de desarrollo reiniciado.

### T8. Documentos y cierre
- Acceptance:
  - README: la sección *Despliegue* (spec, punto 7).
  - `docs/arquitectura.md`: §1, §3.1, §3.5 o §4.2, §4.5, §9 y §11.
  - `docs/requerimientos.md` §6: la URL de producción y el aviso del arranque en frío.
  - `AGENTS.md`: la CI como condición para mezclar a `main` y los secretos de Cloudflare solo en GitHub.
  - El mapa: historial y la decisión 11 (el despliegue).
  - La versión `1.4.0` en `package.json`.
  - Los 10 criterios de éxito revisados en la spec.
- Verify: los cuatro comandos de cierre, `pnpm audit`, `pnpm e2e`, y al mezclar, la versión `1.4.0` en el pie del SPA publicado.
- Files: `README.md`, `docs/arquitectura.md`, `docs/requerimientos.md`, `AGENTS.md`, `specs/mapa-modulos.md`, `specs/SPEC-21-despliegue.md`, `package.json`.
- Resultado (2026-12-16): README con la sección *Despliegue* (la arquitectura, los jobs, los secretos, `_headers`, montarlo desde cero, la operación con el rollback y el arranque en frío) y dos frases al día (la URL por entorno y `pnpm audit` sin hallazgos). `docs/arquitectura.md`: filas *Publicación* y *CI/CD* en §1, la URL de producción, el CORS y `requestTimeout` en §3.1, el aviso de las peticiones lentas en §4.2, la CSP y los encabezados en §4.5, la CI sin e2e en §9, `inlineCritical`, `requestTimeout` y `public/` en §11.3, §11.4 nueva (CI/CD) y las secciones del despliegue en §12; ya no dice "diferido" en §3.1 ni en §4.5. `docs/requerimientos.md` §6, `AGENTS.md` y la decisión 11 del mapa (y el siguiente número de spec, 22, en la decisión 10). Los diez criterios de éxito, revisados en la spec. Versión 1.4.0. La versión en el pie del sitio publicado se comprueba al mezclar.

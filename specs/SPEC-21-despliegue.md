# Spec: despliegue

Spec de corrección, como [`e2e`](SPEC-19-e2e.md). No es un módulo del [mapa](mapa-modulos.md): no agrega vistas. Publica el SPA en internet, junto a la API que ya publicó su `SPEC-16-despliegue` (Render, Neon y Brevo), y automatiza su verificación y su publicación (CI/CD) con GitHub Actions. Retoma lo que `docs/arquitectura.md` dejó "diferido" hasta el despliegue: la URL de producción (§3.1) y la Content Security Policy (§4.5).

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Completada** | [Aprobado](../tasks/21-despliegue/plan.md) | [Aprobadas](../tasks/21-despliegue/todo.md) | 8/8 tareas |

**Historial:**
- 2026-12-16: v1 en revisión, en la rama `despliegue` (creada desde `cor-spa-04`, que espera su pull request). Antes de redactar, el usuario decidió: Cloudflare como hosting, en lugar de GitHub Pages, porque resuelve de forma nativa la ruta de una SPA y los encabezados; un aviso y un plazo mayor para el arranque en frío de la API; y COR-SPA-04 antes que esta spec. También pidió dos puntos más: forzar `semver` 7.8.6 (el aviso de `pnpm audit` encontrado en COR-SPA-04) y alinear `docs/arquitectura.md` con lo construido. Quedan tres preguntas abiertas.
- 2026-12-16: COR-SPA-04 integrada a `main` (PR #20); la rama `despliegue` queda al día con `main`. El usuario resuelve las tres preguntas (decisiones 6 a 8): Cloudflare **Pages** por ahora, el proyecto `sistema-matricula` si está libre, y `pnpm audit` **bloquea** la mezcla y la publicación, con la excepción de un aviso sin versión corregida, que se ignora solo con su aprobación. Spec en revisión, sin preguntas abiertas.
- 2026-12-16: spec aprobada por el usuario. Plan y tareas en revisión (8 tareas). El plan resuelve el riesgo 1 sin *hashes*: el script del modo oscuro pasa a `public/theme-init.js` y `inlineCritical: false`, así que el `index.html` queda sin scripts en línea y la CSP con `script-src 'self'`.
- 2026-12-16: plan y tareas aprobados. T1 implementada: `docs/arquitectura.md` alineada (§12 con los 12 módulos y las specs de corrección, y once desfases más, anotados en el `todo.md`). T1 completada, revisada por el usuario. T2 completada: `semver` 7.8.6 en `overrides` y `pnpm audit` sin hallazgos. T3 completada: el plazo por entorno (`REQUEST_TIMEOUT`), `SlowRequests` y el aviso `SlowServerNotice` en el layout (516,65 kB), verificado por el usuario con la red limitada; el texto cambia por decisión del usuario (decisión 3). T4 completada: la API publicada en `environment.ts`, `theme-init.js`, `inlineCritical: false` y `public/_headers`, verificada por el usuario contra la API publicada. T5 completada: `.github/workflows/ci.yml` con `build-test` y `audit`, en verde en el pull request #21. T6 completada: el job `deploy` (Cloudflare Pages) y la primera publicación en `https://sistema-matricula.pages.dev` al mezclar el pull request #21. T7 completada: la verificación en producción, por el usuario, y la prueba rota que bloqueó el pull request #22; `audit` quedó en rojo por GHSA-p4f5-76q4-ffq7 (`vite`), resuelto con `vite` 8.3.8 en `overrides`, con la aprobación del usuario. COR-SPA-05 abierta por el aviso de `ResizeObserver`.
- 2026-12-16: T8 completada y spec completada (8/8, versión 1.4.0): la sección *Despliegue* del README; `docs/arquitectura.md` §1, §3.1, §4.2, §4.5, §9, §11 (con §11.4, la CI/CD) y §12; `docs/requerimientos.md` §6; `AGENTS.md` (la CI como condición para mezclar y los secretos de Cloudflare solo en GitHub) y la decisión 11 del mapa. Los puntos 3 y 6 de esta spec se ajustan a lo construido (el aviso en el layout y la verificación por el `main-*.js`). COR-SPA-05 queda abierta para después del cierre.

## Objetivo

Que el SPA quede publicado en una URL pública con HTTPS, conectado a la API publicada (`https://sistema-matricula-api.onrender.com`), y que:
- **CI:** cada pull request y cada push a `main` revise el formato, el lint, las pruebas unitarias, el build con sus presupuestos y las dependencias en GitHub, sin depender de la máquina del usuario;
- **CD:** cada cambio que llega a `main` con la CI en verde se publique solo;
- un cambio en rojo **nunca** llegue a producción.

Es un proyecto personal de aprendizaje: todo debe caber en los planes gratuitos.

**Usuarios:**
- **El usuario (propietario)**, que publica y mantiene el SPA.
- **Los visitantes de la demo**, que entran con las cuentas de demostración que el usuario les da (decisión 1 de `SPEC-20-modo-demo`) o como visitantes, a la oferta.

### Alcance

1. **Alineación de `docs/arquitectura.md`** con lo construido. Es la primera tarea, como COR-10 en la spec de despliegue de la API:
   - §12 lista solo los 10 primeros módulos: le faltan `cambios-estado` y `modo-demo`, y las specs de corrección. Se agregan, y se aclara que desde el cierre el orden lo lleva el mapa.
   - §1 no tiene una fila de despliegue (se agrega con esta spec, punto 7).
   - §3.1 y §4.5 dicen "diferido": se reemplazan cuando la URL y la CSP queden definidas (puntos 4 y 5).
   - Una revisión de las demás secciones contra el código, buscando otros desfases como los de §12. Lo que aparezca se corrige en la misma tarea si es un desfase del documento, o se anota en el historial si pide una decisión.

2. **`semver` 7.8.6 forzado** en `pnpm-workspace.yaml` (`overrides`), por GHSA-rfgr-cjwv-66j6 (aviso moderado: `semver` < 7.8.6, que traen `@angular/cli` y `@angular/build`). Así `pnpm audit` queda sin hallazgos antes de que la CI lo corra. La 7.8.6 tiene más de una semana (`minimumReleaseAge`, §10.4) y ya está en el lockfile para otros paquetes. Es como `css-what` y `minimatch` en módulos anteriores.

3. **El arranque en frío de la API** (decisión 3). Render gratis duerme la API tras ~15 minutos sin tráfico, y la primera petición tarda cerca de un minuto en despertarla. Hoy `errorInterceptor` corta a los 30 s (`REQUEST_TIMEOUT`) y la primera persona vería "No se pudo conectar…". Se cambia:
   - El plazo pasa a `environment.requestTimeout`: 30 s en desarrollo, como hoy, y **90 s en producción**.
   - Si una petición a la API sigue sin respuesta después de **5 s**, aparece un aviso fijo, no bloqueante, arriba de la vista: "El servidor está tardando en responder. Si estuvo inactivo, puede tardar hasta un minuto." Se quita solo cuando ya no queda ninguna petición lenta en curso. Sirve para todas las vistas, también las de acceso (que no usan el layout con el menú).
   - Lo calcula un servicio de `core/http` con signals (las peticiones lentas en curso), alimentado por el interceptor, y lo muestra un componente de `core/layout` en el layout, arriba del contenido de `main` (el layout envuelve todas las vistas, también las de acceso; en T3 se eligió en lugar de `app.html`). Los estados de carga de cada vista (RUI-13) no cambian.

4. **Configuración de producción:**
   - `environment.ts`: `apiUrl` `https://sistema-matricula-api.onrender.com/api/v1` y el plazo del punto 3. Es público, como todo `environments/` (§11.3).
   - En Render, el usuario configura `Cors__AllowedOrigins__0` con el origen del SPA publicado (`https://sistema-matricula.pages.dev`, decisión 7). Es configuración de la API, no código: la API no se modifica desde el SPA (decisión 4 del mapa).

5. **Hosting en Cloudflare Pages** (decisiones 1 y 6), en el proyecto `sistema-matricula` (decisión 7):
   - **La ruta de una SPA:** sin un `404.html` en la salida, Pages devuelve `index.html` para las rutas que no son archivos. Así, recargar `/grupos/5` o abrir un enlace directo devuelve `index.html` con `200`, para que el router de Angular resuelva la vista (y `V-10` si no existe).
   - **Encabezados** en un archivo `_headers` (en `public/`, que el build copia a la salida):
     - `Content-Security-Policy`: `default-src 'self'`; `connect-src 'self'` y el origen de la API; `img-src 'self' data:`; `style-src 'self' 'unsafe-inline'` (Angular inserta los estilos de los componentes en etiquetas `<style>`); `script-src 'self'` más lo que pida el build (riesgo 1); `frame-ancestors 'none'`; `base-uri 'self'`; `form-action 'self'`; `object-src 'none'`.
     - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy` sin cámara, micrófono ni ubicación.
     - Caché: `index.html` sin caché (para que una versión nueva llegue al recargar) y los archivos con hash del build, inmutables por un año.
   - **HTTPS** lo da Cloudflare (§6 de los requerimientos).
   - **Sin despliegues de vista previa** por rama o por pull request: solo se publica `main` (supuesto 4).

6. **CI/CD con GitHub Actions** (`.github/workflows/ci.yml`):
   - **`build-test`**, en cada pull request hacia `main` y en cada push a `main`: Node 24, pnpm 12.21 (el del `packageManager`), `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build`. Sube la salida del build como artefacto.
   - **`audit`**: `pnpm audit`, en un job aparte para que su falla se vea por separado. **Bloquea** (decisión 8): va en el ruleset de `main` y en el `needs` de `deploy`.
   - **`deploy`**, solo en un push a `main`, después de `build-test` y `audit` (`needs`): publica en Cloudflare **el mismo artefacto** que se probó, con la acción oficial de Wrangler (`cloudflare/wrangler-action`, `pages deploy`), y verifica que la URL publicada responde `200`, también un enlace directo (`/oferta`), y que el `index.html` publicado referencia el mismo `main-*.js` que el artefacto. Los secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` van en los secretos del repositorio.
   - Una corrida nueva de un mismo pull request cancela la anterior; en `main`, no.
   - El usuario protege `main` con un ruleset: pull request obligatorio y los checks `build-test` y `audit` en verde, como hizo en la API.
   - **Las pruebas e2e no corren en la CI** (decisión 4): siguen locales, antes de cerrar un módulo.

7. **Documentos:**
   - **README:** una sección *Despliegue*: la arquitectura (Cloudflare, Render, Neon y Brevo), qué hace cada job, los secretos, cómo montarlo desde cero, el valor de `Cors__AllowedOrigins__0`, el arranque en frío y cómo volver a una versión anterior.
   - **`docs/arquitectura.md`:** §1 (fila de despliegue y CI), §3.1 (URL de producción y `requestTimeout`), §3.5 o §4.2 (el aviso del arranque en frío), §4.5 (la CSP y los encabezados), §9 (la CI no corre las e2e), §11 (la CI y la configuración de producción) y §12 (punto 1).
   - **`docs/requerimientos.md` §6:** la URL de producción en "Configuración por entorno" y el aviso del arranque en frío en "Rendimiento percibido".
   - **`AGENTS.md`:** la CI como condición para mezclar a `main`, y que los secretos de Cloudflare solo van en GitHub.
   - **`specs/mapa-modulos.md`:** historial y una decisión nueva (11) con el despliegue.
   - La versión sube a `1.4.0` al cerrar.

### Fuera de alcance

- **Un dominio propio:** se usa el subdominio gratuito de Cloudflare.
- **Despliegues de vista previa** por pull request (necesitarían otro origen en el CORS de la API).
- **Las pruebas e2e en la CI** (decisión 4).
- **Monitoreo externo** o un servicio que llame a la API para que Render no duerma: se acepta el arranque en frío, con su aviso.
- **Cambios en la API:** su CORS se configura en Render, sin código.
- **Dependabot o Renovate** para actualizar dependencias.
- **Un *service worker*** o modo sin conexión.

## Tech Stack

Sin dependencias nuevas en el `package.json`. Servicios y acciones:

| Pieza | Elección | Plan |
|---|---|---|
| Hosting | Cloudflare Pages, proyecto `sistema-matricula` (decisiones 6 y 7) | Free |
| CI/CD | GitHub Actions: `actions/checkout`, `pnpm/action-setup`, `actions/setup-node`, `actions/upload-artifact` y `download-artifact`, `cloudflare/wrangler-action` (que instala Wrangler en el runner, no en el proyecto) | Gratis y sin límite de minutos (el repositorio es público) |
| API | La publicada por la API en Render | — |

## Commands

```bash
# Lo que corre la CI (igual en local)
pnpm install --frozen-lockfile
pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build
pnpm audit

# La salida que se publica
dist/sistema-matricula-spa/browser/

# Probar la salida de producción en local con los encabezados de _headers (Wrangler sin instalar en el proyecto)
pnpm dlx wrangler pages dev dist/sistema-matricula-spa/browser
```

## Project Structure

```
.github/workflows/ci.yml           CI (build-test, audit) y CD (deploy a Cloudflare)
public/_headers                    CSP, encabezados de seguridad y caché (el build lo copia a la salida)
pnpm-workspace.yaml                overrides: semver 7.8.6 (y auditConfig.ignoreGhsas solo con aprobación, decisión 8)
src/environments/environment.ts    apiUrl de producción y requestTimeout
src/environments/environment.development.ts   requestTimeout de desarrollo
src/app/core/http/                 error-interceptor.ts (plazo del entorno) y el servicio de las peticiones lentas
src/app/core/layout/               el aviso del arranque en frío
src/app/app.html                   el aviso, arriba de la vista
README.md, AGENTS.md, docs/arquitectura.md, docs/requerimientos.md, specs/mapa-modulos.md
```

## Code Style

```yaml
# .github/workflows/ci.yml (extracto)
jobs:
  build-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: pnpm/action-setup@v4 # toma la versión del packageManager
      - uses: actions/setup-node@v5
        with: { node-version: 24, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm format:check
      - run: pnpm lint
      - run: pnpm test --watch=false
      - run: pnpm build
      - uses: actions/upload-artifact@v5
        with: { name: dist, path: dist/sistema-matricula-spa/browser }

  deploy:
    needs: [build-test]
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
```

Las versiones de las acciones se fijan en el plan, con las vigentes ese día.

```ts
// El aviso, alimentado por errorInterceptor (nombres a confirmar en el plan)
@Injectable({ providedIn: 'root' })
export class SlowRequests {
  private readonly pending = signal(0);
  /** Hay una petición a la API sin respuesta después de SLOW_AFTER (5 s). */
  readonly waiting = computed(() => this.pending() > 0);
}
```

## Testing Strategy

- **Pruebas unitarias** (Vitest):
  - `errorInterceptor` usa el plazo del entorno (`API_URL` ya se inyecta; el plazo, igual).
  - El servicio de las peticiones lentas: con tiempos falsos, una petición de menos de 5 s no muestra el aviso; una de más, sí; se quita al responder o fallar; con dos en curso, se quita con la última.
  - El componente del aviso: el texto y `role="status"` (para lectores de pantalla), visible solo con peticiones lentas.
- **La CI misma**: con una prueba rota a propósito, el check queda en rojo, GitHub no deja mezclar el pull request y no se publica nada (se revierte).
- **Verificación manual en la URL publicada:**
  - La oferta como visitante, el login del propietario y de una cuenta demo de cada rol, y una acción de cada uno.
  - Recargar un enlace directo (`/grupos`, `/estudiantes/21`) y una ruta que no existe (`V-10`).
  - La consola del navegador sin violaciones de la CSP, en las vistas con ventanas, el selector de fecha, FullCalendar y el modo oscuro.
  - El arranque en frío: con la API dormida (más de 15 minutos sin tráfico), el aviso aparece y la vista carga sin error.
  - Lighthouse sobre la URL publicada (LCP, CLS y contraste), como en `sistema` T8.
  - Los encabezados (`curl -I`): la CSP, la caché de `index.html` y de los archivos con hash.

## Boundaries

- **Siempre:**
  - Los secretos de Cloudflare solo en los secretos de GitHub Actions; nunca en el repositorio, en el workflow ni en los logs.
  - Publicar solo desde `main` y solo con la CI en verde.
  - Publicar el mismo artefacto que pasó la CI.
- **Preguntar antes:**
  - Cambiar de proveedor o pasar a un plan de pago.
  - Aflojar la CSP más allá de lo que pida el build (por ejemplo, `'unsafe-inline'` en `script-src`).
  - Agregar una dependencia al `package.json` (Wrangler incluido).
  - Ignorar un aviso de `pnpm audit` (decisión 8).
- **Nunca:**
  - Correr las pruebas e2e contra la API publicada: crean datos.
  - Poner secretos en `environments/`, que llega al navegador.
  - Cambiar código de la API.

## Success Criteria

1. `docs/arquitectura.md` queda alineada con lo construido (§12 con los 12 módulos y las specs de corrección, sin "diferido" en §3.1 ni en §4.5).
2. `pnpm audit` sin hallazgos, con `semver` 7.8.6.
3. Cada pull request hacia `main` muestra los checks `build-test` y `audit`; con una prueba rota o un aviso de `pnpm audit` queda en rojo, GitHub no deja mezclarlo y no se publica.
4. Un push a `main` con la CI en verde termina publicado y verificado sin pasos manuales.
5. El SPA responde por HTTPS en su URL pública; un enlace directo o una recarga abren la vista correcta, y una ruta que no existe muestra `V-10`.
6. El SPA publicado usa la API publicada: oferta, login del propietario y de las cuentas demo, y una acción por rol, sin errores de CORS.
7. Con la API dormida, el aviso del arranque en frío aparece a los 5 s y la vista carga sin error, dentro de los 90 s.
8. La consola no muestra violaciones de la CSP en las vistas de la verificación manual, y los encabezados de seguridad y de caché están presentes.
9. Las pruebas unitarias, el build (con la meta de 550 kB), las e2e locales y Lighthouse sobre la URL publicada en verde.
10. README, arquitectura, requerimientos, `AGENTS.md` y el mapa actualizados; versión `1.4.0`.

**Revisión al cerrar (2026-12-16, T8):** los diez se cumplen. 1: T1 y T8. 2: `semver` 7.8.6 (T2) y, por un aviso nuevo, `vite` 8.3.8 (T7). 3: el pull request #22 con la prueba rota y con el aviso de `vite` (T7). 4: la corrida de `main` del pull request #21 (T6). 5 a 8: la verificación del usuario y los encabezados con `curl -I` (T4 y T7). 9: 1859 pruebas, 516,68 kB, 36 e2e y Lighthouse sobre la URL publicada (T7). 10: T8; la versión `1.4.0` en el pie se comprueba al publicarse.

## Supuestos

1. **La API publicada** está en `https://sistema-matricula-api.onrender.com`, con el contrato de `main` (incluida COR-12), y su CORS acepta un origen más con `Cors__AllowedOrigins__0` (o `__1`).
2. **Sin dominio propio**, el SPA y la API tienen orígenes distintos (`sistema-matricula.pages.dev` y `sistema-matricula-api.onrender.com`). Es lo que ya supone el SPA en desarrollo: CORS, el token en el encabezado y el refresh token en el cuerpo (decisión 6 del mapa). No hay cookies de por medio.
3. **Los límites gratuitos** de Cloudflare para un sitio estático alcanzan para una demo, sin tarjeta. Se confirman al crear la cuenta; si alguno cambió, se avisa antes de seguir.
4. **Un solo ambiente** publicado (`main`), sin *staging* ni vistas previas, como la API.
5. **El `<base href="/">`** no cambia: el SPA queda en la raíz de su subdominio.

## Decisiones

1. **Cloudflare**, en lugar de GitHub Pages (usuario, 2026-12-16). GitHub Pages necesitaba copiar `index.html` como `404.html` (las recargas responden `404`), publicar bajo `/sistema-matricula-spa/` (`--base-href`) y poner la CSP en un `<meta>`, más limitada; Cloudflare resuelve la ruta de una SPA y los encabezados de forma nativa. Otras opciones gratuitas vistas: un *Static Site* de Render.
2. **La CD publica desde GitHub Actions**, con la integración de Git de Cloudflare apagada (o sin conectar), como la decisión 6 de la API: un solo workflow, visible en GitHub, que publica solo lo que pasó la CI, y el mismo artefacto que se probó.
3. **El arranque en frío: aviso y plazo mayor** (usuario, 2026-12-16), con 5 s para el aviso y 90 s de plazo en producción. El texto no habla solo del arranque ("El servidor está tardando en responder. Si estuvo inactivo, puede tardar hasta un minuto."), porque el aviso también aparece en una acción lenta por otro motivo, como el registro de una persona mientras sale el correo (usuario, 2026-12-16, en T3; el de la v1 era "El servidor se está iniciando. La primera carga puede tardar hasta un minuto."). Alternativas descartadas: solo subir el plazo (la persona no sabe por qué tarda) o dejarlo como está (la primera petición falla).
4. **Las e2e no corren en la CI.** Necesitan la API de desarrollo sembrada y su base, que habría que levantar en el runner (otro repositorio, PostgreSQL y .NET), y nunca deben correr contra la API publicada. Siguen siendo obligatorias antes de cerrar un módulo (decisión 3 del mapa).
5. **La alineación de la arquitectura va como la primera tarea** de esta spec, y no como una COR-SPA aparte, porque toca las mismas secciones que el despliegue (§1, §3.1, §4.5, §11 y §12).
6. **Cloudflare Pages, por ahora** (usuario, 2026-12-16; pregunta abierta 1). Reconoce una SPA sin configuración (sin `404.html`, devuelve `index.html`) y no necesita un archivo propio. La alternativa, Workers con *static assets*, es hacia donde Cloudflare dirige los proyectos nuevos según varias guías de 2026, sin confirmar en su documentación oficial; pide un `wrangler.jsonc` con `not_found_handling: "single-page-application"`. Si al crear la cuenta Pages ya no se ofrece para proyectos nuevos, se pasa a Workers y se avisa antes de seguir.
7. **El proyecto se llama `sistema-matricula`** (usuario, 2026-12-16; pregunta abierta 2): `https://sistema-matricula.pages.dev`, el valor de `Cors__AllowedOrigins__0` en Render. Si el nombre está tomado, se avisa con una alternativa antes de crearlo.
8. **`pnpm audit` bloquea la mezcla y la publicación** (usuario, 2026-12-16; pregunta abierta 3). El job `audit` va en el ruleset de `main` y en el `needs` de `deploy`, como en la API, donde un paquete vulnerable rompe el build (su COR-11), y hace cumplir en cada cambio la regla de cerrar cada módulo con `pnpm audit` sin hallazgos. Un aviso con versión corregida se arregla forzando la versión (`overrides`), como `semver` en esta spec. Un aviso **sin** versión corregida se puede ignorar en `pnpm-workspace.yaml` (`auditConfig.ignoreGhsas`) solo con la aprobación del usuario, con su motivo en un comentario y en el historial de la spec o corrección en curso, y se quita cuando haya versión corregida.

## Riesgos

1. **La CSP y el build de Angular.** El build de producción inserta el CSS crítico con un `onload` en línea, que `script-src 'self'` bloquea, y el script del modo oscuro de `index.html` (`apariencia`) es un script en línea. Opciones para el plan: el *hash* de esos scripts en la CSP, la opción `security.autoCsp` de Angular, o apagar `inlineCritical`. Se elige en el plan con la consola del navegador como prueba, sin `'unsafe-inline'` en `script-src`.
2. **El aviso en jsdom:** las pruebas del servicio usan tiempos falsos de Vitest, no esperas reales.
3. **La caché de `index.html`:** si quedara en caché, una versión nueva no llegaría al recargar. Se comprueba con `curl -I` y con un despliegue real.
4. **Un aviso nuevo de `pnpm audit`** detiene la mezcla y la publicación hasta corregirlo (decisión 8). Es el costo aceptado del bloqueo.

## Preguntas abiertas

Ninguna. Las tres de la v1 se resolvieron el 2026-12-16 (decisiones 6 a 8).

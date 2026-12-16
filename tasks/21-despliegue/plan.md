# Plan: despliegue

Spec de corrección `despliegue`: publicar el SPA en Cloudflare Pages con CI/CD en GitHub Actions (ver el [mapa](../../specs/mapa-modulos.md)). Spec: [`specs/SPEC-21-despliegue.md`](../../specs/SPEC-21-despliegue.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-12-16)

## Enfoque

Primero lo que se hace y se prueba en local, y después lo que necesita los servicios:
1. **Los documentos y las dependencias:** la alineación de la arquitectura (decisión 5) y `semver` 7.8.6, para que la CI arranque con `pnpm audit` sin hallazgos.
2. **Los cambios del SPA:** el aviso del arranque en frío y la configuración de producción, probados en local contra la API publicada.
3. **La CI** en un pull request, y después **la CD**, que publica al mezclarlo.
4. **La verificación en producción y el cierre**, en una segunda rama.

Cada tarea termina con:
- `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, y `pnpm audit` sin hallazgos desde T2;
- `pnpm e2e` en verde en las tareas que cambian código del SPA (T3 y T4), con la API local en marcha;
- un commit en la rama de la tarea (decisión 5 del mapa).

## La CSP sin scripts en línea (riesgo 1 de la spec)

El `index.html` del build tiene dos scripts en línea, que `script-src 'self'` bloquearía:
- el del modo oscuro, que viene de `src/index.html` (decisión 15 de `SPEC-14-apariencia`);
- el que agrega Beasties al insertar el CSS crítico (`optimization.styles.inlineCritical`, activo por defecto), que cambia `media="print"` a `all` al cargar.

Se propone quitar los dos, en lugar de poner sus *hashes* en la CSP:
- **El script del modo oscuro pasa a un archivo**, `public/theme-init.js`, que se carga con `<script src="theme-init.js">` en el mismo lugar del `<head>`: sigue corriendo antes del primer pintado, porque un script sin `defer` ni `type="module"` bloquea el análisis igual que uno en línea. Su contenido no cambia.
- **`inlineCritical: false`** en la configuración `production` de `angular.json`: la hoja de estilos global pesa 17 kB (3,3 kB comprimida) y se carga como `<link>` normal. Se comprueba con Lighthouse que el LCP no empeora de forma visible (hoy 1,0 s, `sistema` T8).

Así la CSP queda con `script-src 'self'` y no hay *hashes* que se desfasen cuando cambie uno de los scripts. Alternativas descartadas: los *hashes* (habría que recalcularlos con cada cambio y comprobarlos en la CI) y `security.autoCsp` de Angular (escribe su propia CSP en un `<meta>`, que se sumaría a la de `_headers`).

`style-src` sí lleva `'unsafe-inline'`: Angular inserta los estilos de los componentes en etiquetas `<style>` y Material y FullCalendar usan el atributo `style`. Lo acepta la spec (punto 5).

## Componentes y orden

| # | Componente | Depende de | Notas |
|---|---|---|---|
| 1 | **Alineación de `docs/arquitectura.md`** (decisión 5): §12 con los 12 módulos y las specs de corrección, y la revisión del resto contra el código | — | Solo documentos. §3.1 y §4.5 se reescriben en T8, con lo que quede definido |
| 2 | **`semver` 7.8.6** en `overrides` de `pnpm-workspace.yaml` | — | `pnpm install` y `pnpm audit` sin hallazgos |
| 3 | **El arranque en frío:** `requestTimeout` en los dos `environment`, el servicio de las peticiones lentas en `core/http`, el aviso en `core/layout` y en `app.html` | — | Sus pruebas con tiempos falsos. Verificación manual con la red limitada en el navegador |
| 4 | **La producción:** `apiUrl` publicada, `theme-init.js`, `inlineCritical: false` y `public/_headers` | 3 | Se prueba la salida de producción en local con `pnpm dlx wrangler pages dev` en el puerto 5173 (el origen que Render ya acepta), contra la API publicada |
| 5 | **La CI:** `.github/workflows/ci.yml` con `build-test` y `audit`, y el pull request de `despliegue` | 2, 4 | El usuario abre el pull request; los checks deben quedar en verde |
| 6 | **La CD:** el job `deploy` en el mismo pull request; el usuario crea la cuenta y el proyecto de Pages, el token, los secretos, el ruleset y el CORS de Render. Al mezclar, la primera publicación | 5 | La cuenta y los secretos los hace el usuario, con los pasos que se le dan |
| 7 | **La verificación en producción**, en la rama `despliegue-cierre`: la lista de la spec y que un pull request en rojo no se puede mezclar | 6 | Como T7 de la spec de despliegue de la API |
| 8 | **Documentos y cierre:** README, arquitectura (§1, §3.1, §3.5, §4.5, §9, §11), requerimientos §6, `AGENTS.md`, la decisión 11 del mapa y la versión `1.4.0` | 7 | Su pull request publica el cierre |

Nada va en paralelo. T1 y T2 no dependen entre sí, pero T2 tiene que estar antes que la CI.

## Ramas y pull requests

La CI corre en los pull requests hacia `main`, y la CD, al mezclar. Por eso el trabajo va en dos ramas, como en la API:
- **`despliegue`** (T1 a T6): su pull request muestra la CI desde T5 y, al mezclarlo el usuario en T6, hace la primera publicación.
- **`despliegue-cierre`** (T7 y T8), desde `main` ya publicado: su pull request prueba el bloqueo con una prueba rota a propósito (que se revierte) y publica el cierre.

## Lo que hace el usuario

La spec no pide cuentas ni secretos al agente. En T6 se le dan los pasos para:
1. Crear la cuenta de Cloudflare y el proyecto de Pages `sistema-matricula` por **carga directa** (*Direct Upload*), sin conectar el repositorio (decisión 2), con la rama de producción `main`. Si el nombre está tomado o Pages ya no se ofrece, se detiene y se avisa (decisiones 6 y 7).
2. Crear un token de la API de Cloudflare con el permiso *Cloudflare Pages: Edit*, y guardar en los secretos del repositorio `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`.
3. En Render, `Cors__AllowedOrigins__0=https://sistema-matricula.pages.dev`. El valor de `http://localhost:5173` que hoy tiene se mueve a `Cors__AllowedOrigins__1` si quiere seguir probando la salida de producción en local; si no, se quita.
4. El ruleset de `main`: pull request obligatorio y los checks `build-test` y `audit` (decisión 8). Los checks aparecen en la lista después de su primera corrida (T5).

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| `theme-init.js` no corre antes del primer pintado y se ve un destello del modo claro | Va en el `<head>`, sin `defer` ni `async`. Se revisa recargando con el modo oscuro guardado, en Chrome y con la red limitada |
| `theme-init.js` no lleva *hash* en el nombre: una versión vieja en caché | No se marca como inmutable en `_headers`; usa la caché por defecto de Pages, que revalida. No cambia desde `apariencia` |
| `fullcalendar.css` tampoco lleva *hash* (`bundleName`, `inject: false`) | Igual que `theme-init.js`: fuera de la regla de inmutables. La regla cubre solo `main-*`, `chunk-*`, `polyfills-*` y `styles-*` |
| Una regla de `_headers` mal escrita deja todo sin caché o algo con caché que no debe | T4 lo comprueba en local con `wrangler pages dev` y T7 con `curl -I` sobre la URL publicada |
| La CSP bloquea algo que solo se ve en una vista (el selector de fecha, FullCalendar, los íconos SVG) | La verificación de T4 y T7 recorre esas vistas con la consola abierta. Material registra los íconos con `HttpClient` (`connect-src 'self'`) |
| `pnpm/action-setup` no lee el `packageManager` o pnpm 12 tiene otra forma de instalarse en la CI | Se comprueba en T5 con la primera corrida; si falla, se fija la versión en el paso |
| Las pruebas unitarias se comportan distinto en Linux (zona horaria, saltos de línea) | Las pruebas ya fijan la zona horaria (§9). Si alguna falla solo en la CI, se corrige la prueba, no se salta (Boundaries) |
| `cloudflare/wrangler-action` usa una versión de Wrangler que pide otra versión de Node | Se fija la versión de la acción y la de Wrangler (`wranglerVersion`) en T6, con las vigentes ese día |
| El primer despliegue falla por un secreto mal copiado | El job `deploy` revisa al inicio que los secretos existan, sin mostrarlos, como el de la API con su variable |

## Puntos de verificación

- **Después de T4:** la salida de producción, servida en local con sus encabezados, inicia sesión contra la API publicada sin violaciones de la CSP.
- **Después de T6:** la primera publicación responde en `https://sistema-matricula.pages.dev`.
- **Después de T8:** se cumplen los 10 criterios de éxito de la spec.

## Fuera de este plan

Lo que la spec deja fuera de alcance: dominio propio, vistas previas, las e2e en la CI, monitoreo externo, cambios en la API, Dependabot y un *service worker*.

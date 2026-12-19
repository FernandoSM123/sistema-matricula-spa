# SPA — Sistema de Matrícula

Frontend web del sistema de matrícula de un instituto de cursos libres. Es una SPA en Angular 22 con Angular Material, que consume la API de [`sistema-matricula-api`](https://github.com/FernandoSM123/sistema-matricula-api).

## 1. Requisitos

- **Node 24 LTS.**
- **pnpm 12.21**, instalado con `npm install -g pnpm@12.21.0`. El campo `packageManager` del `package.json` avisa si la versión no coincide.
- **La API en marcha** en `http://localhost:5022`. Sus requisitos (.NET 10, PostgreSQL y smtp4dev) y cómo levantarla están en el [`README` de la API](https://github.com/FernandoSM123/sistema-matricula-api#readme).

## 2. Levantar el SPA junto a la API

1. Levantar la API, siguiendo la sección [Levantar el entorno](https://github.com/FernandoSM123/sistema-matricula-api#3-levantar-el-entorno) de su `README`. En Windows, `dev.cmd`, en la raíz de la API, abre smtp4dev y la API. Comprobar que responde en `http://localhost:5022/health`.
2. Instalar las dependencias del SPA, exactamente las del lockfile:

   ```bash
   pnpm install --frozen-lockfile
   ```

3. Levantar el servidor de desarrollo:

   ```bash
   pnpm start
   ```

4. Abrir `http://localhost:5173`. Ese es el origen que permite el CORS de la API en desarrollo (`Cors:OrigenesPermitidos` en su `appsettings.Development.json`); con otro puerto, el navegador rechaza las llamadas.

La URL de la API se configura en `src/environments/` (`apiUrl`): `environment.development.ts` apunta a la API local y `environment.ts`, el del build de producción, a la API publicada. Todo lo que va ahí llega al navegador, así que nunca lleva secretos.

## 3. Comandos

| Comando | Para qué |
|---|---|
| `pnpm install --frozen-lockfile` | Instalar exactamente lo del lockfile (al clonar o en CI) |
| `pnpm start` | Servidor de desarrollo en `http://localhost:5173` |
| `pnpm build` | Build de producción en `dist/`, con los presupuestos de tamaño |
| `pnpm test` | Pruebas unitarias (Vitest) en modo observador. Una sola pasada: `pnpm test --watch=false` |
| `pnpm lint` | ESLint, incluidas las reglas de dependencias entre carpetas |
| `pnpm format` | Formatear con Prettier |
| `pnpm format:check` | Revisar el formato sin cambiar archivos |
| `pnpm e2e` | Pruebas e2e (Playwright), con la API en marcha y con los datos de la seed (ver [Pruebas e2e](#4-pruebas-e2e)) |
| `pnpm e2e:ui` | Pruebas e2e en el modo UI: elegir una, verla correr y recorrer sus pasos |
| `pnpm e2e:report` | El reporte de la última corrida de las e2e |
| `pnpm audit` | Revisar las dependencias |

`pnpm api:types`, que regenera los tipos de la API desde su OpenAPI, llega con el módulo `nucleo`.

## 4. Pruebas e2e

Las pruebas e2e abren el SPA en un navegador real (Chromium) y recorren sus flujos contra la API de desarrollo. Están en `e2e/`; qué cubren y sus reglas, en `docs/arquitectura.md` §9.

**Preparar, una vez:**

1. La API en marcha con los datos de la seed (`TestData:Enabled` en sus user-secrets; ver [Datos de prueba](https://github.com/FernandoSM123/sistema-matricula-api#47-datos-de-prueba) en el `README` de la API).
2. La contraseña de las cuentas de prueba, la de `TestData:Password`, en `e2e/.env` (copiar `e2e/.env.example`), o en la variable de entorno `E2E_PASSWORD`. `e2e/.env` no se versiona. Sin comillas, salvo que la contraseña tenga `#`, espacios al principio o al final, o comillas dobles: entonces entre comillas simples.
   - Con ella entra también el propietario del sistema (el administrador inicial, con el correo de `AdminSeed:Correo` en la API), que la API crea con `AdminSeed:Password` y no con `TestData:Password`: en desarrollo, las dos claves deben llevar el mismo valor. Si no, las pruebas se detienen al empezar con un mensaje que lo explica (decisión 3 de `SPEC-20-modo-demo`).
   - Opcional: la de las cuentas de demostración, la de `Demo:Password` (con `Demo:Enabled` en la API), en `E2E_DEMO_PASSWORD`. Sin ella, `e2e/modo-demo.spec.ts` se salta.
3. El navegador de las pruebas:

   ```bash
   pnpm exec playwright install chromium   # y firefox o webkit, si se van a usar
   ```

**Correr:**

```bash
pnpm e2e                          # todas; arranca pnpm start si el SPA no está corriendo
pnpm e2e:ui                       # el modo UI: elegir una prueba y verla correr
pnpm e2e catalogos                # un archivo
pnpm e2e matricula.spec           # "matricula" y "sistema" solas coinciden con todas, por el nombre de la carpeta
pnpm e2e -g "registra un curso"   # una prueba por su nombre
pnpm e2e --headed                 # con el navegador visible
pnpm e2e --debug                  # paso a paso
pnpm e2e --project=firefox        # en otro navegador (también webkit)
pnpm e2e:report                   # el reporte: trace, captura y video de lo que falló
```

- **Cada prueba crea sus datos por la API,** con códigos únicos, así que la suite se repite sin volver a ejecutar la seed. La primera corrida registra una cuenta de estudiante y un profesor propios de las pruebas (`E2E_ESTUDIANTE` y `E2E_PROFESOR`, en `e2e/support/api-data.ts`), que después se reutilizan.
- **`@semilla`:** las pruebas que gastan algo de los datos de la seed, como el cambio obligatorio del estudiante que tiene una contraseña temporal, no corren por defecto. Se corren con `pnpm e2e --grep @semilla`, después de volver a ejecutar la seed ("Empezar de cero" en [Datos de prueba](https://github.com/FernandoSM123/sistema-matricula-api#47-datos-de-prueba), en el `README` de la API).
- **Límites de la API:** 10 inicios de sesión por minuto y 10 registros públicos cada 15 minutos. Una corrida usa unos 10 y 2. Si se alcanzan, las pruebas esperan lo que pide la API, así que dos corridas seguidas tardan más; más de unas 5 corridas en 15 minutos hacen fallar el registro de `V-05`, con un mensaje que dice cuánto esperar.
- **Un reintento:** la API de desarrollo a veces tarda varios segundos en responder, así que una prueba que falla se repite una vez. Si pasa, la salida la marca "flaky": conviene mirar su trace en el reporte si se repite.
- **`test-results/` y `playwright-report/`** guardan tokens y lo escrito en los formularios: no se versionan ni se comparten.

## 5. Antes de cerrar un módulo

```bash
pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build
pnpm audit
pnpm e2e                          # con la API en marcha y con los datos de la seed
```

Todo debe pasar, el build debe quedar dentro de los presupuestos, y `pnpm audit` debe quedar sin hallazgos: cualquier aviso deja en rojo el check `audit` y bloquea el merge ([Despliegue](#6-despliegue)). Después se revisan las vistas del módulo contra sus wireframes, con la API en marcha.

## 6. Despliegue

El SPA está publicado en **https://sistema-matricula.pages.dev** (Cloudflare Pages, plan gratuito) y usa la API publicada en `https://sistema-matricula-api.onrender.com`. El detalle y las decisiones están en [`specs/SPEC-21-despliegue.md`](specs/SPEC-21-despliegue.md).

```
GitHub (PR → main) ──► GitHub Actions: build-test ─┬─► deploy ─► Cloudflare Pages (sistema-matricula.pages.dev)
                                       audit ──────┘                 │ el navegador llama a
                                                                     ▼
                                     Cloudflare ─► Render (la API) ─► Neon (PostgreSQL)
                                                                  └─► Brevo (correo)
```

### 6.1. Qué hace la CI/CD (`.github/workflows/ci.yml`)

| Job | Cuándo | Qué hace |
|---|---|---|
| `build-test` | Cada PR hacia `main` y cada push a `main` | Node 24 y el pnpm de `packageManager`; `pnpm install --frozen-lockfile`, `format:check`, `lint`, `test --watch=false` y `build`. Sube la salida del build como artefacto `dist` (7 días) |
| `audit` | Igual que `build-test` | `pnpm audit`. Un aviso **bloquea** el merge y la publicación |
| `deploy` | Solo en un push a `main`, con los dos anteriores en verde | Publica **el mismo artefacto `dist`** con `cloudflare/wrangler-action` (Wrangler fijo) y verifica que `/` y `/oferta` responden `200` y que `/` sirve el `main-*.js` del build (reintenta hasta 2 minutos) |

`main` está protegida (ruleset `proteccion-main`): solo se cambia con un pull request, y `build-test` y `audit` deben pasar. Los cambios se trabajan en una rama, se abre el PR, se espera la CI en verde y se mezcla: la publicación es automática. Las pruebas e2e **no** corren en la CI: necesitan la API local con los datos de la seed y nunca van contra la publicada (ver [Antes de cerrar un módulo](#5-antes-de-cerrar-un-módulo)).

Si `audit` falla por un aviso nuevo, se fuerza la versión corregida en los `overrides` de `pnpm-workspace.yaml` (como `semver` y `vite`). Si el aviso no tiene corrección, se ignora en `auditConfig.ignoreGhsas` solo con la aprobación del propietario (decisión 8 de la spec).

**Secretos de GitHub** (*Settings → Secrets and variables → Actions*):

| Nombre | Valor |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Un token de Cloudflare (*My Profile → API Tokens → Create Custom Token*) con un solo permiso, **Account · Cloudflare Pages · Edit**, sobre la cuenta, sin filtro de IP y con vencimiento. Cuando vence, `deploy` falla con un error de autenticación: crear otro y reemplazar el secreto |
| `CLOUDFLARE_ACCOUNT_ID` | El id de la cuenta de Cloudflare (`wrangler whoami` o el panel) |

**Nunca** se ponen en el repositorio, que es público, ni en `src/environments/`, que llega al navegador.

### 6.2. Lo que se configura en el sitio (`public/_headers`)

Cloudflare Pages lee `_headers` de la salida del build:
- **Content Security Policy:** `script-src 'self'`, sin scripts en línea (el modo oscuro inicial está en `public/theme-init.js`, y `inlineCritical` está apagado en `angular.json`); `style-src 'self' 'unsafe-inline'`, por los estilos que inserta Angular; `connect-src` solo el sitio y la API publicada. Si la API cambia de origen, se cambia aquí y en `src/environments/environment.ts`.
- `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`.
- **Caché:** un año (`immutable`) para los archivos con hash (`main-*`, `chunk-*`, `polyfills-*`, `styles-*`); el resto, como `index.html`, se revalida en cada carga, así que una versión nueva llega al recargar.

Sin un `404.html` en la salida, Pages devuelve `index.html` para cualquier ruta que no sea un archivo: un enlace directo o una recarga abren la vista, y una ruta que no existe muestra `V-10`.

### 6.3. Montar el despliegue desde cero

1. **Cloudflare:** crear la cuenta y, en esta carpeta, el proyecto por carga directa (sin conectar el repositorio, para que no se publique dos veces):
   ```bash
   pnpm dlx wrangler@4.172.1 login
   pnpm dlx wrangler@4.172.1 pages project create sistema-matricula --production-branch=main
   ```
2. **GitHub:** los dos secretos de la tabla anterior y el ruleset de `main`: PR obligatorio con 0 aprobaciones y los checks `build-test` y `audit`. No exigir `deploy`, que en los PR queda *skipped*.
3. **Render (la API):** `Cors__AllowedOrigins__0=https://sistema-matricula.pages.dev`. Para probar en local la salida de producción contra la API publicada, agregar `Cors__AllowedOrigins__1=http://localhost:5173`.
4. **La primera publicación:** un push a `main` (mezclar un PR). Comprobar la oferta y el login del propietario en la URL publicada.

### 6.4. Operación

- **Ver las publicaciones:** Cloudflare → *Workers & Pages* → `sistema-matricula` → *Deployments*. Cada una tiene su propia URL (`https://<id>.sistema-matricula.pages.dev`).
- **Volver a una versión anterior:** en *Deployments*, el menú de la publicación → *Rollback*. Es inmediato; después, corregir en una rama y mezclar, y la siguiente publicación reemplaza al rollback.
- **Relanzar una publicación:** en GitHub, la corrida de `main` → *Re-run jobs*.
- **Probar la salida de producción en local** (con el origen `http://localhost:5173` en el CORS de Render y `pnpm start` detenido):
  ```bash
  pnpm build
  pnpm dlx wrangler@4.172.1 pages dev dist/sistema-matricula-spa/browser --port 5173
  ```

### 6.5. El arranque en frío de la API

La API se duerme tras 15 minutos sin tráfico y tarda cerca de un minuto en despertar. Por eso, en producción las peticiones esperan hasta **90 s** (30 s en desarrollo; `requestTimeout` en `src/environments/`), y si una petición a la API lleva más de **5 s** sin respuesta, aparece arriba de la vista el aviso "El servidor está tardando en responder. Si estuvo inactivo, puede tardar hasta un minuto.", que se quita solo.

## 7. Documentación

- **Qué hace el sistema:** [`docs/manual.md`](docs/manual.md), el manual para cualquier persona que quiera conocerlo: los roles, qué puede hacer cada uno en cada módulo y las preguntas frecuentes, sin nada técnico.
- **Qué construir:** `docs/requerimientos.md`, con las vistas, los requerimientos y las brechas con la API.
- **Cómo se ven las vistas:** `docs/wireframes/`.
- **Cómo construirlo:** `docs/arquitectura.md`.
- **Módulos y su avance:** `specs/mapa-modulos.md`, con una spec por módulo en `specs/` y sus tareas en `tasks/`.
- **Para agentes de IA:** `AGENTS.md`.

## 8. Licencia

Copyright (c) 2026 Fernando Sánchez Monge. Este proyecto se distribuye bajo la [PolyForm Noncommercial License 1.0.0](LICENSE.md): se puede ver, estudiar, modificar y usar con fines no comerciales. Cualquier uso comercial requiere el permiso previo y por escrito del autor.

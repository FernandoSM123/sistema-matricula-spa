# SPA — Sistema de Matrícula

Frontend web del sistema de matrícula de un instituto de cursos libres. Es una SPA en Angular 22 con Angular Material, que consume la API de [`sistema-matricula-api`](../sistema-matricula-api).

## Requisitos

- **Node 24 LTS.**
- **pnpm 12.21**, instalado con `npm install -g pnpm@12.21.0`. El campo `packageManager` del `package.json` avisa si la versión no coincide.
- **La API en marcha** en `http://localhost:5022`. Sus requisitos (.NET 10, PostgreSQL y smtp4dev) y cómo levantarla están en el [`README` de la API](../sistema-matricula-api/README.md).

Las dos carpetas deben quedar una al lado de la otra (`sistema-matricula-api` y `sistema-matricula-spa`), porque los documentos del SPA citan los de la API con rutas relativas.

## Levantar el SPA junto a la API

1. Levantar la API, siguiendo su `README`. En Windows, `dev.cmd`, en la raíz de la API, abre smtp4dev y la API. Comprobar que responde en `http://localhost:5022/health`.
2. Instalar las dependencias del SPA, exactamente las del lockfile:

   ```bash
   pnpm install --frozen-lockfile
   ```

3. Levantar el servidor de desarrollo:

   ```bash
   pnpm start
   ```

4. Abrir `http://localhost:5173`. Ese es el origen que permite el CORS de la API en desarrollo (`Cors:OrigenesPermitidos` en su `appsettings.Development.json`); con otro puerto, el navegador rechaza las llamadas.

La URL de la API se configura en `src/environments/` (`apiUrl`). Todo lo que va ahí llega al navegador, así que nunca lleva secretos.

## Comandos

| Comando | Para qué |
|---|---|
| `pnpm install --frozen-lockfile` | Instalar exactamente lo del lockfile (al clonar o en CI) |
| `pnpm start` | Servidor de desarrollo en `http://localhost:5173` |
| `pnpm build` | Build de producción en `dist/`, con los presupuestos de tamaño |
| `pnpm test` | Pruebas unitarias (Vitest) en modo observador. Una sola pasada: `pnpm test --watch=false` |
| `pnpm lint` | ESLint, incluidas las reglas de dependencias entre carpetas |
| `pnpm format` | Formatear con Prettier |
| `pnpm format:check` | Revisar el formato sin cambiar archivos |
| `pnpm e2e` | Pruebas e2e (Playwright), con la API en marcha y sembrada (ver "Pruebas e2e") |
| `pnpm e2e:ui` | Pruebas e2e en el modo UI: elegir una, verla correr y recorrer sus pasos |
| `pnpm e2e:report` | El reporte de la última corrida de las e2e |
| `pnpm audit` | Revisar las dependencias |

`pnpm api:types`, que regenera los tipos de la API desde su OpenAPI, llega con el módulo `nucleo`.

## Pruebas e2e

Las pruebas e2e abren el SPA en un navegador real (Chromium) y recorren sus flujos contra la API de desarrollo. Están en `e2e/`; qué cubren y sus reglas, en `docs/arquitectura.md` §9.

**Preparar, una vez:**

1. La API en marcha con los datos de prueba sembrados (`TestData:Enabled` en sus user-secrets; ver "Datos de prueba" en el [`README` de la API](../sistema-matricula-api/README.md)).
2. La contraseña de las cuentas de prueba, la de `TestData:Password`, en `e2e/.env` (copiar `e2e/.env.example`), o en la variable de entorno `E2E_PASSWORD`. `e2e/.env` no se versiona. Sin comillas, salvo que la contraseña tenga `#`, espacios al principio o al final, o comillas dobles: entonces entre comillas simples.
   - Con ella entra también `admin@instituto.local`, el propietario del sistema, que la API crea con `AdminSeed:Password` y no con `TestData:Password`: en desarrollo, las dos claves deben llevar el mismo valor. Si no, las pruebas se detienen al empezar con un mensaje que lo explica (decisión 3 de `SPEC-20-modo-demo`).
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

- **Cada prueba crea sus datos por la API,** con códigos únicos, así que la suite se repite sin volver a sembrar. La primera corrida registra una cuenta de estudiante (`e2e.estudiante@prueba.test`) y un profesor (`e2e.profesor@prueba.test`) propios de las pruebas, que después se reutilizan.
- **`@semilla`:** las pruebas que gastan algo de la siembra, como el cambio obligatorio de `estudiante2@prueba.test`, no corren por defecto. Se corren con `pnpm e2e --grep @semilla`, después de volver a sembrar ("Empezar de cero" en el `README` de la API).
- **Límites de la API:** 10 inicios de sesión por minuto y 10 registros públicos cada 15 minutos. Una corrida usa unos 10 y 2. Si se alcanzan, las pruebas esperan lo que pide la API, así que dos corridas seguidas tardan más; más de unas 5 corridas en 15 minutos hacen fallar el registro de `V-05`, con un mensaje que dice cuánto esperar.
- **Un reintento:** la API de desarrollo a veces tarda varios segundos en responder, así que una prueba que falla se repite una vez. Si pasa, la salida la marca "flaky": conviene mirar su trace en el reporte si se repite.
- **`test-results/` y `playwright-report/`** guardan tokens y lo escrito en los formularios: no se versionan ni se comparten.

## Antes de cerrar un módulo

```bash
pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build
pnpm audit
pnpm e2e                          # con la API en marcha y sembrada
```

Todo debe pasar, el build debe quedar dentro de los presupuestos, y un hallazgo alto o crítico de `pnpm audit` se resuelve o se anota con su justificación. Después se revisan las vistas del módulo contra sus wireframes, con la API en marcha.

## Documentación

- **Qué construir:** `docs/requerimientos.md`, con las vistas, los requerimientos y las brechas con la API.
- **Cómo se ven las vistas:** `docs/wireframes/`.
- **Cómo construirlo:** `docs/arquitectura.md`.
- **Módulos y su avance:** `specs/mapa-modulos.md`, con una spec por módulo en `specs/` y sus tareas en `tasks/`.
- **Para agentes de IA:** `AGENTS.md`.

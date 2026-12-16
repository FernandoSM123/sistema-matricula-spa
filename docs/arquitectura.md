# Arquitectura y buenas prácticas — SPA Sistema de Matrícula

> **Estado:** aprobado (2026-11-20). Modificado el 2026-12-16 en COR-SPA-05: `AppErrorHandler`, que ignora el aviso de `ResizeObserver` (§2.2). Modificado el 2026-12-16 en la spec `despliegue` T8: el despliegue en Cloudflare Pages y la CI/CD (§1, §3.1, §4.2, §4.5, §9 y §11). Modificado el 2026-12-16 en la spec `despliegue` T1: alineación con lo construido (§1, §2.2, §2.4, §2.6, §3.3, §4.5, §6.6, §8.1, §9, §10.3, §11.2 y §12). Modificado el 2026-12-16 en COR-SPA-04: `ActionFailure` sin reintento (§6.2). Modificado el 2026-12-14 en el módulo `modo-demo` T7: `proteccion` en la sesión, `canChange` y el cierre de sesión de una cuenta de demostración (§4.1 y §4.4). Modificado el 2026-12-11 en la spec `e2e` T8: las pruebas e2e con Playwright dejan de estar diferidas (§1, §2.2, §9, §10.4 y §11.2). Modificado el 2026-12-10 en el módulo `cambios-estado` T5: `cambios-estado-api.ts` (§2.2) y la ruta `/grupos/cambios-estado` de `V-39` (§2.4), por RF-61 de la API. Modificado el 2026-12-10 en la corrección `filtro-estado` T5: el parámetro `estado` en lugar de `incluirInactivos` (§2.2, §3.4, §6.2 y §10.1), por COR-07 de la API. Modificado el 2026-12-05 en la corrección `apariencia` T11: el modo claro y oscuro (§2.2, §2.7, §6.1, §6.3, §6.6, §8.3 y §9), con la paleta morada, sus tablas de contraste y los íconos nuevos. Modificado el 2026-11-26 en la corrección `sesiones` T5: la renovación de la sesión con el refresh token de la API (§2.2, §3.5, §4.1 a §4.3, §4.5 y §9). Modificado el 2026-11-24 en la corrección `nombres` T1: el dominio en español y lo técnico en inglés (§10.1), con los nombres nuevos en todo el documento. Modificado el 2026-11-23: B-05 resuelta en el backend (COR-02); se quita el comportamiento provisional del `429`. Modificado el 2026-11-23 en `fundacion` T1: versiones instaladas (§1), nombre del instituto (§6.6, §11.3) y commits por tarea (§10.3). Modificado el 2026-11-24 en `nucleo` T6: menú de la cuenta en diferido (§8.3). Modificado el 2026-11-24 en `nucleo` T4: precisiones de las guardas (§4.3). Modificado el 2026-11-24 en `nucleo` T3: `name` y `message` en `ErrorApi` (§3.5) y `terminar()` sin motivo (§4.2). Modificado el 2026-11-24 en `nucleo` T1: resultado de la primera generación de tipos (§3.2, B-06 y B-07, resueltas con COR-03) y, por la carga inicial, el adaptador de fechas y la duración de los avisos salen de `app.config.ts` (§6.1, §7.3). Spec: [SPEC-03-arquitectura.md](../specs/SPEC-03-arquitectura.md) · Tareas: [tasks/03-arquitectura/todo.md](../tasks/03-arquitectura/todo.md).

Este documento fija con qué y cómo se construye el frontend del sistema de matrícula: una SPA en Angular que consume la API de `../sistema-matricula-api`. **Qué** hace el frontend está en [`requerimientos.md`](requerimientos.md), y **cómo se ve cada vista**, en [`wireframes/`](wireframes/index.html). Aquí se citan sus códigos (`V-xx`, `RFF-xx`, `RUI-xx`) sin repetirlos.

Busca lo mismo que la [arquitectura del backend](../../sistema-matricula-api/docs/arquitectura.md): una arquitectura **simple, ordenada por funcionalidad y fácil de mantener, sin sobreingeniería**. Las reglas de negocio las valida la API; el frontend las muestra y, a lo sumo, las anticipa (§1.2 de los requerimientos).

**Contenido:**
1. [Stack](#1-stack)
2. [Arquitectura del código](#2-arquitectura-del-código)
3. [Integración con la API](#3-integración-con-la-api)
4. [Sesión y seguridad en el cliente](#4-sesión-y-seguridad-en-el-cliente)
5. [Formularios y validación](#5-formularios-y-validación)
6. [Componentes y estilo visual](#6-componentes-y-estilo-visual)
7. [Formatos, fechas y zona horaria](#7-formatos-fechas-y-zona-horaria)
8. [Buenas prácticas de Angular](#8-buenas-prácticas-de-angular)
9. [Pruebas](#9-pruebas)
10. [Convenciones](#10-convenciones)
11. [Comandos y configuración](#11-comandos-y-configuración)
12. [Orden de implementación](#12-orden-de-implementación)

---

## 1. Stack

Versiones verificadas el 2026-11-20 (`npm view` y una prueba desechable, T1 de la lista de tareas). Se instalan **exactas**, sin `^` ni `~` (§10). Todas las dependencias tienen licencia MIT, salvo TypeScript y Playwright (Apache-2.0).

**Versiones instaladas en `fundacion` (2026-11-23):** Angular 22.3.0, Vitest 5.1.1 y angular-eslint 22.8.0 tenían menos de una semana y `minimumReleaseAge` (§10.4) las rechaza. Por decisión del usuario se instalaron las anteriores, con más de una semana: Angular 22.2.6 (CLI y `@angular/build` 22.2.7), Material, CDK y el adaptador de date-fns 22.2.7, Vitest 5.1.0 y angular-eslint 22.7.0 (con ESLint 10.15.0, `@eslint/js` 10.0.1 y typescript-eslint 8.72.1, que pasó a 8.73.0 en `matricula` T1). Se sube a 22.3 con `ng update` en un módulo posterior, cuando cumpla la semana.

| Pieza | Elección | Por qué |
|---|---|---|
| Lenguaje | **TypeScript 6.0**, en modo estricto | Es la versión que pide Angular 22 (`>=6.0 <6.1`). La 7.0 ya salió, pero Angular 22 no la admite |
| Framework | **Angular 22.2** (22.3 más adelante, ver la nota de arriba): componentes standalone, sin `zone.js` (zoneless) | Elegido por el usuario. Trae incluidos lo que piden los requerimientos: router con guardas (§2.5), `HttpClient` con interceptores (RFF-03, RUI-03) y formularios con validación (RUI-06). Zoneless es el valor por defecto del CLI |
| Runtime de desarrollo | **Node 24 LTS** | Soporte largo. Angular 22 pide `^22.22.3`, `^24.15.0` o `>=26` |
| Gestor de paquetes | **pnpm 12.21**, fijado en `packageManager` del `package.json` | Elegido por el usuario. No ejecuta scripts de instalación que no estén autorizados, puede exigir una antigüedad mínima a las versiones nuevas, y su `node_modules` estricto impide importar lo que no está declarado (§10) |
| Build y servidor de desarrollo | **`@angular/build`**, el del CLI (esbuild y Vite) | El que trae el CLI. No hace falta configurar un bundler |
| Componentes | **Angular Material + CDK 22.2** | Elegido por el usuario. Oficiales y con las mismas versiones que Angular. Resuelven la accesibilidad de §6 (foco en las ventanas, teclado) y traen las piezas de los wireframes: tabla, paginador, ventanas, avisos temporales, selector de fecha que permite escribir, selector de hora y autocompletado |
| Estado | **Signals** (`signal`, `computed`, `linkedSignal`) en los componentes y en los servicios de `core` | El único estado compartido es la sesión. El resto es de cada vista |
| Lectura de datos | **`httpResource`** para las consultas (`GET`) y **`HttpClient`** para las acciones (`POST`, `PUT`, `DELETE`) | `httpResource` es estable desde Angular 22.0. Se vuelve a pedir solo cuando cambian sus parámetros (filtros, página) y expone el estado de la carga, que alimenta RUI-13 sin código repetido. RxJS 7.8 viene con Angular y se usa solo donde una API de Angular lo pide |
| Formularios | **Reactive Forms tipados** | Elegido por el usuario el 2026-11-20. Signal Forms también es estable desde la 22.0, pero Reactive Forms es más maduro y está probado con todos los controles de Material |
| Fechas en los selectores | **date-fns 4.4** con **`@angular/material-date-fns-adapter` 22.2**, extendido por un adaptador propio | Lee `dd/mm/aaaa` escrito a mano y rechaza fechas inválidas (RUI-15, verificado en T1). El adaptador propio formatea las horas con `Intl`, porque date-fns escribe "6:30 PM" o "6:30 p.m.", y RUI-17 pide "6:30 p. m." (§7) |
| Fechas para mostrar | **`Intl`** del navegador (`DateTimeFormat`, `NumberFormat`) con `es-CR` y `timeZone: 'America/Costa_Rica'` | Da la hora (RUI-16, RUI-17) y la moneda (RUI-18) en el formato pedido sin otra dependencia (§7) |
| Horario semanal | **FullCalendar 7.1** (`fullcalendar` y `@fullcalendar/angular` 7.1.5, con `temporal-polyfill` 1.0.8), solo para la grilla | Propuesto por el usuario. La vista `timeGridWeek` cubre la grilla de RFF-29 con bloques que se repiten cada semana. En pantallas angostas, el componente dibuja su propia lista por día, porque la lista de FullCalendar no cabe en 360 px (T1, §6) |
| Tipos de la API | **openapi-typescript 7.13**, solo en desarrollo | Genera los tipos de los DTO desde `/openapi/v1.json` (§3). Avisa que espera TypeScript 5, pero genera bien con TypeScript 6 (T1) |
| Pruebas | **Vitest 5.1** con **jsdom**, el corredor de `ng test` | El que trae el CLI. Las pruebas unitarias (§9) |
| Pruebas e2e | **`@playwright/test` 1.65.2** (Apache-2.0), con Chromium; Firefox y WebKit a pedido. **`@types/node` 24.19.4** (MIT) para el código de las pruebas | Agregadas en la spec `e2e` (`SPEC-19-e2e`, 2026-12-11, decisión del usuario): el SPA en un navegador real contra la API de desarrollo, con un modo UI para elegir una prueba y verla correr. La 1.66 tenía menos de una semana (§10.4). Solo en desarrollo: no llega al build (§9) |
| Calidad | **angular-eslint 22.7** (con ESLint y typescript-eslint) y **Prettier 3.10** | Lo estándar en Angular. Prettier ya viene con el CLI. ESLint también hace cumplir las dependencias entre carpetas (§2.3) |
| Idioma | `LOCALE_ID` `es-CR` con `registerLocaleData` | Un solo idioma (§1.3 de los requerimientos) |
| Navegadores | Los objetivos de compilación por defecto del CLI, sin un `.browserslistrc` propio | Los navegadores que soporta Angular incluyen las dos últimas versiones de Chrome, Edge, Firefox y Safari, en escritorio y en celular, que es lo que pide §6 de los requerimientos. `temporal-polyfill` cubre la API `Temporal` que FullCalendar necesita en los navegadores que aún no la traen. El primer módulo lo confirma en los cuatro navegadores |
| Publicación | **Cloudflare Pages** (plan gratuito), en `https://sistema-matricula.pages.dev`, por carga directa con **Wrangler** (`cloudflare/wrangler-action`, Wrangler 4.172.1 fijo) | Agregado en `SPEC-21-despliegue` (2026-12-16, decisión del usuario): sirve `index.html` para las rutas de la SPA sin configuración y define los encabezados en `_headers` (§4.5). Wrangler no es una dependencia del proyecto: lo instala la CI, o `pnpm dlx` en local |
| CI/CD | **GitHub Actions** (`.github/workflows/ci.yml`): `build-test`, `audit` y `deploy` | Como en la API (su `SPEC-16-despliegue`). Los detalles, en §11.4 |

**Lo que no se usa (para mantenerlo simple):**

| Pieza | Por qué no |
|---|---|
| NgRx, NgRx Signal Store u otra librería de estado | Solo la sesión es estado compartido, y un servicio con signals alcanza |
| NgModules y `zone.js` | Los componentes standalone y la detección de cambios zoneless son los valores por defecto de Angular 22 |
| Un cliente HTTP generado (NSwag, openapi-generator, orval) | Agrega mucho código generado y otra herramienta. Los clientes a mano son cortos y usan los tipos generados (§3) |
| Signal Forms | Decisión del usuario (fila "Formularios") |
| Tailwind, Bootstrap u otro framework CSS junto con Material | Dos sistemas de estilos que compiten. Material y sus variables cubren el estilo (§6) |
| Moment, Luxon o date-fns-tz | `Intl` resuelve la zona horaria y los formatos, y date-fns solo hace falta para los selectores |
| Una librería de tablas aparte | `mat-table` y `mat-paginator` alcanzan, porque la API pagina, filtra y ordena (RUI-10) |
| La vista de lista de FullCalendar | No cabe en 360 px; se reemplaza por una lista propia (T1) |
| SSR, hidratación o un framework encima de Angular | Es una SPA detrás de un inicio de sesión, sin necesidad de SEO |
| El sistema i18n de Angular (`@angular/localize`) | La interfaz es solo en español |
| Karma y Jasmine | El CLI usa Vitest |

---

## 2. Arquitectura del código

### 2.1 Resumen

El código se organiza en **cuatro carpetas** dentro de `src/app/`, con una regla clara de quién puede usar a quién (§2.3):

| Carpeta | Propósito | Habla con la API | Estado | Elementos |
|---|---|:---:|:---:|---|
| **`api/`** | El contrato con el backend | ✔ (es la única que usa `HttpClient`) | ✘ | Tipos generados, clientes por recurso, paginación y el error de la API (`ApiError`) |
| **`core/`** | Lo que existe una sola vez en la aplicación | ✔ vía `api/` | ✔ (la sesión) | Sesión, interceptores, guardas, layout de la aplicación, páginas del sistema y configuración |
| **`shared/`** | Piezas reutilizables que no conocen la API ni la sesión | ✘ | ✘ | Componentes del catálogo de los wireframes, formatos y utilidades de formularios |
| **`features/`** | Las vistas, agrupadas en áreas | ✔ vía `api/` | ✔ (de cada vista) | Una carpeta por área, cargada en diferido, con sus rutas y sus vistas |

**No hay una capa de "servicios de dominio" entre las vistas y la API.** Las reglas las aplica el backend. Un servicio extra solo repetiría los métodos de los clientes de `api/`, así que las vistas los usan directamente, como los servicios del backend usan `DbContext` sin repositorios (§2.1 de su arquitectura).

### 2.2 Detalle por carpeta

```
src/
  main.ts                       Arranque: bootstrapApplication(App, appConfig)
  environments/                 URL base de la API por entorno (§3, §11)
  app/
    app.ts                      Componente raíz: el layout y el <router-outlet>
    app.config.ts               Providers: los listeners globales de errores con AppErrorHandler, router, HttpClient con interceptores, API_URL, REQUEST_TIMEOUT, locale es-CR e íconos. El adaptador de fechas y las opciones de Material van en la ruta de cada área (§6.1)
    app.routes.ts               Una ruta por área, con carga diferida y guardas (§2.5)
    api/
    core/
    shared/
    features/
```

**`api/`**: el único lugar que conoce las URL y los DTO de la API.
- `schema.d.ts`: los tipos generados por openapi-typescript. **No se edita a mano** (§3).
- `models.ts`: alias legibles de los tipos generados, por ejemplo `export type GrupoResponse = components['schemas']['GrupoResponse']`. El resto del código importa de aquí, no del archivo generado.
- `pagination.ts`: `Page<T>` (`{ items, page, pageSize, totalCount }`) y los parámetros comunes (`page`, `pageSize`, `search` y `estado`, el `EstadoFilter` de los listados con activos e inactivos).
- `api-error.ts`: `ApiError`, el error ya interpretado: `status`, `code`, `detail`, `errors` por campo, `traceId` y `retryAfter` (§3).
- `api-url.ts`: el `InjectionToken` con la URL base, que `app.config.ts` toma de `environments/`.
- `http-context.ts`: `NO_SESSION`, la marca de las peticiones que no usan la sesión (la renovación, §4.2).
- Un cliente por recurso de la API: `auth-api.ts`, `me-api.ts`, `administradores-api.ts`, `estudiantes-api.ts`, `profesores-api.ts`, `usuarios-api.ts`, `cursos-api.ts`, `periodos-api.ts`, `aulas-api.ts`, `grupos-api.ts`, `cambios-estado-api.ts`, `matriculas-api.ts`, `oferta-api.ts`, `auditoria-api.ts` y `errores-api.ts`. Cada uno tiene un método por endpoint y devuelve tipos de `models.ts`. No tiene lógica ni estado.

**`core/`**: piezas que existen una sola vez. Las vistas usan sus servicios, pero no sus componentes.
- `session/`: `SessionService`, con la sesión como signal (token, refresh token, rol, nombre, cambio pendiente, la identidad de `GET /me` y su `proteccion`, §4.1) y su renovación. Es el único que lee y escribe `sessionStorage` (§4).
- `theme/`: `ThemeService`, el modo claro u oscuro como signal (RUI-24, corrección `apariencia`). Es el único que usa `localStorage`, con la clave `matricula.theme`. Arranca con el modo guardado o, sin él, con el del sistema operativo (`prefers-color-scheme`), que no se guarda; solo `toggle()` guarda. Pone la clase `sm-dark` en `<html>`, que activa la paleta oscura (§6.6). Si el navegador bloquea `localStorage`, el modo funciona sin recordarse.
- `http/`: los interceptores funcionales. `tokenInterceptor` agrega el token (y lo renueva antes si venció), y `errorInterceptor` convierte las respuestas de error en `ApiError` y maneja el `401` (renovando) y el `403 RN-24` (RFF-03, RUI-03).
- `guards/`: las guardas funcionales de la §2.5: sesión, invitado, rol, cambio pendiente y cambios sin guardar (§4).
- `layout/`: el encabezado, el menú por rol de la §2.3, el menú de la cuenta, el botón del modo (`ThemeToggle`, RUI-24) y el pie de página (RUI-23). Es el `Layout`, que en los wireframes se llama "marco".
- `pages/`: `V-09` Sin permiso y `V-10` Página no encontrada. Y el catálogo de componentes (`/componentes`, decisión 1 de `SPEC-08-componentes`): las piezas de `shared/ui` y `shared/forms` con datos de ejemplo, para revisarlas contra `docs/wireframes/componentes.html`. No pide sesión, ningún menú ni enlace lleva a él y se carga en diferido. Cada pieza nueva de `shared/` agrega ahí su ejemplo. El catálogo termina con la sección "Paleta" (las variables de §6.6 en el modo activo) y enlaza a la vista previa del inicio de sesión (`/vista-previa/login`, corrección `apariencia`), que queda como referencia del diseño de la card de acceso.
- `config/`: el locale, el adaptador de fechas propio (§7), las opciones por defecto de Material y `AppErrorHandler` (`app-error-handler.ts`, COR-SPA-05): el `ErrorHandler` de Angular, salvo el aviso `ResizeObserver loop completed with undelivered notifications` que el navegador emite cuando FullCalendar ajusta su tamaño, que se ignora. Solo cuando llega como evento `error` de la ventana sin error propio (el `ErrorEvent` en `cause`); cualquier otro error sigue al manejador de Angular.

**`shared/`**: piezas sin dependencias de la sesión ni de la API, que reciben todo por `input()` y avisan por `output()`.
- `ui/`: los componentes del catálogo de los wireframes (`docs/wireframes/componentes.html`): listado paginado, barra de filtros, confirmación, avisos, estados de contenido, etiqueta de estado, error de una acción y `WeeklySchedule` (§6).
- `formatting/`: los pipes de fecha, fecha y hora, hora, moneda y etiquetas de enums (RUI-15 a RUI-19, §7).
- `forms/`: los validadores de RUI-06, la función que aplica los errores del servidor a los campos (RUI-02) y el componente que muestra el error de un campo (§5).

**`features/`**: una carpeta por área (§2.4). Cada área tiene:
- `<area>.routes.ts`: sus rutas, con las guardas de rol de cada vista.
- Una carpeta por vista, con el componente de la vista (que carga sus datos) y, si hace falta, sus componentes internos.
- `index.ts`, solo si otra área la usa (§2.3): exporta lo que se comparte y nada más.

Además, unos pocos archivos sueltos en `features/`, fuera de las áreas, con funciones que usan varias de ellas (§2.3): `route-id.ts` (`toId`, el id de la ruta), `audit-link.ts` (el enlace a `V-36` de "Ver historial de cambios") y `uppercase.ts` (los códigos en mayúscula de los formularios).

**`e2e/`** (en la raíz, fuera de `src/`; spec `e2e`): las pruebas e2e de Playwright (§9). No importa nada de `src/`: los tipos de la API que usa se copian en `support/api.ts`, solo con los campos que necesita. Lo revisan ESLint y Prettier, y TypeScript con `tsconfig.e2e.json`.
```
playwright.config.ts            Navegadores, la URL del SPA, workers: 1, trace y video si falla, y pnpm start si el SPA no corre
e2e/
  .env.example                  E2E_PASSWORD (las cuentas de la siembra) y E2E_DEMO_PASSWORD (las de demostración, opcional). e2e/.env no se versiona
  global-setup.ts               Comprueba E2E_PASSWORD y la API, e inicia sesión una vez por rol (playwright/.auth/, no se versiona)
  support/
    api.ts                      apiFetch() y los tipos mínimos de la API
    session.ts                  Las sesiones por rol, escritas en sessionStorage antes de cargar la página
    fixtures.ts                 test con asAdministrador, asProfesor, asEstudiante y adminToken
    api-data.ts                 Los datos de cada prueba por la API: cursos, grupos, y la cuenta de estudiante y el profesor de las pruebas
    form-checks.ts              field(), chooseOption() y expectStableRowHeights() (§5.1)
    unique.ts                   Códigos únicos para los datos de las pruebas
  <flujo>.spec.ts               Una por flujo: acceso, permisos, oferta, catalogos, personas, grupos, matricula, cambios-estado, sistema, modo-demo y humo
```

### 2.3 Dependencias entre carpetas

```
app.routes ── import() diferido ──► features/<area> ──► features/matricula (index.ts)
                                      │    │    │
                                      │    │    └──────────────────► api/
                                      │    └──► shared/ ── tipos ──► api/
                                      └──► core/ ──► shared/ y api/
```

| Carpeta | Puede importar de |
|---|---|
| `api/` | Nada del SPA, solo de Angular |
| `shared/` | `api/`, **solo tipos** (`import type`) |
| `core/` | `api/` y `shared/` |
| `features/<area>` | `core/` (sus servicios y guardas), `shared/`, `api/`, los archivos sueltos de `features/` y el `index.ts` de otra área, solo según la tabla de §2.4 |
| `features/*.ts` (fuera de un área) | Lo mismo que un área, sin importar ninguna. Solo funciones de las rutas de las áreas que usan varias de ellas, como `toId` (`route-id.ts`, supuesto 1 de `SPEC-12-personas`) |
| `app.*` | `core/`, y las áreas solo con `import()` diferido |

- La dirección es una sola y sin ciclos: `shared` no conoce `core`, y `api` no conoce a nadie.
- **Navegar no es depender:** un `routerLink` a la vista de otra área no la importa. Las áreas se enlazan libremente; solo importan componentes de otra área cuando abren una de sus ventanas.
- Las reglas se hacen cumplir con ESLint (`no-restricted-imports` por carpeta, §10), no solo con la revisión.

### 2.4 Áreas

Las áreas siguen las secciones del catálogo de vistas (§3 de los requerimientos), así que cada vista se encuentra donde la define el documento de requerimientos. Cada vista pertenece a una sola área.

| Área | Vistas | Rutas | Roles | Importa de otra área |
|---|---|---|---|---|
| `acceso` | `V-02`, `V-03`, `V-04`, `V-05` | `/iniciar-sesion`, `/cambio-obligatorio`, `/olvido-contrasena`, `/registro` | Visitante; `V-03`, quien tiene un cambio pendiente | — |
| `oferta` | `V-01` | `/oferta` | Todos | `matricula` (`V-32`) |
| `cuenta` | `V-06`, `V-07`, `V-08` | `/mi-perfil`, `/cambiar-contrasena`, `/mis-datos-contacto` | Con sesión; `V-08`, solo el estudiante | — |
| `personas` | `V-11` a `V-19` | `/administradores`, `/estudiantes`, `/profesores`, cada una con `/nuevo`, `/:id` y `/:id/editar` | Administrador | `matricula` (`V-32`, `V-33` y el retiro, en `V-16`) |
| `catalogos` | `V-20` a `V-27` | `/cursos`, `/periodos`, `/aulas`, con `/nuevo`, `/:id` y `/:id/editar` según la vista | Según la vista (§3.5 de los requerimientos) | `matricula` (`V-32` desde `V-22`) |
| `grupos` | `V-28`, `V-29`, `V-30`, `V-39` | `/grupos`, `/grupos/nuevo`, `/grupos/cambios-estado`, `/grupos/:id`, `/grupos/:id/editar` | `V-28`, `V-29` y `V-39`, administrador; `V-30`, con sesión (RN-18) | `matricula` (`V-32` y el retiro de los inscritos, en `V-30`) |
| `matricula` | `V-31` a `V-35` | `/mis-matriculas`, `/mi-horario`, `/mis-grupos`. `V-32` y `V-33` son ventanas, sin ruta propia | Estudiante y profesor; las ventanas, también el administrador | — |
| `sistema` | `V-36`, `V-37`, `V-38` | `/auditoria`, `/errores`, `/errores/:id` | Administrador | — |
| `core/pages` | `V-09`, `V-10` | `/sin-permiso` y cualquier ruta desconocida (`**`). Además, `/componentes`: el catálogo de componentes, que no es una vista de los requerimientos (§2.2) | Todos | — |

En total son 39 vistas: 4 + 1 + 3 + 9 + 8 + 4 + 5 + 3 + 2.

- **`matricula` es la única área que se comparte**, porque sus ventanas (`V-32` Matricular, `V-33` Cambiar de grupo) y el retiro se abren desde vistas de otras áreas (§3.7 de los requerimientos y supuesto 2 de los wireframes). Su `index.ts` exporta esas ventanas (`EnrollDialog`, `ChangeGrupoDialog`), la acción de retiro (`WithdrawAction`), "Matricular" del administrador en `V-16` (`EnrollAction`) y las secciones que se repiten en vistas de otras áreas (decisión 1 de [`SPEC-15-matricula`](../specs/SPEC-15-matricula.md)): `MatriculaTable` (`V-31` y `V-16`), `ProfesorGrupos` (`V-35` y `V-19`), `HorarioSection` (`V-34`, `V-16` y `V-19`), `GrupoInscritos` (`V-30`) y `EnrollButton` (`V-01`, `V-22` y `V-30`). Las secciones reciben todo por entradas y no conocen la ruta en que están. Como `matricula` no importa de ninguna otra área, no hay ciclos.
- La ruta de inicio (`/`) lleva a la página de inicio del rol (§2.2 de los requerimientos): `/oferta` para el visitante, `/mis-matriculas` para el estudiante, `/mis-grupos` para el profesor y `/grupos` para el administrador.
- Los nombres de las rutas son definitivos desde aquí: los enlaces del menú (§2.3 de los requerimientos), las guardas y los avisos de RUI-04 los usan.

### 2.5 Carga diferida

- **Por área:** cada área se carga con `loadChildren: () => import('./features/<area>/<area>.routes')`. La carga inicial incluye solo `core` (layout, sesión, interceptores, guardas) y lo de Material que usa el marco.
- **Áreas sin un prefijo común** (`acceso` y `cuenta`, `acceso` T2): sus rutas (`/iniciar-sesion`, `/registro`…, `/mi-perfil`…) no comparten un primer segmento. En `app.routes.ts`, el área es una ruta con `matcher: firstSegmentIn(AREA_SEGMENTS.<area>)`, que acepta la dirección si su primer segmento está en la lista sin consumir ninguno, y sus rutas hijas resuelven la dirección completa. Así el área se descarga solo al abrir una de sus vistas; una ruta con `path: ''` y `loadChildren` la descargaría al buscar cualquier otra dirección. Una prueba comprueba que cada ruta del área está en la lista de su matcher.
- **Opciones de Material:** cada área registra `provideMaterialDefaults()` en los `providers` de su ruta raíz (`<area>.routes.ts`), para que los módulos de los campos, el paginador y el selector de fecha no entren en la carga inicial (§6.1).
- **Por rol:** las áreas de un solo rol (`personas`, `sistema`) se protegen con `canMatch`, no con `canActivate`. Así su código ni siquiera se descarga para los demás roles. Las áreas compartidas filtran por rol en cada ruta.
- **FullCalendar:** `WeeklySchedule` lo carga con `@defer`, y solo en pantallas anchas. Agrega unos 290 kB y su hoja de estilos, unos 16 kB (`grupos` T3), que solo se descargan en `V-16`, `V-19`, `V-27` y `V-34`, al mostrar la grilla. En pantallas angostas no se descarga. Lo que sí entra en la carga inicial son unos 5 kB de código de Angular que usa el envoltorio `@fullcalendar/angular` (el build pone ese código en los módulos de Angular que la carga inicial ya tiene).
- La meta concreta de la carga inicial y los presupuestos de tamaño se fijan en §8.

### 2.6 Flujo de una vista (ej. matricular desde la oferta)

El estudiante matricula un grupo desde `V-01` (RFF-30):

1. **Ruta.** `/oferta` carga en diferido el área `oferta`. Es pública: para el visitante no hay guarda, pero la vista sabe por `SessionService` si hay un estudiante con sesión.
2. **Carga de datos.** `OfertaList` crea un `httpResource` con `OfertaApi` a partir de los signals de los filtros y la página. Mientras carga, o si viene vacía o con un error, `ContentState` muestra el estado de RUI-13. Si hay un estudiante con sesión, un segundo recurso pide sus matrículas activas para marcar "Ya matriculado".
3. **Ventana.** "Matricular" es `EnrollButton`, importado del `index.ts` de `matricula`, que abre `EnrollDialog` (`V-32`) con `MatDialog`. La ventana recibe el id del grupo, lo pide (`GET /grupos/{id}`) y muestra el resumen.
4. **Acción.** "Matricular" de la ventana deshabilita el botón y muestra "Matriculando…" (RUI-08). La ventana llama a `MeApi.enroll(grupoId)`, que hace `POST /me/matriculas`.
5. **Interceptores.** `tokenInterceptor` agrega `Authorization: Bearer`. Si la respuesta es un error, `errorInterceptor` lo convierte en un `ApiError`. Si es un `401`, renueva la sesión y repite la petición; solo si no se puede renovar, lleva al inicio de sesión con la ruta de vuelta (RFF-03, §4.2). Si es un `403 RN-24`, lleva a `V-03` (RFF-02). Los demás errores siguen hasta la ventana.
6. **API.** Valida RN-01 a RN-06 y la concurrencia del cupo, y responde.
7. **Éxito (`201`).** La ventana se cierra, un aviso temporal confirma la matrícula (RUI-21) y la aplicación abre `V-31` (RFF-30).
8. **Rechazo (`409`).** La ventana sigue abierta y `ActionError` muestra el `detail` junto a la acción, con el título según el `code` (RFF-30). Con `CONCURRENCIA`, ofrece "Intentar de nuevo", que vuelve a cargar el grupo (RUI-04). Un `429`, un `500` o la falta de respuesta se muestran en el mismo lugar, como fija RUI-03 (§3).

Los componentes nunca usan `HttpClient` ni leen un `ProblemDetails` crudo: reciben tipos de `models.ts` y, si algo falla, un `ApiError`.

### 2.7 Convenciones de la arquitectura

- **Por funcionalidad, no por tipo:** las vistas de un área viven juntas; no hay carpetas globales `components/` ni `services/`.
- **Una vista, un componente de ruta:** el componente de la vista carga sus datos y maneja sus acciones. Sus componentes internos solo reciben datos por `input()` y avisan por `output()`.
- **Solo `api/` usa `HttpClient`**, solo `core/session/` usa `sessionStorage` y solo `core/theme/` usa `localStorage`. **Única excepción:** el script en línea del `<head>` de `src/index.html` lee `matricula.theme` (y, sin valor, `prefers-color-scheme`) y pone `sm-dark` antes del primer pintado, para que al cargar en modo oscuro no se vea un destello del claro. Solo lee, con las mismas reglas que `ThemeService`, dentro de un `try`, y no es un script externo (decisión 15 de `SPEC-14-apariencia`).
- **El estado de un listado vive en la URL:** los filtros y la página son parámetros de la ruta, de modo que recargar la página o volver atrás los conserva (RUI-11, §3).
- **No se reimplementan reglas de negocio.** La interfaz puede anticipar una regla para orientar, por ejemplo ocultando "Matricular" en un grupo sin cupo, pero la respuesta de la API es la que vale (§1.2 de los requerimientos).

---

## 3. Integración con la API

El contrato lo define la API (`/openapi/v1.json` y las specs del backend). Esta sección dice cómo lo consume el frontend. Todo vive en `api/` (§2.2), salvo los interceptores, que están en `core/http/`.

### 3.1 URL base y `HttpClient`

- **URL base por entorno** (§6 de los requerimientos, "Configuración por entorno"). Va en `src/environments/environment.ts` (producción) y `environment.development.ts` (desarrollo: `http://localhost:5022/api/v1`). El build elige uno con `fileReplacements`. `app.config.ts` la entrega con el token `API_URL`, y ningún otro archivo la escribe. En producción, `https://sistema-matricula-api.onrender.com/api/v1`, la API publicada en Render (`SPEC-21-despliegue`).
- **CORS:** en desarrollo, el SPA corre en `http://localhost:5173`, el origen que permite la API (§11). En producción, la API publicada permite `https://sistema-matricula.pages.dev` (`Cors__AllowedOrigins__0` en Render). No hay proxy de desarrollo.
- **`HttpClient`** se registra con `provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor]))`. Usa fetch por defecto; `withFetch()` está obsoleto en Angular 22 y no se agrega.
- **Tiempo de espera:** las peticiones a la API usan la opción `timeout` de `HttpClient` con el valor de `requestTimeout` del entorno: 30 segundos en desarrollo y 90 en producción, porque la API publicada tarda cerca de un minuto en despertar después de 15 minutos sin tráfico. `app.config.ts` lo entrega con el token `REQUEST_TIMEOUT` (`core/http/slow-requests.ts`, 30 s si no se configura). Si se agota, cuenta como "sin respuesta" (RUI-03, tabla de §3.5).

### 3.2 Tipos generados desde el OpenAPI

- **Generación:** `pnpm api:types` ejecuta `openapi-typescript http://localhost:5022/openapi/v1.json -o src/app/api/schema.d.ts` (§11). Necesita la API en marcha.
- **El archivo generado se versiona** en el repositorio y **no se edita a mano**. Así el build no depende de que la API esté en marcha, y cada cambio del contrato aparece como un diff en git.
- **Cuándo se regenera:**
  - Al crear el proyecto.
  - Antes de empezar un módulo que use endpoints nuevos.
  - Cuando el backend publica una corrección (`../sistema-matricula-api/correcciones/`).

  Si el diff cambia un tipo que ya se usa, el compilador marca los lugares afectados. Eso cumple "Compatibilidad con la API" (§6 de los requerimientos).
- **`models.ts`** da nombres legibles a los tipos generados (`export type CursoResponse = components['schemas']['CursoResponse']`). El resto del código importa de ahí.
- **Tipos de la API, tal como llegan:**
  - Los enums son uniones de textos (`'Abierto' | 'Cerrado' | …`); sus etiquetas legibles están en `shared/formatting` (RUI-19, §7).
  - Las fechas son textos: `DateOnly` llega como `'2026-03-05'`, `TimeOnly` como `'18:30:00'` y las marcas de tiempo, en ISO 8601 UTC.
  - **No se convierten a `Date` en los modelos.** Solo se convierten al mostrarlas (pipes) y en los formularios (§7).
- **Revisión de la primera generación (`nucleo` T1, 2026-11-24):** el OpenAPI declaraba los números como `integer | string` (B-06) y los enums como `integer` sin valores (B-07), porque el generador lee las opciones JSON HTTP de ASP.NET Core y el backend solo configuraba las de MVC. Las dos brechas se resolvieron en la API ([COR-03](../../sistema-matricula-api/correcciones/COR-03-contrato-openapi.md)), y los tipos generados quedan como `number` y uniones de textos, sin parchear el archivo generado. `api/models.spec.ts` lo comprueba con pruebas de tipos: si un cambio del contrato los vuelve a ensanchar, falla la compilación de las pruebas.

### 3.3 Clientes por recurso

Un cliente por recurso de la API (§2.2), sin lógica ni estado. Las **consultas** devuelven un `httpResource` y las **acciones**, un `Observable` de `HttpClient`:

```ts
// api/cursos-api.ts
@Injectable({ providedIn: 'root' })
export class CursosApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/cursos`;

  /** GET /cursos. Se llama desde un inicializador de campo del componente (contexto de inyección). */
  listResource(filters: () => CursosFilters) {
    return httpResource<Page<CursoResponse>>(() => ({ url: this.url, params: toParams(filters()) }));
  }

  create(body: CreateCursoRequest) {
    return this.http.post<CursoResponse>(this.url, body);
  }
}
```

- Los métodos de consulta terminan en `Resource` y reciben una función con los parámetros. Así el recurso se vuelve a pedir solo cuando cambian.
- **Las acciones se consumen con `await firstValueFrom(...)`** dentro de un `try/catch` que recibe un `ApiError` (§3.5). Así se lee en orden: enviar, esperar y presentar.
- `toParams()` (en `api/pagination.ts`) quita los valores vacíos y convierte los booleanos y los números a texto.
- Los endpoints "lo mío" (`/me/...`) están en `me-api.ts`, y el cliente nunca envía el id del usuario de la sesión (RN-18). `MeApi` tiene también la consulta de `GET /me` para las vistas (`profileResource()`), aunque `MeApi` está en la carga inicial porque la usa `SessionService`: el código de `httpResource` vive en `@angular/common/http`, un solo módulo que el build no divide entre chunks, así que entra en la carga inicial con el primer uso en cualquier vista, esté en el cliente que esté (`acceso` T7; en T1 se había separado en `ProfileApi` creyendo que lo evitaba).

### 3.4 Listados: paginación y filtros en la URL

- **La URL es el estado del listado** (RUI-11): búsqueda, filtros y página son parámetros de la ruta, con **los mismos nombres que la API** (`search`, `page`, `pageSize`, `estado` y los propios de cada listado). Los valores por defecto no van en la dirección (por ejemplo, `estado=Activos`). Por eso se conservan al volver atrás, al recargar y al compartir el enlace.
- El componente del listado recibe los parámetros como `input()` (con `withComponentInputBinding()` en el router), y el `httpResource` los usa. Aplicar un filtro es navegar a la misma ruta con otros parámetros. Al cambiar un filtro se vuelve a `page=1` (RUI-11).
- **Página:** 20 filas por defecto, con opciones de 10, 20 y 50 (RUI-10). La API admite hasta 100. El rango y el total ("21–40 de 134") salen de `page`, `pageSize` y `totalCount`.
- El listado paginado y la barra de filtros son componentes de `shared/ui` (§6). La vista solo declara las columnas y los filtros.
- La búsqueda se aplica con Enter o con "Buscar" (RUI-11). Los selectores con búsqueda de los formularios sí sugieren mientras se escribe, con un pequeño retardo para no pedir en cada tecla.

### 3.5 Errores de la API

`errorInterceptor` convierte toda respuesta de error en un **`ApiError`**. Los componentes nunca leen un `HttpErrorResponse` ni un `ProblemDetails` crudo (RUI-05):

```ts
// api/api-error.ts
export interface ApiError {
  name: 'ApiError';                 // con `message`, httpResource lo entrega tal cual, sin envolverlo (nucleo T3)
  message: string;                   // texto técnico ('HTTP 409 RN-39'); nunca se muestra (RUI-05)
  status: number;                    // 0 si no hubo respuesta
  code?: string;                     // 'RN-05', 'RF-47', 'CONCURRENCIA'… (extensión `code` del ProblemDetails)
  detail?: string;                   // mensaje para el usuario, ya en español (RUI-01)
  errors: Record<string, string[]>;  // errores por campo del 400 (RUI-02)
  traceId?: string;                  // código para reportar un 500 (RUI-03)
  retryAfter?: number;               // segundos del 429, del encabezado `Retry-After`
  data: Record<string, unknown>;     // otras extensiones, p. ej. `usuarioId` del 409 RN-39
}
```

**Quién maneja cada respuesta y cómo se presenta:**

| Respuesta | Quién la maneja | Presentación |
|---|---|---|
| `401` de una petición que llevaba token | `errorInterceptor` (global) | Renueva la sesión y repite la petición una vez. Si no se puede renovar, sesión terminada: descarta la sesión y abre `V-02` con el aviso y la ruta de vuelta (RFF-03, §4.2), con `endSession()` (`core/session/end-session.ts`), que también usa la desactivación de la propia cuenta (RFF-16) |
| `401` sin token (inicio de sesión) | `V-02` | Mensaje genérico, el `detail` (RFF-01) |
| `403` con `code: "RN-24"` | `errorInterceptor` | Abre `V-03` (RFF-02) |
| `403` con `code: "RN-29"` | `V-02` | Cuenta desactivada (RFF-01) |
| `403` sin `code` o con `RN-18`, al cargar una vista | La vista, con `ContentState` | Muestra `V-09` sin cambiar la dirección (`skipLocationChange`) |
| `403` sin `code` o con `RN-18`, en una acción | `ActionError` | El `detail` junto a la acción |
| `404` al cargar una vista | La vista, con `ContentState` | "El registro no existe", con el enlace al listado (§2.5 de los requerimientos) |
| `404` de un dato referenciado en un formulario | El formulario | El error en ese campo |
| `400` | El formulario, con `applyServerErrors()` | Cada mensaje en su campo, comparando los nombres sin distinguir mayúsculas (`Cedula` ↔ `cedula`); los que no tienen campo, arriba del formulario (RUI-02, §5) |
| `409` | `ActionError`, con las acciones que le pasa la vista | El `detail` destacado junto a la acción, más la acción adicional según el `code` (RUI-04): "Reactivar" (`RN-39`, con el id de `data`), la alternativa a eliminar (`RN-34`), el enlace a lo que lo impide (`RN-36`, `RN-37`), los enlaces de `RN-21` e "Intentar de nuevo" (`CONCURRENCIA`). `RF-09` y `RN-25` van al campo de la contraseña. Un `code` desconocido solo muestra el mensaje |
| `429` | `ActionError` | Con `retryAfter`: "Demasiados intentos. Intente de nuevo en N segundos", y el envío queda deshabilitado N segundos con cuenta regresiva (RUI-03). La API expone `Retry-After` por CORS desde COR-02. Si una respuesta llegara sin el encabezado, muestra el `detail` sin cuenta regresiva |
| `500` | `ActionError` en una acción; `ContentState` al cargar | "Ocurrió un error inesperado. Si el problema continúa, reporte este código: `<traceId>`", con el botón "Copiar" (RUI-03) |
| Sin respuesta (`status: 0`, sin conexión o tiempo agotado) | `ActionError` o `ContentState` | "No se pudo conectar con el servidor. Revise su conexión e intente de nuevo", con "Reintentar" (RUI-03) |

- **Solo los errores de la API** (`API_URL`) se convierten. Los de otras peticiones, como los íconos que descarga Material, siguen como `HttpErrorResponse`. `isApiError()` distingue un `ApiError` de otro error.
- **Regla general (RUI-01):** el texto es el `detail` de la API. El frontend solo pone textos propios donde la tabla lo indica: `500`, sin respuesta y el `429` con N.
- **Título del rechazo (RFF-30):** `ActionError` acepta un `heading`, el nombre corto del rechazo, en negrita arriba del `detail` y dentro de la misma alerta; `ConfirmService` lo recibe como `errorHeading`, una función del `ApiError`. Lo calcula la vista con el `code`: en `matricula`, `matriculaErrorHeading()` con la tabla de `SPEC-15-matricula` (punto 4). El `detail` sigue siendo el texto del error, y las filas de texto fijo (`429`, `500`, sin respuesta) no llevan título (supuesto 10 de `SPEC-15-matricula`).
- **Los errores de una acción se muestran junto a ella** (en el formulario o en la ventana) y nunca borran lo que el usuario escribió (RUI-01). Por eso los maneja el componente y no un aviso global. Los únicos que se manejan globalmente son el `401` con sesión y el `403 RN-24`, porque cambian de vista.

---

## 4. Sesión y seguridad en el cliente

### 4.1 La sesión

`SessionService` (`core/session/`) es el único estado compartido de la aplicación y el único que usa `sessionStorage` (§2.7).

| Dato | De dónde sale | Para qué |
|---|---|---|
| `accessToken` | Respuesta del login, de `cambio-obligatorio`, de `cambiar-contrasena` y de `refresh` (las cuatro devuelven un `TokenResponse`) | El encabezado `Authorization` |
| `expiraEn` | La misma respuesta | Saber si el token de acceso venció (15 minutos, RN-50) y renovarlo antes de enviar (§4.2) |
| `refreshToken` | La misma respuesta. `null` en el login con temporal (RN-52) | El cuerpo de `POST /auth/refresh` (RF-60) |
| `refreshExpiraEn` | La misma respuesta. `null` en el login con temporal. No cambia al renovar (RN-50) | El fin de la sesión: 8 horas desde el inicio de sesión (§4.3) |
| `rol` | La misma respuesta | Menú, rutas y página de inicio (§2.2 y §2.3 de los requerimientos) |
| `debeCambiarContrasena` | La misma respuesta | La guarda del cambio pendiente (RN-24) |
| `nombre` | `GET /me` (`datosPersonales`), después del login. Se conserva al renovar. `updateNombre()` lo cambia después de "Editar mis datos" (RFF-13) | El menú de la cuenta. Con un cambio pendiente, `GET /me` responde `403 RN-24`, así que `V-03` no lo muestra |
| `usuarioId`, `personaId` | `GET /me`, en la misma llamada que el nombre (decisión 1 de `SPEC-12-personas`). `null` hasta que responde, con un cambio pendiente o en una sesión guardada antes de que se guardaran | `isSelf(usuarioId)`: la marca "Usted" y la desactivación de la propia cuenta (`V-11`, `V-13`), y "Editar mis datos" del administrador (`V-06`, `V-12`) |
| `proteccion` | `GET /me`, en la misma llamada (RN-53, `SPEC-20-modo-demo`). `Ninguna` hasta que responde y en una sesión guardada antes de que existiera | `V-06` a `V-08` y el menú de la cuenta de una cuenta `Demo`; el aviso del cierre de sesión |

- **Guardado:** una sola clave (`matricula.session`) en **`sessionStorage`**, como JSON, con la marca `tabOpen` (pestaña duplicada, abajo). Al arrancar se lee, y si la sesión ya terminó, se descarta.
- **El fin de la sesión** es `refreshExpiraEn`, o `expiraEn` si no hay refresh token (temporal). Con el token de acceso vencido y la sesión vigente, la sesión sigue activa: `isActive()` es verdadero y la siguiente petición renueva el token.
- **Por qué `sessionStorage`** (decisión del usuario): sobrevive a recargar la página y se borra al cerrar la pestaña. Cada pestaña inicia su propia sesión. El refresh token va en el cuerpo de la petición, no en una cookie, justamente para mantener ese modelo (`SPEC-12-sesiones` de la API).
- **Riesgo aceptado:** un script inyectado (XSS) podría leer el token o el refresh token. Las medidas que lo mitigan están en §4.5. El refresh token solo sirve una vez (RN-51) y la sesión dura 8 horas como máximo.
- **Renovación (RF-60):** `refresh()` cambia el refresh token por un par nuevo y devuelve `'renewed'`, `'ended'` (la API respondió `401`, o no hay nada que renovar) o, si la renovación no está disponible (sin respuesta, `429`, `5xx`), el `ApiError` de la renovación. **Una sola renovación a la vez por pestaña:** las llamadas que llegan mientras tanto reciben la misma promesa, porque usar un refresh token ya reemplazado terminaría la sesión (RN-51). `refresh()` no descarta la sesión ni navega: lo deciden los interceptores (§4.2) y el cierre de sesión. Si la sesión terminó o se reemplazó mientras tanto, la respuesta se descarta.
- **Se descarta** al cerrar sesión (aunque `POST /auth/logout` falle, RFF-04), cuando la sesión no se puede renovar (RFF-03) y al arrancar con una sesión terminada.
- **Se reemplaza** con el par nuevo de `cambio-obligatorio` (RFF-02), de `cambiar-contrasena` (RFF-09) y de cada renovación.
- **Pestaña duplicada** (decisión 3 de `SPEC-07-sesiones`): al duplicar una pestaña, el navegador copia su `sessionStorage`, y las dos tendrían el mismo refresh token; la primera que renueva dejaría a la otra con uno ya reemplazado, y la API terminaría la sesión en las dos (RN-51). Por eso `tabOpen` vale `true` mientras la pestaña está abierta, `false` después de `pagehide` y `true` otra vez en `pageshow` desde el historial. Si al arrancar ya estaba en `true`, el almacenamiento es una copia: la pestaña empieza sin sesión y sin aviso. Una recarga pasa antes por `pagehide` y conserva la sesión.
- **Varias pestañas:** cerrar sesión en una invalida todas las sesiones de la cuenta en la API, así que las demás no pueden renovar y aplican RFF-03 en su siguiente petición. En una cuenta de demostración la API cierra solo esa sesión (RN-52): `logout()` navega con `aviso=sesion-cerrada-demo`, y `V-01` dice solo "Cerró sesión." (decisión 4 de `SPEC-20-modo-demo`).
- Los componentes leen la sesión con signals (`session.rol()`, `session.isActive()`), nunca de `sessionStorage`.

### 4.2 Interceptores

- **`tokenInterceptor`:**
  - Agrega `Authorization: Bearer <token>` **solo a las peticiones a `API_URL`**. El token nunca se envía a otro origen.
  - Las peticiones marcadas con `NO_SESSION` (`api/http-context.ts`) van sin token: la renovación es anónima y no debe esperar otra renovación.
  - Si el token de acceso venció según `expiraEn` (con un margen de 30 segundos) y la sesión tiene refresh token, primero espera `refresh()` y envía con el token nuevo. Si la renovación falla, envía igual, y la respuesta sigue el camino de siempre.
- **`errorInterceptor`:**
  - Convierte cada error en un `ApiError` (§3.5).
  - **`401` de una petición que llevaba token**, con la sesión todavía activa:
    - Llama a `refresh()`. Con `'renewed'`, **repite la petición una vez** con el token nuevo. Es seguro también en un `POST`: con `401`, la API no la ejecutó. La repetición lleva una marca en una copia de su `HttpContext`, y si vuelve a dar `401`, se aplica RFF-03 sin renovar otra vez.
    - Con `'ended'`: llama a `SessionService.end()`, que descarta la sesión, y navega a `/iniciar-sesion?volver=<ruta actual>&aviso=sesion-terminada` (RFF-03).
    - Si la renovación no está disponible: no descarta la sesión ni navega. La petición falla con el error de la renovación, que el componente presenta según §3.5, y la siguiente petición intenta renovar de nuevo.
  - Un `401` sin token es una credencial inválida (lo maneja `V-02`) o el rechazo de la renovación (lo resuelve `refresh()`).
  - **`403 RN-24`:** navega a `/cambio-obligatorio`.
  - Si varias peticiones fallan con `401` a la vez, se hace una sola renovación. Si no se puede renovar, solo la primera navega.
  - **El aviso de las peticiones lentas** (`SPEC-21-despliegue`): cada petición a la API, también la renovación y la repetición de un `401`, pasa por `SlowRequests` (`core/http/slow-requests.ts`). Si a los 5 s sigue sin respuesta, cuenta como lenta hasta que responda, falle o se cancele. Mientras haya alguna, `SlowServerNotice` (`core/layout/slow-server-notice/`), arriba del contenido de `main` en el layout y pegado arriba al desplazarse, muestra "El servidor está tardando en responder. Si estuvo inactivo, puede tardar hasta un minuto." con `role="status"`. No bloquea la vista ni reemplaza los estados de carga (RUI-13).- **La ruta de vuelta (`volver`)** solo se acepta si es una ruta interna (empieza con `/` y no con `//`). Así nadie puede usar el enlace de inicio de sesión para redirigir a otro sitio. Después del login se usa solo si el rol puede abrir esa ruta (RFF-01).

### 4.3 Guardas (§2.5 de los requerimientos)

Funciones en `core/guards/`, una por regla:

| Situación (§2.5) | Guarda | Dónde | Resultado |
|---|---|---|---|
| Sin sesión, o con la sesión terminada según `refreshExpiraEn` (o `expiraEn` sin refresh token), entra a una vista protegida | `authGuard` | Todas las rutas protegidas | `/iniciar-sesion?volver=<ruta>`. Si estaba terminada, con el aviso de RFF-03. Con solo el token de acceso vencido, deja pasar: la siguiente petición lo renueva |
| Con sesión, entra al inicio de sesión, al registro o al olvido | `guestGuard` | `V-02`, `V-04`, `V-05` | Página de inicio del rol |
| Con un cambio de contraseña pendiente (RN-24) | `authGuard` (lo revisa después de la sesión) | Todas las rutas protegidas, menos `V-03` | `/cambio-obligatorio` |
| Entra a `V-03` sin un cambio pendiente | `passwordChangeGuard` | `V-03` | Página de inicio del rol |
| Con sesión, entra a una vista de otro rol | `rolGuard(...roles)` | Como `canMatch` en las áreas de un solo rol (§2.5) y como `canActivate` en las vistas | `/sin-permiso` (`V-09`) |
| La API responde `401` durante el uso | — (`errorInterceptor`) | — | Renueva y repite; si no se puede, RFF-03 (§4.2) |
| La dirección no existe | Ruta `**` | `app.routes.ts` | `V-10` |
| El registro no existe (`404`) | — (la vista) | — | §3.5 |
| Sale de un formulario con cambios sin guardar (RUI-09) | `unsavedChangesGuard` | `canDeactivate` de los formularios | Confirmación "¿Descartar los cambios?" (RUI-07). No pregunta si la salida es porque la sesión terminó (RFF-03) o se cerró (RFF-04) |

- **`rolGuard` aplica primero la regla de `authGuard`** (sin sesión, terminada o con un cambio pendiente), así sirve sola como `canMatch` de un área de un solo rol. Las dos toman `volver` de la navegación en curso (`router.currentNavigation()`), porque `canMatch` no recibe el `RouterStateSnapshot`, y así conservan los parámetros de la dirección (`nucleo` T4).
- **La vuelta después de iniciar sesión** (RFF-01, supuesto 2 de `SPEC-09-acceso`): `V-02` y `V-03` abren `volver` con `state: AFTER_LOGIN_STATE` (`core/guards/after-login.ts`). Si el rol no puede abrir esa ruta, `rolGuard` ve la marca en la navegación en curso y lleva a la página de inicio del rol en lugar de `V-09`. La marca solo vale para esa navegación. Así el inicio de sesión no necesita conocer los roles de cada ruta, que en las áreas diferidas no están disponibles hasta cargarlas.
- **El aviso de sesión terminada** solo aparece si la sesión termina durante el uso. Al arrancar, una sesión terminada o copiada de otra pestaña se descarta sin aviso (§4.1).
- **Inicio (`/`):** una función de redirección envía a la página de inicio del rol, o a `/oferta` sin sesión (§2.2 de los requerimientos).
- `unsavedChangesGuard` funciona con cualquier componente que implemente `HasUnsavedChanges` (`hasUnsavedChanges(): boolean`). Deja salir sin preguntar si `SessionService.ended()` es verdadero **y** la navegación es la del fin de la sesión (`aviso=sesion-terminada` o `aviso=sesion-cerrada`). Solo `ended()` no alcanza, porque sigue en `true` hasta el siguiente inicio de sesión, y un visitante que cerró sesión y llena el registro sí debe recibir la pregunta (`componentes` T4). El cierre de sesión tampoco pregunta: la sesión ya se descartó antes de navegar.

### 4.4 Lo que se muestra según el rol

- El menú sale de una sola lista de opciones (`ruta`, `etiqueta`, `roles`) en `core/layout/`, que sigue §2.3 de los requerimientos. Solo se muestran las opciones del rol.
- Las acciones dentro de una vista se muestran con `@if` según el rol y el estado del registro (por ejemplo, las acciones de `V-30` según el estado del grupo, RFF-25). **Es solo una ayuda:** la API valida todos los permisos, y si rechaza, se aplica §3.5 (§6 de los requerimientos, "Seguridad en el cliente").
- **Cuentas protegidas (RN-53):** `session.canChange(cuenta)` decide con el `proteccion` de la respuesta y la identidad de la sesión: `Ninguna`, sí; `Propietario`, solo si es la propia cuenta (`isSelf`); `Demo`, nunca. Las vistas de personas (`V-11` a `V-19`) ocultan las acciones de cuenta cuando es falso, con la marca de `StatusBadge` (`kind="marca"`, "Demo" o "Propietario") y la nota de `features/personas/protected-note.ts`; los formularios muestran la nota en lugar del formulario. `V-06` a `V-08` usan el `proteccion` de su propio `GET /me`. También es solo una ayuda: un `409 RN-53` que llegue igual se muestra según §3.5.

### 4.5 Reglas de seguridad

- **Contraseñas** (§6 de los requerimientos y `AGENTS.md`):
  - Solo existen en el control del formulario que las pide.
  - No se copian a signals, servicios, almacenamiento ni registros.
  - El formulario se limpia después de enviarlas.
  - Los campos usan `autocomplete="current-password"` o `"new-password"`, y el botón "Mostrar" solo cambia el `type` del campo.
- **El token y el refresh token** nunca van en la dirección ni se escriben en la consola. El refresh token solo sale en el cuerpo de `POST /auth/refresh`. **No hay `console.*` en el código de la aplicación** (regla de ESLint, §10).
- **Contra XSS:**
  - Nunca se usa `innerHTML` con datos de la API ni `bypassSecurityTrust*`, salvo la excepción de los íconos (§6.6). Angular escapa las interpolaciones por defecto.
  - No se cargan scripts de terceros ni de CDN (§6).
  - En producción, **Content Security Policy** en `public/_headers` (`SPEC-21-despliegue`), que Cloudflare Pages lee de la salida del build: `default-src 'self'`; `script-src 'self'`, sin scripts en línea (el modo oscuro inicial está en `public/theme-init.js`, cargado sin `defer`, y `inlineCritical: false` en la configuración de producción de `angular.json`); `style-src 'self' 'unsafe-inline'`, porque Angular inserta los estilos de los componentes en `<style>` y Material y FullCalendar usan el atributo `style`; `connect-src 'self'` y el origen de la API; `img-src 'self' data:`; `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` y `frame-ancestors 'none'`. Un script en línea nuevo en `index.html` o un origen nuevo de la API piden cambiarla.
  - Con la CSP van `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy` sin cámara, micrófono ni ubicación, y la caché: un año (`immutable`) para los archivos con hash del build y revalidación en cada carga para el resto, como `index.html`.
- **HTTPS en producción** para el SPA y la API (§6 de los requerimientos).

## 5. Formularios y validación

Los formularios usan **Reactive Forms tipados** (§1) con los controles de Material. La validación del cliente **avisa antes de enviar**, pero la que decide es la de la API (RUI-06, §1.2 de los requerimientos).

### 5.1 Estructura de un formulario

- El formulario se arma con `inject(NonNullableFormBuilder).group({...})`, así que sus tipos salen de los controles y `reset()` vuelve a los valores iniciales.
- **Formulario y DTO son cosas distintas.** Una función `toRequest(form.getRawValue())` en la carpeta de la vista arma el DTO de la API:
  - Quita los espacios de los extremos.
  - Convierte un opcional vacío en `null`.
  - Convierte las fechas a `'yyyy-MM-dd'` y las horas a `'HH:mm:ss'` (§7).

  La función inversa, `toForm(response)`, llena el formulario de edición.
- **Controles:**
  - Campos de texto: `mat-form-field` con apariencia `outline` y `mat-label` siempre visible; nunca solo un placeholder (§6 de los requerimientos).
  - Fechas: `mat-datepicker`. Horas: `mat-timepicker` con un intervalo de 15 minutos (§7).
  - Listas cortas: `mat-select`. Selectores con búsqueda: `SearchSelect` (§6).
- **Disposición** (decidida por el usuario al revisar `componentes` T5, como en los wireframes):
  - **Cada campo de texto** (`input` de texto, correo o teléfono, y `textarea`) lleva al final una "x" que borra lo escrito: `<sm-clear-button matSuffix [control]="form.controls.nombre" label="Nombre" />` (`shared/ui`, con `MatSuffix` en los `imports`). Aparece solo con texto y con el control habilitado, se anuncia como "Borrar <campo>" y devuelve el foco al campo. No la llevan las contraseñas (ya tienen "Mostrar"), las fechas (tienen el calendario), los números ni los `mat-select` (decisión del usuario, 2026-12-01).
  - El formulario ocupa todo el ancho del contenido, con 24 px a los lados (16 px en celular), no una columna angosta centrada. **Ese margen lo da `main` del layout** (`core/layout/layout.scss`): las vistas no ponen padding en su contenedor (`.page`), o el margen se duplica (pasó en todas las vistas hasta el 2026-12-01). Las vistas angostas del wireframe (`V-02`, `V-03`…) son la excepción.
  - Los campos van en una grilla (`repeat(auto-fit, minmax(16rem, 1fr))`) con 16 px entre filas y columnas: con `subscriptSizing: 'dynamic'` el campo no reserva lugar para el error, así que la separación la da la grilla.
  - `align-items: start` en la grilla, para que el error de un campo no estire los demás de su fila.

### 5.2 Validadores (RUI-06)

En `shared/forms/`. Los límites viven en un solo archivo, `limits.ts`, con un comentario que cita el validador del backend del que salen:

| Dato | Validación en el cliente |
|---|---|
| Cédula | `required`, `maxLength(20)` y `cedula` (el patrón `^[A-Za-z0-9-]+$`) |
| Nombre, apellidos, especialidad | `required` (salvo la especialidad) y `maxLength(100)` |
| Teléfono | `required` y `telefono` (el patrón `^[0-9 +-]{8,20}$`) |
| Correo | `required`, `email` y `maxLength(256)` |
| Contraseña nueva | `passwordPolicy`: al menos 8 caracteres, una mayúscula y un número (RN-26), hasta 128. Y `fieldsMatch('contrasena', 'confirmacion')` en el grupo (RN-25) |
| Dirección | `maxLength(250)` |
| Fecha de nacimiento | `notFutureDate` y `minDate(1900-01-01)` |
| Fecha de contratación | `minDate(1900-01-01)` |
| Curso | Código hasta 20, nombre hasta 150, descripción hasta 1000, `greaterThan(0)` en la duración, `min(0)` en el costo y nivel `required` |
| Aula | Código hasta 20, ubicación hasta 150 y `greaterThan(0)` en la capacidad |
| Periodo | Nombre hasta 50, las cinco fechas `required` y `periodoDates` en el grupo (RN-16) |
| Grupo | NRC hasta 10, `greaterThan(0)` en el cupo y el aula según la modalidad, como validador del grupo (supuesto 2 de `SPEC-06-grupos`) |
| Bloque de horario | Día `required` y `endAfterStart` en el grupo (RN-15) |

- Cada validador devuelve un error con nombre, y los mensajes están en un solo mapa de `shared/forms/messages.ts`, con trato de usted (RUI-22) y la redacción de los validadores del backend. Por ejemplo: `passwordPolicy` → "Use al menos 8 caracteres, con una mayúscula y un número". La cédula y el teléfono usan validadores propios (`cedula`, `telefono`) en lugar de `Validators.pattern`, para que cada uno tenga su mensaje. `errorMessage(errors, field)` da el mensaje del primer error; `field` es el dato con su artículo, para "Indique la cédula." (`componentes` T2).
- **Cuándo se muestran:** al salir del campo o al intentar enviar, no mientras se escribe (RUI-06). Es lo que hace `mat-error` por defecto (el control debe estar tocado o el formulario, enviado). Los obligatorios llevan la marca de Material en la etiqueta.
- **Errores del grupo** (`fieldsMatch`, `endAfterStart`): el validador deja el error en el grupo, y se muestra en el campo que corresponde (la confirmación, la hora de fin) con `groupErrorMatcher(error)` como `errorStateMatcher` del campo y `groupError` en su `FieldError` (`componentes` T5).

### 5.3 Errores del servidor

- **`applyServerErrors(form, error)`** recorre `error.errors` (RUI-02):
  - Busca cada clave en los controles **sin distinguir mayúsculas** (`Cedula` ↔ `cedula`). También acepta rutas con punto, como `Horarios.HoraFin`.
  - Marca el control con el error `server` (el primer mensaje) y lo da por tocado.
  - Devuelve los mensajes que no encontraron campo, que `FormErrors` muestra arriba del formulario.
- **Los `409` que van a un campo** (`RF-09` y `RN-25`, RUI-04) usan la misma función, con un mapa `code → campo` que define la vista.
- El error `server` desaparece cuando el usuario cambia ese campo, porque Angular vuelve a validar y no lo conserva.
- **Nada de esto borra lo escrito** (RUI-01).

### 5.4 Envío

```ts
protected readonly submitting = signal(false);

protected async save() {
  if (this.form.invalid) { this.form.markAllAsTouched(); focusFirstError(this.element); return; }
  this.submitting.set(true);                                  // RUI-08: botón deshabilitado y con indicador
  try {
    await firstValueFrom(this.cursosApi.create(toRequest(this.form.getRawValue())));
    this.form.markAsPristine();                             // la guarda de RUI-09 ya no pregunta
    this.notifications.success('Curso registrado');                  // RUI-21
    await this.router.navigate(['/cursos', ...]);
  } catch (e) {
    this.error.set(e as ApiError);                          // §3.5: campo, arriba del formulario o ActionError
    applyServerErrors(this.form, e as ApiError);
  } finally {
    this.submitting.set(false);
  }
}
```

- **Si es inválido no se envía:** se marcan los errores y el foco va al primer campo con error, para el teclado y los lectores de pantalla.
- **`SubmitButton`** (de `shared/ui`) muestra el indicador de trabajo y se deshabilita mientras `submitting()` es verdadero, o durante la espera de un `429` (§3.5).
- **Guardar no pide confirmación** (RUI-07). Las acciones que sí la piden (por ejemplo, cambiar el correo, RFF-13) llaman primero a `ConfirmService.confirm()` (§6).

### 5.5 Cambios sin guardar (RUI-09)

- Los componentes de formulario implementan `HasUnsavedChanges` con `hasUnsavedChanges = () => this.form.dirty`, y su ruta usa `unsavedChangesGuard` (§4.3). Al guardar se llama a `markAsPristine()`, así que salir después no pregunta.
- Si el usuario recarga o cierra la pestaña con cambios, el formulario activa el aviso nativo del navegador (`beforeunload`) con `warnBeforeUnload(() => this.hasUnsavedChanges())` de `shared/forms`, en su constructor. Su texto lo pone el navegador.
- Si la sesión terminó (RFF-03), no se pregunta: `unsavedChangesGuard` deja salir (§4.3).

---

## 6. Componentes y estilo visual

### 6.1 Angular Material

- **Se usan sus controles directamente** en las vistas: campos, `mat-select`, `mat-datepicker`, `mat-timepicker`, `mat-autocomplete`, botones, casillas, pestañas y menús. **Los patrones que se repiten** (listado, filtros, confirmación, avisos, estados) se envuelven en componentes de `shared/ui`, para que cada vista no los arme a su manera (punto 2 de `SPEC-02-wireframes`).
- **Opciones por defecto** en `core/config/`:
  - Campos: `MAT_FORM_FIELD_DEFAULT_OPTIONS` con `appearance: 'outline'` y `subscriptSizing: 'dynamic'`.
  - **Densidad -1** en el tema (`src/styles/_theme.scss`; decisión del usuario, 2026-12-01, después de probar -2 en el catálogo de componentes): campos de 52 px de alto y botones de 36 px, en lugar de 56 y 40. Las zonas para tocar siguen sobre 24 px (WCAG 2.5.8). Agrega unos 2 kB de CSS a la carga inicial.
  - **El modo** (corrección `apariencia`): el tema usa `theme-type: color-scheme`, y `<html>` lleva `color-scheme: light`, o `dark` con la clase `sm-dark`. Así Material toma la versión oscura de sus tokens con `light-dark()`, y los controles del navegador (barras de desplazamiento, autocompletado) siguen al modo. Los tokens que importan apuntan a la paleta propia (§6.6).
  - **Menús** (`mat.menu-overrides` en el tema): texto de 13 px con el peso normal, íconos de 18 px, opciones de 40 px y el fondo `--sm-menu-bg` (§6.2, §6.6).
  - Avisos temporales: duran 5 segundos.
  - Textos en español: `MatPaginatorIntl` ("Filas por página" y el rango "21–40 de 134", RUI-10) y `MatDatepickerIntl`.
- **Dónde se registran** (decisión del usuario, `fundacion` T6):
  - En `app.config.ts` no va ninguna opción de Material (`nucleo` T1). Hasta entonces, `provideMaterial()` fijaba ahí la duración de los avisos, pero importar el token `MAT_SNACK_BAR_DEFAULT_OPTIONS` metía todo el módulo de avisos (con overlay y botones) en la carga inicial: 129 kB, medido. **La duración de 5 segundos la fija `NotificationService`** (`componentes`) en cada aviso. No puede ir en la ruta de cada área, porque `MatSnackBar` vive en la raíz y lee sus opciones de ahí.
  - `provideMaterialDefaults()` (`core/config/material-defaults.ts`): los campos, el paginador, el selector de fecha y el adaptador de fechas (§7.3). **Cada área lo registra en los `providers` de su ruta diferida** (§2.5), y nada de la carga inicial importa ese archivo. Si la raíz importara `MatDatepickerIntl` o `MAT_FORM_FIELD_DEFAULT_OPTIONS`, el primer uso de esos controles en una vista diferida metería sus módulos completos en un chunk compartido de la carga inicial: medido en `fundacion`, 708 kB contra 500 kB.
- **El layout** (`core/layout/`): el botón del modo (`ThemeToggle`, RUI-24) va en la barra del visitante, al final, y del cambio pendiente, antes de "Cerrar sesión"; con rol, el modo es un interruptor del menú de la cuenta (decisión del usuario, 2026-12-07). El botón se carga con `@defer (on idle)`, porque `MatTooltip` arrastra el overlay del CDK, y mientras tanto la barra muestra el mismo botón sin el tooltip (§8.3). Cada opción del menú lateral lleva al inicio su ícono (`icon` en `nav-items.ts`, decorativo, de 20 px; decisión del usuario, 2026-12-01). En pantalla ancha (desde 960 px), con sesión o sin ella, el nombre del sistema lleva antes un birrete (`school`, decorativo; decisión del usuario, 2026-12-07). Usa `mat-toolbar` para la barra superior, `mat-sidenav` para el menú y `mat-menu` para el menú de la cuenta. **El menú de la cuenta** (decisión del usuario, 2026-12-07): en la barra, un botón de contorno compacto (40 px de alto) con el avatar, una flecha que gira con el menú abierto y el tooltip "Menú de usuario". El menú empieza con el nombre en negrita y el rol más chico, y sigue, tras un divisor, con Mi perfil, Cambiar contraseña, el interruptor "Modo oscuro" (`menuitemcheckbox`, con un interruptor propio de CSS, solo visual, y que no cierra el menú) y Cerrar sesión; cada opción lleva su ícono. El menú es lateral fijo desde 960 px y plegable por debajo (wireframes). **Solo el contenido se desplaza** (decisión del usuario, 2026-12-04): el layout ocupa el alto de la ventana (`100dvh`), y la barra superior con el menú de la cuenta y el menú lateral quedan quietos; se desplaza `mat-sidenav-content`, que lleva la vista y, al final, el pie, que así sigue sin quedar fijo (RUI-23). Como el router no desplaza ese contenedor, `Layout` lo devuelve arriba al cambiar de vista; no lo mueve si solo cambia la query (filtros y página) ni con un `#fragmento`, que la vista resuelve con el foco.

### 6.2 Componentes del catálogo de los wireframes

Cada componente de `docs/wireframes/componentes.html` tiene su pieza:

| # | Componente | Pieza | Reglas |
|---|---|---|---|
| 1 | Listado paginado | `PaginatedList` (`shared/ui`): `mat-table` y `mat-paginator`. Por debajo de 600 px dibuja tarjetas con las mismas columnas: la columna principal encabeza la tarjeta y las demás llevan su rótulo. Las columnas se declaran una sola vez en la vista, como `<ng-template [smColumn]="page" name="nombre" header="Nombre" primary let-e>`; `rowLink` enlaza la columna principal (solo en los listados sin columna de acciones, como los grupos de `V-22`). Recibe la página y avisa `pageChange` (`page` desde 1, `pageSize`). **Reglas de diseño** (decididas por el usuario, 2026-12-01): los filtros (`FilterBar`) y la tabla van juntos en una card (`.card`) con el estilo del `form` de los formularios (superficie blanca, borde `--sm-secondary-active`, esquinas de 8 px, relleno de 24 px y 16 px en celular), y dentro la tabla conserva su borde; el encabezado de la vista queda fuera; la fila bajo el puntero, o con el foco en su menú, toma el fondo `--sm-neutral-bg` (lo pone `PaginatedList`, solo con puntero); todas las columnas, encabezado y contenido, alineadas a la izquierda, también la de acciones; un listado con registros que se pueden abrir o administrar lleva al final la columna "Acciones", con un botón de ícono de tres puntos (`more`, con el tooltip "Acciones" y `aria-label` "Acciones de <registro>") que abre un `mat-menu` (`xPosition="after"`) con todas las acciones del rol; el botón (`.row-menu`) va centrado verticalmente en su celda, como caja de bloque (`display: flex`; en línea quedaría sobre la línea base del texto), y con `margin-block: -8px` para no agrandar la fila (decisión del usuario, 2026-12-04); cada una con su ícono: "Ver detalle" (`visibility`, si hay detalle), Editar (`edit`), Desactivar (`deactivate`) o Reactivar (`reactivate`), las propias del registro (como "Ver grupos", `groups`) y, al final, Eliminar (`delete`) en el tono de error; un solo `mat-menu` por vista, al que cada botón pasa su fila con `matMenuTriggerData`; la columna principal no lleva enlace; las confirmaciones de esas acciones son las mismas del detalle, desde un servicio del área (`CursoActions`); los menús usan 13 px, íconos de 18 px y el fondo `--sm-secondary-soft` (`src/styles/_theme.scss`). Ejemplo en el catálogo de componentes, sección 1 | RUI-10, RUI-13, RUI-14 |
| 2 | Búsqueda y filtros | `FilterBar` (`shared/ui`): campo de búsqueda que se aplica con Enter o con la lupa, los filtros de la vista proyectados, el selector "Estado" (`showEstado`, `estado` y `estadoChange`: un `mat-select` con Activos, Inactivos y Todos, después de los filtros de la vista; elegir Activos avisa con `undefined`, corrección `filtro-estado`) y "Limpiar filtros", siempre visible y deshabilitado mientras no haya ninguno aplicado (COR-SPA-02 C-01). La lupa (`search`, con el tooltip y el `aria-label` "Buscar") va fuera del campo, pegada a su borde derecho: el botón secundario, del alto del campo. La "x" que borra el texto (y quita la búsqueda aplicada) va dentro, como sufijo, sin la "x" propia del navegador. "Limpiar filtros" vacía también lo escrito sin aplicar (decisiones del usuario, 2026-12-01). Con `columns`, la búsqueda y los filtros van en una grilla de esa cantidad de columnas, en el orden en que se proyectan, y "Limpiar filtros" en una fila propia; uno debajo del otro por debajo de 600 px. Lo usa `V-28` con 3 columnas: Buscar, Curso y Profesor; Estado, Modalidad y Periodo; y "Limpiar filtros" (decisión del usuario, 2026-12-04). Avisa por `output()` y la vista navega con los nuevos parámetros (§3.4) | RUI-11, RUI-12 |
| 3 | Formulario | `mat-form-field` y `mat-error` con `FieldError`, que traduce el error a su mensaje; `FormErrors` arriba; `SubmitButton`, con el texto de trabajo ("Registrando…"); `PasswordField`, con "Mostrar", que recibe el `FormControl` y arma su propio `mat-form-field` (§5) | RUI-02, RUI-06, RUI-08 |
| 4 | Selectores de fecha y hora | `mat-datepicker` y `mat-timepicker` (con un intervalo de 15 minutos) con `AppDateAdapter` (§7) | RUI-15, RUI-17 |
| 5 | Selector con búsqueda | `SearchSelect` (`shared/ui`), sobre `mat-autocomplete`. Recibe una función de búsqueda, sugiere mientras se escribe (con un retardo de 300 ms y hasta 10 opciones), guarda el id y muestra el texto. Es un control de formulario (`formControlName`) que inyecta su `NgControl` para mostrar sus errores. Cada opción (`SearchOption`) tiene `id`, `text` y un `detail` secundario opcional; `initialText` da el texto del valor en los formularios de edición, `noResults` el mensaje sin resultados, y la "x" ("Quitar") borra lo escrito y la elección. Escribir después de elegir deja el valor en `null`. Con `searchOn: 'enter'` (los filtros de curso y profesor de `V-28`, decisión 3 de `SPEC-13-grupos`), busca solo al presionar Enter, sin retardo y sin botón "Buscar", como la búsqueda de `FilterBar`; escribir otra vez quita las coincidencias anteriores. Funciona también con un `FormControl` suelto, fuera de un formulario | RUI-11 |
| 6 | Ventanas de confirmación | El servicio `ConfirmService` (`shared/ui`), sobre `MatDialog`: `confirm({ title, message, action, irreversible })` devuelve `Promise<boolean>`. La irreversible (`irreversible: true`) destaca que no se puede deshacer. El foco inicial va a "Cancelar", en las dos. `MatDialog` lleva el foco a la ventana y lo devuelve al cerrarla. Todas las ventanas emergentes (esta, `V-32`, `V-33` y "Agregar horario") llevan arriba `DialogTitle` (`shared/ui`, `sm-dialog-title`): el título y la X ("Cerrar"), que se deshabilita mientras la ventana trabaja, como "Cancelar". Solo la X y "Cancelar" (o "Cerrar") las cierran, ni Escape ni un clic fuera: `DialogTitle` pone `disableClose` (COR-SPA-02 C-07). El foco inicial de cada ventana va al primer campo o a "Cancelar", no a la X. Con `run` (y `running`, "Eliminando…"), la ventana ejecuta la acción y, si la API la rechaza, muestra el error con `ActionError` sin cerrarse, con la acción alternativa de RUI-04 en `alternative` (decisión 3 de `SPEC-08-componentes`) y el título del rechazo de `errorHeading` (§3.5). Si `run` rechaza con un `ActionFailure` (un fallo que no es de la API, con su texto: por ejemplo, la temporal reenviada con `correoEnviado: false`), la ventana muestra ese texto con `ActionError` y el botón de confirmar pasa a "Intentar de nuevo" (decisión 2 de `SPEC-12-personas`). Con `new ActionFailure(texto, { retry: false })`, cuando repetir no serviría (el tope de correos de RN-54), no queda el botón de confirmar, solo "Cerrar" ([COR-SPA-04](../correcciones/COR-SPA-04-tope-de-correo.md) C-01) | RUI-07, §6 |
| 7 | Mensajes | El servicio `NotificationService` (`MatSnackBar`): `success()`, de 5 segundos, que se anuncia sin interrumpir. `Banner` (componente en línea), para lo que requiere una acción (`correoEnviado: false`). `ActionError` (con `role="alert"`) recibe un `ApiError` y las acciones de la vista, y dibuja todas las filas de §3.5: `409` con su acción, `429` con cuenta regresiva, `500` con el `traceId` y "Copiar" (`Clipboard` del CDK), y la falta de respuesta con "Reintentar" | RUI-03, RUI-04, RUI-21 |
| 8 | Estados de contenido | `ContentState` (`shared/ui`): recibe el estado del `httpResource` y si hay filtros aplicados. Muestra cargando (solo la primera vez; las recargas mantienen el contenido con una barra de progreso), vacío, vacío con filtros, error con "Reintentar", "no existe" (`404`) y sin permiso (`403`, §3.5). El contenido con datos va en `<ng-template [smContent]="recurso" let-x>`: recibe el último valor, que `ContentState` conserva mientras el recurso carga otra página (un `resource` pierde su valor al cambiar los parámetros). El vacío y el "no existe" de la vista se proyectan con `smEmpty` y `smNotFound` | RUI-13 |
| 9 | Etiquetas de estado | `StatusBadge` (`shared/ui`): recibe el tipo (`estadoGrupo`, `estadoMatricula`, `activo`, `marca`) y el valor, y muestra la etiqueta de RUI-19 con el tono de §6.6 y un refuerzo de forma: discontinuo (`Planificado`), relleno (`Abierto`, `Activa`: texto blanco sobre el texto del tono de éxito, 7,1:1), doble (`Cerrado`, "Sin cupo"), tachado (`Cancelado`) y apagado (borde discontinuo y sin fondo: `Finalizado`, `Retirada`, "Inactivo"). Las marcas (`marca`) no son un enum de la API: "Vigente", "Ya matriculado", "Sin cupo", "Nuevo" (el periodo recién registrado), "Nueva" (la matrícula recién registrada en `V-31`) y "Usted". Un valor desconocido va en tono neutro con su texto | RUI-19, RUI-20 |
| 10 | Grilla del horario semanal | `WeeklySchedule` (§6.3), con `PeriodoSelect` (`shared/ui`): un `mat-select` con los periodos que le pasa la vista, el vigente marcado "(vigente)", "Elija un periodo" sin valor y, con `allowAll`, "Todos los periodos" primero (valor `'todos'`, el de la URL). No pide nada a la API. Lo usan también `V-28` y la sección "Grupos" de `V-22` | RFF-29 |
| 11 | Encabezado de detalle y pestañas | `DetailHeader` (`shared/ui`): título (`heading`, como `h1`), subtítulo opcional, migas (`detailBreadcrumb`), etiqueta de estado (`detailStatus`) y las acciones (`detailActions`), proyectadas. Las pestañas son `mat-tab-group`, y la pestaña activa va en la URL (`?pestana=matriculas`), para que los enlaces de RUI-04 (`RN-36`, `RN-37`) abran la pestaña correcta | RFF-16 |

**Excepción de la fila 1: `V-36` Auditoría** (supuesto 4 de [`SPEC-16-sistema`](../specs/SPEC-16-sistema.md)). Es una lista de registros que se expanden, no una tabla, como decide su wireframe: cada registro lleva su propia tabla de cambios. Usa `mat-accordion` con un `mat-expansion-panel` por registro, dentro de la card de los filtros y con el mismo borde que la tabla de un listado, y `mat-paginator` debajo. La fila resumida (fecha y hora, acción, registro, autor y operación) va en el encabezado del panel, con un encabezado de columnas encima que se oculta en celular. Las acciones del registro ("Abrir registro", "Ver los cambios de este autor", "Ver toda la operación") van dentro del panel expandido, como botones de texto con su ícono, en lugar del menú de tres puntos.

### 6.3 `WeeklySchedule`

- **Es de presentación pura.** Recibe los bloques (`dia`, `horaInicio`, `horaFin`, `grupoId`, `nrc`, `curso` y el aula o el profesor, según la vista) y avisa con `grupoSelect(grupoId)`. La vista navega a `V-30`.
- **El periodo** lo elige `PeriodoSelect` (`shared/ui`). Lo dibuja la vista, que le pasa los periodos y el vigente. Si `GET /periodos/vigente` responde `404`, la vista pide elegir un periodo (RFF-29).
- **Pantalla ancha (desde 600 px): FullCalendar 7**, cargado con `@defer` (§2.5), con la configuración verificada en T1:
  - Vista `timeGridWeek` sin barra (`headerToolbar: false`) y sin franja de "todo el día" (`allDaySlot: false`). La semana empieza el lunes (`firstDay: 1`) y el locale se importa de `fullcalendar/locales/es`.
  - Los encabezados muestran solo el nombre del día (`dayHeaderFormat: { weekday: 'long' }`). El domingo se oculta (`hiddenDays: [0]`) salvo que haya bloques ese día.
  - Las filas van de la hora del primer bloque a la del último, redondeadas a la hora (`slotMinTime`, `slotMaxTime`).
  - Los bloques se repiten cada semana (`daysOfWeek`, `startTime` y `endTime`), con el día traducido de `Lunes`…`Domingo` a 1…0.
  - Los rótulos de las horas (`slotHeaderContent`) y el contenido de los bloques (`eventContent`) se dibujan con los formateadores de §7, porque FullCalendar no deja el espacio en "8:00 a. m." (T1).
  - El día de hoy no se resalta: es un horario semanal, no un calendario.
  - **El estilo** se ajusta con las variables de su paleta (`--fc-classic-*`, mapeadas a las de §6.6, con su versión para cada modo: en oscuro, el evento en `#6841A6` y los grises como blancos translúcidos) y con sus opciones `eventClass`, `dayHeaderClass` y `slotHeaderClass`. **Nunca con selectores de sus clases internas**, que llevan hash y cambian entre versiones.
- **Pantalla angosta (menos de 600 px): una lista propia por día**, hecha con un `@for` agrupado, como en el wireframe. No descarga FullCalendar. La vista de lista de FullCalendar no se usa, porque no cabe en 360 px (T1).
- **Accesibilidad:** cuando se muestra la grilla, la misma lista por día queda disponible para los lectores de pantalla (oculta a la vista con la clase `cdk-visually-hidden`). Así el horario se puede leer sin depender de la grilla.
- **Sin bloques**, muestra el mensaje de horario vacío (RFF-29).
- **En tres piezas** (`shared/ui/weekly-schedule/`, `grupos` T3):
  - `weekly-schedule-config.ts`: funciones puras, sin FullCalendar. `toCalendarOptions(blocks)` (los eventos, `hiddenDays`, `slotMinTime` y `slotMaxTime`), `toDayList(blocks)` (la lista por día) y `slotLabel` (el rótulo de una fila). `ScheduleBlock` es el tipo de entrada.
  - `weekly-schedule-calendar.ts` (`WeeklyScheduleCalendar`): el único archivo que importa FullCalendar, y solo se carga dentro del `@defer`. Con `ViewEncapsulation.None`, para que las clases propias de sus opciones (`sm-schedule-event`, `sm-schedule-day`, `sm-schedule-slot`) alcancen lo que dibuja.
  - `weekly-schedule.ts` (`WeeklySchedule`): entradas `blocks` y `emptyMessage` (texto y detalle), salida `grupoSelect`. Con `BreakpointObserver` (`CARDS_QUERY`, 600 px) elige entre el calendario diferido y la lista.
- **Los estilos de FullCalendar** (su `skeleton.css` y el tema `classic`) van en `src/styles/fullcalendar.scss`, una hoja aparte de `angular.json` que no se inyecta (`bundleName: 'fullcalendar'`, `inject: false`): `WeeklyScheduleCalendar` agrega su `<link>` (`fullcalendar.css`, del propio sitio) la primera vez que se dibuja, y espera a que cargue para dibujar el calendario. Así no entran en la carga inicial ni en el presupuesto de un componente (decisión del usuario, `grupos` T3). La hoja no lleva hash en el nombre.
- **La lista oculta** es solo texto, sin botones, para que el foco no caiga en algo que no se ve; con el calendario, se eligen sus bloques.

### 6.4 Diseño adaptable

- **Puntos de corte** (los de `BreakpointObserver` del CDK):
  - Menos de 600 px: celular. Tablas en tarjetas y horario en lista.
  - Menos de 960 px: menú plegable.
  - Desde 960 px: menú lateral fijo.
- Las vistas del visitante y del estudiante se diseñan primero para celular, y las del administrador, para escritorio, sin dejar de ser usables en celular (§6 de los requerimientos).
- **Ninguna vista se desplaza en horizontal a 360 px.** Las tablas pasan a tarjetas, la grilla a lista, y los encabezados de detalle y las barras de filtros se apilan.
- El pie de página (RUI-23) también se apila en pantallas angostas.

### 6.5 Accesibilidad (§6 de los requerimientos)

| Requerimiento | Cómo se cumple |
|---|---|
| Todo se usa con el teclado, en orden lógico | Controles de Material y del CDK. El orden del DOM es el visual, y no hay `tabindex` positivos |
| El foco siempre es visible | `:focus-visible` con un contorno de 2 px del color de acento; sobre la barra superior, el foco claro de §6.6 |
| Cada campo tiene etiqueta visible, y sus errores están asociados | `mat-label` siempre. `mat-error` queda asociado al campo con `aria-describedby` |
| Contraste suficiente; el color nunca es la única señal | La tabla de contraste de §6.6. `StatusBadge` siempre tiene texto (RUI-20) |
| Las ventanas reciben el foco y lo devuelven | `MatDialog` (`autoFocus` y `restoreFocus`). En la irreversible, el foco inicial va a "Cancelar" (RUI-07) |
| Elementos táctiles cómodos en celular | Botones con un área táctil de al menos 44 × 44 px por debajo de 600 px; los botones de solo ícono crecen con relleno |
| Imágenes e íconos con significado tienen texto alternativo | Los botones de solo ícono llevan `aria-label`; los íconos decorativos, `aria-hidden="true"` |
| Los mensajes llegan a los lectores de pantalla | `NotificationService` se anuncia sin interrumpir; `ActionError` usa `role="alert"` |

### 6.6 Estilo visual

**Colores con la regla 60-30-10.** Es una paleta propia, porque el proyecto no tiene marca: una escala de morados a partir del acento `#6841A6` (corrección `apariencia`, 2026-12-05). Vive en un solo archivo, `src/styles/_palette.scss`, como variables CSS (`--sm-*`); cambiarla no toca los componentes. **Hay dos modos** (RUI-24): el claro en `:root` y el oscuro en `html.sm-dark`, con las mismas variables (§2.2, `core/theme/`).

| Proporción | Uso | Variable | Claro | Oscuro |
|---|---|---|---|---|
| **60 %, neutro** | Fondo de la página | `--sm-background` | `#F1EDF8` | `#121016` |
| | Superficies: tarjetas, tablas, formularios, ventanas | `--sm-surface` | `#FFFFFF` | `#1E1A26` |
| | Texto principal | `--sm-text` | `#1A2230` | `#ECE8F3` |
| | Texto secundario (rótulos, ayudas, rangos) | `--sm-text-secondary` | `#4A5565` | `#B5AEC2` |
| | Borde de los controles | `--sm-control-border` | `#7A8597` | `#8A8396` |
| | Texto deshabilitado | `--sm-text-disabled` | `#8B95A5` | `#6F6A7A` |
| **30 %, secundario** | Barra superior | `--sm-brand` (texto `#FFFFFF`) | `#452C6F` | `#2E1D4A` |
| | La marca como texto o borde (opción activa del menú, franjas) | `--sm-brand-text` | `#452C6F` | `#C7B5E4` |
| | Menú lateral, encabezados de tabla y de detalle | `--sm-secondary-soft` | `#E3DAF1` | `#26212F` |
| | Opción activa del menú | `--sm-secondary-active` (texto `--sm-brand-text`) | `#D5C8EA` | `#3A3149` |
| | Fondo de los menús (acciones de una fila, cuenta) | `--sm-menu-bg` | `#E3DAF1` (el secundario suave) | `#3A3149` (el secundario activo, decisión del usuario, 2026-12-05) |
| **10 %, acento** | La acción principal de la vista (una por vista), enlaces, foco, selección (casillas, pestaña activa, página actual) | `--sm-accent` (texto `--sm-text-on-accent`: `#FFFFFF` / `#170F25`) | `#6841A6` | `#B9A3DD` |
| | Acento al pasar el puntero o presionar | `--sm-accent-hover` | `#5D3A93` | `#C7B5E4` |
| | Foco sobre la barra superior | `--sm-focus-on-brand` | `#C7B5E4` | `#C7B5E4` |
| **Card de acceso** (`V-02` a `V-04`) | Título | `--sm-access-title` | `#452C6F` | `#C7B5E4` |
| | Encabezado y círculo | `--sm-access-brand` | `#513381` | `#452C6F` |
| | Degradados de `V-02` a `V-04`: encabezado desde, pie desde y hasta | `--sm-access-header-from`, `--sm-access-footer-from`, `--sm-access-footer-to` | `#9D7ECF`, `#764ABC`, `#452C6F` | `#6841A6`, `#452C6F`, `#231637` |

- **La marca no se usa como texto ni como borde:** en modo oscuro es casi negra y desaparece sobre los fondos (1,23:1). Para eso está `--sm-brand-text`, igual a la marca en modo claro (`apariencia` T8).
- **Los botones secundarios** son de contorno, con el color del texto principal, no del acento. Así el acento queda solo para lo que debe llamar la atención.
- **Los enlaces** van en el acento, también los visitados, y en `--sm-accent-hover` al pasar el puntero (`styles.scss`).
- **Los colores de estado van aparte de la regla.** Se usan poco y siempre con texto (RUI-20). Cada uno tiene su versión oscura: texto claro sobre un fondo oscuro del mismo tono.

| Tono | Claro: texto · fondo · borde | Oscuro: texto · fondo · borde | Se usa en |
|---|---|---|---|
| Éxito | `#166534` · `#DCFCE7` · `#16A34A` | `#86EFAC` · `#132E1F` · `#22C55E` | Grupo `Abierto`, matrícula `Activa`, "Activo"; aviso de éxito |
| Error | `#B42318` · `#FEE4E2` · `#B42318` | `#FDA29B` · `#3B1714` · `#F97066` | Grupo `Cancelado`; errores de campo y de acción |
| Aviso | `#854D0E` · `#FEF3C7` · `#B45309` | `#FCD34D` · `#3A2B0B` · `#F59E0B` | Grupo `Cerrado`; avisos fijos (`correoEnviado: false`) |
| Información | `#1E40AF` · `#DBEAFE` · `#1E40AF` | `#93C5FD` · `#13254A` · `#60A5FA` | Grupo `EnCurso` |
| Neutro | `#374151` · `#F1F3F6` · `#7A8597` | `#D4D0DC` · `#2A2633` · `#8A8396` | Grupo `Planificado` |
| Apagado | `#4A5565` · `#F1F3F6` · `#7A8597` (discontinuo) | `#B5AEC2` · `#2A2633` · `#8A8396` (discontinuo) | Grupo `Finalizado`, matrícula `Retirada`, "Inactivo" (RUI-12) |

**Contraste calculado** (fórmula de WCAG 2, 2026-12-05, en los dos modos). El mínimo es 4,5:1 para el texto normal, y 3:1 para el texto grande, los bordes de los controles y los indicadores de foco:

| Combinación | Claro | Oscuro | Mínimo |
|---|---|---|---|
| Texto principal sobre fondo / superficie | 13,84 / 15,96 | 15,66 / 14,14 | 4,5 |
| Texto secundario sobre superficie / fondo | 7,56 / 6,55 | 7,96 / 8,82 | 4,5 |
| Texto principal / secundario sobre secundario suave | 11,83 / 5,60 | 12,98 / 7,31 | 4,5 |
| Marca como texto sobre secundario activo (opción activa del menú) | 7,21 | 6,50 | 4,5 |
| Marca como borde sobre superficie | 11,40 | 9,06 | 3 |
| Blanco sobre la barra superior | 11,40 | 15,10 | 4,5 |
| Foco sobre la barra superior | 6,05 | 8,02 | 3 |
| Texto sobre acento / acento hover (botón principal) | 7,25 / 8,43 | 8,26 / 9,86 | 4,5 |
| Acento como enlace sobre superficie / fondo | 7,25 / 6,29 | 7,59 / 8,41 | 4,5 |
| Borde de control sobre superficie / fondo | 3,73 / 3,23 | 4,69 / 5,19 | 3 |
| Éxito: texto sobre su fondo · borde sobre superficie | 6,49 · 3,30 | 10,40 · 7,49 | 4,5 · 3 |
| Error: texto sobre su fondo · sobre superficie | 5,45 · 6,57 | 8,20 · 8,79 | 4,5 |
| Aviso: texto sobre su fondo · borde sobre superficie | 6,15 · 5,02 | 9,52 · 7,94 | 4,5 · 3 |
| Información: texto sobre su fondo | 7,15 | 8,37 | 4,5 |
| Neutro / apagado: texto sobre su fondo | 9,27 / 6,80 | 9,73 / 6,88 | 4,5 |
| Card de acceso: título sobre superficie · blanco sobre el pie (su punto más claro) | 11,40 · 6,04 | 9,06 · 11,40 | 4,5 |
| Texto / íconos / "Eliminar" sobre el fondo de los menús | 11,83 / 5,60 / 4,87 | 10,15 / 5,71 / 6,31 | 4,5 |
| Texto deshabilitado sobre superficie | 3,03 | 3,26 | — (WCAG no exige contraste a lo deshabilitado) |

Un color nuevo o cambiado vuelve a calcular su contraste en los dos modos antes de usarse (§10).

**Cómo se aplica a Material:**
- En `styles.scss`, `@include mat.theme(...)` define el tema con una paleta generada desde el acento `#6841A6` con `ng generate @angular/material:theme-color`, y `theme-type: color-scheme`: los tokens que la paleta propia no cubre se generan con `light-dark()` y siguen al `color-scheme` de `<html>` (§6.1).
- `@include mat.theme-overrides(...)` fija los tokens de sistema que importan (`primary`, `on-primary`, `surface`, `on-surface`, `outline`, `error`, `on-secondary-container`…) a las variables `--sm-*`, que cambian con el modo.
- Las variables de FullCalendar (`--fc-classic-*`) se mapean a las mismas en `_palette.scss` (`grupos` T3), sin resaltar el día de hoy (`--fc-classic-today: transparent`). Reemplazan su `palette.css`, que no se carga. En modo claro, el evento va en la marca y los grises de bordes y fondos son los suyos. En modo oscuro, el evento va en el acento del modo claro (`#6841A6`, 2,35:1 sobre la superficie oscura; la marca oscura no se distinguía) y los grises pasan a blancos translúcidos y a un borde oscuro (§6.3).

**Tipografía:** la fuente del sistema (`system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`), con la escala de tipos de Material y una base de 16 px. No se descarga ninguna fuente, así que no hay CDN ni dependencia, y la carga inicial no espera una fuente.

**Íconos:** archivos SVG de **Material Symbols** (licencia Apache-2.0) copiados a `public/icons/` y registrados con `MatIconRegistry.addSvgIcon` en `core/config/`. No se usa la fuente de íconos ni un CDN, y no se agrega una dependencia. Solo se copian los que se usan: menú, buscar, cerrar, editar, eliminar, mostrar u ocultar, copiar, calendario, reloj, éxito, aviso, error, información, flechas de paginación, salir; para el menú de acciones de los listados (§6.2), más acciones, desactivar, reactivar, grupos y correo (`mail`, "Reenviar temporal", `personas` T5), y los cambios de estado de un grupo (abrir, cerrar, iniciar clases, finalizar y cancelar, decisión 1 de `SPEC-13-grupos`); para el menú principal (§6.1), matrículas (`assignment`), horario (`event_note`), oferta (`menu_book`), cursos (`school`), periodos (`date_range`), aulas (`meeting_room`), estudiantes (`person`), profesores (`co_present`), administradores (`admin_panel_settings`), auditoría (`history`), errores (`bug_report`), iniciar sesión (`login`) y registrarse (`person_add`); y para la apariencia (`apariencia`), el modo claro y oscuro (`light_mode`, `dark_mode`) los círculos de la card de acceso de `V-03` y `V-04` (`key`, `lock_reset`), y el menú de la cuenta (`account_circle`, `expand_more`; sus opciones usan `person` y `key`); cambiar de grupo (`swap_horiz`, `matricula`); y los cambios de estado de un periodo (`published_with_changes`, decisión 3 de `SPEC-18-cambios-estado`). El aviso de la licencia queda junto a los archivos.
- **Registro (`fundacion` T5, nombres en inglés desde la corrección `nombres`):** `provideIcons()` en `core/config/icons.ts` registra cada ícono con su nombre, que es también el nombre del archivo: `menu`, `search`, `close`, `edit`, `delete`, `visibility`, `visibility-off`, `copy`, `calendar`, `clock`, `success`, `warning`, `error`, `info`, `first-page`, `previous`, `next`, `last-page`, `logout`, `more` (`more_vert`), `deactivate` (`block`), `reactivate` (`restart_alt`), `groups`, `mail`, `lock-open` (`lock_open`), `lock`, `play` (`play_arrow`), `flag`, `cancel`, `light-mode` (`light_mode`), `dark-mode` (`dark_mode`), `key`, `lock-reset` (`lock_reset`), `account-circle` (`account_circle`), `expand-more` (`expand_more`), `swap-horiz` (`swap_horiz`) y `published-with-changes` (`published_with_changes`), además de los del menú principal. Entre paréntesis, el nombre en Material Symbols cuando difiere. Se usan con `<mat-icon svgIcon="search" />`.
- **Excepción a `bypassSecurityTrust*`** (decisión del usuario, 2026-11-23): `addSvgIcon` exige un `SafeResourceUrl`, que solo se obtiene con `bypassSecurityTrustResourceUrl`. Se usa solo en `icons.ts` y sobre rutas fijas del propio sitio. Material descarga los SVG con `HttpClient`, así que `app.config.ts` registra `provideHttpClient()` desde `fundacion`; `nucleo` le agrega los interceptores.

**Espaciado:** una escala de 4, 8, 16, 24 y 32 px (`--sm-space-1` a `--sm-space-5`). Ningún componente usa medidas sueltas.

**Nombre del instituto (RUI-23):** "Instituto de Cursos Libres" (decidido por el usuario el 2026-11-23). Va como constante en `environments/`, junto con la versión del frontend (§11), y el pie lo lee de ahí.

---

## 7. Formatos, fechas y zona horaria

**Un solo lugar para cada formato:** funciones puras en `shared/formatting/formatters.ts`. Las usan los pipes, el adaptador de fechas y `WeeklySchedule`, y se prueban una vez (§9).

### 7.1 Locale

- `registerLocaleData(localeEsCR)` (de `@angular/common/locales/es-CR`) y `LOCALE_ID` `'es-CR'`.
- Para los selectores, `MAT_DATE_LOCALE` es el locale `es` de date-fns, que no tiene variante de Costa Rica. La semana empieza el lunes (verificado en T1).
- La zona del instituto es una constante, `APP_TIME_ZONE = 'America/Costa_Rica'`. **Ningún formato depende de la zona horaria del dispositivo** (§6 de los requerimientos).

### 7.2 Cada tipo de dato

| Dato | Llega de la API | Se muestra | Se ingresa y se envía | Regla |
|---|---|---|---|---|
| Fecha (`DateOnly`) | `'2026-03-05'` | `05/03/2026`, con el pipe `smDate`. Se arma desde el texto, **sin crear un `Date` ni convertir la zona** | `mat-datepicker`, que también deja escribir `dd/mm/aaaa`. Se envía como `'yyyy-MM-dd'` | RUI-15 |
| Marca de tiempo (UTC) | `'2026-03-06T00:30:00Z'` | `05/03/2026 6:30 p. m.`, con el pipe `smDateTime`: `Intl.DateTimeFormat` con `timeZone: APP_TIME_ZONE`, la fecha y la hora por separado (si se piden juntas, `Intl` pone una coma, T1) | No se ingresa. Los filtros por fecha de la auditoría y de los errores envían fechas locales (`DateOnly`), que la API interpreta en la zona del instituto | RUI-16 |
| Hora (`TimeOnly`) | `'18:30:00'` | `6:30 p. m.`, con el pipe `smTime`. `Intl` con `hour12`, sin segundos y sin convertir la zona. El mediodía es `12:00 p. m.` y la medianoche, `12:00 a. m.` | `mat-timepicker` de 12 horas, con un intervalo de 15 minutos. Acepta escribir "6:30 p. m." o "18:30". Se envía como `'HH:mm:ss'` | RUI-17 |
| Moneda | `25000` | `₡25 000,00`, con el pipe `smCurrency` (`Intl.NumberFormat`, `CRC`, dos decimales; verificado en T1) | Campo numérico. Se envía como número | RUI-18 |
| Número entero (cupos, capacidad) | `30` | Con el separador de miles de `es-CR`, con el pipe `smNumber` | Campo numérico | RUI-18 |
| Valor de un enum | `'EnCurso'` | `En curso`, con el pipe `smLabel:'estadoGrupo'`. Las tablas de RUI-19 están en `shared/formatting/labels.ts`; un valor desconocido se muestra tal como llega | `mat-select` con las mismas etiquetas | RUI-19 |

- **Una trampa a evitar:** `new Date('2026-03-05')` interpreta la fecha en UTC, y en Costa Rica da el 4 de marzo a las 6:00 p. m. Las fechas sin hora se convierten con `parse(texto, 'yyyy-MM-dd', ...)` de date-fns, que crea la medianoche local, y solo en los formularios.
- **Los separadores de `Intl`:** según el navegador, los espacios de "6:30 p. m." y de "₡25 000,00" pueden ser espacios normales o espacios que no se parten. Las pruebas comparan normalizando los espacios (§9).

### 7.3 `AppDateAdapter`

- `core/config/app-date-adapter.ts` extiende `DateFnsAdapter`, de `@angular/material-date-fns-adapter`. Solo cambia `format()`: cuando el formato es de hora, usa el formateador de §7.2, porque date-fns escribe "6:30 PM" o "6:30 p.m." y RUI-17 pide "6:30 p. m." (T1).
- **Formatos** (`MAT_DATE_FORMATS`):
  - Lectura: fechas con `['dd/MM/yyyy', 'd/M/yyyy']` y horas con `['h:mm a', 'H:mm']`. En T1 se verificó que lee "6:30 p. m." y que rechaza `31/02/2026` y `03/15/2026`.
  - Presentación: `dd/MM/yyyy` para las fechas y el formateador propio para las horas y las opciones del selector de hora.
- Se registra como el `DateAdapter` con `provideAppDateAdapter()`, en lugar de `provideDateFnsAdapter()`, **dentro de `provideMaterialDefaults()`**, es decir, en la ruta de cada área (§6.1). Hasta `nucleo` T1 iba en `app.config.ts`, pero así date-fns (70 kB, medido) entraba en la carga inicial y solo lo usan los formularios.
- Escribe la hora con espacios normales, porque el selector vuelve a leer lo que escribe y date-fns no reconoce "p. m." con los espacios que no se parten que `Intl` usa en algunos navegadores (`fundacion` T4). Los pipes conservan la salida de `Intl`.

---

## 8. Buenas prácticas de Angular

Lo estándar de Angular 22 se nombra sin explicarlo. Lo que sigue es lo que este proyecto exige.

### 8.1 Componentes y reactividad

- **Standalone y zoneless.** Son los valores por defecto del CLI: no hay NgModules ni `zone.js`. Todos los componentes usan **`ChangeDetectionStrategy.OnPush`**, configurado como valor por defecto del generador en `angular.json` (§11).
- **Signals para el estado:**
  - `input()`, `output()` y `model()` en lugar de los decoradores.
  - `computed()` para lo derivado y `linkedSignal()` para un valor que se reinicia cuando cambia otro.
  - `effect()` solo para sincronizar con algo externo a Angular, como `sessionStorage` en `SessionService`. **Nunca para copiar un signal en otro.**
- **Plantillas:** control de flujo `@if`, `@for` (siempre con `track` por id) y `@switch`, y `@defer` para lo pesado (§2.5). Sin llamadas a funciones con lógica en las plantillas: lo calculado va en un `computed()`.
- **`inject()`** en lugar de inyectar por el constructor. Los enlaces del host van en `host: {}`, no en `@HostBinding` ni `@HostListener`.
- **Guardas, interceptores y resolvers son funciones**, no clases (§4).
- **RxJS solo donde Angular lo da:** las acciones de `HttpClient` (§3.3) y algún evento del router. Las acciones se consumen con `firstValueFrom`. Si hace falta una suscripción, se cierra con `takeUntilDestroyed()`. No hay `subscribe` sin cerrar.
- **Estilos:** cada componente tiene su `.scss`, sin `::ng-deep` ni `ViewEncapsulation.None`. Única excepción: `WeeklyScheduleCalendar`, con `ViewEncapsulation.None` para alcanzar lo que dibuja FullCalendar con las clases propias de sus opciones (§6.3). Lo global (paleta, tema, tipografía) vive en `src/styles/` (§6.6).

### 8.2 TypeScript estricto

- Las opciones estrictas que activa el CLI (`strict`, `strictTemplates`, `noImplicitOverride`, `noPropertyAccessFromIndexSignal`, `noImplicitReturns`, `noFallthroughCasesInSwitch`) no se desactivan.
- **Sin `any`** (regla de ESLint). Lo desconocido se tipa como `unknown` y se revisa. Los tipos de la API salen de `models.ts` (§3.2).
- Sin el operador `!` para callar al compilador, salvo con un comentario que diga por qué es seguro.

### 8.3 Rendimiento de la carga inicial (§6 de los requerimientos)

**Meta:** la carga inicial (lo que se descarga antes de la primera vista) **no supera 550 kB sin comprimir** (500 kB hasta el 2026-12-02: el usuario la subió en `personas` T2, con la carga inicial en 500,33 kB por la identidad de la sesión; comprimida pesa unos 127 kB y el LCP medido en `componentes` fue de 0,8 s), y la primera vista se pinta en **menos de 2,5 s** (LCP) en Lighthouse, con el perfil de escritorio y el build de producción servido en local.

Cómo se cumple:
- **Presupuestos en `angular.json`:** `initial` avisa en 550 kB (la meta) y falla en 750 kB; `anyComponentStyle` avisa en 4 kB y falla en 8 kB (los valores del CLI). Un build que falla el presupuesto no se acepta. Los estilos de FullCalendar (16 kB) no caben en el presupuesto de un componente: van en una hoja aparte que no se inyecta (§6.3).
- **Carga diferida por área y por rol**, y FullCalendar (unos 400 kB) con `@defer` (§2.5).
- **El menú de la cuenta, con `@defer (on idle)`:** `mat-menu` arrastra el overlay del CDK (unos 60 kB) y solo se usa con sesión. Mientras carga, la barra muestra el rol. Con el layout, la carga inicial quedó en 438,6 kB (`nucleo` T6).
- **El botón del modo, con `@defer (on idle)`** por la misma razón: `MatTooltip` arrastra el overlay del CDK. El texto del botón va en su propio archivo (`theme-toggle-label.ts`), porque el layout lo usa en el marcador: importado de `theme-toggle.ts`, metía el tooltip en la carga inicial (579 kB). Con el modo, la carga inicial quedó en 512,18 kB (`apariencia` T10).
- **Imports por componente:** cada componente importa solo lo que usa de Material, sin módulos "compartidos" que lo traigan todo.
- **Un archivo de la carga inicial entra entero:** el build reparte módulos completos entre la carga inicial y los chunks diferidos, sin descartar las exportaciones que solo usan las vistas diferidas. Una pieza de `shared/` que solo usan las áreas va en su propio archivo, no en uno que ya está en la carga inicial (por ejemplo, `formatSchedule` en `shared/formatting/schedule.ts` y no en `formatters.ts`: dentro de este sumaba 0,8 kB, `oferta` T2).
- La fuente del sistema y los íconos SVG no agregan descargas al arranque (§6.6).
- Los listados nunca piden todo: la API pagina (RUI-10).

Lighthouse se revisa a mano al cerrar los módulos que cambian la carga inicial: el layout y las piezas transversales (§12).

---

## 9. Pruebas

Como en el backend, primero lo que es puro y transversal, con pruebas unitarias. Los flujos completos contra la API los cubren las pruebas e2e (al final de esta sección).

| Qué | Cómo |
|---|---|
| Herramienta | **Vitest 5.1 con jsdom**, el corredor de `ng test` (§1). `TestBed` para lo que necesita inyección, y `provideHttpClientTesting()` con `HttpTestingController` para lo que usa `HttpClient` |
| Dónde | Junto al código: `formatters.spec.ts` al lado de `formatters.ts`. Los datos de prueba compartidos (un curso, un grupo, un `ProblemDetails` de ejemplo), en `src/testing/` |
| Meta de cobertura | Sin un porcentaje. Cada pieza de la tabla siguiente tiene sus pruebas, y una corrección de un error en ellas agrega la prueba que lo habría detectado |
| Pruebas e2e | **Playwright**, en `e2e/` (más abajo). La revisión a mano contra los wireframes sigue: las e2e comprueban el comportamiento, no el aspecto |

**Lo que se prueba:**

| Pieza | Casos |
|---|---|
| Formateadores y pipes (§7) | Los ejemplos de RUI-15 a RUI-19, incluidos el mediodía, la medianoche, una marca UTC de la noche que cae en el día anterior en Costa Rica, y un valor de enum desconocido. Se compara normalizando los espacios de `Intl` |
| `AppDateAdapter` | Lo verificado en T1: lee `dd/mm/aaaa` y `d/m/aaaa`, rechaza `31/02/2026` y `03/15/2026`, y lee y escribe "6:30 p. m." |
| Validadores (§5.2) | Los límites de RUI-06 en el borde: 20 y 21 caracteres de cédula, la política de RN-26, las fechas de RN-16 y el bloque de RN-15 |
| `applyServerErrors` | Una clave con otra capitalización, una ruta con punto, un mensaje sin campo y el mapa de `code` a campo |
| `errorInterceptor` | Cada fila de §3.5: el `ProblemDetails` se convierte en `ApiError`; el `401` con token renueva y repite una vez (también un `POST`); si la repetición da `401` o no se puede renovar, navega a `V-02` con `volver`; si la renovación no está disponible, entrega su error sin navegar; varios `401` a la vez hacen una renovación y navegan una sola vez; el `401` sin token no navega; el `403 RN-24` navega a `V-03` |
| `tokenInterceptor` | Agrega el token a `API_URL` y no a otro origen ni a `NO_SESSION`; con el token vencido renueva antes de enviar, y sin refresh token envía con el que hay |
| `SessionService` | Guarda y lee de `sessionStorage`, con el refresh token; el fin de la sesión según `refreshExpiraEn`; `refresh()` (una sola a la vez, cada resultado, respuestas tardías); la pestaña duplicada; reemplaza el token; el cierre de sesión renueva antes si el token venció |
| Guardas (§4.3) | Una prueba por fila, incluida la ruta `volver` externa rechazada |
| Componentes de `shared/ui` | `ActionError` con cada respuesta de §3.5 (incluida la cuenta regresiva del `429`), `ContentState` con cada estado, la confirmación irreversible con el foco en "Cancelar", `PaginatedList` en tabla y en tarjetas, y `FilterBar` (Enter y "Limpiar filtros"). Además, cada pieza tiene su ejemplo en el catálogo de componentes (`/componentes`, §2.2), que se revisa a mano contra `componentes.html` |
| `ThemeService` y `ThemeToggle` (`apariencia`) | El modo guardado, un valor desconocido, el del sistema sin nada guardado, lo guardado sobre el sistema, `toggle()` que guarda, la clase `sm-dark` según el modo (también si el script de `index.html` la puso de más) y `localStorage` bloqueado. El botón: el sol o la luna con su tooltip, su nombre y `aria-pressed`, el clic, y su lugar en los tres layouts |
| `WeeklySchedule` | La función pura que arma la configuración de la grilla (domingo oculto o visible, el rango de horas, la traducción de los días) y la lista por día. FullCalendar no se prueba: se confía en su biblioteca |

- Las pruebas no llaman a la API real ni dependen de la zona horaria de la máquina: los formateadores reciben la zona por parámetro en las pruebas que la necesitan.
- Una prueba que falla no se borra ni se salta sin la aprobación del usuario.
- La CI (§11.4) corre las pruebas unitarias en cada pull request; las e2e no, porque necesitan la API de desarrollo sembrada y nunca van contra la publicada. Siguen locales, antes de cerrar un módulo.

**Pruebas e2e** (`SPEC-19-e2e`, 2026-12-11): el SPA en Chromium, contra la API de desarrollo en marcha y sembrada (`SPEC-10-datos-prueba` del backend).

| Qué | Cómo |
|---|---|
| Qué cubren | Por flujo, un archivo: el acceso (`V-02`, `V-03`, `V-05` y el cierre de sesión), el menú y las rutas de cada rol, la oferta (filtros y páginas en la URL), el ciclo de un curso, un estudiante y un grupo como administrador, la matrícula y el retiro, la vista previa de los cambios de estado (sin ejecutar), la auditoría y los errores, y las cuentas de demostración (`modo-demo`: las acciones ocultas y el cierre de sesión de una cuenta demo, RN-52). En cada formulario que prueban, el alto de las filas con un error (`expectStableRowHeights`, §5.1) |
| Cómo se corren | `pnpm e2e` (todas), `pnpm e2e:ui` (elegir una y verla correr paso a paso), `pnpm e2e catalogos` (un archivo), `pnpm e2e -g "texto"` (una prueba), `--headed`, `--debug`, `--project=firefox` o `webkit`, y `pnpm e2e:report` (el reporte de la última corrida, con el trace, la captura y el video de lo que falló). El filtro se busca en la ruta completa: `matricula` y `sistema` solas coinciden con todas, por la carpeta `sistema-matricula-spa`; se usa `matricula.spec` |
| Sesiones | Una por rol, iniciada por la API en la preparación global y escrita en `sessionStorage` antes de cargar la página. Solo las pruebas de `V-02` inician sesión por la pantalla |
| Datos | Cada prueba crea lo suyo por la API, con códigos únicos, así que la suite se repite sin volver a sembrar. Una cuenta de estudiante y un profesor propios de las pruebas se registran la primera vez y se reutilizan; los grupos de las pruebas se cancelan al terminar. Lo que gasta la siembra (el cambio obligatorio de `estudiante2`) lleva `@semilla` y no corre por defecto |
| Selectores | Por rol y nombre accesible (`getByRole`, `getByText`), como los usa una persona o un lector de pantalla. Sin `data-testid`: si una prueba no encuentra un control, se le agrega un nombre accesible a la aplicación. Sin `waitForTimeout`: se espera una condición |
| Reintento | Un reintento por prueba (decisión 7 de `SPEC-19-e2e`): la API de desarrollo a veces tarda 8 s o más. Una prueba que pasa al segundo intento queda como "flaky" en la salida y en el reporte, y se revisa si se repite. Las comprobaciones esperan hasta 10 s |
| Límites de la API | El inicio de sesión acepta 10 por minuto, y una corrida usa unos 10; el registro público, 10 cada 15 minutos, y una corrida usa 2. Ante el `429`, las pruebas esperan lo que pide `Retry-After`. Dos corridas seguidas tardan más por esa espera |
| Seguridad | La contraseña de las cuentas de la siembra viene de `E2E_PASSWORD`, y la de las cuentas de demostración, de `E2E_DEMO_PASSWORD` (sin ella, `modo-demo.spec.ts` se salta), o de `e2e/.env`, que no se versiona. `test-results/`, `playwright-report/` y `playwright/.auth/` tienen tokens y lo escrito en los formularios, y no se versionan |

---

## 10. Convenciones

### 10.1 Idioma y nombres

Regla fijada por el usuario el 2026-11-24 ([`SPEC-06-nombres`](../specs/SPEC-06-nombres.md)): **el dominio, en español; lo técnico, en inglés.**

- **En español, sin tildes ni ñ:**
  - Las entidades y conceptos del instituto: `Curso`, `Matricula`, `Periodo`, `Estudiante`, `Grupo`, `Aula`, `Rol`. "Rol" también dentro de un nombre técnico: `rolGuard`, `HOME_BY_ROL`.
  - Los datos de esas entidades, con el nombre que les da la API, aunque estén dentro de una pieza con nombre en inglés: `session.rol()`, `nombre`, `debeCambiarContrasena`, `estado`. Y los valores de sus enums (`EnCurso`, `RetiroVoluntario`).
  - Las rutas de la URL y sus parámetros (`/mis-matriculas`, `?volver=`, `?pestana=`), las carpetas de área (`features/matricula`) y los ids de módulo.
  - Los textos de la interfaz, **con** tildes y ñ y con trato de usted (RUI-22). También los comentarios, las descripciones de las pruebas y los documentos.
- **En inglés, todo lo demás:** componentes de interfaz, clases, funciones, métodos, constantes, tipos propios del SPA, carpetas técnicas, clases CSS, variables `--sm-*`, íconos, scripts y las piezas de Angular (pipes, guards, interceptors, adapters).
- **Combinados:** primero la entidad, en español, y después la parte técnica, en inglés: `CursosApi`, `CursosFilters`, `PeriodoSelect`, `periodoDates`.
- **Los verbos van en inglés**, también los de las acciones propias del negocio: `list`, `get`, `create`, `update`, `delete`, `enroll`, `withdraw`, `changeGrupo`. Las consultas de los clientes terminan en `Resource` (`listResource`, §3.3).
- **Componentes de las vistas:** la entidad y un sufijo de interfaz: `EstudiantesList` (listado), `CursoDetail` (detalle), `CursoForm` (formulario). Las ventanas de una acción llevan el verbo: `EnrollDialog` (`V-32`), `ChangeGrupoDialog` (`V-33`).
- **Outputs:** la entidad y el evento, como `grupoSelect`.
- **Pipes propios con el prefijo `sm`:** `smDate`, `smDateTime`, `smTime`, `smCurrency`, `smNumber`, `smLabel`. Así no chocan con `date`, `currency` y `number` de Angular.
- **Si la regla no deja claro el nombre o el idioma de algo, se pregunta al usuario** (`AGENTS.md`).

**Archivos en kebab-case, al estilo del CLI de Angular 22:**

| Pieza | Archivo | Clase o función |
|---|---|---|
| Componente | `estudiantes-list.ts`, `.html` y `.scss` | `EstudiantesList` (sin sufijo `Component`, como genera el CLI) |
| Cliente de la API | `cursos-api.ts` | `CursosApi` |
| Servicio | `session-service.ts` | `SessionService` |
| Guarda, interceptor | `auth-guard.ts`, `rol-guard.ts`, `token-interceptor.ts` | `authGuard`, `rolGuard`, `tokenInterceptor` |
| Pipe | `date-pipe.ts` | `SmDatePipe`, usado como `smDate` |
| Rutas, configuración, pruebas | `personas.routes.ts`, `app.config.ts`, `*.spec.ts` | Las convenciones propias de Angular |

- **Prefijo de los selectores:** `sm` (Sistema de Matrícula), por ejemplo `sm-paginated-list`. Se fija en `angular.json`.
- **Rutas:** en minúscula, en español y con guiones (§2.4).
- **Variables CSS:** `--sm-*` (§6.6), en inglés. Las clases CSS van en inglés y en kebab-case, salvo los términos de dominio (`rol`).

### 10.2 Formato y lint

- **Prettier** formatea todo, con `printWidth: 120` y `singleQuote: true`, y el analizador `angular` para las plantillas. No se discute el formato a mano.
- **ESLint** con angular-eslint (las reglas recomendadas y las de accesibilidad de las plantillas), más:
  - `no-console` (§4.5) y `@typescript-eslint/no-explicit-any` (§8.2).
  - `no-restricted-imports` por carpeta, para hacer cumplir §2.3:

```js
// eslint.config.js (extracto)
{ files: ['src/app/shared/**'], rules: { 'no-restricted-imports': ['error', { patterns: [
  { group: ['**/core/**', '**/features/**'], message: 'shared no conoce core ni features (§2.3)' },
] }] } },
{ files: ['src/app/api/**'], rules: { 'no-restricted-imports': ['error', { patterns: [
  { group: ['**/core/**', '**/shared/**', '**/features/**'], message: 'api no depende del SPA (§2.3)' },
] }] } },
{ files: ['src/app/features/**'], rules: { 'no-restricted-imports': ['error', { patterns: [
  { group: ['**/features/*/**', '!**/features/matricula'], message: 'Entre áreas, solo el index.ts de matricula (§2.4)' },
] }] } },
```

  El patrón exacto se ajusta al crear el proyecto. Lo que no puede cambiar es la regla de §2.3.

  **Patrón final (`fundacion` T2):** `@typescript-eslint/no-restricted-imports` con patrones `regex` sobre los imports relativos, para no confundir `core/` con `@angular/core`. `shared` importa de `api` solo con `import type` (`allowTypeImports`), `core` no importa de `features`, y cada área tiene su bloque: solo las de la tabla de §2.4 importan de `matricula`, y solo su `index.ts`. Ver `eslint.config.js`.

### 10.3 Código, comentarios y documentos

- **Un archivo por pieza.** Pocos comentarios, en español, solo para explicar **por qué** se hace algo, por ejemplo citando la RUI o la RN que lo justifica.
- **Las reglas se citan, no se repiten:** si un código implementa una RUI o un RFF, lo nombra en un comentario corto o en el nombre de la prueba.
- **`README.md`** con los requisitos, los pasos para levantar el SPA junto a la API y los comandos de §11. Se crea en el primer módulo.
- **Commits:** en la fase 0 hubo un solo commit por entregable. En los módulos del mapa y en las specs de corrección, un commit después de cada tarea, en su rama, y un pull request a `main` al cerrarlo (decisión 5 de `specs/mapa-modulos.md`, 2026-11-23). En las correcciones (`correcciones/COR-SPA-<nn>-<tema>.md`), un commit por punto (decisión 9 del mapa). Mensajes en español, con prefijo (`feat:`, `docs:`, `fix:`).

### 10.4 Dependencias

- **Agregar una dependencia** requiere la aprobación del usuario (`AGENTS.md`), y se anota en §1 con su versión, su licencia y por qué.
- **`pnpm-workspace.yaml`** (pnpm 12, verificado en T1):

```yaml
packages:
  - '.'
saveExact: true              # versiones exactas en package.json, sin ^ ni ~
minimumReleaseAge: 10080     # no instalar versiones publicadas hace menos de una semana
trustPolicy: no-downgrade    # fallar si un paquete perdió evidencia de confianza respecto de versiones anteriores
overrides:                   # versiones forzadas en todo el árbol, por un aviso de pnpm audit
  semver: 7.8.6              # GHSA-rfgr-cjwv-66j6 (`despliegue` T2)
  vite: 8.3.8                 # GHSA-p4f5-76q4-ffq7 (`despliegue` T7)
allowBuilds:                 # scripts de instalación: denegados salvo que se autoricen aquí
  '@parcel/watcher': false
  esbuild: false
  lmdb: false
  msgpackr-extract: false
```

- **Scripts de instalación:**
  - Una dependencia con scripts que no está en `allowBuilds` hace fallar la instalación (`strictDepBuilds`, activo por defecto).
  - Autorizar una (`true`) requiere saber qué hace su script y anotarlo aquí.
  - Las de la lista funcionan sin sus scripts (T1).
- **`overrides`:** fuerzan una versión corregida de un paquete que llega por otro (como `semver` por `@angular/cli`), con el aviso que lo justifica en un comentario. Se quitan cuando el paquete que lo trae ya pide una versión corregida.
- **Excepciones a `minimumReleaseAge`** (en `minimumReleaseAgeExclude`): solo para un parche de seguridad urgente, y con la razón anotada.
- **Instalación reproducible:** el lockfile (`pnpm-lock.yaml`) se versiona. Al clonar se instala con `--frozen-lockfile`, que en CI es el valor por defecto.
- **Solo en desarrollo:** `@playwright/test` y `@types/node` (§1) no tienen scripts de instalación; los navegadores se descargan aparte, con `pnpm exec playwright install`, fuera de `node_modules`.
- **Revisión:** `pnpm audit` antes de cerrar cada módulo. Un hallazgo alto o crítico se resuelve o se anota con su justificación.
- **Las actualizaciones de Angular** (cada seis meses sale una versión mayor) se hacen con `ng update` en un módulo propio, después de confirmar la compatibilidad de FullCalendar y de los demás paquetes (supuesto 1 de la spec).

---

## 11. Comandos y configuración

### 11.1 Requisitos

- **Node 24 LTS** y **pnpm 12.21**, por ejemplo con `npm install -g pnpm@12.21.0`. El campo `packageManager` del `package.json` avisa si la versión no coincide.
- **La API en marcha** en `http://localhost:5022` para desarrollar y para generar los tipos (`README` del backend).

### 11.2 Scripts del `package.json`

| Comando | Script | Para qué |
|---|---|---|
| `pnpm install --frozen-lockfile` | — | Instalar exactamente lo del lockfile (al clonar o en CI) |
| `pnpm start` | `ng serve --port 5173` | Desarrollo en `http://localhost:5173`, el origen que permite el CORS de la API |
| `pnpm build` | `ng build` | Build de producción en `dist/`, con los presupuestos de §8.3 |
| `pnpm test` | `ng test` | Pruebas en modo observador. En CI o antes de cerrar un módulo: `pnpm test --watch=false` |
| `pnpm lint` | `ng lint && tsc -p tsconfig.e2e.json` | ESLint (§10.2), también sobre `e2e/`, y los tipos de las pruebas e2e |
| `pnpm format` | `prettier --write .` | Formatear |
| `pnpm format:check` | `prettier --check .` | Revisar el formato sin cambiar archivos |
| `pnpm api:types` | `openapi-typescript http://localhost:5022/openapi/v1.json -o src/app/api/schema.d.ts` | Regenerar los tipos de la API (§3.2) |
| `pnpm e2e` | `playwright test` | Las pruebas e2e (§9), con la API en marcha y sembrada. Arranca `pnpm start` si el SPA no está corriendo |
| `pnpm e2e:ui` | `playwright test --ui` | El modo UI: elegir una prueba, verla correr y recorrer sus pasos |
| `pnpm e2e:report` | `playwright show-report` | El reporte de la última corrida |
| `pnpm exec playwright install chromium` | — | Descargar el navegador de las pruebas, una vez (`firefox` y `webkit` si se van a usar) |
| `pnpm audit` | — | Revisar las dependencias (§10.4) |

**Antes de cerrar un módulo:** `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build`, `pnpm audit` y `pnpm e2e` con la API en marcha.

### 11.3 Configuración

- **`angular.json`:**
  - `prefix: "sm"`.
  - Generadores con `changeDetection: "OnPush"` y estilos `scss`.
  - Los presupuestos de §8.3.
  - `fileReplacements` para el entorno de desarrollo.
  - En la configuración `production`, `optimization.styles.inlineCritical: false`, para que `index.html` no lleve scripts en línea (§4.5).
- **`src/environments/`:** `apiUrl` y `requestTimeout` (§3.1), `instituteName` ("Instituto de Cursos Libres", RUI-23) y `version`.
- **Versión en el pie (RUI-23):**
  - `version` se importa del `package.json` en `environments/`, así que sale del build y no de la API.
  - Empieza en `0.1.0` y la versión menor sube al cerrar cada módulo del mapa. Al cerrar `sistema`, el último, sube a `1.0.0` (decisión 2 de [`SPEC-16-sistema`](../specs/SPEC-16-sistema.md)).
- **`pnpm-workspace.yaml`:** §10.4.
- **Sin secretos en el frontend:** todo lo que va en `environments/` es público (llega al navegador).
- **`public/`:** además de los íconos y el favicon, `_headers` (los encabezados de Cloudflare Pages, §4.5) y `theme-init.js` (el modo oscuro antes del primer pintado, §6.6).

### 11.4 CI/CD y publicación

`.github/workflows/ci.yml` (`SPEC-21-despliegue`; el detalle de la operación, en la sección *Despliegue* del `README`):
- **`build-test`**, en cada pull request hacia `main` y en cada push a `main`: Node 24, el pnpm de `packageManager`, `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build`. Sube la salida como artefacto `dist`.
- **`audit`**, igual: `pnpm audit`. Cualquier aviso lo deja en rojo (decisión 8 de la spec). Se corrige con un `override` (§10.4); si no hay versión corregida, se ignora en `auditConfig.ignoreGhsas` solo con la aprobación del usuario.
- **`deploy`**, solo en un push a `main` con los dos en verde: publica el mismo artefacto en el proyecto `sistema-matricula` de Cloudflare Pages y verifica que el sitio sirve ese build. Los secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` van solo en los secretos del repositorio de GitHub.
- `main` está protegida por el ruleset `proteccion-main`: pull request obligatorio y `build-test` y `audit` en verde. Mezclar un pull request a `main` es publicar.

---

## 12. Orden de implementación

Fue la base de `specs/mapa-modulos.md`, y se cumplió. Desde el cierre de los primeros módulos, el orden, el estado y las decisiones los lleva el **mapa**; esta sección queda como resumen de lo construido.

**Los módulos del mapa**, en el orden en que se construyeron:

| # | Módulo | Contenido | Vistas |
|---|---|---|---|
| 1 | `fundacion` | Crear el proyecto con el CLI y pnpm (§11); `pnpm-workspace.yaml`, ESLint, Prettier y carpetas de §2.2; `environments/`; tema, paleta, tipografía e íconos (§6.6); locale, `AppDateAdapter`, formateadores y pipes (§7), con sus pruebas | — |
| 2 | `nucleo` | `api/` base (tipos generados, `models.ts`, paginación, `ApiError`, `API_URL`); `SessionService`, interceptores y guardas (§4); layout con el menú por rol, el menú de la cuenta y el pie; páginas del sistema | `V-09`, `V-10` |
| 3 | `componentes` | `shared/ui` y `shared/forms`: `ContentState`, `ActionError`, `NotificationService`, `Banner`, `ConfirmService`, `SubmitButton`, `PasswordField`, validadores, `applyServerErrors`, `PaginatedList`, `FilterBar`, `StatusBadge`, `DetailHeader`, `SearchSelect` (§5, §6), y el catálogo de componentes | — |
| 4 | `acceso` | Inicio de sesión, cambio obligatorio, olvido y registro; el perfil, el cambio de contraseña y los datos de contacto | `V-02` a `V-08` |
| 5 | `oferta` | La oferta académica, sin la acción "Matricular" (la agregó `matricula`) | `V-01` |
| 6 | `catalogos` | Cursos, periodos y aulas. La ocupación del aula la agregó `grupos` | `V-20` a `V-27` |
| 7 | `personas` | Administradores, estudiantes y profesores. Las secciones de matrícula, grupos y horario de `V-16` y `V-19` las agregó `matricula` | `V-11` a `V-19` |
| 8 | `grupos` | Grupos y horarios; `WeeklySchedule` y `PeriodoSelect` (§6.3), y con ellos la ocupación de `V-27` | `V-28` a `V-30` |
| 9 | `matricula` | Mis matrículas, mi horario y mis grupos; las ventanas `V-32` y `V-33` y el retiro; y las secciones que §3.7 de los requerimientos agrega a `V-01`, `V-16`, `V-19`, `V-22` y `V-30` | `V-31` a `V-35` |
| 10 | `sistema` | Auditoría y errores, y los enlaces "Ver historial de cambios" de los detalles (RFF-40). Versión `1.0.0` | `V-36` a `V-38` |
| 11 | `cambios-estado` | Los cambios de estado de los grupos de un periodo en lote (RF-61 de la API), con la acción "Cambiar estados" de `V-23` | `V-39` |
| 12 | `modo-demo` | Las cuentas protegidas de la API (RF-62, RN-53, RN-54): las acciones de cuenta según `proteccion` en personas y en la cuenta propia (§4.4) | — (cambia `V-06` a `V-08` y `V-11` a `V-19`) |

**Las specs de corrección**, que cambian lo construido sin ser un módulo del mapa (decisión 9 del mapa), en orden: `nombres` (§10.1), `sesiones` (§4.1 y §4.2), `apariencia` (§6.6, modo claro y oscuro), `filtro-estado` (el filtro "Estado", §6.2), `e2e` (las pruebas e2e, §9) y `despliegue` (la publicación y la CI/CD, §3.1, §4.5 y §11.4). Los ajustes chicos van como correcciones, en `correcciones/` (`COR-SPA-<nn>`).

- **El orden siguió el de los requerimientos y los wireframes:** primero lo transversal, después las áreas de §3. Las secciones que una vista recibe de un área posterior se completaron con esa área, como hicieron los wireframes (decisión 2 del mapa).
- **Cada módulo se verifica** con las pruebas de §9, el comando de cierre de §11.2 y la revisión de sus vistas contra los wireframes, con la API en marcha.
- **Lighthouse (§8.3)** se midió al cerrar `nucleo`, `componentes` y `sistema` (LCP de 1,0 s, `sistema` T8).
- **`Retry-After` y `Location` (COR-02 de la API):** la API los expone por CORS; `acceso` lo comprobó desde el navegador.

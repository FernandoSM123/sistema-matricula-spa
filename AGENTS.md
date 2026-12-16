# AGENTS.md — Frontend (SPA) Sistema de Matrícula

Frontend web del sistema de matrícula de un instituto de cursos libres. Consume la API de `../sistema-matricula-api`. Es una SPA en **Angular 22** con Angular Material, TypeScript estricto y pnpm.

## Fuentes de verdad
- **Contrato y reglas de negocio:** la API.
  - `../sistema-matricula-api/docs/requerimientos.md` (RF-01..RF-62, RN-01..RN-54).
  - `../sistema-matricula-api/specs/SPEC-<nn>-<modulo>.md` (endpoints, DTOs, códigos de error).
  - El OpenAPI en `http://localhost:5022/openapi/v1.json`, con la API en marcha.

  El frontend **no redefine** esas reglas: las cita por código. Los ajustes a la API posteriores al cierre de sus módulos están en `../sistema-matricula-api/correcciones/` (COR-01 resolvió las brechas B-01, B-02 y B-04; COR-02, la B-05).
- **Fase 0 (fundamentos):** `specs/fase-0.md`.
- **Qué construir en el frontend:** `docs/requerimientos.md` (vistas `V-xx`, `RFF-xx`, `RUI-xx` y las brechas con el backend en §8).
- **Cómo se ven las vistas:** `docs/wireframes/` (guía, no contrato).
- **Cómo construirlo:** `docs/arquitectura.md` (stack, carpetas, integración con la API, sesión, formularios, componentes, estilo, formatos, pruebas, convenciones y orden de implementación).
- **Mapa de módulos:** `specs/mapa-modulos.md` (módulos, orden, verificaciones heredadas y decisiones).
- **Correcciones del SPA posteriores al cierre de los módulos:** `correcciones/COR-SPA-<nn>-<tema>.md`, con su índice, su formato y la forma de trabajarlas en `correcciones/README.md`.

Si algo de una spec contradice estos documentos, o el frontend necesita algo que la API no ofrece, detente y pregunta; no elijas por tu cuenta.

## Comandos
Requisitos: Node 24 LTS, pnpm 12.21 y la API en marcha en `http://localhost:5022` (ver su `README`).

```bash
pnpm install --frozen-lockfile   # instalar exactamente lo del lockfile
pnpm start                       # ng serve --port 5173 (el origen que permite el CORS de la API)
pnpm build                       # build de producción, con presupuestos de tamaño
pnpm test --watch=false          # pruebas unitarias (Vitest)
pnpm lint                        # ESLint, incluidas las dependencias entre carpetas
pnpm format:check                # Prettier en modo revisión (pnpm format para aplicar)
pnpm api:types                   # regenerar src/app/api/schema.d.ts desde el OpenAPI
pnpm audit                       # revisar las dependencias (también en la CI: bloquea el merge)
pnpm e2e                         # pruebas e2e (Playwright), con la API sembrada y E2E_PASSWORD; modo-demo, con E2E_DEMO_PASSWORD (README)
pnpm e2e:ui                      # modo UI: elegir una prueba y verla correr
```

**Antes de cerrar un módulo:** `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build`, `pnpm audit` y `pnpm e2e`. En GitHub, la CI (`.github/workflows/ci.yml`) repite `build-test` y `audit` en cada pull request, y `main` solo acepta un pull request con los dos en verde. Mezclar a `main` publica el SPA en `https://sistema-matricula.pages.dev` (README, *Despliegue*). Un aviso de `pnpm audit` bloquea: se corrige con un `override` en `pnpm-workspace.yaml`, o se ignora solo con la aprobación del usuario. Las pruebas e2e van en `e2e/`, por rol y nombre accesible, sin `data-testid` ni `waitForTimeout` (`docs/arquitectura.md` §9). Después, revisar sus vistas contra los wireframes con la API en marcha (`docs/arquitectura.md` §9, §11). En cada formulario, provocar el error de un campo y comprobar que los demás de su fila no cambian de alto.

## Estructura del código
```
src/app/
  api/        Contrato con la API: schema.d.ts (generado, no se edita), models.ts, paginación, ApiError y un cliente por recurso (*-api.ts). Es la única carpeta que usa HttpClient
  core/       Una sola instancia: sesión (único acceso a sessionStorage), modo claro u oscuro (único acceso a localStorage), interceptores, guardas, layout, páginas V-09 y V-10, configuración
  shared/     Sin API ni sesión: componentes de ui/, formatting/ (pipes) y forms/ (validadores)
  features/   Una carpeta por área, cargada en diferido: acceso, oferta, cuenta, personas, catalogos, grupos, matricula, sistema
src/styles/   Paleta (--sm-*), tema de Material y estilos globales
```
- **Dependencias permitidas:**
  - `api` → nada del SPA.
  - `shared` → `api` (solo tipos).
  - `core` → `api` y `shared`.
  - `features` → `core`, `shared` y `api`.
  - Entre áreas, solo el `index.ts` de `matricula`.

  Las hace cumplir ESLint (`docs/arquitectura.md` §2.3, §2.4).
- **Nombres** (`docs/arquitectura.md` §10.1):
  - **En español, sin tildes ni ñ:**
    - Las entidades del instituto y sus datos, con el nombre de la API: `Curso`, `Matricula`, `Rol`, `session.rol()`, `debeCambiarContrasena`. "Rol" también dentro de nombres técnicos: `rolGuard`.
    - Las rutas de la URL y las carpetas de área.
  - **En inglés, todo lo técnico:** componentes de interfaz, clases, funciones, verbos, constantes, carpetas técnicas, clases CSS y piezas de Angular. Por ejemplo, `Layout`, `Footer`, `SessionService`, `authGuard`, `errorInterceptor`, `AppDateAdapter`, `enroll()`.
  - **Combinados:** entidad y parte técnica, como `CursosApi`, `CursoDetail` o `EnrollDialog`. Los pipes propios llevan el prefijo `sm` (`smDate`).
  - Archivos en kebab-case: `cursos-api.ts`, `session-service.ts`, `auth-guard.ts`, `date-pipe.ts`. Los componentes van sin sufijo.
  - Prefijo de selectores `sm` (§10).

## Límites
**Siempre**
- Documentos e interfaz en español; la interfaz, con trato de usted.
- Mantener al día los estados de las specs, las tareas, `specs/fase-0.md` y, después, `specs/mapa-modulos.md`.
- Seguir `docs/arquitectura.md`:
  - Componentes standalone con `OnPush`, signals e `inject()`.
  - Reactive Forms tipados.
  - `httpResource` para las consultas y `HttpClient` para las acciones, siempre desde `api/`.
  - Errores de la API como `ApiError`, presentados según §3.5.
  - Estado de los listados en la URL.
- Grilla de los formularios (`docs/arquitectura.md` §5.1): 16 px (`--sm-space-3`) entre filas y columnas, y `align-items: start`. Sin esto, los campos se ven pegados y el error de un campo estira los demás de su fila. Ya pasó en `sign-up` y en los formularios de `catalogos`; no copiar el `scss` de un formulario sin revisarlo.
- Campos de texto (`docs/arquitectura.md` §5.1): cada `input` de texto, correo o teléfono y cada `textarea` lleva `<sm-clear-button matSuffix [control]="…" label="…" />`, la "x" que borra lo escrito. No en contraseñas, fechas, números ni `mat-select`.
- Margen de las vistas (`docs/arquitectura.md` §5.1): lo da `main` del layout (24 px; 16 px en celular). El contenedor de una vista (`.page`) no lleva padding propio.
- Tamaño de los controles: densidad -1 en el tema (`docs/arquitectura.md` §6.1). No agrandar campos ni botones vista por vista.
- Listados (`docs/arquitectura.md` §6.2): los filtros y la tabla, juntos en una card blanca con borde, como los formularios. Todas las columnas, también la de acciones, alineadas a la izquierda. Si los registros se pueden abrir o administrar, la última columna es "Acciones": un botón de tres puntos que abre un `mat-menu` con todas las acciones del rol, cada una con su ícono ("Ver detalle", Editar, Desactivar o Reactivar, Eliminar al final y en rojo). La columna principal no lleva enlace.
- Formatos con los formateadores de `shared/formatting` (`es-CR` y zona `America/Costa_Rica`). Las fechas `DateOnly` nunca pasan por `new Date('yyyy-MM-dd')`.
- Escribir las pruebas de las piezas que lista `docs/arquitectura.md` §9.

**Preguntar antes**
- Interpretar un requerimiento ambiguo o una regla del backend.
- El nombre o el idioma de algo, cuando la regla de `docs/arquitectura.md` §10.1 no lo deja claro.
- Añadir dependencias (se fijan en `docs/arquitectura.md` §1 y §10.4) o autorizar scripts de instalación en `allowBuilds`.
- Cambiar una decisión de `docs/arquitectura.md`, un color de la paleta (hay que recalcular el contraste) o las reglas de dependencias entre carpetas.
- Saltar o borrar una prueba que falla.

**Nunca**
- Modificar la API desde este proyecto. Las brechas con el backend se anotan en `docs/requerimientos.md` y se deciden aparte.
- Guardar o mostrar contraseñas o temporales fuera de los campos de formulario que las piden.
- Poner secretos en el repositorio o en `src/environments/`, que llega al navegador. Los de Cloudflare (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) van solo en los secretos del repositorio de GitHub, nunca en el código, el workflow ni el log.
- Poner el token o el refresh token en la dirección, escribirlos en la consola o enviarlos a un origen que no sea la API. El refresh token solo va en el cuerpo de `POST /auth/refresh`. No usar `console.*` en el código de la aplicación.
- Usar `innerHTML` con datos de la API o `bypassSecurityTrust*`; cargar scripts, fuentes o íconos desde un CDN. Única excepción: `bypassSecurityTrustResourceUrl` en `core/config/icons.ts`, sobre las rutas fijas de `public/icons/` que exige `MatIconRegistry.addSvgIcon` (decisión del usuario, 2026-11-23).
- Editar a mano `src/app/api/schema.d.ts`, desactivar las opciones estrictas de TypeScript o usar `any`.
- Estilar FullCalendar con selectores de sus clases internas, que llevan hash (`docs/arquitectura.md` §6.3).

## Flujo de trabajo
Usar la skill **spec-driven-development**: `specs/SPEC-<nn>-<id>.md` → `tasks/<nn>-<id>/` → implementación tarea por tarea, con aprobación del usuario en cada fase.
- **Numeración** (decisión 10 del mapa): `<nn>` es el número de dos cifras en el orden de implementación de todo lo que tiene spec (fase 0, módulos y specs de corrección), del `01-requerimientos` en adelante. El siguiente número se asigna al crear la spec y no se reutiliza. El id (`<id>`), la rama y las rutas no llevan número. Las specs de la API se citan con su propio número (`SPEC-06-grupos` de la API).
- En la fase 0, plan y tareas van en un solo `tasks/<nn>-<id>/todo.md`.
- Los módulos del mapa usan `plan.md` y `todo.md`, y siguen el orden de `specs/mapa-modulos.md`.
- Cada módulo se trabaja en su rama (`<id>`) y se integra a `main` con un pull request. Se hace un solo commit por tarea, con el código y la actualización de `todo.md`, la spec y el mapa; en la columna "Commit" del `todo.md` se marca ✅ (sin el hash).

### Correcciones y cambios después del cierre
Según el tamaño del cambio (decisión 9 del mapa; detalle en `correcciones/README.md`):
- **Corrección** (`correcciones/COR-SPA-<nn>-<tema>.md`): uno o dos commits, sin decisiones de diseño abiertas. Un texto, un estilo, un desfase entre los documentos y el código, o un cambio de la API que solo hay que adaptar o verificar. Sin plan ni `todo.md`: el documento lleva los puntos (`C-01`…), la decisión, la verificación y el historial; un commit por punto, en la rama `cor-spa-<nn>`, o en la del módulo en curso si surge durante uno.
- **Spec** (`specs/SPEC-<nn>-<id>.md` y `tasks/<nn>-<id>/`): necesita plan, varias tareas o decisiones de diseño, como `sesiones`, `apariencia` o `filtro-estado`.
- **Módulo nuevo del mapa:** una funcionalidad nueva, como `cambios-estado`.
- En la duda, preguntar. Si una corrección crece mientras se trabaja, se detiene y pasa a una spec.
- Las correcciones de la API se citan con su número ("COR-07 de la API"); las del SPA, siempre con `COR-SPA`.

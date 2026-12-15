# Tareas: modo-demo

Módulo `modo-demo` del [mapa](../../specs/mapa-modulos.md), el 12. Spec: [`specs/SPEC-20-modo-demo.md`](../../specs/SPEC-20-modo-demo.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-12-14). Completadas: 7/7 tareas

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la verificación indicada, con la API de `modo-demo` en marcha y `Demo:Enabled`, en los dos modos (decisión 8 del mapa);
- un solo commit en la rama `modo-demo`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas unitarias | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Tipos, sesión y regla | Completada | ✅ | ✅ | ✅ | ✅ |
| T2. Administradores | Completada | ✅ | ✅ | ✅ | ✅ |
| T3. Estudiantes | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. Profesores | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. Mi cuenta | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. Pruebas e2e | Completada | ✅ | ✅ | ✅ | ✅ |
| T7. Documentos y cierre | Completada | ✅ | ➖ | ✅ | ✅ |

**Estados de tarea:**
- **Pendiente:** no se ha empezado.
- **En progreso:** se está trabajando en ella.
- **Implementada:** el código está hecho, pero falta alguna columna o la revisión del usuario.
- **Bloqueada:** no puede avanzar; se indica el motivo debajo de la tabla.
- **Completada:** todas las columnas en ✅ o ➖.

**T1:**
- `pnpm api:types` solo agrega `proteccion` (`ProteccionCuenta`) a los cuatro esquemas.
- Comprobado con la API en marcha: el propietario entra con `E2E_PASSWORD` (decisión 3) y `GET /me` trae `Propietario`; un estudiante de prueba, `Ninguna`; `GET /administradores` lista al administrador demo con `Demo`. En la revisión de T2, el usuario comprobó que con una cuenta demo la sesión guardada (`matricula.session`) lleva `"proteccion":"Demo"`.
- `src/testing/`: `ADMINISTRADOR_PROPIETARIO`, `ADMINISTRADOR_DEMO`, `ESTUDIANTE_DEMO`, `PROFESOR_DEMO` y `ESTUDIANTE_DEMO_PROFILE`.
- Carga inicial: 515,01 kB.

**T2:**
- `protected-note.ts`: `protectedNote(proteccion)` y `proteccionMarca(proteccion)`, que usan también estudiantes y profesores.
- La nota del detalle va en un `Banner` informativo debajo del encabezado; en el formulario, el mismo `Banner` con "Volver al detalle" (`backLink`) reemplaza al formulario.
- Revisión del usuario: la marca dice "Demo" en lugar de "Demostración". Aprobó el aspecto para estudiantes y profesores.
- Carga inicial: 515,01 kB.

**T3:** el listado de estudiantes no tenía la clase `.name` de `V-11`; se agregó para separar el nombre de la marca. Las pestañas de `V-16` no cambian. Revisada por el usuario con la API. Carga inicial: 515,01 kB.

**T4:** como T3, con la clase `.name` en el listado de profesores. Las pestañas de `V-19` no cambian. Revisada por el usuario con la API. Carga inicial: 515,01 kB.

**T5:**
- `V-06` y `V-08` deciden con la `proteccion` de su propio `GET /me`; `V-07` y el menú de la cuenta, con la de la sesión.
- `features/cuenta/demo-note.ts` repite el texto de `protectedNote`, porque `cuenta` no puede importar `personas`.
- Revisada por el usuario con la API, incluido el cierre de una sola sesión en una cuenta demo (RN-52). Carga inicial: 515,01 kB (el menú de la cuenta es diferido).

**T6:**
- `submitLogin` pasó de `acceso.spec.ts` a `e2e/support/login-form.ts`, para usarlo también en `modo-demo.spec.ts`. Ninguna prueba existente cambió por las filas demo.
- Decisión 4 de la spec, tomada durante la tarea: con una cuenta demo, el aviso al cerrar sesión dice solo "Cerró sesión." (`aviso=sesion-cerrada-demo`, en `SessionService`, `unsavedChangesGuard` y `V-01`, con sus pruebas unitarias).
- `pnpm e2e`: 36 en verde con `E2E_DEMO_PASSWORD`; sin ella, 33 y 3 saltadas. Carga inicial: 515,07 kB.

**T7:** los documentos del Alcance 5, el estado "Cuenta de demostración" en el wireframe de `V-16` y la versión `1.3.0`. En la spec se quitó de "Fuera de alcance" lo que contradecía la decisión 4, y el criterio 7 se ajustó al plan de T6. Revisada y aprobada por el usuario. Verificación de cierre: 1841 pruebas, `pnpm audit` sin vulnerabilidades, `pnpm e2e` 36 en verde, 515,07 kB.

**Columnas:** ✅ hecho · ⬜ pendiente · ➖ no aplica

## Verificaciones heredadas

| Origen | Verificación | Tarea |
|---|---|---|
| `componentes`, `cor-spa-02` | La carga inicial quedó en 514,67 kB al cerrar COR-SPA-02, con la meta de 550 kB (§8.3 de la arquitectura). Se mide en cada tarea y, si pasa de 550 kB, se decide antes de seguir | Cada tarea; T7 |

## Detalle

### T1. Tipos, sesión y regla
- Requisito: la API de `modo-demo` en marcha (plan, "Requisito antes de T1").
- Acceptance:
  - `pnpm api:types`: `proteccion` en `AdministradorResponse`, `EstudianteResponse`, `ProfesorResponse` y `ProfileResponse`, sin otros cambios en el contrato. El alias `ProteccionCuenta` en `models.ts`.
  - `src/testing/`: `proteccion: 'Ninguna'` en los datos existentes, más una cuenta `Demo` y el propietario.
  - `SessionService`: `proteccion` en la sesión, desde `GET /me`; el signal `proteccion()`; `'Ninguna'` antes de `GET /me`, si falla y en una sesión guardada sin el dato; `canChange(cuenta)`.
  - `StatusBadge`: las marcas `demo` ("Demo") y `propietario` ("Propietario").
- Verify:
  - Pruebas primero en `session-service.spec.ts`: `proteccion` desde `GET /me`; una sesión guardada sin el dato vale `Ninguna`; un valor desconocido invalida la sesión; `canChange` con los tres valores, con la propia cuenta y con otra, y sin identidad.
  - `status-badge.spec.ts`: las dos marcas.
  - Todas las pruebas existentes en verde con los tipos nuevos.
  - Con la API en marcha: `GET /me` del administrador demo trae `proteccion: Demo`, y el del propietario, `Propietario`.
- Files: `src/app/api/schema.d.ts` (generado), `src/app/api/models.ts`, `src/app/core/session/session-service.ts` (+ spec), `src/app/shared/ui/status-badge/status-badge.ts` (+ spec), `src/testing/personas.ts`, `src/testing/session.ts`

### T2. Administradores
- Acceptance:
  - `features/personas/protected-note.ts` (nuevo): `protectedNote(proteccion)`, con los dos textos de la spec (Alcance 2), y `null` con `Ninguna`.
  - `V-11`: la marca junto al nombre. Con `!canChange(e)`, el menú de la fila solo con "Ver detalle".
  - `V-13`: la marca en el encabezado y la nota en un `Banner` informativo. Sin Editar, Reenviar temporal, Desactivar ni Reactivar si no se puede cambiar; los historiales siguen.
  - `V-12` en modo edición sobre una cuenta protegida: el `Banner` con la nota y "Volver al detalle", sin el formulario.
  - El propietario sobre su propia cuenta y las cuentas `Ninguna`: sin cambios.
- Verify:
  - Pruebas primero en `protected-note.spec.ts`.
  - `administrador-list.spec.ts`, `administrador-detail.spec.ts` y `administrador-form.spec.ts`: con `Demo`, con el propietario visto por otro administrador y por sí mismo, y con `Ninguna`.
  - Con la API en marcha, el usuario revisa con el administrador demo y con el propietario: las marcas y el menú en `V-11`, la nota y el encabezado en `V-13`, y `/administradores/<id>/editar` de una cuenta protegida, a 360 px y en los dos modos. **Punto de control:** aprueba el aspecto antes de T3.
- Files: `src/app/features/personas/protected-note.ts` (+ spec), `src/app/features/personas/administrador-{list,detail,form}/*` (+ spec)

### T3. Estudiantes
- Acceptance:
  - `V-14`: la marca y el menú de la fila sin Editar, Reenviar temporal, Desactivar, Reactivar ni Eliminar en una cuenta demo.
  - `V-16`: la marca, la nota y el encabezado sin esas acciones. Las pestañas de matrículas y horario no cambian: el administrador puede matricular y retirar al estudiante demo (los datos relacionados no se protegen).
  - `V-15` en modo edición sobre una cuenta demo: el `Banner` en lugar del formulario.
- Verify:
  - `estudiante-list.spec.ts`, `estudiante-detail.spec.ts` y `estudiante-form.spec.ts`, con `Demo` y con `Ninguna`.
  - Con la API en marcha, el usuario revisa con el administrador demo el estudiante demo en `V-14`, `V-16` (y que puede retirar una de sus matrículas) y `/estudiantes/<id>/editar`.
- Files: `src/app/features/personas/estudiante-{list,detail,form}/*` (+ spec)

### T4. Profesores
- Acceptance:
  - `V-17`, `V-19` y `V-18`, como en T3. En `V-19`, los grupos y el horario no cambian.
- Verify:
  - `profesor-list.spec.ts`, `profesor-detail.spec.ts` y `profesor-form.spec.ts`, con `Demo` y con `Ninguna`.
  - Con la API en marcha, el usuario revisa el profesor demo en `V-17`, `V-19` y `/profesores/<id>/editar`.
- Files: `src/app/features/personas/profesor-{list,detail,form}/*` (+ spec)

### T5. Mi cuenta
- Acceptance:
  - `V-06` con una cuenta demo: sin "Cambiar contraseña", "Editar mis datos de contacto" ni "Editar mis datos", con la nota de demostración.
  - `V-07` y `V-08` con una cuenta demo: el `Banner` con "Volver a Mi perfil", sin el formulario.
  - El menú de la cuenta sin "Cambiar contraseña" con una cuenta demo.
  - El propietario y las demás cuentas: sin cambios.
- Verify:
  - `profile.spec.ts`, `change-password.spec.ts`, `contacto-form.spec.ts` y las del menú de la cuenta en `layout.spec.ts`, con `Demo` y con `Ninguna`.
  - Con la API en marcha, el usuario revisa con las tres cuentas demo `V-06`, el menú de la cuenta, `/cambiar-contrasena` y `/mis-datos-contacto`; con el propietario, que todo sigue igual. También que, con la misma cuenta demo en dos ventanas privadas, cerrar sesión en una no cierra la otra.
- Files: `src/app/features/cuenta/{profile,change-password,contacto-form}/*` (+ spec), `src/app/core/layout/user-menu/user-menu.ts` , `src/app/core/layout/layout.spec.ts` (las pruebas del menú de la cuenta)

### T6. Pruebas e2e
- Acceptance:
  - `global-setup.ts`: el mensaje de la decisión 3 si el administrador no entra con `E2E_PASSWORD`.
  - `support/api.ts` y `support/session.ts`: `demoPassword()` y `DEMO_ACCOUNTS`.
  - `modo-demo.spec.ts` (nuevo), que se salta sin `E2E_DEMO_PASSWORD` o sin las cuentas demo:
    - Las tres cuentas demo entran por `V-02` a la página de inicio de su rol.
    - El administrador demo ve su cuenta y la del propietario en `V-11` sin acciones de cuenta y con su marca, y el estudiante demo en `V-16` igual.
    - El estudiante demo no ve "Cambiar contraseña" en `V-06` ni en el menú.
    - Con la misma cuenta demo en dos contextos, cerrar sesión en uno no cierra el otro.
  - `e2e/.env.example`: `E2E_DEMO_PASSWORD` y la nota de `AdminSeed:Password`.
  - Las pruebas existentes que dependan de que no haya cuentas demo en los listados, ajustadas.
- Verify: `pnpm e2e` completo en verde con las cuentas demo activas y `E2E_DEMO_PASSWORD`; sin la variable, `modo-demo.spec.ts` aparece como saltada y el resto en verde. Con una contraseña de administrador distinta (por ejemplo, `E2E_PASSWORD` cambiada a mano), el mensaje de `global-setup.ts`. `pnpm lint` incluye `e2e/`.
- Files: `e2e/global-setup.ts`, `e2e/support/api.ts`, `e2e/support/session.ts`, `e2e/support/login-form.ts`, `e2e/acceso.spec.ts`, `e2e/modo-demo.spec.ts`, `e2e/.env.example`; por la decisión 4, `core/session/session-service.ts`, `core/guards/unsaved-changes-guard.ts` y `features/oferta/oferta-list/*` (con sus pruebas)

### T7. Documentos y cierre
- Acceptance:
  - `docs/requerimientos.md`: lo del Alcance 5 de la spec (RF-62, RN-53 y RN-54 en §1.2; RFF-08 a RFF-17; el cierre de sesión de una cuenta demo en §1.3 y RFF-03; la línea de estado).
  - `docs/arquitectura.md` §4: `proteccion` en la sesión y `canChange`.
  - El wireframe de `V-16` con el estado "Cuenta de demostración".
  - `AGENTS.md`: "RF-01..RF-62, RN-01..RN-54" y `E2E_DEMO_PASSWORD`.
  - `README.md`: `AdminSeed:Password` igual a `TestData:Password` en desarrollo (decisión 3) y `E2E_DEMO_PASSWORD`.
  - La versión `1.3.0` en `package.json`.
  - La spec y el mapa: estado, historial y criterios de éxito.
- Verify:
  - `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build`, `pnpm audit` y `pnpm e2e`.
  - `docs/wireframes/verificar-enlaces.sh` sin errores.
  - La verificación manual de la spec, con el usuario.
  - Los 9 criterios de éxito de la spec, revisados uno por uno al final de esta tarea.
- Files: `docs/requerimientos.md`, `docs/arquitectura.md`, `docs/wireframes/admin/V-16-estudiante.html`, `AGENTS.md`, `README.md`, `package.json`, `specs/SPEC-20-modo-demo.md`, `specs/mapa-modulos.md`

#### Revisión de los criterios de éxito

| # | Criterio | Resultado |
|---|---|---|
| 1 | Las tres cuentas demo entran por `V-02` a la página de inicio de su rol | ✅ `modo-demo.spec.ts` (las tres, por el formulario); verificado por el usuario (T5) |
| 2 | Ninguna vista ofrece una acción que la API rechace con `409 RN-53` | ✅ Pruebas de `canChange` y de las vistas de personas y de la cuenta (T1 a T5); `modo-demo.spec.ts`; verificado por el usuario |
| 3 | Las cuentas protegidas llevan su marca en listados y detalles, con la nota | ✅ T2 a T4, con pruebas por vista; verificado por el usuario |
| 4 | El propietario sobre sí mismo y las cuentas `Ninguna`, como antes | ✅ Pruebas del propietario en administradores (T2) y todas las pruebas existentes sin cambios; `pnpm e2e` con `admin@instituto.local` |
| 5 | Formularios, `V-07` y `V-08` abiertos por la dirección sobre una cuenta protegida, sin formulario | ✅ Pruebas de los tres formularios de personas y de `V-07` y `V-08`; verificado por el usuario |
| 6 | `pnpm e2e` en verde con `E2E_PASSWORD`, y `modo-demo.spec.ts` con las cuentas demo | ✅ T6 y T7: 36 en verde, sobre la base sembrada por la API de `modo-demo` |
| 7 | Sin correos ni contraseñas de las cuentas protegidas en el código de la aplicación; sin contraseñas en el repositorio | ✅ Búsqueda en `src/app` (fuera de las pruebas) sin resultados; `e2e/.env` no se versiona (redacción del criterio ajustada en T7 al plan de T6) |
| 8 | Requerimientos, arquitectura, wireframes, `AGENTS.md`, README y mapa al día | ✅ T7 (`verificar-enlaces.sh` sin errores) |
| 9 | Los comandos de cierre y `pnpm audit` sin errores; la carga inicial dentro de 550 kB | ✅ T7: 1841 pruebas, sin vulnerabilidades, 515,07 kB |


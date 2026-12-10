# Tareas: personas

Módulo `personas` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-12-personas.md`](../../specs/SPEC-12-personas.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-12-02)

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la verificación indicada;
- un solo commit en la rama `personas`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas unitarias | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Clientes de la API | Completada | ✅ | ✅ | ✅ | ✅ |
| T2. Identidad en la sesión | Completada | ✅ | ✅ | ✅ | ✅ |
| T3. Piezas compartidas | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. Área y `V-14` Estudiantes | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. `V-16` detalle de estudiante | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. `V-15` formulario de estudiante | Completada | ✅ | ✅ | ✅ | ✅ |
| T7. `V-17` y `V-19` Profesores | Completada | ✅ | ✅ | ✅ | ✅ |
| T8. `V-18` formulario de profesor | Completada | ✅ | ✅ | ✅ | ✅ |
| T9. `V-11` y `V-13` Administradores | Completada | ✅ | ✅ | ✅ | ✅ |
| T10. `V-12` formulario de administrador y "Editar mis datos" | Completada | ✅ | ✅ | ✅ | ✅ |
| T11. Cierre | Completada | ✅ | ➖ | ✅ | ✅ |

**Estados de tarea:**
- **Pendiente:** no se ha empezado.
- **En progreso:** se está trabajando en ella.
- **Implementada:** el código está hecho, pero falta alguna columna o la revisión del usuario.
- **Bloqueada:** no puede avanzar; se indica el motivo debajo de la tabla.
- **Completada:** todas las columnas en ✅, ➖ o ⏳.

**Columnas:** ✅ hecho · ⬜ pendiente · ➖ no aplica · ⏳ parte diferida a otro módulo (anotada en sus tareas)

## Verificaciones heredadas

Copiadas del [mapa](../../specs/mapa-modulos.md) al crear esta lista:

| Origen | Verificación | Tarea |
|---|---|---|
| `componentes` | La carga inicial quedó en 499,80 kB al cerrar `catalogos`, a 0,2 kB de la meta de 500 kB (§8.3). Cada módulo mide el build y, si pasa de 500 kB, se decide antes de seguir: sacar el menú lateral de la carga inicial o subir la meta | Cada tarea; T11. **En T2** pasó a 500,33 kB y el usuario subió la meta a 550 kB. **En T11**, 500,48 kB, sin `features/` en la carga inicial |
| `catalogos` | `pnpm audit` tiene un crítico solo de desarrollo: `cross-spawn` 7.0.6 por ESLint (GHSA-c859-jr93-m5j4). Desde el 2026-12-06 (`minimumReleaseAge`), `pnpm update cross-spawn`, los comandos de cierre y `pnpm audit` sin críticos | T11 (si es antes del 2026-12-06, pasa a `grupos`). **En T11** (2026-12-03, antes de la fecha) pasa a `grupos`; el identificador correcto del crítico es GHSA-ghv9-86vm-4v8m |

## Detalle

### T1. Clientes de la API
- Acceptance:
  - `api/models.ts`: alias de `AdministradorResponse`, `AdministradorCreatedResponse`, `CreateAdministradorRequest`, `UpdateAdministradorRequest`, los equivalentes de `Estudiante` y `Profesor`, y `ResendTemporaryPasswordResponse`.
  - `api/administradores-api.ts`: `AdministradoresFilters` (`ListParams`) y `AdministradoresApi` con `listResource`, `getResource(id)`, `create` y `update`.
  - `api/estudiantes-api.ts`: `EstudiantesFilters` y `listResource`, `getResource(id)`, `create`, `update`, `deactivate`, `reactivate` y `delete`, junto a `signUp`. Se actualiza el comentario de la clase.
  - `api/profesores-api.ts`: `ProfesoresFilters` y `ProfesoresApi` con los mismos métodos que `EstudiantesApi` (sin `signUp`).
  - `api/usuarios-api.ts`: `UsuariosApi` con `resendTemporaryPassword(usuarioId)`, `deactivate(usuarioId)` y `reactivate(usuarioId)`.
  - Los recursos con `id` no piden nada si el id es `null`, como en `catalogos`.
  - `src/testing/personas.ts`: administradores (activo, inactivo, sin último ingreso), estudiantes (activo, inactivo, sin fecha de nacimiento ni dirección), profesores (activo, inactivo, sin especialidad ni fecha de contratación), las respuestas de registro con `correoEnviado` `true` y `false`, y sus páginas.
- Verify:
  - Pruebas con `HttpTestingController`: cada método con su verbo, URL, cuerpo y parámetros (sin los vacíos); los recursos con `id` `null` no piden nada.
  - Con la API en marcha: `search` e `incluirInactivos` en minúscula filtran igual que con mayúscula inicial en los tres listados; un `409 RN-39` de cada entidad trae `estudianteId` y `usuarioId`, `profesorId` y `usuarioId`, o solo `usuarioId`. Si algo difiere, se detiene y se pregunta.
  - Anotar lo que tiene `datos-prueba` para la revisión manual (inactivos, estudiantes con matrículas activas, profesores con grupos vigentes, personas sin matrículas ni grupos) y cómo envía correos la API en desarrollo (para provocar `correoEnviado: false`).
- Files: `src/app/api/models.ts`, `administradores-api.ts` (+ `.spec.ts`), `estudiantes-api.ts` (+ `.spec.ts`), `profesores-api.ts` (+ `.spec.ts`), `usuarios-api.ts` (+ `.spec.ts`), `src/testing/personas.ts`
- **Resultado (2026-12-02):**
  - Los alias, `AdministradoresApi`, `ProfesoresApi`, `UsuariosApi` y `EstudiantesApi` ampliado, como en la lista. Los recursos con un id `null` quedan en `idle` sin pedir nada. Los tipos generados ya coincidían con el OpenAPI en marcha: no hizo falta `pnpm api:types`.
  - Datos de prueba en `src/testing/personas.ts`: un activo y un inactivo de cada entidad, sus páginas y las respuestas de registro con `correoEnviado` `true` y `false`.
  - **Con la API en marcha** (un script que el usuario ejecutó con su cuenta de administrador; el SPA no lee los user-secrets de la API):
    - `search`, `incluirInactivos`, `page` y `pageSize` en minúscula dan lo mismo que con mayúscula inicial en los tres listados.
    - `409 RN-39` trae `estudianteId` y `usuarioId` (estudiante), `profesorId` y `usuarioId` (profesor) y solo `usuarioId` (administrador), como prevé la spec.
    - `GET /me` del administrador trae `usuarioId` y `personaId` (los dos `1`), para T2.
    - Registrar, desactivar y eliminar un estudiante y un profesor nuevos responden `201`, `204` y `204`, con `correoEnviado: true`.
  - **Para la revisión manual:**
    - `datos-prueba`: 29 estudiantes activos y 3 inactivos; 5 profesores activos y 1 inactivo; un solo administrador activo (`admin@instituto.local`).
    - Queda un administrador de prueba **inactivo**, cédula `T1-adm-413910` (los administradores no se eliminan, RN-35). Sirve en T9 para probar la desactivación de la propia cuenta y `RN-39` en T10.
    - El SMTP de desarrollo escucha en `localhost:2525`; para provocar `correoEnviado: false`, se detiene.
    - Con un solo administrador activo, desactivarlo da `409 RN-30` (para T9).
  - Build: la carga inicial sigue en 499,80 kB (los clientes todavía no los usa ninguna vista).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (82 archivos, 901 pruebas) y `pnpm build` en verde.

### T2. Identidad en la sesión
- Acceptance (decisión 1 de la spec):
  - `SessionService`: `Session` agrega `usuarioId` y `personaId`, que `start()` toma de `GET /me`. Señales `usuarioId()` y `personaId()`; `isSelf(usuarioId)` y `updateNombre(nombre)`.
  - La lectura de `sessionStorage` acepta una sesión sin esos campos (quedan en `null`) y rechaza un valor que no sea número ni `null`.
  - `core/session/end-session.ts`: `endSession(session, router, volver?)`, movida desde `error-interceptor.ts` sin cambiar su comportamiento (plan, "Terminar la sesión desde una vista"); el interceptor la importa.
  - `docs/arquitectura.md` §4: la tabla de lo que guarda la sesión con `usuarioId` y `personaId`.
- Verify:
  - Pruebas primero de la lectura de la sesión (con y sin los campos nuevos, con un tipo incorrecto), de `isSelf` (propio, ajeno, sin identidad) y de `updateNombre`.
  - Pruebas de `start()`: guarda la identidad de `GET /me`; con `GET /me` fallando, sigue sin ella.
  - Las pruebas del interceptor siguen en verde sin cambios en sus expectativas.
  - A mano, con la API: iniciar sesión como administrador y ver en `sessionStorage` los dos campos; recargar conserva la sesión.
- Files: `src/app/core/session/session-service.ts` (+ `.spec.ts`), `src/app/core/session/end-session.ts` (+ `.spec.ts`), `src/app/core/http/error-interceptor.ts`, `docs/arquitectura.md`
- **Resultado (2026-12-02):**
  - `SessionService` con la decisión 1: `Session` agrega `usuarioId` y `personaId`, que `start()` toma de la misma respuesta de `GET /me` que el nombre; señales `usuarioId()` y `personaId()`, `isSelf(usuarioId)` y `updateNombre(nombre)`. Mientras `GET /me` responde, la identidad es `null` (también al reemplazar la sesión de otra cuenta).
  - La lectura de `sessionStorage` acepta una sesión sin los dos campos (quedan en `null` y se vuelven a escribir así) y descarta un valor que no sea un entero positivo, como hacía con `nombre`.
  - `endSession()` pasa a `core/session/end-session.ts` sin cambiar su comportamiento, con un tercer parámetro `volver` (por defecto, la vista actual; `null`, sin vuelta, para la propia cuenta desactivada en T9). Las pruebas del interceptor siguen en verde sin cambios.
  - `docs/arquitectura.md`: §4.1 (la tabla de la sesión) y la fila del `401` de §3.5.
  - Pruebas: `SessionService` (9 nuevas o ampliadas: la identidad guardada, la sesión sin identidad, dos formas inválidas, `start()`, `isSelf()` y `updateNombre()`) y `endSession()` (3).
  - **Carga inicial:** pasó de 499,80 kB a 500,33 kB (+0,53 kB: `SessionService` e `end-session` están en la carga inicial). Por la verificación heredada se preguntó antes de seguir, y el usuario decidió subir la meta a 550 kB, en lugar de sacar el menú lateral: `docs/arquitectura.md` §8.3 y el `maximumWarning` de `initial` en `angular.json`. Con la meta nueva, el build no avisa.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (83 archivos, 913 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario: con una sesión de administrador, `matricula.session` trae `usuarioId` y `personaId` (los dos `1`), y recargar conserva la sesión y el nombre.

### T3. Piezas compartidas
- Acceptance:
  - `ConfirmDialog` (decisión 2): `ActionFailure` (exportada con `ConfirmOptions` desde `confirm-service.ts`). Si `run` rechaza con ella, la ventana muestra su mensaje como error, no se cierra y el botón de confirmar dice "Intentar de nuevo"; al reintentar, el error se limpia. Los `ApiError` siguen igual.
  - `StatusBadge`: la marca `usted` ("Usted", neutra).
  - Catálogo de componentes (decisión 7 del mapa): la marca en "Otras marcas" y un ejemplo de la ventana con `ActionFailure` ("Reenviar temporal" que falla la primera vez).
  - `toId` pasa de `features/catalogos/route-id.ts` a `features/route-id.ts` (supuesto 1), con su prueba; `catalogos` lo importa de ahí.
  - `docs/arquitectura.md` §6.2: `ActionFailure` en la descripción de las confirmaciones.
- Verify:
  - Pruebas primero de `ConfirmDialog` con `ActionFailure` (mensaje, sin cerrarse, "Intentar de nuevo", éxito al reintentar) y de la marca `usted`.
  - Las pruebas de `catalogos` y de `ConfirmDialog` siguen en verde; `pnpm lint` acepta `features/route-id.ts`.
  - A mano, en `/componentes`: la marca y la ventana, con el teclado.
- Files: `src/app/shared/ui/confirm-dialog/confirm-dialog.{ts,html}` (+ `.spec.ts`), `src/app/shared/ui/confirm-service.ts`, `src/app/shared/ui/status-badge/status-badge.ts` (+ `.spec.ts`), `src/app/core/pages/component-catalog/examples/{badges,confirm}-example.ts`, `src/app/features/route-id.ts` (+ `.spec.ts`, movidos), los imports de `catalogos`, `docs/arquitectura.md`
- **Resultado (2026-12-02):**
  - `ActionFailure` (decisión 2), en `confirm-dialog.ts` y exportada desde `confirm-service.ts`. Si `run` rechaza con ella, la ventana muestra su texto sin cerrarse, con "Cancelar" e "Intentar de nuevo"; al reintentar, el texto se quita mientras trabaja. Un rechazo de la API después se muestra como siempre (con "Cerrar" si es final).
  - **Fuera de la lista de archivos:** `ActionError` recibe `message`, un texto del SPA que muestra como un `detail`, con las acciones de `errorActions`. Así la ventana reutiliza su presentación en lugar de duplicarla, y `ActionError` no cambia para los `ApiError`.
  - `StatusBadge`: la marca `usted` ("Usted", neutra, como el `wf-e-gris` del wireframe de `V-11`).
  - Catálogo de componentes: "Usted" en "Otras marcas" y la ventana "Reenviar temporal que falla (ActionFailure)", que falla una vez y funciona la siguiente.
  - `toId` y su prueba pasan a `features/route-id.ts` (`git mv`); `catalogos` lo importa de ahí. ESLint lo admite sin cambios en su configuración.
  - `docs/arquitectura.md`: la fila de `features/*.ts` en la tabla de §2.3 y `ActionFailure` en la fila 6 de §6.2.
  - Las pruebas de `ActionFailure` se escribieron después de la implementación, no antes como pide el plan; cubren los tres casos de la lista.
  - Pruebas: `ConfirmService` (3 nuevas), `ActionError` (1), `StatusBadge` (la marca `usted`). Las de `catalogos` y las anteriores de `ConfirmService` siguen en verde sin cambios.
  - Build: la carga inicial sigue en 500,33 kB (`ConfirmDialog` no está en ella).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (83 archivos, 917 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario, en `/componentes`: la marca "Usted" y la ventana que falla con "Intentar de nuevo" y funciona al reintentar, también con el teclado.

### T4. Área y `V-14` Estudiantes
- Acceptance:
  - `app.routes.ts`: `AREA_SEGMENTS.personas` (`administradores`, `estudiantes`, `profesores`) y el área con `matcher: firstSegmentIn(...)`, antes de `**`.
  - `features/personas/personas.routes.ts`: la ruta raíz con `provideMaterialDefaults()` y `/estudiantes` con `rolGuard('Administrador')` y el título "Estudiantes · Sistema de Matrícula".
  - `persona-params.ts` (`toPersonaFilters`, `toPersonaQueryParams`) y `persona-name.ts` (`nombreCompleto`).
  - `EstudianteList` (`V-14`):
    - Encabezado "Estudiantes" con la miga "Personas" y "Registrar estudiante" (`/estudiantes/nuevo`).
    - Filtros y tabla en una card: búsqueda ("Nombre, apellidos, cédula o correo") e "Incluir inactivos".
    - Columnas: Cédula, Nombre (principal, sin enlace), Correo, Teléfono, Estado (`activo`) y Acciones con "Ver detalle" (las demás llegan en T5).
    - Estados de RUI-13, con "No hay estudiantes registrados." y "Registrar estudiante".
    - Búsqueda, inactivos y página en la URL.
- Verify:
  - Pruebas primero de `persona-params.ts` y `nombreCompleto`.
  - Pruebas de `EstudianteList`: una fila completa; los vacíos; buscar, inactivos, página y "Limpiar filtros" navegan con sus `queryParams`.
  - Prueba de las rutas: `/estudiantes` con el administrador y `/sin-permiso` con estudiante y profesor; cada ruta del área está en `AREA_SEGMENTS.personas`.
  - `pnpm build`: el área en su propio chunk; la carga inicial anotada.
  - A mano, con la API, contra `admin/V-14-estudiantes.html`: los estados del wireframe, recargar y volver atrás, escritorio y 360 px.
- Files: `src/app/app.routes.ts` (+ `.spec.ts`), `src/app/features/personas/personas.routes.ts` (+ `.spec.ts`), `persona-params.ts`, `persona-name.ts` (con sus `.spec.ts`), `estudiante-list/estudiante-list.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-12-02):**
  - `AREA_SEGMENTS.personas` y el área en `app.routes.ts`, después de `catalogos` y antes de `**`.
  - `personas.routes.ts`: la ruta raíz con `provideMaterialDefaults()` y `/estudiantes` con `rolGuard('Administrador')` en la ruta (no en `canActivateChild`, como en `catalogos`).
  - `persona-params.ts` y `persona-name.ts`, con sus pruebas escritas antes (fallaron, luego en verde).
  - `EstudianteList` con el patrón de `AulaList`: la miga "Personas", "Registrar estudiante", la card con la búsqueda e "Incluir inactivos", las seis columnas y el menú de la fila con "Ver detalle". El enlace a `/estudiantes/nuevo` y a `/estudiantes/:id` llevan a "no existe" hasta T5 y T6.
  - **Fuera de la lista de archivos:** `src/testing/personas.ts` reexporta `pageOf`. ESLint no deja que una prueba de `personas` importe `testing/catalogos` (la regla de áreas mira el nombre de la carpeta).
  - Las pruebas de rutas van en `app.routes.spec.ts`, como las de `catalogos`; no hace falta `personas.routes.spec.ts`.
  - Pruebas: `persona-params` (5), `nombreCompleto` (2), `EstudianteList` (10) y rutas (5).
  - Build: el área en sus chunks (`personas-routes`, 0,69 kB; `estudiante-list`, 7,16 kB). La carga inicial pasa de 500,33 kB a 500,49 kB (la entrada del área en `app.routes.ts`), dentro de la meta de 550 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (86 archivos, 939 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario: `/estudiantes` con la API contra `admin/V-14-estudiantes.html`. La primera vez mostró "No encontramos esta página" porque `ng serve` servía un `main.js` anterior al área; al reiniciarlo, bien.

### T5. `V-16` detalle de estudiante
- Acceptance:
  - Ruta `/estudiantes/:id` con su título.
  - `EstudianteActions`: `resendTemporaryPassword`, `deactivate`, `reactivate` y `remove`, con los textos del wireframe (supuesto 3: sin género) y los avisos de RUI-21. Reenviar con `correoEnviado: false` rechaza con `ActionFailure` ("No se pudo enviar el correo con la contraseña temporal. Intente de nuevo."). `409 RN-36`, `RN-29` solo el mensaje; `409 RN-34` con "Desactivar en su lugar".
  - `EstudianteDetail`:
    - `ContentState` con `getResource(id)`; "El estudiante que busca no existe." con "Ir a Estudiantes", con `404` y con un id inválido.
    - `DetailHeader`: el nombre completo, miga "Estudiantes / Detalle", la etiqueta de estado y las acciones de RFF-14 según el estado (Editar a `/estudiantes/:id/editar`).
    - "Datos personales" y "Cuenta", con "—" y "Nunca ha ingresado". Sin pestañas.
    - El aviso fijo de `correoEnviado: false` (estado de la navegación), con "Reenviar temporal" y "Cerrar".
    - Después de cada acción, la recarga; eliminar vuelve a `/estudiantes` con "Estudiante eliminado".
  - `EstudianteList`: el menú de acciones completo con `EstudianteActions` (Eliminar al final y en rojo) y la recarga.
- Verify:
  - Pruebas de `EstudianteActions`: cada acción con éxito; reenviar con `correoEnviado: false` y su reintento; `RN-29`, `RN-36` y `RN-34` con la alternativa.
  - Pruebas de `EstudianteDetail`: datos y "—"; acciones según el estado; el aviso fijo con el estado de la navegación, su cierre y su desaparición al reenviar; `404` e id inválido sin petición.
  - Pruebas de `EstudianteList`: el menú según el estado.
  - A mano, con la API, contra `admin/V-16-estudiante.html` (sin las pestañas): activo, inactivo, rechazos, no existe; el menú del listado; escritorio y 360 px.
- Files: `src/app/features/personas/personas.routes.ts` (+ `.spec.ts`), `estudiante-actions.ts` (+ `.spec.ts`), `estudiante-detail/estudiante-detail.{ts,html,scss}` (+ `.spec.ts`), `estudiante-list/estudiante-list.{ts,html}` (+ `.spec.ts`)
- **Resultado (2026-12-02):**
  - Ruta `/estudiantes/:id` ("Detalle de estudiante · Sistema de Matrícula") con `rolGuard('Administrador')`.
  - `EstudianteActions`, con las pruebas escritas antes. Reenviar, desactivar, reactivar y eliminar, con los textos del wireframe sin género ("Puede reactivar su cuenta después", supuesto 3) y los avisos de RUI-21. `409 RN-29` y `RN-36`, solo el mensaje.
  - **`409 RN-34`:** "Desactivar en su lugar" desactiva **en la misma ventana**, como dice el alcance 5 de la spec (en `catalogos` abría otra confirmación). Si la desactivación también se rechaza (`RN-36`), la misma ventana muestra ese mensaje.
  - **Fuera de la lista de archivos:**
    - `temporary-password.ts` (`TemporaryPassword`): la ventana de reenviar, con `ActionFailure` si `correoEnviado` es `false`. Es igual para las tres personas y la usarán `ProfesorActions` y `AdministradorActions` (T7, T9).
    - `persona-detail-state.ts`: el tipo del estado de la navegación (`correoNoEnviado`), que escribirán los formularios (T6, T8, T10).
    - El ícono `mail` (Material Symbols) para "Reenviar temporal" en el menú de las filas: `public/icons/mail.svg`, `core/config/icons.ts` y `docs/arquitectura.md` §6.6. Ningún ícono existente servía.
  - `EstudianteDetail`: el encabezado con el nombre completo, la miga y la etiqueta; las acciones según el estado; "Datos personales" y "Cuenta" con "—" y "Nunca ha ingresado"; sin pestañas; el aviso fijo con "Reenviar temporal" y "Cerrar", que se quita al cerrarlo o al reenviar con éxito; "no existe" con `404` e id inválido; la recarga después de cada acción y la vuelta a `/estudiantes` al eliminar.
  - `EstudianteList`: el menú completo según el estado, con Eliminar al final y en rojo, y la recarga.
  - Las pruebas de rutas van en `app.routes.spec.ts`, como en T4.
  - Pruebas: `EstudianteActions` (9), `EstudianteDetail` (15), `EstudianteList` (6 nuevas, 1 reemplazada) y rutas (2).
  - Build: `estudiante-detail`, 7,71 kB; `estudiante-list`, 8,73 kB. La carga inicial queda en 500,50 kB (el ícono nuevo en la lista).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (88 archivos, 970 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario: `/estudiantes/:id` y el menú del listado con la API, contra `admin/V-16-estudiante.html`, incluido el ícono `mail`.

### T6. `V-15` formulario de estudiante
- Acceptance:
  - Rutas `/estudiantes/nuevo` y `/estudiantes/:id/editar`, con `unsavedChangesGuard` y los títulos "Registrar estudiante" y "Editar estudiante"; `nuevo` va antes de `:id`.
  - `correo-change.ts`: `correoChanged(anterior, nuevo)` y `confirmCorreoChange(...)` con la ventana del wireframe.
  - `EstudianteForm`:
    - "Datos personales" (cédula, fecha de nacimiento, nombre, apellidos) y "Contacto y cuenta" (correo, teléfono, dirección), con los validadores de RUI-06, la grilla de §5.1 y `ClearButton` en los campos de texto.
    - Registro: el aviso de la temporal; con `201`, el detalle con "Estudiante registrado" y, si `correoEnviado` es `false`, el estado del aviso fijo.
    - Edición: carga con `getResource(id)`, rellena y marca limpio; con el correo cambiado, la confirmación antes de guardar; con éxito, el detalle con "Cambios guardados".
    - Rechazos: `400` por campo; `409 RN-13` arriba; `409 RN-39` con la aclaración y "Reactivar estudiante" (`data.estudianteId`), que abre el detalle con "Estudiante reactivado".
    - "Cancelar" al detalle o al listado; cambios sin guardar.
- Verify:
  - Pruebas primero de `correoChanged` y del cuerpo (`toEstudianteRequest`: opcionales vacíos como `null`, la fecha como `'yyyy-MM-dd'`).
  - Pruebas de `EstudianteForm`: registrar y editar; la validación en el cliente (fecha futura o anterior a 1900); `400`; `RN-13`; `RN-39`; el cambio de correo confirmado y cancelado, y sin cambio no pregunta; el destino y el aviso de cada éxito, con `correoEnviado: false`; `HasUnsavedChanges`.
  - A mano, con la API, contra `admin/V-15-estudiante-form.html`: el ciclo completo de un estudiante (registrar, editar con cambio de correo, reenviar, desactivar, reactivar, eliminar), `RN-13`, `RN-39`, el aviso de `correoEnviado: false` si se puede provocar, errores por campo sin estirar la fila; escritorio y 360 px. **Punto de verificación.**
- Files: `src/app/features/personas/personas.routes.ts` (+ `.spec.ts`), `correo-change.ts` (+ `.spec.ts`), `estudiante-form/estudiante-form.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-12-02):**
  - Rutas `/estudiantes/nuevo` y `/estudiantes/:id/editar`, antes de `/estudiantes/:id`, con `rolGuard('Administrador')`, `unsavedChangesGuard` y sus títulos. Las pruebas de rutas van en `app.routes.spec.ts`, como en T4.
  - `correo-change.ts`: `correoChanged()` (sin distinguir mayúsculas ni espacios de los extremos) y `confirmCorreoChange()`, con la ventana del wireframe. Pruebas escritas antes.
  - `EstudianteForm`, con el patrón de `CursoForm`:
    - "Datos personales" (cédula, fecha de nacimiento, nombre, apellidos) y "Contacto y cuenta" (correo, teléfono, dirección a todo el ancho), con los validadores de RUI-06 y `ClearButton` en los campos de texto.
    - Registro: el aviso de la temporal; con `201`, el detalle con "Estudiante registrado" y, con `correoEnviado: false`, `{ correoNoEnviado: true }` en el estado de la navegación.
    - Edición: "Es el correo con el que inicia sesión." bajo el correo; con el correo cambiado, la confirmación antes del `PUT` (cancelarla no guarda y deja lo escrito); con éxito, el detalle con "Cambios guardados". Se pueden editar los inactivos.
    - `400` por campo, `409 RN-13` arriba, `409 RN-39` con la aclaración y "Reactivar estudiante" (`data.estudianteId`).
  - `toEstudianteForm` y `toEstudianteRequest` viven en `estudiante-form.ts`, como `toCursoRequest` en `catalogos`, y se prueban en su `.spec.ts` (primero).
  - El `scss` es el de `CursoForm`, revisado: 16 px entre filas y columnas, `align-items: start` y una columna en celular (§5.1).
  - Pruebas: `correo-change` (4), `EstudianteForm` (19) y rutas (5).
  - Build: `estudiante-form`, 14,07 kB. La carga inicial queda en 500,47 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (90 archivos, 998 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario (punto de verificación): el ciclo completo de un estudiante con la API, contra `admin/V-15-estudiante-form.html`.

### T7. `V-17` y `V-19` Profesores
- Acceptance:
  - Rutas `/profesores` y `/profesores/:id` con sus títulos.
  - `ProfesorActions`: como `EstudianteActions`, con los textos del profesor ("…y se le podrán asignar grupos"); `409 RN-37` solo el mensaje.
  - `ProfesorList` (`V-17`): como `V-14`, con la búsqueda "Nombre, apellidos, cédula, correo o especialidad" y la columna Especialidad (o "—") después del Nombre.
  - `ProfesorDetail` (`V-19`): como `V-16`, con "Datos personales y laborales" (especialidad y fecha de contratación) y sin fecha de registro. Sin pestañas.
- Verify:
  - Pruebas de `ProfesorActions`, `ProfesorList` y `ProfesorDetail`: las de T4 y T5 que aplican, con Especialidad y `RN-37`.
  - A mano, con la API, contra `admin/V-17-profesores.html` y `admin/V-19-profesor.html`: los estados y rechazos; escritorio y 360 px.
- Files: `src/app/features/personas/personas.routes.ts` (+ `.spec.ts`), `profesor-actions.ts` (+ `.spec.ts`), `profesor-list/profesor-list.{ts,html,scss}` (+ `.spec.ts`), `profesor-detail/profesor-detail.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-12-02):**
  - Rutas `/profesores` y `/profesores/:id`, con `rolGuard('Administrador')` y sus títulos (pruebas en `app.routes.spec.ts`).
  - Los archivos del profesor se generaron desde los del estudiante (T4 y T5) con un script de reemplazos de nombres, y después se ajustó lo propio del profesor con reemplazos exactos. Así el patrón queda igual y las diferencias son solo las del wireframe:
    - `ProfesorActions`: "Su historial de grupos se conserva.", "…y se le podrán asignar grupos" al reactivar, "nunca tuvo grupos asignados" al eliminar; `409 RN-37` solo el mensaje.
    - `ProfesorList` (`V-17`): la búsqueda "Nombre, apellidos, cédula, correo o especialidad" y la columna Especialidad (o "—") después del Nombre.
    - `ProfesorDetail` (`V-19`): "Datos personales y laborales" con especialidad y fecha de contratación ("—" sin ellas), y "Cuenta" sin fecha de registro. Sin pestañas.
  - Las pruebas también se generaron desde las del estudiante, con los datos de `PROFESOR_ACTIVO` y `PROFESOR_INACTIVO`, Especialidad y `RN-37`.
  - Pruebas: `ProfesorActions` (9), `ProfesorList` (16), `ProfesorDetail` (15) y rutas (4).
  - Build: `profesor-list`, 8,71 kB; `profesor-detail`, 7,58 kB. La carga inicial sigue en 500,47 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (93 archivos, 1041 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario: `/profesores` y `/profesores/:id` con la API, contra `admin/V-17-profesores.html` y `admin/V-19-profesor.html`.

### T8. `V-18` formulario de profesor
- Acceptance:
  - Rutas `/profesores/nuevo` y `/profesores/:id/editar`, con `unsavedChangesGuard` y sus títulos.
  - `ProfesorForm`: como `V-15`, con "Datos personales" (cédula, teléfono, nombre, apellidos) y "Cuenta y datos laborales" (correo, especialidad, fecha de contratación con `minDate`, que puede ser futura, supuesto 7). `409 RN-39` con "Reactivar profesor" (`data.profesorId`).
- Verify:
  - Pruebas de `ProfesorForm`: las de `V-15` que aplican.
  - A mano, con la API, contra `admin/V-18-profesor-form.html`: el ciclo completo de un profesor, `RN-13` y `RN-39`; escritorio y 360 px. **Punto de verificación.**
- Files: `src/app/features/personas/personas.routes.ts` (+ `.spec.ts`), `profesor-form/profesor-form.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-12-02):**
  - Rutas `/profesores/nuevo` y `/profesores/:id/editar`, antes de `/profesores/:id`, con `rolGuard('Administrador')`, `unsavedChangesGuard` y sus títulos (pruebas en `app.routes.spec.ts`).
  - `ProfesorForm` generado desde `EstudianteForm` con el script de T7, y lo propio del profesor con reemplazos exactos:
    - "Datos personales" (cédula, teléfono, nombre, apellidos) y "Cuenta y datos laborales" (correo, especialidad, fecha de contratación), como el wireframe.
    - Especialidad opcional (`LIMITS.persona.especialidad`), vacía como `null`. Fecha de contratación opcional, con `minDate` y sin `notFutureDate`: puede ser futura (supuesto 7).
    - Registro, edición con el cambio de correo, `400`, `RN-13` y `RN-39` con "Reactivar profesor" (`data.profesorId`), igual que `V-15`.
  - Pruebas: `ProfesorForm` (20, las de `V-15` con los datos del profesor; la de la fecha futura pasa a comprobar que se acepta) y rutas (4).
  - Build: `profesor-form`, 13,69 kB. La carga inicial sigue en 500,47 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (94 archivos, 1064 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario (punto de verificación): el ciclo completo de un profesor con la API, contra `admin/V-18-profesor-form.html`.

### T9. `V-11` y `V-13` Administradores
- Acceptance:
  - Rutas `/administradores` y `/administradores/:id` con sus títulos.
  - `AdministradorActions`: reenviar, desactivar y reactivar con `UsuariosApi` y el `usuarioId`; sin eliminar (RN-35). Desactivar la propia cuenta (`session.isSelf`) abre la ventana del wireframe ("¿Desactivar su propia cuenta?", "Desactivar mi cuenta") y, con éxito, `endSession()` sin `volver`. `409 RN-30` solo el mensaje.
  - `AdministradorList` (`V-11`): como `V-14`, sin Eliminar en el menú, con "Usted" en la fila propia y sin el vacío sin filtros.
  - `AdministradorDetail` (`V-13`): como `V-16`, con "Usted" en el encabezado propio, solo "Datos personales" (cédula, nombre, apellidos, teléfono) y "Cuenta", y sin Eliminar.
- Verify:
  - Pruebas de `AdministradorActions`: cada acción con el `usuarioId`; la ventana propia y `endSession()`; `RN-30`.
  - Pruebas de `AdministradorList` y `AdministradorDetail`: "Usted" solo en el propio; sin Eliminar; los vacíos.
  - A mano, con la API, contra `admin/V-11-administradores.html` y `admin/V-13-administrador.html`: "Usted"; `RN-30` (si se puede provocar); un segundo administrador de prueba se desactiva a sí mismo y vuelve a `V-02` con el aviso; escritorio y 360 px.
- Files: `src/app/features/personas/personas.routes.ts` (+ `.spec.ts`), `administrador-actions.ts` (+ `.spec.ts`), `administrador-list/administrador-list.{ts,html,scss}` (+ `.spec.ts`), `administrador-detail/administrador-detail.{ts,html,scss}` (+ `.spec.ts`)
- **Resultado (2026-12-02):**
  - Rutas `/administradores` y `/administradores/:id`, con `rolGuard('Administrador')` y sus títulos (pruebas en `app.routes.spec.ts`).
  - `AdministradorActions`, escrita a mano y con las pruebas antes: reenviar (con `TemporaryPassword`), desactivar y reactivar por `/usuarios/{usuarioId}`; sin eliminar (RN-35).
    - Desactivar la propia cuenta (`session.isSelf`) abre "¿Desactivar su propia cuenta?" / "Desactivar mi cuenta" y, con éxito, `endSession(session, router, null)`: `V-02` con el aviso, sin `volver` y sin aviso de éxito.
    - **Un resultado nuevo, `signedOut`**, en lugar de `removed`: la vista no recarga (la sesión ya terminó).
    - `409 RN-30`, solo el mensaje; con la propia cuenta, la sesión sigue.
    - Texto común sin género: "Su historial se conserva. Puede reactivar su cuenta después." (supuesto 3).
  - `AdministradorList` y `AdministradorDetail`, generados desde los del estudiante con el script de T7, y ajustados: "Usted" en la fila y en el encabezado propios (marca `usted`), sin Eliminar, sin el vacío sin filtros, y en el detalle solo "Datos personales" (cédula, nombre, apellidos, teléfono) y "Cuenta" sin fecha de registro.
  - Las pruebas del listado y del detalle se escribieron a mano: la sesión es la de `ADMINISTRADOR_ACTIVO` (`usuarioId` 101), y un tercer administrador activo (`usuarioId` 103) cubre "desactivar a otro".
  - Pruebas: `AdministradorActions` (6), `AdministradorList` (8), `AdministradorDetail` (11) y rutas (4).
  - Build: `administrador-list`, 8,38 kB; `administrador-detail`, 7,30 kB. La carga inicial queda en 500,48 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (97 archivos, 1093 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario: `/administradores` y `/administradores/:id` con la API, contra `admin/V-11-administradores.html` y `admin/V-13-administrador.html`.

### T10. `V-12` formulario de administrador y "Editar mis datos"
- Acceptance:
  - Rutas `/administradores/nuevo` y `/administradores/:id/editar`, con `unsavedChangesGuard` y sus títulos.
  - `AdministradorForm`: los cinco campos comunes, todos obligatorios ("Todos los campos son obligatorios."). `409 RN-39` con "Reactivar administrador": `UsuariosApi.reactivate(data.usuarioId)` y `/administradores?search=<cédula>` con "Administrador reactivado".
  - "Editar mis datos" (supuesto 2): con el registro propio, el título "Editar mis datos", la miga "Mi perfil", la ayuda del correo "Si lo cambia, usará el nuevo la próxima vez.", y Cancelar y Guardar a `/mi-perfil`. Con éxito, `session.updateNombre()`.
  - `V-06` (`features/cuenta/profile`): "Editar mis datos" para el administrador con `personaId`, a `/administradores/<personaId>/editar`.
  - `specs/mapa-modulos.md`, decisión 2: `matricula` agrega los enlaces "Ver sus matrículas" (`RN-36`) y "Ver sus grupos" (`RN-37`) con sus pestañas (supuesto 5).
- Verify:
  - Pruebas de `AdministradorForm`: las de `V-15` que aplican; `RN-39` con el `usuarioId` y el listado filtrado; "Editar mis datos" con su título, su miga, su destino y `updateNombre()`.
  - Prueba de `V-06`: la acción solo para el administrador con `personaId`.
  - A mano, con la API, contra `admin/V-12-administrador-form.html` y `cuenta/V-06-mi-perfil.html`: el ciclo de un administrador (registrar, editar, reenviar, desactivar, reactivar), `RN-39`; editar mis datos desde `V-06` y ver el nombre nuevo en el menú de la cuenta; escritorio y 360 px. **Punto de verificación.**
- Files: `src/app/features/personas/personas.routes.ts` (+ `.spec.ts`), `administrador-form/administrador-form.{ts,html,scss}` (+ `.spec.ts`), `src/app/features/cuenta/profile/profile.{ts,html}` (+ `.spec.ts`), `specs/mapa-modulos.md`
- **Resultado (2026-12-02):**
  - Rutas `/administradores/nuevo` y `/administradores/:id/editar`, con `rolGuard('Administrador')`, `unsavedChangesGuard` y sus títulos (pruebas en `app.routes.spec.ts`).
  - `AdministradorForm`, escrito a mano desde `EstudianteForm`, con las pruebas antes: los cinco campos comunes en "Datos personales" (cédula, teléfono, nombre, apellidos y correo, en el orden del wireframe), "Todos los campos son obligatorios." como en `V-23`, y la confirmación del cambio de correo de RFF-13.
    - `409 RN-39`: "Reactivar administrador" con `UsuariosApi.reactivate(data.usuarioId)`, "Administrador reactivado" y `/administradores?search=<cédula>`.
    - "Editar mis datos": se reconoce por `session.personaId()`, desde antes de cargar el registro, así que el título y las migas no cambian al llegar los datos. Título "Editar mis datos", miga "Mi perfil", la ayuda del correo con "Si lo cambia, usará el nuevo la próxima vez.", y Cancelar y Guardar a `/mi-perfil`. Con éxito, `session.updateNombre()` con el nombre completo de la respuesta.
  - `V-06`: "Editar mis datos" para el administrador con `personaId`, a `/administradores/<personaId>/editar`.
  - `specs/mapa-modulos.md`, decisión 2: `matricula` agrega los enlaces "Ver sus matrículas" (`RN-36`) y "Ver sus grupos" (`RN-37`); la acción de `V-06` queda como hecha.
  - Pruebas: `AdministradorForm` (13), `Profile` (+1) y rutas (+4).
  - Build: `administrador-form`, 13,26 kB. La carga inicial queda en 500,48 kB.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (98 archivos, 1111 pruebas) y `pnpm build` en verde.
  - Verificación a mano del usuario: con la API, contra `admin/V-12-administrador-form.html` y `cuenta/V-06-mi-perfil.html`: el ciclo de un administrador, `RN-39` y "Editar mis datos" desde `V-06`. **Punto de verificación.**

### T11. Cierre
- Acceptance:
  - Versión `0.7.0` en `package.json` (§11.3).
  - Verificación heredada de `catalogos`: desde el 2026-12-06, `pnpm update cross-spawn`. Si el cierre es antes, la verificación pasa a `grupos` en el mapa.
  - `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`, con la carga inicial anotada y revisado con `--stats-json` que `features/personas` no entra en ella. Si pasa de 500 kB, se decide con el usuario (verificación heredada de `componentes`).
  - Revisión final de las nueve vistas y de "Editar mis datos" contra sus wireframes, en escritorio y a 360 px, y con el teclado.
  - Los 12 criterios de éxito de la spec, con su resultado.
  - Documentos: en el mapa, la verificación de la carga inicial, la de `cross-spawn` y el avance; spec, plan y tareas al día.
- Verify: el comando de cierre en verde y la revisión manual.
- **Resultado (2026-12-03):**
  - Versión `0.7.0` en `package.json`.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (98 archivos, 1111 pruebas) y `pnpm build` en verde.
  - Carga inicial: 500,48 kB (126,89 kB comprimida), dentro de la meta de 550 kB. Ningún archivo de `features/` entra en ella: `main` y los 5 chunks que precarga `index.html` (revisado con `--stats-json`). Cada vista de `personas` va en su chunk diferido (`administrador-form`, el mayor, 13,26 kB).
  - `pnpm audit`: los mismos 3 hallazgos del cierre de `catalogos`, todos solo de desarrollo (por ESLint y typescript-eslint; ninguno entra en la aplicación).
    - Crítico: `cross-spawn` 7.0.6 (GHSA-ghv9-86vm-4v8m). El cierre es el 2026-12-03, antes del 2026-12-06 en que `minimumReleaseAge` deja instalar la versión corregida: la verificación pasa a `grupos` en el mapa.
    - Corrección de los documentos: `catalogos` anotó el crítico con GHSA-c859-jr93-m5j4, que es el moderado de `minimatch.escape()`.
    - Moderados: `minimatch` 10.2.6 por typescript-eslint (GHSA-g3hv-75wg-m249 y GHSA-c859-jr93-m5j4), los que aceptaron los módulos anteriores.
  - Criterios de éxito de la spec:
    1. ✅ Las nueve vistas en sus rutas, en diferido en el área `personas`, con `rolGuard('Administrador')` (pruebas de rutas; revisado a mano en T4 a T10).
    2. ✅ Los comandos de cierre en verde; `personas` fuera de la carga inicial, que queda en 500,48 kB.
    3. ✅ Las pruebas de la estrategia pasan.
    4. ✅ El ciclo completo de un estudiante (T6), un profesor (T8) y un administrador (T10), verificado a mano por el usuario.
    5. ✅ Los rechazos con su alternativa: `RN-13`, `RN-39` (y `V-11` filtrado), `RN-29`, `RN-30`, `RN-34` ("Desactivar en su lugar"), `RN-36` y `RN-37` (solo el mensaje, supuesto 5).
    6. ✅ El aviso fijo de `correoEnviado: false` y el reintento del reenvío en su ventana (`ActionFailure`).
    7. ✅ La confirmación del cambio de correo, y sin ella cuando no cambia.
    8. ✅ "Usted", "Editar mis datos" desde `V-06` con vuelta ahí, y la desactivación de la propia cuenta, que abre `V-02`.
    9. ✅ La búsqueda, "Incluir inactivos" y la página en la URL.
    10. ✅ Las vistas contra sus wireframes en escritorio, a 360 px y con el teclado: revisión final del usuario.
    11. ✅ `pnpm audit` sin altos; el crítico y los moderados, anotados con su justificación (solo de desarrollo; `cross-spawn` pasa a `grupos`).
    12. ✅ Versión `0.7.0`.
  - Documentos: en el mapa, la verificación de la carga inicial con 500,48 kB y la de `cross-spawn`, que pasa a `grupos` con el identificador corregido.
  - Verificación a mano del usuario: la revisión final de las nueve vistas y de "Editar mis datos" contra sus wireframes, en escritorio, a 360 px y con el teclado.
- Files: `package.json`, `pnpm-lock.yaml` (si se actualiza `cross-spawn`), `specs/SPEC-12-personas.md`, `specs/mapa-modulos.md`, `tasks/12-personas/*`

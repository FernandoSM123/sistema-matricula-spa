# Tareas: acceso

Módulo `acceso` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-09-acceso.md`](../../specs/SPEC-09-acceso.md) · Plan: [`plan.md`](plan.md)

**Estado de la lista:** Aprobada (2026-11-27)

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la verificación indicada;
- un solo commit en la rama `acceso`, con el código y la actualización de este archivo, la spec y el mapa. En la tabla se marca ✅, sin el hash.

## Estado

| Tarea | Estado | Código | Pruebas unitarias | Verificación manual | Commit |
|---|---|:---:|:---:|:---:|:---:|
| T1. Clientes de la API | Completada | ✅ | ✅ | ➖ | ✅ |
| T2. Rutas de las áreas y vuelta después del login | Completada | ✅ | ✅ | ✅ | ✅ |
| T3. `V-02` Inicio de sesión | Completada | ✅ | ✅ | ✅ | ✅ |
| T4. `V-03` Cambio obligatorio | Completada | ✅ | ✅ | ✅ | ✅ |
| T5. `V-04` Olvido de contraseña | Completada | ✅ | ✅ | ✅ | ✅ |
| T6. `V-05` Registro de estudiante | Completada | ✅ | ✅ | ✅ | ✅ |
| T7. `V-06` Mi perfil | Completada | ✅ | ✅ | ✅ | ✅ |
| T8. `V-07` Cambiar contraseña | Completada | ✅ | ✅ | ✅ | ✅ |
| T9. `V-08` Datos de contacto | Completada | ✅ | ✅ | ✅ | ✅ |
| T10. Verificaciones con una sesión real | Completada | ➖ | ➖ | ✅ | ✅ |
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
| `nucleo`, `sesiones` | Con una sesión real: las 7 situaciones de §2.5 de los requerimientos (sin sesión, rol sin permiso, `401` que vuelve a `V-02` con el aviso y regresa a la vista, cambio pendiente…) y el cierre de sesión desde el menú de la cuenta (RFF-04). Un formulario sigue funcionando después de que vence el token de acceso, sin el aviso de RFF-03 (con `Jwt:AccessTokenMinutes` acortado en la API y restaurado al terminar); un `401` por una sesión invalidada desde otro dispositivo aplica RFF-03 después de intentar renovar; la renovación no aparece como `401` en la consola del navegador. El `401` con un token invalidado y el layout del cambio pendiente con una cuenta real, que `nucleo` no probó a mano | T10 (el marco del cambio pendiente, también en T4) |
| COR-02 (backend) | Desde el navegador, el `429` del inicio de sesión llena `ApiError.retryAfter` con el valor de `Retry-After` (RUI-03) | T10 (y T3, si se alcanza el límite) |
| `componentes` | La carga inicial quedó en 490,50 kB, a 9,5 kB de la meta de 500 kB (§8.3). Cada módulo mide el build al cerrar y, si pasa de 500 kB, se decide antes de seguir | Cada tarea; T11 |
| `nucleo` (criterio 5) | `rolGuard` con una ruta real de otro rol lleva a `/sin-permiso` | T9 y T10 |

## Detalle

### T1. Clientes de la API
- Acceptance:
  - `api/models.ts`: alias de `LoginRequest`, `RequiredPasswordChangeRequest`, `ChangePasswordRequest`, `ForgotPasswordRequest`, `SignUpRequest`, `UpdateContactoRequest` y `MessageResponse`.
  - `AuthApi`: `login(request)`, `changeRequiredPassword(request)`, `changePassword(request)` (los tres → `TokenResponse`) y `forgotPassword(request)` (→ `MessageResponse`). El comentario de la clase deja de decir que `acceso` agrega el resto.
  - `MeApi`: `updateContacto(request)` (`PUT /me/datos-contacto` → `ProfileResponse`).
  - `api/profile-api.ts`: `ProfileApi.profileResource()` (`httpResource<ProfileResponse>` de `GET /me`), separada de `MeApi` para que `httpResource` no entre en la carga inicial.
  - `api/estudiantes-api.ts`: `EstudiantesApi.signUp(request)` (`POST /estudiantes/registro` → `MessageResponse`).
  - `src/testing/`: un `TokenResponse` de cada rol, uno con `debeCambiarContrasena` (sin refresh token, RN-52), y un `ProfileResponse` de cada rol con los datos personales que le corresponden.
- Verify: pruebas con `HttpTestingController` de cada método nuevo (método HTTP, URL y cuerpo) y del recurso (`GET /me` al leerlo).
- Files: `src/app/api/models.ts`, `auth-api.ts` (+ `.spec.ts`), `me-api.ts` (+ `.spec.ts`), `profile-api.ts` (+ `.spec.ts`), `estudiantes-api.ts` (+ `.spec.ts`), `src/testing/` (sesión y perfil), `docs/arquitectura.md` (§2.2, §3.3)
- **Resultado (2026-11-27):**
  - Los clientes y los alias, como en la lista. Datos de prueba nuevos: `PROFESOR_TOKEN`, `ADMINISTRADOR_TOKEN`, `PROFESOR_PROFILE` y `ADMINISTRADOR_PROFILE`; el del estudiante y el de la temporal ya estaban.
  - **La consulta de `GET /me` va en `ProfileApi`, no en `MeApi`** (decidido por el usuario). Con `profileResource()` en `MeApi`, la carga inicial pasaba de 490,50 kB a 493,38 kB: `MeApi` está en la carga inicial porque la usa `SessionService`, y `httpResource` le suma 2,5 kB. Se probó primero cargar `MeApi` con `import()` desde `SessionService.start()`, pero dio 494,07 kB: el build partía el código principal en dos archivos (`main` y un fragmento compartido de 220 kB), y esa división cuesta más que lo que ahorra. Se revirtió. Se anota en §3.3 de la arquitectura como excepción a "un cliente por recurso", y en §2.2.
  - Build: la carga inicial pasa de 490,50 kB a 490,86 kB (los métodos nuevos de `AuthApi` y `MeApi`). Quedan 9,1 kB hasta la meta.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (46 archivos, 442 pruebas) y `pnpm build` en verde.

### T2. Rutas de las áreas y vuelta después del login
- Acceptance:
  - `app.routes.ts`: `firstSegmentIn(...segmentos)`, un `UrlMatcher` que acepta la dirección si su primer segmento está en la lista, sin consumir segmentos. Las áreas `acceso` (`iniciar-sesion`, `cambio-obligatorio`, `olvido-contrasena`, `registro`) y `cuenta` (`mi-perfil`, `cambiar-contrasena`, `mis-datos-contacto`), con `loadChildren`, antes de `**`.
  - `features/acceso/acceso.routes.ts` y `features/cuenta/cuenta.routes.ts`: la ruta raíz con `provideMaterialDefaults()` y, por ahora, sin vistas.
  - `rolGuard`: si el rol no puede abrir la ruta y la navegación lleva `state.afterLogin`, devuelve la página de inicio del rol (`homeRoute`); si no, `/sin-permiso`, como hoy. La constante de la marca vive en `core/guards/` y la usan `V-02` y `V-03`.
  - Arquitectura: §2.5 (las áreas sin prefijo común, con su matcher) y §4.3 (la vuelta después del login en `rolGuard`).
- Verify:
  - Pruebas del matcher: acepta `/iniciar-sesion` y `/mi-perfil?x=1`, rechaza `/oferta` y `/iniciar-sesion-x`, no consume segmentos.
  - Prueba de que cada ruta hija de `acceso.routes.ts` y `cuenta.routes.ts` está en la lista de su matcher (se completa al agregar cada vista).
  - Pruebas de `rolGuard` con y sin la marca, como `canActivate` y como `canMatch`; las pruebas actuales de las guardas siguen en verde.
  - `pnpm build`: un chunk por área y la carga inicial con a lo sumo 1 kB más (490,50 kB).
  - A mano: `/iniciar-sesion` muestra `V-10` (aún sin vista) sin errores en la consola, y `/oferta` no descarga los chunks de las áreas.
- Files: `src/app/app.routes.ts` (+ `.spec.ts`), `src/app/features/acceso/acceso.routes.ts`, `src/app/features/cuenta/cuenta.routes.ts`, `src/app/core/guards/rol-guard.ts`, `src/app/core/guards/guards.spec.ts`, `docs/arquitectura.md`
- **Resultado (2026-11-27):**
  - `AREA_SEGMENTS` y `firstSegmentIn()` en `app.routes.ts`, y las dos áreas antes de `**`. Las rutas de las áreas, sin vistas todavía: una dirección de un área carga su chunk, no encuentra la ruta hija y termina en `**` (`V-10`).
  - La marca: `AFTER_LOGIN_STATE` e `isAfterLogin()` en `core/guards/after-login.ts`. `rolGuard` la revisa solo cuando el rol no puede abrir la ruta.
  - Pruebas: el matcher (acepta, rechaza, no consume, raíz vacía), cada ruta de las áreas en su lista, y `rolGuard` con la marca (con el rol, otro rol como `canActivate` y como `canMatch`, y la marca no sigue en la navegación siguiente). Las pruebas de rutas precargan las rutas de las áreas en un `beforeAll`, porque en frío su primera importación (opciones de Material y date-fns) pasa el tiempo de una prueba, como el catálogo en `componentes` T1.
  - Build: un chunk por área (`acceso-routes` y `cuenta-routes`, que comparten un chunk diferido con las opciones de Material) y la carga inicial pasa de 490,86 kB a 491,69 kB (+0,83 kB). El build ahora divide la carga inicial en dos archivos (`main` de 155 kB y un fragmento compartido de 326 kB): el total sin comprimir, que es la meta de §8.3, apenas cambia, y el comprimido estimado pasa de 119 kB a 123 kB, porque cada archivo se comprime por separado. Quedan 8,3 kB hasta la meta.
  - Arquitectura: §2.5 (las áreas sin un prefijo común) y §4.3 (la vuelta después de iniciar sesión).
  - Verificación a mano del usuario: `/iniciar-sesion` muestra `V-10` sin errores en la consola y descarga `acceso-routes`; `/oferta` no descarga los chunks de las áreas.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (46 archivos, 450 pruebas) y `pnpm build` en verde.

### T3. `V-02` Inicio de sesión
- Acceptance:
  - Ruta `/iniciar-sesion` con `guestGuard` y el título "Iniciar sesión · Sistema de Matrícula".
  - `Login` (RFF-01), como el wireframe: correo (`required`, `email`, `maxLength(256)`, `autocomplete="email"`), contraseña con `PasswordField` (`autocomplete="current-password"`), `SubmitButton`, y los enlaces "¿Olvidó su contraseña?" (`/olvido-contrasena`) y "Registrarse" (`/registro`).
  - Con éxito: `SessionService.start()`; con `debeCambiarContrasena`, a `/cambio-obligatorio` con `volver`; si no, a `safeReturnUrl(volver)` con la marca `afterLogin`, o a `homeRoute()` sin `volver` válido.
  - Errores arriba del formulario con `ActionError` y `retryCountdown`: `401` y `403 RN-29` con el `detail`, `429` con la cuenta regresiva y `SubmitButton` deshabilitado, `500` y sin respuesta. Después de un error, la contraseña se limpia y el correo se conserva.
  - `Banner` sobre el formulario: "Su sesión terminó. Inicie sesión de nuevo" con `aviso=sesion-terminada`. El correo escrito si llega en el estado de la navegación desde `V-05` (supuesto 3); el mensaje del registro lo muestra `V-05` como aviso temporal.
- Verify:
  - Pruebas: cada camino de éxito (temporal, `volver` válido, `volver` externo, sin `volver`), cada error, la contraseña limpia, los dos avisos y la ruta en la lista del matcher.
  - A mano, con la API y `datos-prueba`: iniciar sesión con una cuenta de cada rol y llegar a su página de inicio (dirección, supuesto 1); con una contraseña incorrecta; con una cuenta inactiva; y con una sesión abierta, `/iniciar-sesion` lleva al inicio del rol. Contra `V-02-inicio-sesion.html`, en escritorio y a 360 px.
- Files: `src/app/features/acceso/acceso.routes.ts`, `src/app/features/acceso/login/` (componente, plantilla, estilos y `.spec.ts`)
- **Resultado (2026-11-27):**
  - `Login` en `/iniciar-sesion`, con `guestGuard`. Como el wireframe: vista angosta (hasta 700 px), el aviso de RFF-03 con la línea "Al ingresar, volverá a la página donde estaba" solo si hay `volver`, los errores arriba del formulario con `ActionError`, el correo con `autocomplete="username"` (para los gestores de contraseñas, como el wireframe) y "¿No tiene cuenta? Regístrese como estudiante" fuera del formulario.
  - `SessionService.start()` se llama sin esperar `GET /me`: la sesión queda guardada al instante y la navegación no espera el nombre del menú, que llega después.
  - **El mensaje del registro como aviso temporal:** el wireframe lo muestra como `wf-toast`, no como aviso fijo, así que `V-05` lo mostrará con `NotificationService` antes de navegar, y `V-02` solo recibe el correo. Se ajustan el alcance (puntos 3 y 6) y el supuesto 3 de la spec, y T6.
  - Pruebas (13): cada camino de éxito (inicio del rol, temporal con `volver`, `volver` del rol, `volver` de otro rol, `volver` externo), `401` con la contraseña limpia y el correo conservado, `403 RN-29`, `429` con la cuenta regresiva y el envío deshabilitado, el formulario inválido, el aviso de RFF-03 y el correo del registro. Y en las rutas: `/iniciar-sesion` sin sesión muestra `V-02`, y con sesión lleva al inicio del rol.
  - Build: `login` es un chunk diferido de 4,87 kB, y la carga inicial pasa de 491,69 kB a 492,08 kB. Quedan 7,9 kB hasta la meta.
  - Verificación a mano del usuario, con la API y `datos-prueba`: el inicio de sesión de cada rol lleva a su página de inicio, la temporal a `/cambio-obligatorio`, la contraseña incorrecta muestra el mensaje genérico, con sesión `/iniciar-sesion` lleva al inicio, y el aviso de sesión terminada. En escritorio, a 360 px y con el teclado.
  - Al revisar, el usuario pidió separar el nombre y el rol en el menú de la cuenta: el `gap` del botón no llegaba a ellos, porque Material los envuelve en su etiqueta (`.mdc-button__label`). El rol lleva ahora 8 px de margen después del nombre (`user-menu.scss`).
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (47 archivos, 464 pruebas) y `pnpm build` en verde.

### T4. `V-03` Cambio obligatorio
- Acceptance:
  - Ruta `/cambio-obligatorio` con `passwordChangeGuard` y su título.
  - `RequiredPasswordChange` (RFF-02): el texto de la temporal, la política de RN-26 visible antes de escribir, nueva contraseña y confirmación con `passwordPolicy` y `fieldsMatch` (`autocomplete="new-password"`), y el texto que indica cerrar sesión desde el encabezado (supuesto 5).
  - `409 RN-25` en el campo de la nueva (`applyServerErrors` con `{ 'RN-25': 'nuevaContrasena' }`); `400` en sus campos; lo demás en `ActionError`.
  - Con éxito: `SessionService.start()` con el par nuevo, `NotificationService.success()` con el aviso al correo (RN-33) y la navegación de T3 (a `volver` con la marca, o al inicio del rol). El formulario se limpia.
- Verify:
  - Pruebas: `RN-25` en su campo, el éxito (sesión, aviso, navegación con y sin `volver`), el `500` junto a la acción, y que no envía con la confirmación distinta o la nueva fuera de RN-26.
  - A mano: con una cuenta con temporal (de `datos-prueba` o de `V-04`), el login lleva a `V-03` con el marco mínimo (verificación heredada); cualquier otra dirección vuelve a `V-03`; la nueva igual a la temporal da `RN-25`; el cambio correcto lleva al inicio del rol. Contra `V-03-cambio-obligatorio.html`.
- Files: `src/app/features/acceso/acceso.routes.ts`, `src/app/features/acceso/required-password-change/` (+ `.spec.ts`)
- **Resultado (2026-11-27):**
  - `RequiredPasswordChange` en `/cambio-obligatorio`, con `passwordChangeGuard`, como el wireframe: la política de RN-26 dentro del formulario antes de los campos, "Guardar contraseña" y el texto "Puede cerrar sesión desde el encabezado".
  - **Sin un "Cerrar sesión" propio** (supuesto 5, ajustado): el wireframe lo deja en el encabezado del marco mínimo, que ya lo tiene desde `nucleo`.
  - La navegación después del inicio de sesión pasa a `features/acceso/after-login-navigation.ts` (`navigateAfterLogin`), que usan `V-02` y `V-03`.
  - El `409 RN-25` va solo a su campo: `ActionError` no lo repite arriba. El resto de los errores, junto a la acción.
  - Pruebas (6): la política visible, el éxito (cuerpo, token de la temporal en la petición, sesión reemplazada, aviso del correo y navegación al inicio), el éxito con `volver`, `RN-25` en su campo, el `500` y que no envía un formulario inválido. Y en las rutas: `V-03` con un cambio pendiente, y sin él, al inicio del rol.
  - Build: `required-password-change` es un chunk diferido de 4,15 kB; la carga inicial sigue en 492,08 kB.
  - Verificación a mano del usuario, con la API y `datos-prueba`: el login con una temporal lleva a `V-03` con el marco mínimo (verificación heredada de `nucleo`) y otra dirección vuelve a `V-03`; `RN-25` en el campo de la nueva; el cambio correcto lleva al inicio con el menú completo; cerrar sesión desde el encabezado. En escritorio, a 360 px y con el teclado.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (48 archivos, 472 pruebas) y `pnpm build` en verde.

### T5. `V-04` Olvido de contraseña
- Acceptance:
  - Ruta `/olvido-contrasena` con `guestGuard` y su título.
  - `ForgotPassword` (RFF-05): el correo y "Enviar". Con la respuesta, el formulario se reemplaza por el mensaje de la API y la lista fija (la temporal vence en 1 hora, al ingresar definirá una nueva, su contraseña actual sigue funcionando: RF-11, RN-32). "Volver a iniciar sesión".
  - `429` con la cuenta regresiva; los demás errores con `ActionError`.
- Verify:
  - Pruebas: el reemplazo del formulario con el mensaje de la API, el `429`.
  - A mano: con un correo existente y uno inexistente, la misma respuesta (RN-28); la temporal llega por correo (o al registro de la API, según su configuración) y sirve para T4; el sexto envío en 15 minutos da `429` con la cuenta regresiva. Contra `V-04-olvido-contrasena.html`.
- Files: `src/app/features/acceso/acceso.routes.ts`, `src/app/features/acceso/forgot-password/` (+ `.spec.ts`)
- **Resultado (2026-11-27):**
  - `ForgotPassword` en `/olvido-contrasena`, con `guestGuard`, como el wireframe: el correo, "Enviar contraseña temporal" y "← Volver a iniciar sesión". Con la respuesta, el formulario y el subtítulo se reemplazan por el mensaje de la API destacado y la lista fija del frontend.
  - Pruebas (4): el reemplazo con el mensaje y la lista, el `429` con la cuenta regresiva y el envío deshabilitado, el correo inválido y el enlace de vuelta. Y en las rutas: `V-04` sin sesión, y con sesión al inicio del rol.
  - Build: `forgot-password` es un chunk diferido de 4,22 kB; la carga inicial queda en 492,03 kB.
  - Verificación a mano del usuario, con la API y smtp4dev: con un correo existente y uno inexistente, la misma respuesta (RN-28), y solo el existente recibe la temporal; la temporal lleva a `V-03`; el sexto envío en 15 minutos da `429` con la cuenta regresiva. En escritorio, a 360 px y con el teclado.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (49 archivos, 478 pruebas) y `pnpm build` en verde.

### T6. `V-05` Registro de estudiante
- Acceptance:
  - Ruta `/registro` con `guestGuard`, `unsavedChangesGuard` y su título.
  - `SignUp` (RFF-06): los tres grupos del wireframe con los campos y validadores de §5.2 (cédula, nombre, apellidos, teléfono, correo, fecha de nacimiento con `mat-datepicker`, `notFutureDate` y `minDate('1900-01-01')`, dirección, contraseña y confirmación con la política visible). Sin rol (RN-19).
  - `sign-up-request.ts`: `toRequest()` según §5.1 (espacios, opcionales vacíos a `null`, la fecha a `'yyyy-MM-dd'`), sin pasar la contraseña por otro lugar.
  - Con `201`: `markAsPristine()`, el mensaje de la API con `NotificationService.success()` y navegación a `/iniciar-sesion` con el correo en el estado (supuesto 3).
  - `409 RN-21`: `ActionError` con los enlaces "Iniciar sesión" y "Recuperar la contraseña" proyectados (RUI-04). `400` en sus campos y `FormErrors` para los que no tienen campo; `429`.
  - "Cancelar" a `/oferta`. `HasUnsavedChanges` y `warnBeforeUnload`.
- Verify:
  - Pruebas: `toRequest()` (espacios, `null`, una fecha cercana a la medianoche); con `201`, la navegación con el estado; `RN-21` con los dos enlaces; un `400` con `Cedula`; `hasUnsavedChanges()`.
  - A mano: registrar un estudiante nuevo, llegar a `V-02` con el correo escrito y el mensaje, e iniciar sesión; repetir con la misma cédula (`RN-21`); salir con datos escritos (pregunta) y recargar (aviso del navegador). Contra `V-05-registro.html`, a 360 px en una columna.
- Files: `src/app/features/acceso/acceso.routes.ts`, `src/app/features/acceso/sign-up/` (componente, `sign-up-request.ts` y sus `.spec.ts`)
- **Resultado (2026-11-27):**
  - `SignUp` en `/registro`, con `guestGuard` y `unsavedChangesGuard`, como el wireframe: los grupos "Datos personales", "Contacto" y "Contraseña" (con la política visible), "Cancelar" a `/oferta` y "Crear cuenta". El selector de fecha abre en la vista de años.
  - Con `201`: el formulario se vacía (sin cambios pendientes ni contraseñas), el mensaje de la API con `NotificationService.success()` y `/iniciar-sesion` con el correo en el estado.
  - `409 RN-21`: el mensaje de la API en `ActionError`, con "Iniciar sesión" y "Recuperar contraseña". El wireframe agrega un segundo párrafo ("Si es suya…"); no se agrega, porque el texto lo pone la API.
  - La cédula y el correo con espacios en los extremos no pasan sus validadores, igual que en la API (`400`); `toRequest()` los quita de todas formas.
  - Pruebas: `toRequest()` (3) y la vista (6): el `201` con el cuerpo, el aviso y el estado; `RN-21` con los dos enlaces; el `400` con `Cedula` en su campo y otro arriba; el formulario inválido; `hasUnsavedChanges()`, y "Cancelar". Y en las rutas: `V-05` sin sesión, y con sesión al inicio del rol.
  - Build: `sign-up` es un chunk diferido de 9,07 kB; la carga inicial queda en 491,92 kB.
  - Verificación a mano del usuario, con la API: el registro nuevo llega a `V-02` con el correo y el aviso, y el inicio de sesión funciona; la misma cédula da `RN-21` con los dos enlaces; salir con datos escritos pregunta y recargar muestra el aviso del navegador; las validaciones del teléfono, la confirmación y la fecha futura. En escritorio, a 360 px y con el teclado.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (51 archivos, 489 pruebas) y `pnpm build` en verde.

### T7. `V-06` Mi perfil
- Acceptance:
  - Ruta `/mi-perfil` con `authGuard` y su título.
  - `Profile` (RFF-08): `ContentState` sobre `MeApi.profileResource()`. Bloque "Cuenta" (correo, rol con `smLabel`, fecha de creación, último ingreso y último cambio de contraseña con `smDateTime`, "—" si es nulo) y "Datos personales" según el rol (cédula, nombre, apellidos y teléfono; el estudiante, además, fecha de nacimiento con `smDate`, dirección y fecha de registro; el profesor, especialidad y fecha de contratación).
  - Acciones: "Cambiar contraseña" (`/cambiar-contrasena`) para todos; "Editar mis datos de contacto" (`/mis-datos-contacto`) y la indicación de que el resto lo cambia la administración, para el estudiante; la indicación para el profesor. El lugar de "Editar mis datos" del administrador queda sin mostrar (decisión 1).
- Verify:
  - Pruebas: los datos y las acciones de cada rol, y "—" en un nulo.
  - A mano, con una cuenta de cada rol: los datos coinciden con la API y las fechas siguen RUI-15 y RUI-16. Contra `V-06-mi-perfil.html`.
- Files: `src/app/features/cuenta/cuenta.routes.ts`, `src/app/features/cuenta/profile/` (+ `.spec.ts`)
- **Resultado (2026-11-27):**
  - `Profile` en `/mi-perfil`, con `authGuard`, como el wireframe: "Cuenta" y "Datos personales" según el rol, con `ContentState` sobre `MeApi.profileResource()` y "—" en los nulos. Las acciones van en el encabezado cuando hay datos: "Cambiar contraseña" para todos y "Editar mis datos de contacto" para el estudiante. Si la cuenta no tiene datos personales, solo se muestra "Cuenta".
  - Pruebas (4): estudiante, profesor, administrador y una cuenta sin datos personales. Y en las rutas: `V-06` con sesión, y sin sesión al inicio de sesión con `volver`.
  - **Carga inicial: de 491,92 kB a 492,78 kB.** Al comparar las entradas del build (`--stats-json`), casi todo es `@angular/common/http` (+2,97 kB): es un solo módulo, y esbuild no lo divide entre chunks, así que el primer uso de `httpResource` en cualquier vista suma su código al chunk inicial, donde ya está `HttpClient`. Separar `ProfileApi` de `MeApi` (T1) solo aplazó ese costo hasta la primera vista con `httpResource`; no lo evita.
  - **`ProfileApi` se une a `MeApi`** (decidido por el usuario): `profileResource()` pasa a `MeApi` con su prueba, se borran `profile-api.ts` y su prueba, y se corrigen §2.2 y §3.3 de la arquitectura y el alcance de la spec. La carga inicial queda en 492,98 kB (+0,2 kB: `profileResource()` va ahora en `MeApi`, que está en la carga inicial). El resultado de T1 queda como registro de lo que se creyó entonces.
  - Verificación a mano del usuario, con la API y una cuenta de cada rol: los datos coinciden con `GET /me`, las fechas siguen RUI-15 y RUI-16, y las acciones y notas son las de cada rol. En escritorio, a 360 px y con el teclado.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (51 archivos, 495 pruebas) y `pnpm build` en verde.

### T8. `V-07` Cambiar contraseña
- Acceptance:
  - Ruta `/cambiar-contrasena` con `authGuard` y su título.
  - `ChangePassword` (RFF-09): actual (`current-password`), nueva y confirmación (`new-password`), con la política visible.
  - `409 RF-09` en la actual y `409 RN-25` en la nueva; `400` en sus campos; lo demás en `ActionError`.
  - Con éxito: `SessionService.start()` con el par nuevo, el formulario se limpia y se reemplaza por un `Banner` fijo con el aviso al correo (RN-33) y el cierre de las sesiones en otros dispositivos, con un enlace a "Mi perfil".
- Verify:
  - Pruebas: `RF-09` y `RN-25` en sus campos; con éxito, `start()`, el `Banner` y el formulario vacío.
  - A mano: con la actual incorrecta, con la nueva igual a la actual, y el cambio correcto; después, la sesión sigue funcionando y otra pestaña con la misma cuenta aplica RFF-03 en su siguiente petición. Contra `V-07-cambiar-contrasena.html`.
- Files: `src/app/features/cuenta/cuenta.routes.ts`, `src/app/features/cuenta/change-password/` (+ `.spec.ts`)
- **Resultado (2026-11-27):**
  - `ChangePassword` en `/cambiar-contrasena`, con `authGuard`, como el wireframe: las migas "Mi perfil / Cambiar contraseña", la actual, la política, la nueva y la confirmación, "Cancelar" a `/mi-perfil` y "Cambiar contraseña".
  - Con éxito: `start()` con el par nuevo, el formulario se vacía y se reemplaza por el `Banner` de éxito ("Contraseña actualizada.", el aviso al correo y el cierre de las otras sesiones) con "Volver a mi perfil".
  - `409 RF-09` va a la actual y `409 RN-25` a la nueva, sin repetirse arriba; el resto, junto a la acción.
  - Pruebas (5): el éxito (cuerpo, sesión con el par nuevo, aviso y formulario reemplazado), `RF-09` y `RN-25` en sus campos, el `500` y la confirmación distinta. Y en las rutas: `V-07` con sesión.
  - Build: la carga inicial sigue en 492,98 kB.
  - Verificación a mano del usuario, con la API y smtp4dev: la actual incorrecta y la nueva igual a la actual en sus campos; el cambio correcto muestra el aviso y la sesión sigue; otra pestaña con la misma cuenta va al inicio de sesión en su siguiente petición (RFF-03); llega el aviso al correo (RN-33). En escritorio, a 360 px y con el teclado.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (52 archivos, 501 pruebas) y `pnpm build` en verde.

### T9. `V-08` Datos de contacto
- Acceptance:
  - Ruta `/mis-datos-contacto` con `rolGuard('Estudiante')`, `unsavedChangesGuard` y su título.
  - `ContactoForm` (RFF-10): teléfono (`required`, `telefono`) y dirección (`maxLength(250)`), llenos con `toForm()` desde `MeApi.profileResource()` (con `ContentState`).
  - `toRequest()`: espacios y la dirección vacía a `null`.
  - Con éxito: `markAsPristine()`, `NotificationService.success('Datos de contacto actualizados')` y navegación a `/mi-perfil`, que pide el perfil de nuevo (decisión 3).
  - "Cancelar" a `/mi-perfil`. `HasUnsavedChanges` y `warnBeforeUnload`.
- Verify:
  - Pruebas: `toForm()` y `toRequest()`; con éxito, el aviso y la navegación; un `400` en su campo; `hasUnsavedChanges()`.
  - A mano: un estudiante cambia su teléfono y lo ve en `V-06`; borra la dirección; sale con cambios (pregunta). Un profesor en `/mis-datos-contacto` ve `V-09` (verificación heredada de `nucleo`). Contra `V-08-datos-contacto.html`.
- Files: `src/app/features/cuenta/cuenta.routes.ts`, `src/app/features/cuenta/contacto-form/` (componente, `toForm`/`toRequest` y sus `.spec.ts`)
- **Resultado (2026-11-27):**
  - `ContactoForm` en `/mis-datos-contacto`, con `rolGuard('Estudiante')` y `unsavedChangesGuard`, como el wireframe: las migas, el subtítulo, el teléfono, la dirección con su ayuda ("Opcional, hasta 250 caracteres."), "Cancelar" a `/mi-perfil` y "Guardar cambios".
  - El formulario está dentro de `ContentState` sobre `MeApi.profileResource()`, y un `effect` lo llena con `toForm()` cuando llega el perfil, solo si el usuario no lo cambió todavía.
  - `toForm()` y `toRequest()` en `contacto-mapping.ts`.
  - Con éxito: `markAsPristine()`, el aviso "Datos de contacto actualizados" y `/mi-perfil`, que pide el perfil de nuevo (decisión 2).
  - Pruebas: `toForm()` y `toRequest()` (2) y la vista (5): el formulario lleno sin cambios pendientes, el éxito (cuerpo, `hasUnsavedChanges()`, aviso y navegación), el `400` con `Telefono` en su campo, el teléfono inválido y "Cancelar". Y en las rutas: `V-08` con el estudiante, y el profesor a `/sin-permiso`.
  - Build: `contacto-form` es un chunk diferido de 5,90 kB; la carga inicial queda en 492,77 kB.
  - Verificación a mano del usuario, con la API: el estudiante cambia su teléfono y lo ve en `V-06`; borra la dirección y ve "—"; el teléfono corto no se envía; salir con cambios pregunta y recargar muestra el aviso del navegador; el profesor en `/mis-datos-contacto` ve `V-09` (verificación heredada de `nucleo`). En escritorio, a 360 px y con el teclado.
  - `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (54 archivos, 510 pruebas) y `pnpm build` en verde.

### T10. Verificaciones con una sesión real
- Acceptance: las verificaciones heredadas del mapa, con la API en marcha y `datos-prueba`. Lo que falle se corrige en esta tarea (con su prueba) o, si es de la API, se anota como brecha (decisión 4 del mapa).
  - Las 7 situaciones de §2.5 de los requerimientos:
    1. Sin sesión, una vista protegida (`/mi-perfil`) lleva a `V-02` y, después del login, de vuelta a ella.
    2. Con sesión, `V-02`, `V-04` y `V-05` llevan al inicio del rol.
    3. Con un cambio pendiente, cualquier dirección lleva a `V-03`; el marco mínimo solo ofrece cerrar sesión.
    4. Con sesión, una vista de otro rol (un profesor en `/mis-datos-contacto`) muestra `V-09`. Y con `volver` a esa vista, el login lleva al inicio del rol (supuesto 2).
    5. La sesión invalidada (cerrar sesión en otra pestaña o cambiar la contraseña) lleva, en la siguiente petición, a `V-02` con el aviso, y después del login de vuelta a la vista.
    6. Una dirección inexistente muestra `V-10`.
    7. El `404` de un registro: sin una vista de detalle todavía, queda para `catalogos` (se anota en el mapa).
  - Cierre de sesión desde el menú de la cuenta y desde `V-03`.
  - Renovación, con `Jwt:AccessTokenMinutes = 1` en los user-secrets de la API (restaurado al terminar): `V-08` guarda después de vencido el token sin el aviso de RFF-03, y la consola no muestra un `401` de la renovación.
  - El `429` del inicio de sesión (11 intentos en un minuto): la cuenta regresiva usa el valor de `Retry-After`, y `ApiError.retryAfter` lo trae (COR-02).
- Verify: cada punto anotado en el resultado, con lo observado.
- Files: los que requieran las correcciones, si las hay; `tasks/09-acceso/todo.md`
- **Resultado (2026-11-27):** verificado a mano por el usuario, con la API, `datos-prueba` y smtp4dev; todo salió como se esperaba y no hubo correcciones. Las páginas de inicio de los roles y `/oferta` todavía no existen, así que en esas navegaciones se revisó la dirección (la vista muestra `V-10`).
  1. Sin sesión, `/mi-perfil` lleva a `/iniciar-sesion?volver=%2Fmi-perfil` sin el aviso, y después del login vuelve a `V-06`.
  2. Con sesión, `V-02`, `V-04` y `V-05` llevan a `/mis-matriculas`.
  3. Con una temporal, el login lleva a `V-03` con el marco mínimo, y cualquier otra dirección vuelve a `V-03`. "Cerrar sesión" del encabezado lleva a `/oferta?aviso=sesion-cerrada`, y después `/mi-perfil` pide iniciar sesión.
  4. El profesor en `/mis-datos-contacto` ve `V-09` con la dirección intacta; con `volver=%2Fmis-datos-contacto`, el login lo lleva a `/mis-grupos` (supuesto 2).
  5. Cerrar sesión en otra pestaña con la misma cuenta, y también cambiar la contraseña en ella, lleva a la primera, en su siguiente petición, a `V-02` con el aviso, y después del login de vuelta a `V-08`.
  6. `/no-existe` muestra `V-10`, con sesión y sin ella.
  7. El `404` de un registro queda para `catalogos`, la primera con vistas de detalle (anotado en el mapa).
  - Cierre de sesión desde el menú de la cuenta y desde `V-03`: correcto.
  - Renovación, con `Jwt:AccessTokenMinutes = 1` (restaurado al terminar): `V-08` guarda después de vencido el token sin el aviso de RFF-03; en la red, el `PUT` con `401`, el `refresh` con `200` y el `PUT` repetido con `200`, sin errores de la renovación en la consola.
  - El `429` del inicio de sesión, al intento 11 en un minuto: la cuenta regresiva empieza en el valor de `Retry-After` y el botón vuelve a habilitarse al llegar a 0 (COR-02).

### T11. Cierre
- Acceptance:
  - Revisión completa de las siete vistas contra sus wireframes, en escritorio y a 360 px, con el teclado, en Chrome, Edge y Brave.
  - Versión `0.4.0` en `package.json`.
  - Comando de cierre y `pnpm audit` sin hallazgos altos ni críticos (o anotados). La carga inicial, anotada (verificación heredada de `componentes`).
  - Spec, mapa y este archivo al día: módulo completado y criterios de éxito revisados. En el mapa se quitan las verificaciones heredadas cumplidas y se agregan las que queden para otros módulos.
- Verify: los 10 criterios de éxito de la spec, y la revisión de las vistas por el usuario.
- Files: `package.json`, `tasks/09-acceso/todo.md`, `specs/SPEC-09-acceso.md`, `specs/mapa-modulos.md`
- **Resultado (2026-11-27):**
  - Versión `0.4.0` en `package.json`.
  - Comando de cierre en verde: `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` (54 archivos, 510 pruebas) y `pnpm build`.
  - **Carga inicial: 492,77 kB** (estimado comprimido 123,26 kB), a 7,2 kB de la meta de 500 kB. Al empezar el módulo era de 490,50 kB; casi todo el aumento es `httpResource` (T7). Con `--stats-json` se comprobó que ninguna entrada de `features/acceso` ni de `features/cuenta` está en la carga inicial.
  - `pnpm audit`: 1 hallazgo moderado, el mismo que aceptaron `fundacion` y `componentes` (`minimatch` por typescript-eslint, GHSA-g3hv-75wg-m249, solo de desarrollo). Ninguno alto ni crítico.
  - Ajuste de la revisión del usuario: los formularios de `V-07` y `V-08` ocupan todo el ancho de la página (se quita su `max-width: 40rem`). El de `V-05` ya lo ocupaba.
  - **Revisión de las siete vistas por el usuario** en Chrome, Edge y Brave, en escritorio y a 360 px, con el teclado, contra sus wireframes, con la API en marcha: sin más observaciones que el ancho de los formularios. También la renovación en `V-07` con `Jwt:AccessTokenMinutes = 1` (criterio 6; en T10 se había probado con `V-08`).
  - **Verificaciones heredadas:** las de `nucleo` y `sesiones` (sesión real, §2.5, cierre de sesión, renovación) y la de COR-02 (`429`) se cumplieron en T10 y se quitan del mapa. El `404` de un registro pasa a `catalogos` (T10). La del margen de la carga inicial sigue para todos, ahora con 492,77 kB.
  - **Criterios de éxito de la spec:**
    1. ✅ Las siete vistas en sus rutas de §2.4, en diferido en las áreas `acceso` y `cuenta`, con `guestGuard`, `passwordChangeGuard`, `authGuard` y `rolGuard('Estudiante')` (T2 a T9, y sus pruebas en `app.routes.spec.ts`).
    2. ✅ Comando de cierre en verde; carga inicial de 492,77 kB, sin entradas de `acceso` ni `cuenta`.
    3. ✅ Pruebas de cada respuesta de error de los RFF del módulo (`401`, `403`, `409`, `400` y `429` en `V-02`; `RN-25` en `V-03` y `V-07`; `RF-09` en `V-07`; `RN-21` en `V-05`; `400` en `V-08`).
    4. ✅ Inicio de sesión con cada rol de `datos-prueba` y cierre de sesión desde el menú y desde `V-03` (T10).
    5. ✅ Las 7 situaciones de §2.5 (T10; la 7, con `catalogos`).
    6. ✅ Renovación en `V-08` (T10) y en `V-07` (T11); la sesión invalidada desde otra pestaña aplica RFF-03 y vuelve a la vista (T10).
    7. ✅ El `429` con la cuenta regresiva de `Retry-After` (T10).
    8. ✅ Las siete vistas contra sus wireframes, en escritorio y a 360 px sin desplazamiento horizontal, con el teclado.
    9. ✅ `pnpm audit` sin altos ni críticos; el moderado, anotado.
    10. ✅ Versión `0.4.0`, y el mapa quita las verificaciones heredadas cumplidas.

## Historial

- 2026-11-27: lista en revisión.
- 2026-11-27: lista aprobada por el usuario. Empieza T1.
- 2026-11-27: T1 completada. Por la carga inicial, la consulta de `GET /me` va en `ProfileApi` (decidido por el usuario).
- 2026-11-27: T2 completada, verificada por el usuario.
- 2026-11-27: T3 completada, verificada por el usuario, con la separación del nombre y el rol en el menú de la cuenta.
- 2026-11-27: T4 completada, verificada por el usuario. "Cerrar sesión" queda en el encabezado del marco mínimo, como el wireframe (supuesto 5).
- 2026-11-27: T5 completada, verificada por el usuario.
- 2026-11-27: T6 completada, verificada por el usuario. En el `409 RN-21` se muestra solo el mensaje de la API, sin el segundo párrafo del wireframe.
- 2026-11-27: T7 completada, verificada por el usuario. `ProfileApi` se une a `MeApi` (decidido por el usuario): separarla no evitaba el costo de `httpResource` en la carga inicial. Se separan en líneas los resultados de T5 y T6, que habían quedado en una sola, y se agregan sus verificaciones a mano.
- 2026-11-27: T8 completada, verificada por el usuario.
- 2026-11-27: T9 completada, verificada por el usuario.
- 2026-11-27: T10 completada: las verificaciones heredadas con una sesión real, sin correcciones. El `404` de un registro queda para `catalogos`.
- 2026-11-30: T11 completada: las siete vistas revisadas por el usuario en Chrome, Edge y Brave; los formularios de `V-07` y `V-08` pasan a todo el ancho. Módulo completado.

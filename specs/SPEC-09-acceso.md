# Spec: acceso

Módulo `acceso` del [mapa de módulos](mapa-modulos.md). Depende de `componentes` (y, a través de él, de `nucleo` y la corrección [`sesiones`](SPEC-07-sesiones.md)).

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Aprobada** | [Aprobado](../tasks/09-acceso/plan.md) | [Aprobadas](../tasks/09-acceso/todo.md) | 11/11 tareas completadas. Módulo completado |

**Historial:**
- 2026-11-27: v1 en revisión, en la rama `acceso`.
- 2026-11-27: el usuario resuelve las preguntas abiertas 1 y 3: "Editar mis datos" del administrador llega con `personas` (decisión 1) y se aprueban los nombres de los componentes (decisión 2). Queda la pregunta 2.
- 2026-11-27: v1 aprobada por el usuario, que resuelve la pregunta 2: `V-06` vuelve a pedir `GET /me` (decisión 3). Al planificar se ajusta el mecanismo del supuesto 2 (la marca del login en `rolGuard`), porque las rutas diferidas no se pueden consultar antes de cargarlas. Plan y tareas en revisión.
- 2026-11-27: plan y tareas aprobados. T1 completada: los clientes de la API. Por la carga inicial, la consulta de `GET /me` va en `ProfileApi`, separada de `MeApi` (decidido por el usuario; §3.3 de la arquitectura). T2 completada: las rutas de las áreas (con un matcher, porque no tienen un prefijo común) y la vuelta después del login en `rolGuard`. T3 completada: `V-02` Inicio de sesión; el mensaje del registro se muestra como aviso temporal, como en el wireframe (supuesto 3). T4 completada: `V-03` Cambio obligatorio, con "Cerrar sesión" en el encabezado del marco mínimo (supuesto 5, ajustado). T5 completada: `V-04` Olvido de contraseña. T6 completada: `V-05` Registro de estudiante. T7 completada: `V-06` Mi perfil; `ProfileApi` se une a `MeApi`, porque separarla no evitaba el costo de `httpResource` en la carga inicial (decidido por el usuario). T8 completada: `V-07` Cambiar contraseña. T9 completada: `V-08` Datos de contacto. T10 completada: las verificaciones con una sesión real, sin correcciones.
- 2026-11-30: T11 completada y módulo completado, versión 0.4.0. Los 10 criterios de éxito se cumplen (ver el resultado de T11 en `todo.md`). Los formularios de `V-07` y `V-08` ocupan todo el ancho, por la revisión del usuario. El pull request a `main` lo abre el usuario.

## Objetivo

Construir las siete vistas con las que una persona entra al sistema y administra su propia cuenta, y con ellas probar por primera vez, con una sesión real, todo lo transversal de `nucleo`, `sesiones` y `componentes`:
- **Área `acceso`** (§2.4 de la arquitectura): `V-02` Inicio de sesión, `V-03` Cambio obligatorio de contraseña, `V-04` Olvido de contraseña y `V-05` Registro de estudiante.
- **Área `cuenta`**: `V-06` Mi perfil, `V-07` Cambiar contraseña y `V-08` Editar mis datos de contacto.

Es el primer módulo con vistas de negocio y formularios contra la API: después de él se puede iniciar sesión desde la aplicación en lugar de escribir el token en `sessionStorage` a mano.

**Usuarios:** el visitante (iniciar sesión, olvido, registro), quien tiene un cambio pendiente (`V-03`) y los tres roles con sesión (`V-06`, `V-07`; `V-08` solo el estudiante).

**Requerimientos que cubre:** RFF-01, RFF-02, RFF-05, RFF-06, RFF-08, RFF-09 y RFF-10, y la parte de RFF-03 (el aviso en `V-02`) y RFF-04 (cerrar sesión desde `V-03`) que toca a sus vistas. Las reglas de interfaz que aplican sus formularios: RUI-01 a RUI-09, RUI-15, RUI-16, RUI-19, RUI-21 y RUI-22. Backend: RF-01, RF-06 a RF-11, RF-13, RN-19, RN-21, RN-24 a RN-29, RN-32, RN-33 y la matriz §2.2 (datos de contacto).

### Alcance

1. **Clientes de `api/`** (supuesto 1 de `SPEC-05-nucleo`: crecen por módulo), con sus alias en `models.ts` y los nombres de esquema del OpenAPI:
   - `AuthApi`: `login()` (`POST /auth/login`, `LoginRequest` → `TokenResponse`), `changeRequiredPassword()` (`POST /auth/cambio-obligatorio`, `RequiredPasswordChangeRequest`), `changePassword()` (`POST /auth/cambiar-contrasena`, `ChangePasswordRequest`) y `forgotPassword()` (`POST /auth/olvido-contrasena`, `ForgotPasswordRequest` → `MessageResponse`).
   - `MeApi`: `updateContacto()` (`PUT /me/datos-contacto`, `UpdateContactoRequest` → `ProfileResponse`).
   - `MeApi`: también `profileResource()` (`GET /me` como `httpResource`, para `V-06` y `V-08`). En T1 iba en un cliente aparte, `ProfileApi`, por la carga inicial; en T7 se unió a `MeApi`, porque separarla no evitaba el costo (decidido por el usuario; §3.3 de la arquitectura).
   - `EstudiantesApi` (archivo nuevo, `estudiantes-api.ts`): `signUp()` (`POST /estudiantes/registro`, `SignUpRequest` → `MessageResponse`, `201`). `personas` le agrega el resto.
2. **Rutas** (§2.4 de la arquitectura), cada área con `loadChildren` en `app.routes.ts` y `provideMaterialDefaults()` en su ruta raíz (§2.5):
   - `acceso`: `/iniciar-sesion` (`V-02`), `/olvido-contrasena` (`V-04`) y `/registro` (`V-05`) con `guestGuard`; `/cambio-obligatorio` (`V-03`) con `passwordChangeGuard`. `V-05` con `unsavedChangesGuard`.
   - `cuenta`: `/mi-perfil` (`V-06`) y `/cambiar-contrasena` (`V-07`) con `authGuard`; `/mis-datos-contacto` (`V-08`) con `rolGuard('Estudiante')` y `unsavedChangesGuard`.
   - Cada ruta con su `title` ("Iniciar sesión · Sistema de Matrícula"…), como las de `nucleo`.
3. **`V-02` Inicio de sesión** (RFF-01, RFF-03):
   - Correo y contraseña (`PasswordField`, `autocomplete="current-password"`), con los enlaces a `V-04` y `V-05`. Vista angosta, como el wireframe.
   - Con éxito, `SessionService.start()` y:
     - con `debeCambiarContrasena`, a `/cambio-obligatorio`, conservando `volver`;
     - si no, a `volver` si es interna y el rol puede abrirla (§4.2 de la arquitectura); si no, a la página de inicio del rol (`homeRoute`). Ver supuesto 2.
   - Los errores arriba del formulario, no en un campo (nota del wireframe): `401` con el `detail` genérico, `403 RN-29` (cuenta desactivada), `429` con la cuenta regresiva y el botón deshabilitado, `500` y sin respuesta, con `ActionError`. La contraseña se limpia después de un `401`, el correo se conserva (RUI-01, §4.5).
   - "Su sesión terminó. Inicie sesión de nuevo" sobre el formulario, con `Banner`, si llega con `aviso=sesion-terminada` (RFF-03). Después del registro, el correo ya escrito (RFF-06, supuesto 3); el mensaje de la API lo muestra `V-05` como aviso temporal, como en el wireframe (`wf-toast`).
4. **`V-03` Cambio obligatorio** (RFF-02):
   - El texto que explica la temporal, la política de RN-26 visible antes de escribir, nueva contraseña y confirmación (`passwordPolicy`, `fieldsMatch`, `autocomplete="new-password"`).
   - `409 RN-25` en el campo de la nueva (`applyServerErrors` con el mapa de `code`); `400` en sus campos.
   - Con éxito, `SessionService.start()` con el par nuevo, el aviso "Se envió un aviso a su correo" (RN-33, `NotificationService`) y la navegación de RFF-01 (a `volver` o al inicio del rol).
   - "Cerrar sesión" (RFF-04) es el del encabezado del marco mínimo de `nucleo`, como en el wireframe; la vista lo indica (supuesto 5).
   - La sesión con temporal no se renueva y dura 15 minutos (RN-52): si vence mientras escribe, aplica RFF-03 como cualquier vista.
5. **`V-04` Olvido de contraseña** (RFF-05):
   - Solo el correo. Con la respuesta, el formulario se reemplaza por el mensaje de la API (siempre el mismo, RN-28) y la lista fija del frontend: la temporal vence en 1 hora, al ingresar con ella definirá una nueva, y su contraseña actual sigue funcionando (RF-11, RN-32).
   - "Volver a iniciar sesión". `429` con la cuenta regresiva.
6. **`V-05` Registro de estudiante** (RFF-06):
   - Tres grupos (datos personales, contacto, contraseña) con los campos y los validadores de RUI-06 (§5.2): cédula, nombre, apellidos, teléfono, correo, fecha de nacimiento opcional (`mat-datepicker`, `notFutureDate`, `minDate`), dirección opcional, contraseña y confirmación. Sin rol (RN-19).
   - `toRequest()`: recorta espacios, opcionales vacíos a `null`, la fecha como `'yyyy-MM-dd'` (§5.1, §7).
   - Con `201`, el mensaje de la API como aviso temporal (`NotificationService`, RUI-21, como el wireframe de `V-02`) y `/iniciar-sesion` con el correo escrito (supuesto 3). No inicia sesión.
   - `409 RN-21`: el `detail` en `ActionError` con los enlaces "Iniciar sesión" y "Recuperar la contraseña" proyectados (RUI-04). `400` en sus campos, `429` con la cuenta regresiva.
   - "Cancelar" vuelve a la oferta (`/oferta`); con cambios, `unsavedChangesGuard` pregunta (RUI-09), y `warnBeforeUnload` en la recarga.
7. **`V-06` Mi perfil** (RFF-08):
   - `ContentState` sobre `profileResource()`. Dos bloques, "Cuenta" (correo, rol con `smLabel`, fecha de creación, último ingreso y último cambio de contraseña con `smDateTime`; los nulos como "—") y "Datos personales" según el rol (estudiante: fecha de nacimiento, dirección y fecha de registro con `smDate`; profesor: especialidad y fecha de contratación).
   - Acciones: "Cambiar contraseña" para todos; "Editar mis datos de contacto" para el estudiante, con la indicación de que el resto lo cambia la administración; el profesor, la indicación de que sus datos los cambia un administrador. "Editar mis datos" del administrador la agrega `personas` (decisión 1): `acceso` deja su lugar en las acciones, sin mostrarla.
8. **`V-07` Cambiar contraseña** (RFF-09):
   - Actual, nueva y confirmación, con la política visible. `409 RF-09` en el campo de la actual y `409 RN-25` en el de la nueva.
   - Con éxito, `SessionService.start()` con el par nuevo, y el formulario se reemplaza por un `Banner` fijo: aviso al correo (RN-33) y cierre de las sesiones en otros dispositivos (nota del wireframe). Las contraseñas se limpian.
9. **`V-08` Datos de contacto** (RFF-10):
   - Teléfono y dirección (opcional), llenos con el perfil actual (`toForm()`), con `telefono` y `maxLength(250)`.
   - Con éxito, vuelve a `/mi-perfil` con el aviso "Datos de contacto actualizados" (RUI-21), y `V-06` muestra el perfil al día porque lo pide de nuevo (decisión 3).
   - "Cancelar" vuelve a `V-06`; con cambios, pregunta (RUI-09).
10. **Cierre:**
    - Las verificaciones heredadas de `acceso` en el mapa: las 7 situaciones de §2.5 con una sesión real, la renovación con un formulario, el `401` por una sesión invalidada, la renovación que no aparece como `401` en la consola, el `429` del login con `ApiError.retryAfter` desde el navegador (COR-02), y el tamaño de la carga inicial (500 kB).
    - `rolGuard` con una ruta real de otro rol (criterio 5 de `SPEC-05-nucleo`): un profesor en `/mis-datos-contacto` ve `V-09`.
    - La versión sube a `0.4.0` (§11.3).
11. **Pruebas** (§9): las de esta spec en *Testing Strategy*.

### Fuera de alcance
- El aviso "Cerró sesión" de `V-01` (`aviso=sesion-cerrada`) y la acción "Inicie sesión para matricular": son de `oferta` (supuesto 3 de `SPEC-05-nucleo`).
- `V-12` (editar un administrador) y la acción "Editar mis datos" de `V-06` que lleva a ella: son de `personas` (decisión 1).
- Cambiar la sesión, los interceptores o las guardas de `nucleo`, salvo lo que pida la pregunta del rol en `volver` (supuesto 2).
- Aviso antes de que termine la sesión de 8 horas (§1.3 de los requerimientos).
- Pruebas e2e: siguen diferidas.

## Tech Stack

Lo de `docs/arquitectura.md` §1, ya instalado. **No agrega dependencias.** Usa `httpResource`, Reactive Forms tipados, `mat-form-field`, `mat-datepicker` (con el `AppDateAdapter` de `fundacion`, que entra por `provideMaterialDefaults()` en las rutas de las áreas) y las piezas de `shared/` de `componentes`: `PasswordField`, `SubmitButton`, `FieldError`, `FormErrors`, `ActionError`, `retryCountdown`, `Banner`, `NotificationService`, `ContentState`, los validadores, `applyServerErrors`, `focusFirstError`, `warnBeforeUnload` y los pipes `smDate`, `smDateTime` y `smLabel`.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm start                         # http://localhost:5173/iniciar-sesion, con la API en http://localhost:5022
pnpm test --watch=false
pnpm lint
pnpm format:check
pnpm build
pnpm audit
```

**Cierre del módulo:** `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`. Después, la revisión de las siete vistas contra sus wireframes con la API en marcha y la base sembrada por `datos-prueba`.

## Project Structure

```
src/app/
  api/
    auth-api.ts                + login, changeRequiredPassword, changePassword, forgotPassword
    me-api.ts                  + updateContacto y profileResource
    estudiantes-api.ts         nuevo: signUp
    models.ts                  + los alias de los requests y MessageResponse
  features/
    acceso/
      acceso.routes.ts
      login/                   V-02
      required-password-change/  V-03
      forgot-password/         V-04
      sign-up/                 V-05 (+ sign-up-request.ts con toRequest)
    cuenta/
      cuenta.routes.ts
      profile/                 V-06
      change-password/         V-07
      contacto-form/           V-08 (+ toForm y toRequest)
  app.routes.ts                + las dos áreas
src/testing/                   + un TokenResponse y un ProfileResponse por rol
```

Los nombres de las carpetas y los componentes son los de la decisión 2. `features/` importa de `core/` (sesión y guardas), `shared/` y `api/`; `acceso` y `cuenta` no se importan entre sí (navegar no es depender, §2.3).

## Code Style

El de `docs/arquitectura.md` §5 y §8: standalone, `OnPush`, signals, `inject()`, Reactive Forms tipados con `NonNullableFormBuilder` y el envío de §5.4. El de `V-07`:

```ts
// features/cuenta/change-password/change-password.ts
protected async submit(): Promise<void> {
  if (this.form.invalid) { this.form.markAllAsTouched(); focusFirstError(this.element); return; }
  this.submitting.set(true);
  this.error.set(null);
  try {
    const token = await firstValueFrom(this.authApi.changePassword(this.form.getRawValue()));
    await this.session.start(token);          // RFF-09: la sesión sigue con el par nuevo
    this.form.reset();                        // §4.5: las contraseñas no quedan en el formulario
    this.done.set(true);                      // el Banner fijo reemplaza al formulario
  } catch (e) {
    const error = e as ApiError;
    // RUI-04: RF-09 a la actual y RN-25 a la nueva; lo demás, en ActionError.
    this.formErrors.set(applyServerErrors(this.form, error, { 'RF-09': 'contrasenaActual', 'RN-25': 'nuevaContrasena' }));
    this.error.set(error);
  } finally {
    this.submitting.set(false);
  }
}
```

## Testing Strategy

- **Unitarias (Vitest, `TestBed`)**:
  - **Clientes de `api/`** (`HttpTestingController`): cada método nuevo con su método HTTP, URL y cuerpo.
  - **`V-02`:** con `debeCambiarContrasena` va a `/cambio-obligatorio` con `volver`; sin él, a `volver` si el rol puede abrirla, al inicio del rol si no, y al inicio del rol si `volver` es externa (`//otro.sitio`); el `401` muestra el `detail` arriba y limpia la contraseña; `403 RN-29`; `429` deshabilita el envío; el `Banner` con `aviso=sesion-terminada`; el correo y el mensaje que llegan del registro.
  - **`V-03`:** `409 RN-25` en el campo de la nueva; con éxito, `start()` con el par nuevo, el aviso y la navegación; el `500` junto a la acción.
  - **`V-04`:** con la respuesta, el formulario se reemplaza por el mensaje de la API y la lista fija; `429`.
  - **`V-05`:** `toRequest()` (espacios, opcionales a `null`, la fecha `'yyyy-MM-dd'` sin `new Date`); con `201` navega a `V-02` con el correo y el mensaje; `409 RN-21` con los dos enlaces; `400` en sus campos; `hasUnsavedChanges()`.
  - **`V-06`:** los datos de cada rol (estudiante, profesor, administrador) y sus acciones; el `—` de los nulos.
  - **`V-07`:** `409 RF-09` en la actual y `409 RN-25` en la nueva; con éxito, `start()`, el `Banner` y el formulario limpio.
  - **`V-08`:** `toForm()` y `toRequest()` (dirección vacía a `null`); con éxito vuelve a `V-06` con el aviso; `hasUnsavedChanges()`.
  - **Rutas:** las guardas de cada ruta (`guestGuard`, `passwordChangeGuard`, `authGuard`, `rolGuard('Estudiante')`, `unsavedChangesGuard`), probadas sobre la configuración de rutas de cada área.
- **Manual**, con la API en marcha y los datos de `datos-prueba`, contra los wireframes de `publico/` y `cuenta/`, en escritorio y a 360 px:
  - Cada vista y sus estados (errores, `429`, éxito), con el teclado y el foco al primer error.
  - Las verificaciones heredadas (alcance, punto 10), con `Jwt:AccessTokenMinutes` acortado en los user-secrets de la API para la renovación y restaurado al terminar.

## Boundaries

- **Siempre:**
  - Las reglas de `AGENTS.md` y de la arquitectura §2.3: solo `api/` usa `HttpClient`; las vistas usan los clientes directamente, sin servicios de dominio (§2.1).
  - Los textos de error son el `detail` de la API, salvo los fijos de §3.5 (RUI-01, RUI-05). Nunca se muestra `message`.
  - Las contraseñas solo viven en su control: no se copian a signals ni a la navegación, y el formulario se limpia después de enviarlas (§4.5).
  - Commit después de cada tarea, en la rama `acceso` (decisión 5 del mapa).
- **Preguntar antes:**
  - Cambiar `SessionService`, los interceptores o las guardas de `nucleo` más allá de lo que se apruebe para el supuesto 2.
  - Una dependencia o un ícono nuevo.
  - Si la API responde algo que esta spec no prevé (decisión 4 del mapa: se anota como brecha y se decide aparte).
- **Nunca:**
  - Poner contraseñas, temporales o tokens en la dirección o en el estado de la navegación.
  - Modificar la API.
  - Iniciar sesión automáticamente después del registro (supuesto 4 de `SPEC-03-estudiantes` del backend).

## Success Criteria

1. Las siete vistas existen en sus rutas de §2.4, cargadas en diferido en las áreas `acceso` y `cuenta`, con las guardas del alcance (punto 2).
2. `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` pasan; la carga inicial sigue en 500 kB o menos, y ninguna de las dos áreas entra en ella.
3. Las pruebas de la estrategia pasan, con al menos una por cada respuesta de error que nombra cada RFF del módulo.
4. Con la API en marcha y una cuenta de `datos-prueba` de cada rol: se inicia sesión desde `V-02`, se llega a la vista pedida o al inicio del rol, y se cierra sesión desde el menú de la cuenta y desde `V-03`.
5. Las 7 situaciones de §2.5 de los requerimientos se comprueban a mano con una sesión real, incluido un profesor en `/mis-datos-contacto` (`V-09`).
6. Con el token de acceso vencido, `V-07` y `V-08` envían sin el aviso de RFF-03; con la sesión invalidada desde otra pestaña, la siguiente petición aplica RFF-03 y vuelve a la vista después de iniciar sesión; la renovación no aparece como `401` en la consola.
7. El `429` del inicio de sesión muestra la cuenta regresiva con el valor de `Retry-After` (COR-02).
8. Cada vista coincide con su wireframe en escritorio y a 360 px sin desplazamiento horizontal, y se usa con el teclado.
9. `pnpm audit` no tiene hallazgos altos ni críticos, o quedan anotados con su justificación.
10. La versión es `0.4.0`, y el mapa quita las verificaciones heredadas cumplidas.

## Supuestos

1. **Las páginas de inicio todavía no existen.** Después del login, el estudiante va a `/mis-matriculas`, el profesor a `/mis-grupos` y el administrador a `/grupos`, que llegan con `matricula` y `grupos`; hasta entonces muestran `V-10`. Lo mismo `/oferta` (el destino del cierre de sesión y de "Cancelar" en `V-05`), que llega con el módulo siguiente. Es lo esperado por el orden del mapa: se verifica la dirección a la que se llega, no la vista.
2. **"Si su rol puede usarla" (RFF-01, §2.5).** `rolGuard` recibe los roles como argumento, y las rutas de las áreas se cargan en diferido, así que el login no puede consultar antes de navegar quién puede abrir `volver`. Por eso el login navega a `volver` con una marca en el estado de la navegación, y `rolGuard`, cuando el rol no puede abrir la ruta y la navegación lleva esa marca, devuelve la página de inicio del rol en lugar de `/sin-permiso`. Es un cambio pequeño en `core/guards/`, con su prueba, y no duplica la lista de roles (plan, T2). Antes se proponía declarar los roles en `data` y buscarlos en la configuración del router, pero la configuración de un área diferida no está disponible hasta que se carga.
3. **El correo del registro viaja en el estado de la navegación** (`router.navigate(..., { state })`), no en la dirección: el correo es un dato personal y no debe quedar en el historial ni en los registros del servidor. Al recargar `V-02` se pierde, y el formulario queda vacío. El mensaje de la API no viaja: `V-05` lo muestra como aviso temporal antes de navegar, y el aviso sigue visible en `V-02` (T3: así lo muestra el wireframe). En cambio, `volver` va como parámetro de la dirección también cuando el login lleva a `V-03`, como lo dejó `nucleo`, porque es solo una ruta.
4. **El aviso de `V-02` por la sesión terminada se quita al iniciar sesión**, y no se repite si se recarga después del login (la dirección de destino no lleva `aviso`).
5. **El "Cerrar sesión" de `V-03` es el del encabezado** (ajustado en T4, como el wireframe): el marco mínimo de `nucleo` ya lo ofrece, y el wireframe no pone otro junto al formulario, sino el texto "Puede cerrar sesión desde el encabezado". Así RFF-02 y RFF-04 se cumplen sin un segundo botón. Al planificar se suponía un botón propio en la vista.
6. **Después de `V-03` y `V-07`, el nombre del menú de la cuenta** se vuelve a pedir con `GET /me`, porque `start()` lo hace así. Es una petición más, pero no cambia `SessionService`.

## Decisiones

1. **"Editar mis datos" del administrador llega con `personas`** (2026-11-27, decidido por el usuario). La acción de `V-06` (RFF-08) lleva a `V-12`, que construye `personas`. Como las secciones de la decisión 2 del mapa, `acceso` deja su lugar sin mostrarla, y `personas` la agrega y la prueba junto con `V-12`, con el `personaId` de `GET /me`. Así ningún enlace lleva a `V-10`. Se anota en la decisión 2 del mapa.
2. **Nombres de los componentes** (2026-11-27, aprobados por el usuario): en inglés, siguiendo los esquemas de la API, porque estas vistas no son un listado, un detalle o un formulario de una entidad (§10.1): `Login`, `RequiredPasswordChange`, `ForgotPassword`, `SignUp`, `Profile`, `ChangePassword` y `ContactoForm` ("contacto" es un dato del estudiante, en español, como en `UpdateContactoRequest`).

3. **`V-06` vuelve a pedir `GET /me`** (2026-11-27, decidido por el usuario). RFF-10 pide actualizar `V-06` con el perfil que devuelve la API: `V-06` lo pide al abrirse, como siempre, en lugar de recibir el perfil que devolvió el `PUT`. Cuesta una petición más, pero `V-06` funciona igual desde el menú, desde `V-08` o al recargar, y no se pasan datos entre vistas.

## Preguntas abiertas

Ninguna.

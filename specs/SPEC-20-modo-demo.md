# Spec: modo-demo

Módulo `modo-demo` del [mapa de módulos](mapa-modulos.md), el 12. Lleva al SPA el módulo [`modo-demo` de la API](../../sistema-matricula-api/specs/SPEC-15-modo-demo.md) (RF-62, RN-53, RN-54 y el ajuste de RN-52), que deja para "una spec del SPA" mostrar las credenciales de demostración y ocultar las acciones según `proteccion` (su "Fuera de alcance"); de esas dos, este módulo hace solo la segunda (decisión 1). Depende de `acceso` (`V-06` a `V-08`), de `personas` (`V-11` a `V-19`) y de `e2e` (las pruebas del administrador).

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Completada** | [Aprobado](../tasks/20-modo-demo/plan.md) | [Aprobadas](../tasks/20-modo-demo/todo.md) | 7/7 tareas |

**Historial:**
- 2026-12-14: v1 en revisión, en la rama `modo-demo`. Parte del análisis del mismo día: de los cambios de la API posteriores al 2026-12-10, solo `modo-demo` afecta al SPA (COR-08 y `pruebas-integracion` no cambian el contrato). Cuatro preguntas abiertas.
- 2026-12-14: el usuario decide que el SPA **no** ofrece las cuentas de demostración: sus correos y su contraseña los suministra él por aparte (decisión 1). Sale del alcance la sección "Pruebe el sistema" de `V-02`, y con ella las preguntas 1 y 2. `modo-demo.spec.ts` entra con la cuenta demo por el formulario normal, con `E2E_DEMO_PASSWORD`. Quedan abiertas las preguntas 3 y 4 (renumeradas 1 y 2).
- 2026-12-14: el usuario resuelve la pregunta 1: ocultar las acciones de cuenta sobre las cuentas protegidas, con la marca y la nota (decisión 2). En la pregunta 2 se agrega la opción C, sin variable nueva: en desarrollo, `AdminSeed:Password` igual a `TestData:Password`.
- 2026-12-14: el usuario elige la opción C (decisión 3): el administrador de las e2e sigue con `E2E_PASSWORD`, porque en desarrollo `AdminSeed:Password` y `TestData:Password` llevan el mismo valor. No quedan preguntas abiertas.
- 2026-12-14: v1 aprobada por el usuario. Plan y tareas en revisión (7 tareas). La etiqueta de `proteccion` en `LABELS` pasa a ser dos marcas de `StatusBadge` (plan).
- 2026-12-14: plan y tareas aprobados (7 tareas). El usuario sigue en la rama `modo-demo` de la API, ya en marcha con `Demo:Enabled`, `Demo:Password` y `AdminSeed:Password` igual a `TestData:Password`, para corregir ahí lo que surja: T1 no espera a que se integre a su `main` (supuesto 1).
- 2026-12-14: T1 implementada: los tipos con `proteccion`, `proteccion` y `canChange` en `SessionService`, y las marcas `demo` y `propietario` en `StatusBadge` (515,01 kB). La comprobación de la sesión con una cuenta demo queda para la revisión de T2.
- 2026-12-14: en la revisión de T2, el usuario pide que la marca de las cuentas de demostración diga "Demo" en lugar de "Demostración".
- 2026-12-14: T1 y T2 completadas, revisadas por el usuario con la API: la sesión de una cuenta demo guarda `proteccion: Demo`, y en administradores (`V-11` a `V-13`) las cuentas protegidas llevan su marca y su nota, sin acciones de cuenta, y el formulario de edición muestra el aviso. El usuario aprueba el aspecto para T3 y T4 (515,01 kB).
- 2026-12-14: T3 completada, revisada por el usuario con la API: el estudiante demo en `V-14`, `V-15` y `V-16`, con las matrículas y el horario sin cambios (515,01 kB).
- 2026-12-14: T4 completada, revisada por el usuario con la API: el profesor demo en `V-17`, `V-18` y `V-19`, con los grupos y el horario sin cambios (515,01 kB).
- 2026-12-14: T5 completada, revisada por el usuario con la API: `V-06` a `V-08` y el menú de la cuenta con una cuenta demo, y el cierre de una sola sesión (515,01 kB).
- 2026-12-14: durante T6, el usuario decide cambiar el aviso del cierre de sesión de una cuenta demo (decisión 4; Alcance 3 y supuesto 4).
- 2026-12-14: T6 completada: `pnpm e2e` completo, 36 en verde con las cuentas demo activas y `E2E_DEMO_PASSWORD`; sin la variable, las 3 de `modo-demo.spec.ts` se saltan. El mensaje de `global-setup.ts`, comprobado con una contraseña equivocada (515,07 kB).
- 2026-12-14: T7 completada, aprobada por el usuario: requerimientos, arquitectura §4, el wireframe de `V-16`, `AGENTS.md`, README y la versión `1.3.0`; el criterio 7 ajustado al plan de T6 y quitado de "Fuera de alcance" lo que contradecía la decisión 4. Se cumplen los 9 criterios de éxito. Spec completada.

## Objetivo

La API se va a publicar como demostración. Un visitante entra con una cuenta fija por rol (RF-62), cuyos datos le da el propietario por aparte (decisión 1), y la API rechaza con `409 RN-53` cualquier cambio sobre esas cuentas y sobre la del propietario (el administrador inicial) cuando no es él mismo. Hoy el SPA:
- muestra botones que siempre fallan (Editar, Desactivar, Reenviar la temporal, Cambiar contraseña…) sobre las cuentas protegidas. El rechazo se ve bien, porque `ActionError` muestra el mensaje de la API, pero la acción no debería ofrecerse;
- tiene las pruebas e2e del administrador atadas a `TestData:Password`, que la API ya no asigna al propietario: fallan con una base nueva.

Con este módulo, nadie ve acciones que la API va a rechazar, y las pruebas e2e funcionan con el propietario de la API nueva.

**Usuarios:** los visitantes de la demostración (los tres roles), el propietario y cualquier administrador que vea una cuenta protegida.

**Contrato de la API** (su `SPEC-15-modo-demo`):
- `proteccion` (`ProteccionCuenta`: `Ninguna`, `Propietario` o `Demo`) en `AdministradorResponse`, `EstudianteResponse`, `ProfesorResponse` (listado y detalle) y en `GET /me` (`ProfileResponse`). Ningún endpoint la cambia.
- La regla (RN-53, `Usuario.CanBeChangedBy`):
  - `Ninguna`: se permite todo.
  - `Propietario`: solo la propia cuenta (el propietario sobre sí mismo).
  - `Demo`: nadie, ni la propia cuenta.
- Rechazan con `409 RN-53`: desactivar y reactivar, reenviar la temporal, editar los datos o el correo (administrador, estudiante, profesor), eliminar (estudiante, profesor), cambiar la contraseña propia y editar los datos de contacto propios. Los datos relacionados (matrículas, grupos) **no** se protegen.
- El olvido de contraseña con una cuenta `Demo` responde el mensaje de siempre, sin enviar nada. En una cuenta `Demo`, cerrar sesión termina solo esa sesión (RN-52).
- RN-54: los correos que pasan el tope diario no se envían, y la operación responde `correoEnviado: false` donde ya existía.
- Las cuentas de demostración, por defecto: `admin.demo@demo.local`, `profesor.demo@demo.local` y `estudiante.demo@demo.local`, con la contraseña común `Demo:Password`. La API no los expone, y el SPA no los muestra (decisión 1).

### Alcance

1. **Tipos y sesión** (`api/`, `core/`):
   - `pnpm api:types` con la API de `modo-demo`; el alias `ProteccionCuenta` en `models.ts`. Los datos de ejemplo de las pruebas unitarias agregan `proteccion`.
   - `SessionService` guarda `proteccion` junto a `usuarioId` y `personaId`, de la misma llamada a `GET /me` (decisión 1 de `SPEC-12-personas`). Una sesión guardada antes de este módulo, sin el dato, se toma como `Ninguna`.
   - `SessionService.canChange(cuenta)`: la regla de RN-53 en el SPA, para mostrar u ocultar acciones (con `cuenta` = `{ usuarioId, proteccion }`). Cita RN-53; no la redefine: la API sigue decidiendo.
   - Las marcas "Demo" y "Propietario" en `StatusBadge`, como "Usted" (plan, "Las marcas").

2. **Personas: cuentas protegidas** (`V-11` a `V-19`, decisión 2):
   - Las acciones que la API rechaza con `RN-53` **no se muestran** cuando `canChange` es `false`: en el menú de cada fila de los listados (`V-11`, `V-14`, `V-17`), en los encabezados de los detalles (`V-13`, `V-16`, `V-19`) y en "Desactivar en su lugar". Quedan "Ver detalle", "Ver historial de cambios", "Ver historial de la cuenta" y las acciones sobre datos relacionados (las matrículas de `V-16`, los grupos de `V-19`).
   - La marca **"Demo"** o **"Propietario"** (`StatusBadge`) junto al estado, en el listado y en el detalle. En el detalle, una nota explica por qué faltan acciones: "Esta es una cuenta de demostración: no se puede modificar." o "Esta es la cuenta del propietario del sistema: solo la puede modificar él mismo."
   - El propietario, sobre su propia cuenta, ve todo como hoy (con "Usted").
   - **Los formularios de edición** (`V-12`, `V-15`, `V-18`) abiertos por la dirección sobre una cuenta protegida: en lugar del formulario, un `Banner` con la misma nota y el enlace "Volver al detalle".

3. **Mi cuenta** (`V-06` a `V-08`):
   - En una cuenta `Demo`, `V-06` no muestra "Cambiar contraseña", "Editar mis datos de contacto" ni "Editar mis datos", y muestra la nota "Esta es una cuenta de demostración: no se puede modificar."
   - El menú de la cuenta oculta "Cambiar contraseña" en una cuenta `Demo`.
   - `V-07` y `V-08` abiertos por la dirección con una cuenta `Demo`: el `Banner` con la nota y el enlace a `V-06`, sin formulario.
   - El propietario no cambia: puede editar su cuenta y su contraseña.
   - Al cerrar sesión con una cuenta `Demo`, la oferta avisa solo "Cerró sesión.", sin "en todos sus dispositivos": la API cierra solo esa sesión (RN-52, decisión 4).

4. **Pruebas e2e** (decisión 3):
   - El administrador de las e2e (`admin@instituto.local`, el propietario) sigue entrando con `E2E_PASSWORD`, como las demás cuentas: en desarrollo, `AdminSeed:Password` lleva el mismo valor que `TestData:Password`. `global-setup.ts` comprueba antes de empezar que el administrador entra con `E2E_PASSWORD`, y si no, termina con un mensaje que explica que las dos claves de la API deben coincidir.
   - Un archivo nuevo, `e2e/modo-demo.spec.ts`, que se salta si no hay `E2E_DEMO_PASSWORD` (la de `Demo:Password`) o la API no tiene las cuentas de demostración. Entra por el formulario de `V-02`, como cualquier usuario: el administrador demo ve su cuenta y la del propietario sin acciones de cuenta y con su marca; el estudiante demo no ve "Cambiar contraseña" en `V-06` ni en el menú; dos sesiones de la misma cuenta demo, y el cierre de una no cierra la otra.

5. **Documentos:**
   - `docs/requerimientos.md`: RF-62, RN-53 y RN-54 donde se citan las reglas de la API (§1.2: "RF-01…RF-62, RN-01…RN-54"); RFF-08 a RFF-10 y RFF-11 a RFF-17 (las acciones según `proteccion`); el cierre de sesión de una cuenta demo en §1.3 y RFF-03 (líneas de "cerrar sesión en otro dispositivo"); la línea de estado.
   - `docs/arquitectura.md`: §4 (`proteccion` en la sesión y `canChange`).
   - Wireframes: la marca y la nota en un detalle de persona (`V-16`).
   - `AGENTS.md`: "RF-01..RF-62, RN-01..RN-54" y `E2E_DEMO_PASSWORD`.
   - `README.md` y `e2e/.env.example`: `AdminSeed:Password` igual a `TestData:Password` en desarrollo (decisión 3) y `E2E_DEMO_PASSWORD`.
   - `specs/mapa-modulos.md`: estado, historial y la decisión 2 del mapa, si aplica.

### Fuera de alcance

- **Ofrecer las cuentas de demostración en el SPA** (en `V-02` o en otra vista): el propietario las suministra por aparte (decisión 1).
- **El despliegue** (hosting, dominio, CORS del dominio del SPA, `apiUrl` de producción): como en la API, va aparte.
- **Avisar al visitante que una cuenta demo es compartida en cada vista** (por ejemplo, una barra fija). Bastan las notas de `V-06` y los detalles.
- **Mostrar cuántos correos quedan** (RN-54): la API no lo expone, y `correoEnviado: false` ya se trata.
- **Reiniciar los datos de la demostración** desde el SPA: la API no lo ofrece (su decisión 4).

## Tech Stack

Sin dependencias ni íconos nuevos.

## Commands

```bash
pnpm api:types                   # con la API de modo-demo en marcha: agrega proteccion
pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build
pnpm audit
pnpm e2e                         # con E2E_PASSWORD (también la del administrador, decisión 3); modo-demo.spec.ts, con E2E_DEMO_PASSWORD y Demo:Enabled en la API
pnpm start                       # verificación manual con Demo:Enabled en los user-secrets de la API
```

## Project Structure

```
src/app/api/schema.d.ts (generado), models.ts
src/app/core/session/session-service.ts (+ spec)            proteccion y canChange
src/app/core/layout/user-menu/                               "Cambiar contraseña" según proteccion
src/app/shared/ui/status-badge/                              las marcas "Demo" y "Propietario"
src/app/features/cuenta/{profile,change-password,contacto-form}/ (+ spec)
src/app/features/personas/{administrador,estudiante,profesor}-{list,detail,form}/, *-actions.ts (+ spec)
e2e/global-setup.ts, e2e/support/{api,session}.ts, e2e/modo-demo.spec.ts, e2e/.env.example
docs/requerimientos.md, docs/arquitectura.md, docs/wireframes/, AGENTS.md, README.md
```

## Code Style

```ts
// core/session/session-service.ts
/**
 * RN-53 de la API, para mostrar u ocultar las acciones sobre una cuenta: una de demostración no
 * la cambia nadie; la del propietario, solo ella misma. La API rechaza igual con 409 RN-53.
 */
canChange(cuenta: { usuarioId: number; proteccion: ProteccionCuenta }): boolean {
  switch (cuenta.proteccion) {
    case 'Ninguna':
      return true;
    case 'Propietario':
      return this.isSelf(cuenta.usuarioId);
    case 'Demo':
      return false;
  }
}
```

```html
<!-- features/personas/estudiante-detail: las acciones de cuenta, solo si la API las va a aceptar -->
@if (session.canChange(estudiante)) {
  <a mat-flat-button [routerLink]="['editar']">Editar</a>
}
```

## Testing Strategy

Vitest, junto a cada pieza (§9 de la arquitectura); la regla y la configuración, con las pruebas primero.

| Prueba | Casos |
|---|---|
| `session-service.spec.ts` | `proteccion` desde `GET /me`; una sesión guardada sin el dato vale `Ninguna`; `canChange` con los tres valores, con la propia cuenta y con otra |
| `*-actions.spec.ts`, `*-list.spec.ts`, `*-detail.spec.ts` (los tres de personas) | Con `Demo` y con `Propietario` de otra cuenta: sin las acciones de cuenta, con la marca y la nota; con el propietario sobre sí mismo y con `Ninguna`: como hoy |
| `*-form.spec.ts` (los tres) | Una cuenta protegida muestra el `Banner` y no el formulario |
| `profile.spec.ts`, `change-password.spec.ts`, `contacto-form.spec.ts`, `user-menu` | Cuenta `Demo`: sin los enlaces, con la nota; `V-07` y `V-08` con el `Banner` |

**e2e** (Alcance 4): todas las pruebas existentes en verde con `E2E_PASSWORD` sobre una base recreada, y `modo-demo.spec.ts` con las cuentas demo activas.

**Manual**, con la API de `modo-demo` en marcha y `Demo:Enabled`:

| Caso | Resultado esperado |
|---|---|
| Las tres cuentas demo en `V-02` | Entran con su rol, a su página de inicio, sin el cambio obligatorio |
| Administrador demo en `V-11` | Su propia fila y la del propietario, sin acciones de cuenta y con su marca; los demás administradores, como hoy |
| Administrador demo en `V-16` del estudiante demo | Sin Editar, Desactivar, Eliminar ni Reenviar; puede ver y retirar sus matrículas |
| `/estudiantes/<id del demo>/editar` por la dirección | El `Banner` con "Volver al detalle" |
| Estudiante demo en `V-06` y en el menú de la cuenta | Sin "Cambiar contraseña" ni "Editar mis datos de contacto", con la nota |
| `/cambiar-contrasena` con el estudiante demo | El `Banner` con el enlace a `V-06` |
| El propietario en `V-06`, `V-07` y `V-13` de su cuenta | Todo como hoy |
| Dos pestañas privadas con la misma cuenta demo; cerrar sesión en una | La otra sigue trabajando y renovando |
| Celular (360 px) y modo oscuro | Las marcas y las notas, con colores de la paleta |

## Boundaries

- **Siempre:** ocultar solo lo que la API rechaza con `RN-53` (la tabla del punto 1 de su spec); dejar a la API la última palabra (el `409 RN-53` se sigue mostrando con `ActionError`); los dos modos de la apariencia; las reglas de §5.1 y §6.2.
- **Preguntar antes:** ocultar acciones sobre datos relacionados de una cuenta demo (matrículas, grupos); agregar íconos o dependencias.
- **Nunca:** modificar la API; poner los correos o la contraseña de las cuentas demo en el código de la aplicación (decisión 1); versionar `E2E_PASSWORD` o `E2E_DEMO_PASSWORD` (van en `e2e/.env`, que no se versiona).

## Success Criteria

1. Las tres cuentas demo entran por `V-02` sin cambios en la vista, cada una a la página de inicio de su rol.
2. Ningún listado, detalle, formulario ni vista de la cuenta ofrece una acción que la API rechace con `409 RN-53`.
3. Las cuentas protegidas llevan su marca en los listados y detalles de personas, con la nota que explica la falta de acciones.
4. El propietario sobre su propia cuenta y las cuentas `Ninguna` se comportan exactamente como antes.
5. Los formularios de edición, `V-07` y `V-08` abiertos por la dirección sobre una cuenta protegida no muestran un formulario que va a fallar.
6. `pnpm e2e` en verde con `E2E_PASSWORD`, sobre una base nueva sembrada con la API de `modo-demo`; `modo-demo.spec.ts` en verde con las cuentas demo activas.
7. El código de la aplicación no tiene los correos ni las contraseñas de las cuentas demo ni del propietario, y el repositorio no tiene ninguna de esas contraseñas. Los correos por defecto de la API solo están en las pruebas (`DEMO_ACCOUNTS` de `e2e/support/session.ts`, como `SEED_ACCOUNTS`, y los datos de `src/testing/`), como dice el plan de T6.
8. Los requerimientos, la arquitectura, los wireframes, `AGENTS.md`, el README y el mapa están al día.
9. `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit` sin errores; la carga inicial dentro de la meta de 550 kB.

## Supuestos

1. **Los tipos se generan con la API de `modo-demo` en marcha.** El usuario la mantiene en su rama `modo-demo` mientras dure este módulo, para corregir ahí lo que surja; se integra a su `main` aparte.
2. **La regla de RN-53 se repite en el SPA solo para la presentación** (`canChange`), como `isSelf` para "Usted". Si la API la cambia, el `409` se sigue mostrando bien y el SPA se ajusta con una corrección.
3. **Un `409 RN-53` que llegue igual** (por ejemplo, con una lista abierta desde antes) se muestra con `ActionError`, como hoy, sin título propio.
4. **RN-54 y el olvido de contraseña con una cuenta demo no cambian el SPA**: ya trata `correoEnviado: false`, y el olvido siempre muestra el mensaje de la API. El cierre de sesión de una cuenta demo sí cambia el aviso (decisión 4).
5. **El primer ingreso del propietario ya no pasa por `V-03`** (contraseña definitiva desde la configuración). `V-03` sigue para las cuentas creadas por un administrador; no cambia.
6. **La versión sube a `1.3.0` al cerrar.**

## Decisiones

Se aplican las decisiones 2, 3, 5, 7, 8 y 9 del mapa.

1. **Las cuentas de demostración no se ofrecen en el SPA** (2026-12-14, decisión del usuario): sus correos, su contraseña y sus datos los suministra el propietario por aparte. `V-02` no cambia, y el SPA no guarda ni muestra esos datos.
2. **Cuentas protegidas en personas** (2026-12-14, pregunta 1, opción A): las acciones de cuenta se ocultan, con la marca "Demo" o "Propietario" en el listado y el detalle y la nota en el detalle (Alcance 2). Se descartan mostrarlas deshabilitadas con un tooltip y ocultarlas sin marca ni nota.
3. **El administrador de las pruebas e2e** (2026-12-14, pregunta 2, opción C): `admin@instituto.local` es el propietario y la única cuenta de administrador sembrada. Desde `modo-demo` de la API se crea con `AdminSeed:Password`, y la siembra de datos de prueba ya no le asigna `TestData:Password`. En desarrollo las dos claves llevan el mismo valor, así que sigue entrando con `E2E_PASSWORD`, sin variable nueva. `global-setup.ts` lo comprueba, y el README y `e2e/.env.example` lo documentan. Se descartan una variable `E2E_ADMIN_PASSWORD` y usar el administrador de demostración.
4. **El aviso al cerrar sesión con una cuenta demo** (2026-12-14, durante T6): la oferta decía "La sesión se cerró en todos sus dispositivos.", que no es cierto en una cuenta `Demo` (RN-52). `SessionService.logout()` navega con `aviso=sesion-cerrada-demo`, la oferta muestra solo "Cerró sesión." y `unsavedChangesGuard` lo trata como fin de sesión.

## Preguntas abiertas

Ninguna.

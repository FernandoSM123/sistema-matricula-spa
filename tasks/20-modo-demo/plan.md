# Plan: modo-demo

Módulo `modo-demo` del [mapa](../../specs/mapa-modulos.md), el 12. Spec: [`specs/SPEC-20-modo-demo.md`](../../specs/SPEC-20-modo-demo.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-12-14)

## Enfoque

No hay vistas nuevas: se cambian vistas que ya existen. Primero lo que no se ve (tipos, sesión y regla). Después, un área por tarea, empezando por administradores, que tiene los dos casos (`Propietario` y `Demo`) y sirve de modelo para estudiantes y profesores. Al final, la cuenta propia, las e2e y los documentos.

1. **Lo que no se ve** (T1): los tipos con `proteccion`, la sesión que la guarda, `canChange` y las dos marcas de `StatusBadge`.
2. **Administradores** (T2): `V-11`, `V-12` y `V-13`. Es el punto de control del aspecto: el usuario aprueba la marca, la nota y el aviso del formulario antes de copiarlos.
3. **Estudiantes** (T3) y **profesores** (T4): lo mismo, con sus acciones propias (Eliminar, "Desactivar en su lugar").
4. **Mi cuenta** (T5): `V-06`, `V-07`, `V-08` y el menú de la cuenta.
5. **e2e** (T6): la comprobación del administrador en `global-setup.ts` y `modo-demo.spec.ts`.
6. **Cierre** (T7): requerimientos, arquitectura, wireframe, `AGENTS.md`, README, la versión `1.3.0`, la verificación completa de la spec y el mapa.

La regla (`canChange`) y la lectura de la sesión guardada se escriben con las pruebas primero. Las vistas se prueban con `TestBed`, con los datos de `src/testing/`.

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial anotada;
- la revisión del usuario con la API de `modo-demo` en marcha y `Demo:Enabled`, en los dos modos;
- un commit en la rama `modo-demo` (decisión 5 del mapa).

## Requisito antes de T1

La API de `modo-demo` en marcha (supuesto 1 de la spec; el usuario la mantiene en su rama `modo-demo`), con `Demo:Enabled`, `Demo:Password` y, por la decisión 3, `AdminSeed:Password` igual a `TestData:Password` en sus user-secrets.

## Decisiones de implementación

- **Tipos:** `pnpm api:types` agrega `proteccion: ProteccionCuenta` a los cuatro esquemas. `models.ts` exporta el alias `ProteccionCuenta`. Los datos de `src/testing/personas.ts` y `src/testing/session.ts` agregan `proteccion: 'Ninguna'`, más una cuenta `Demo` y el propietario para las pruebas nuevas.
- **La sesión** (`core/session/session-service.ts`):
  - `Session` agrega `proteccion: ProteccionCuenta`. `start()` la guarda de `GET /me`, con `usuarioId` y `personaId`. Antes de esa respuesta, o si falla, vale `'Ninguna'`: se muestran las acciones, y la API rechaza igual con `409 RN-53` (supuesto 3).
  - `toSession()` acepta una sesión guardada sin el dato, que vale `'Ninguna'`, como `usuarioId` y `personaId` (decisión 1 de `SPEC-12-personas`). Un valor que no es de los tres invalida la sesión, como un rol desconocido.
  - `proteccion` es un signal público, para `V-06` a `V-08` y el menú de la cuenta.
  - `canChange(cuenta: { usuarioId: number; proteccion: ProteccionCuenta })`, con el código de la spec (*Code Style*). Va en `SessionService` porque necesita `isSelf`, y la usan `personas` y `cuenta`, que no se importan entre sí.
- **Las marcas** en `StatusBadge`: `demo` ("Demostración") y `propietario` ("Propietario") en `Marca`, con tono neutro y forma `plain`, como `usted`. En lugar de la etiqueta en `LABELS` que nombra la spec (Alcance 1): ya hay un tipo de marca para esto, y `proteccion` no se muestra como texto en ninguna otra parte. Con `Ninguna` no se muestra nada. El propietario en su propia cuenta lleva "Usted" y "Propietario".
- **Personas** (T2 a T4), con el mismo patrón en las tres:
  - En el listado, la marca junto al nombre, donde está "Usted". En el menú de la fila, solo "Ver detalle" y lo que no es de la cuenta cuando `!canChange(e)`.
  - En el detalle, la marca en `detailStatus` y la nota debajo del encabezado, en un `Banner` informativo, con el texto según `proteccion` (spec, Alcance 2). Las acciones de cuenta, dentro de `@if (canChange(e))`, cada una en su propio `@if` (`ng-content` proyecta un bloque con una sola raíz, como hoy).
  - Los textos de la nota van en una función pura de `features/personas`, `protectedNote(proteccion)`, que usan los tres detalles y los tres formularios.
  - En el formulario de edición, cuando la persona cargada no se puede cambiar, se muestra el `Banner` con la nota y el enlace "Volver al detalle" en lugar del formulario. `unsavedChangesGuard` no pregunta nada, porque el formulario no se tocó.
  - El aviso de `correoEnviado: false` después de registrar no cambia: una cuenta recién creada siempre es `Ninguna`.
- **Mi cuenta** (T5):
  - `V-06`: los tres enlaces dentro de `@if (session.proteccion() !== 'Demo')`, y la nota de demostración en un `Banner`. Para el propietario, nada cambia.
  - `V-07` y `V-08`: con `Demo`, el `Banner` con el enlace "Volver a Mi perfil" en lugar del formulario.
  - El menú de la cuenta: `items` pasa a un `computed` que quita "Cambiar contraseña" con `Demo`.
- **e2e** (T6):
  - `global-setup.ts`: si falla el inicio de sesión del administrador, el error explica que en la API `AdminSeed:Password` debe ser igual a `TestData:Password` (decisión 3). Las otras dos cuentas, con el mensaje de hoy.
  - `support/api.ts`: `demoPassword()` lee `E2E_DEMO_PASSWORD` (opcional). Las cuentas demo se copian en `support/session.ts` (`DEMO_ACCOUNTS`) con los correos por defecto de la API, como `SEED_ACCOUNTS`.
  - `modo-demo.spec.ts`: `test.skip` si falta la variable o si el inicio de sesión del administrador demo responde `401`. Inicia sesión por el formulario de `V-02` (sin la sesión guardada de `global-setup`). Los casos de la spec (Alcance 4), con los inicios de sesión dentro del límite de 10 por minuto de la API.
- **El wireframe** (T7): en `docs/wireframes/admin/V-16-estudiante.html`, un estado "Cuenta de demostración" con la marca, la nota y el encabezado sin acciones de cuenta. Pasa `verificar-enlaces.sh`.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| La API de `modo-demo` cambia mientras se trabaja (sigue en su rama) | Si cambia el contrato, se regeneran los tipos y se anota en la tarea en curso |
| Con `Demo:Enabled`, las cuentas demo aparecen en los listados y cambian lo que ven algunas e2e (por ejemplo, la primera fila de `V-11`) | En T6 se corre `pnpm e2e` completo con las cuentas demo activas y se ajustan las pruebas que dependían del orden |
| Los datos de prueba de las pruebas unitarias no compilan al regenerar los tipos | Se agrega `proteccion` en `src/testing/` en la misma T1, antes de seguir |
| Las e2e del administrador fallan al recrear la base | La comprobación de `global-setup.ts` (T6) lo explica antes de la primera prueba |
| La carga inicial crece | Solo `SessionService`, `StatusBadge` y el menú de la cuenta están en el código inicial; se mide en cada tarea |

## Puntos de control

- Después de T1: `GET /me` del administrador demo trae `proteccion: Demo` y la sesión la guarda (con la API en marcha).
- Después de T2: el usuario aprueba la marca, la nota y el aviso del formulario en administradores, antes de copiarlos a estudiantes y profesores.
- Después de T6: `pnpm e2e` completo en verde, con las cuentas demo activas.

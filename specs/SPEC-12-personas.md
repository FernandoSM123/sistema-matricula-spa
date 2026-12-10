# Spec: personas

Módulo `personas` del [mapa de módulos](mapa-modulos.md). Depende de `acceso` (y, a través de él, de `componentes`, `nucleo` y la corrección [`sesiones`](SPEC-07-sesiones.md)). Repite los patrones de `catalogos` (listado → detalle → formulario, acciones con `run`, "Reactivar" de `RN-39`, menú de acciones en las filas) y amplía `EstudiantesApi`.

| Estado | Plan | Tareas | Avance |
|---|---|---|---|
| **Completada** | [Aprobado](../tasks/12-personas/plan.md) | [Aprobadas](../tasks/12-personas/todo.md) | 11/11 tareas completadas |

**Historial:**
- 2026-12-02: v1 en revisión, en la rama `personas`. Dos preguntas abiertas: dónde conoce el SPA la identidad del administrador de la sesión (pregunta 1) y el reenvío de la temporal cuando el correo no sale (pregunta 2).
- 2026-12-02: v1 aprobada por el usuario, que resuelve las dos preguntas abiertas con las opciones recomendadas: `SessionService` guarda la identidad del administrador (decisión 1) y `ConfirmDialog` admite un error propio y reintentar (decisión 2). Plan y tareas en revisión.
- 2026-12-02: plan y tareas aprobados (11 tareas).
- 2026-12-02: T1 completada: los clientes de las tres personas y `UsuariosApi`; los `409 RN-39` traen los ids previstos.
- 2026-12-02: T2 completada: `SessionService` guarda `usuarioId` y `personaId` (decisión 1) y `endSession()` pasa a `core/session/`. La carga inicial queda en 500,33 kB; el usuario sube la meta de 500 kB a 550 kB (`docs/arquitectura.md` §8.3), en lugar de sacar el menú lateral.
- 2026-12-02: T3 completada: `ActionFailure` en `ConfirmDialog` (decisión 2), la marca `usted` y `toId` en `features/route-id.ts`.
- 2026-12-02: T4 completada: el área `personas` y `V-14` Estudiantes.
- 2026-12-02: T5 completada: `V-16` y el menú completo de `V-14`. "Desactivar en su lugar" desactiva en la misma ventana, como dice el alcance 5; se agrega el ícono `mail`.
- 2026-12-02: T6 completada: `V-15` y la confirmación del cambio de correo.
- 2026-12-02: T7 completada: `V-17` y `V-19` Profesores.
- 2026-12-02: T8 completada: `V-18` formulario de profesor.
- 2026-12-02: T9 completada: `V-11` y `V-13` Administradores, con "Usted" y la desactivación de la propia cuenta.
- 2026-12-02: T10 completada: `V-12` formulario de administrador y "Editar mis datos" desde `V-06`.
- 2026-12-03: T11 completada: módulo cerrado, versión 0.7.0. Se cumplen los 12 criterios de éxito. La carga inicial queda en 500,48 kB. `cross-spawn` pasa a `grupos`, porque el cierre es antes del 2026-12-06.

## Objetivo

Construir las nueve vistas de administración de personas: administradores (`V-11`, `V-12`, `V-13`), estudiantes (`V-14`, `V-15`, `V-16`) y profesores (`V-17`, `V-18`, `V-19`), con las acciones sobre la cuenta (reenviar la temporal, desactivar, reactivar y eliminar). Agrega también a `V-06` la acción "Editar mis datos" del administrador (decisión 2 del mapa). Es el primer módulo con cuentas de usuario: registra personas con una contraseña temporal que envía la API, avisa cuando el correo no salió y trata el caso del administrador que se edita o se desactiva a sí mismo.

**Usuarios:**
- **Administrador:** el único rol de las nueve vistas. Registra, consulta, edita, desactiva y reactiva administradores, estudiantes y profesores; reenvía su temporal; elimina estudiantes y profesores (nunca administradores, RN-35); edita sus propios datos desde Mi perfil.

**Requerimientos que cubre:** RFF-11 a RFF-17 y la acción "Editar mis datos" de RFF-08 (sin las secciones de matrícula, grupos y horario de `V-16` y `V-19`, que agrega `matricula`). Reglas de interfaz: RUI-01 a RUI-04 (presentación con las piezas de `componentes`), RUI-06 a RUI-16, RUI-20 a RUI-22. Backend: RF-02 a RF-05, RF-12, RF-14, RF-16 a RF-19, RF-22 a RF-26, RF-55, RN-13, RN-20, RN-22, RN-23, RN-27, RN-29, RN-30, RN-31, RN-34 a RN-41 y la consulta 1.

### Alcance

1. **Clientes de `api/`** (§3.3), con sus alias en `models.ts`. Parámetros en minúscula, como en `catalogos`:
   - `AdministradoresApi` (nuevo, `administradores-api.ts`): `listResource(filters)`, `getResource(id)`, `create` y `update`. `AdministradoresFilters` = `ListParams` (`search`, `incluirInactivos`, `page`, `pageSize`).
   - `EstudiantesApi` (se amplía; ya tiene `signUp`): `listResource(filters)`, `getResource(id)`, `create`, `update`, `deactivate`, `reactivate` y `delete`. `GET /estudiantes/{id}/matriculas` y `/horario` los agrega `matricula`.
   - `ProfesoresApi` (nuevo, `profesores-api.ts`): `listResource(filters)`, `getResource(id)`, `create`, `update`, `deactivate`, `reactivate` y `delete`. `GET /profesores/{id}/grupos` y `/horario` los agrega `matricula`.
   - `UsuariosApi` (nuevo, `usuarios-api.ts`): `resendTemporaryPassword(usuarioId)`, `deactivate(usuarioId)` y `reactivate(usuarioId)` (`/usuarios/{id}/…`). Los usa el administrador (RN-38) y `reenviar-temporal` las tres personas.
   - Alias: `AdministradorResponse`, `AdministradorCreatedResponse`, `CreateAdministradorRequest`, `UpdateAdministradorRequest`, y los equivalentes de `Estudiante` y `Profesor`, más `ResendTemporaryPasswordResponse`.
2. **Rutas** (§2.4, §2.5): el área `personas` en `app.routes.ts` con `matcher: firstSegmentIn(AREA_SEGMENTS.personas)` (`administradores`, `estudiantes`, `profesores`), y en `personas.routes.ts`, con `provideMaterialDefaults()` y el título de cada vista. Todas con `rolGuard('Administrador')`:

   | Ruta | Vista | Cambios sin guardar |
   |---|---|---|
   | `/administradores`, `/estudiantes`, `/profesores` | `V-11`, `V-14`, `V-17` | — |
   | `/administradores/nuevo`, `/estudiantes/nuevo`, `/profesores/nuevo` | `V-12`, `V-15`, `V-18` | ✔ |
   | `/administradores/:id`, `/estudiantes/:id`, `/profesores/:id` | `V-13`, `V-16`, `V-19` | — |
   | `/administradores/:id/editar`, `/estudiantes/:id/editar`, `/profesores/:id/editar` | `V-12`, `V-15`, `V-18` | ✔ |

   Un `:id` que no es un entero positivo muestra "no existe" sin llamar a la API, con `toId` de `catalogos` (se mueve a un lugar común de `features`, supuesto 1).
3. **Listados `V-11`, `V-14` y `V-17`** (RFF-11), con `FilterBar`, `ContentState` y `PaginatedList`, el estado en la URL con los nombres de la API (`search`, `incluirInactivos`, `page`, `pageSize`) y los filtros y la tabla en una card (§6.2):
   - **Búsqueda:** "Nombre, apellidos, cédula o correo"; en profesores, "Nombre, apellidos, cédula, correo o especialidad". "Incluir inactivos", desmarcado por defecto (RN-41).
   - **Columnas:** Cédula, Nombre (principal: nombre y apellidos, sin enlace), en profesores Especialidad (o "—"), Correo, Teléfono, Estado (`StatusBadge` `activo`: "Activo" / "Inactivo") y Acciones.
   - **Acciones** (§6.2, decisión 3 de `SPEC-11-catalogos`): el menú de tres puntos con todas las acciones de RFF-14 según el estado, cada una con su ícono: "Ver detalle", Editar, "Reenviar temporal" (activo), Desactivar (activo) o Reactivar (inactivo) y, en estudiantes y profesores, Eliminar al final y en rojo. Usan las mismas confirmaciones que el detalle (`AdministradorActions`, `EstudianteActions`, `ProfesorActions`), y el listado se recarga después de cada una.
   - **`V-11`:** la fila del administrador de la sesión lleva la marca "Usted" (`StatusBadge`, marca `usted`). Sin estado "vacío sin filtros": siempre hay al menos un administrador activo (RN-30).
   - **"Registrar administrador / estudiante / profesor"** arriba a la derecha.
   - **Estados** (RUI-13): cargando, error con "Reintentar", vacío con filtros, y vacío sin filtros con el texto del wireframe ("No hay estudiantes registrados.") y la acción de registrar el primero.
   - Después de eliminar, el listado muestra "Estudiante eliminado" / "Profesor eliminado" (RUI-21).
4. **Formularios `V-12`, `V-15` y `V-18`** (RFF-12, RFF-13), un componente por entidad para registrar y editar, con `HasUnsavedChanges`, el patrón de §5 (`FieldError`, `FormErrors`, `SubmitButton`, `applyServerErrors`, `focusFirstError`), la grilla de §5.1 y `ClearButton` en los campos de texto:
   - **Campos comunes:** cédula, nombre, apellidos, teléfono y correo, obligatorios, con los límites y validadores de RUI-06 (`LIMITS.persona`, `cedula`, `telefono`, `Validators.email`).
   - **Estudiante:** además, fecha de nacimiento (opcional, `mat-datepicker`, `notFutureDate` y `minDate`) y dirección (opcional, `textarea`). Grupos del wireframe: "Datos personales" y "Contacto y cuenta".
   - **Profesor:** además, especialidad (opcional) y fecha de contratación (opcional, `minDate`). Grupos: "Datos personales" y "Cuenta y datos laborales".
   - **Administrador:** solo los comunes, todos obligatorios ("Todos los campos son obligatorios.").
   - **Registro:** el aviso del wireframe ("No necesita definir una contraseña: el sistema genera una contraseña temporal y la envía al correo…"). Con `201`, abre el detalle con "Estudiante registrado" (o Administrador, Profesor) y, si `correoEnviado` es `false`, el aviso fijo de RFF-12 (punto 5).
   - **Edición:** carga el registro con `getResource(id)` (`ContentState`, con su `404`), rellena el formulario y lo marca como limpio. Se pueden editar los inactivos. Bajo el correo, "Es el correo con el que inicia sesión."
   - **Cambio de correo** (RFF-13, RUI-07): si el correo cambió respecto del cargado, "Guardar cambios" pide antes la confirmación simple del wireframe ("¿Cambiar el correo de …?", "De … a …", "Iniciará sesión con el correo nuevo…", "Cambiar correo y guardar"). Sin cambio de correo, guarda directo.
   - **Éxito de la edición:** vuelve al detalle con "Cambios guardados".
   - **Rechazos:** `400` por campo (RUI-02); `409 RN-13` con el `detail` arriba, sin perder lo escrito; `409 RN-39` con el `detail`, la aclaración del wireframe ("Al reactivarlo se recuperan sus datos anteriores, no los de este formulario…") y "Reactivar estudiante / profesor / administrador":
     - Estudiante y profesor: `reactivate(estudianteId | profesorId)` de `data`, y abre su detalle con "Estudiante reactivado" / "Profesor reactivado".
     - Administrador: `UsuariosApi.reactivate(usuarioId)` de `data` y abre `V-11` con `search=<cédula del formulario>`, con "Administrador reactivado" (la respuesta solo trae el `usuarioId`).
   - **Cancelar** vuelve al detalle (edición) o al listado (registro), con la confirmación de cambios sin guardar (RUI-09).
   - **"Editar mis datos"** (RFF-08, RFF-13): cuando el registro editado es el del administrador de la sesión (supuesto 2), el título es "Editar mis datos", la miga es "Mi perfil", el correo dice "Si lo cambia, usará el nuevo la próxima vez." y Cancelar y Guardar vuelven a `V-06`.
5. **Detalles `V-13`, `V-16` y `V-19`** (RFF-14 a RFF-17), con `DetailHeader` y `ContentState` (`404`: "El estudiante que busca no existe.", con "Ir a Estudiantes"; igual para los otros dos):
   - **Encabezado:** el nombre completo, la miga al listado, la etiqueta de estado (`activo`) y, en `V-13` propio, la marca "Usted". Acciones según la tabla de RFF-14: Editar; Reenviar temporal y Desactivar (activo); Reactivar (inactivo); Eliminar (estudiante y profesor, siempre).
   - **Datos:** "Datos personales" (o "Datos personales y laborales" en el profesor): cédula, nombre, apellidos, teléfono y, según la entidad, fecha de nacimiento y dirección, o especialidad y fecha de contratación ("—" si no tienen). "Cuenta": correo, estado, en el estudiante fecha de registro (`smDate`), cuenta creada (`smDateTime`) y último ingreso (`smDateTime` o "Nunca ha ingresado").
   - **Aviso fijo de `correoEnviado: false`** (RFF-12, RUI-21): `Banner` con "La cuenta se creó, pero no se pudo enviar la contraseña temporal." / "Revise que el correo sea correcto y reenvíela.", "Reenviar temporal" y "Cerrar". Llega en el estado de la navegación desde el registro, así que no vuelve al recargar (supuesto 4). Desaparece al reenviar con éxito.
   - **Acciones**, con `ConfirmService` y `run`, con los textos del wireframe:
     - **Reenviar temporal** (RFF-15, simple): "¿Reenviar la contraseña temporal?", el correo, "Vence en 72 horas y reemplaza a cualquier otra pendiente." y "Antes de reenviar, confirme que … todavía usa ese correo." Con `correoEnviado: true`, "Contraseña temporal enviada". Con `correoEnviado: false`, la ventana queda abierta con "No se pudo enviar el correo con la contraseña temporal. Intente de nuevo." e "Intentar de nuevo" (decisión 2). `409 RN-29`, el `detail`.
     - **Desactivar** (RFF-16, simple): "¿Desactivar a …?", con las consecuencias del wireframe. Rechazos: `409 RN-30` (administrador), solo el mensaje; `409 RN-36` (estudiante) y `409 RN-37` (profesor), solo el mensaje: el enlace "Ver sus matrículas" / "Ver sus grupos" lleva a secciones que todavía no existen y lo agrega `matricula` (supuesto 5).
     - **Desactivar la propia cuenta** (`V-13` y `V-11`, RFF-16): la ventana del wireframe ("¿Desactivar su propia cuenta?", "Desactivar mi cuenta"). Con éxito, la sesión termina como en RFF-03: el SPA la descarta y abre `V-02` con el aviso "Su sesión terminó. Inicie sesión de nuevo", sin esperar al siguiente `401`.
     - **Reactivar** (RFF-16, simple): "¿Reactivar a …?", con el texto del wireframe (en el profesor, "…y se le podrán asignar grupos").
     - **Eliminar** (RFF-17, reforzada, solo estudiante y profesor): "¿Eliminar a …?", "También se elimina su cuenta." y la recomendación de desactivar. Con `204`, vuelve al listado con "Estudiante eliminado" / "Profesor eliminado". Con `409 RN-34`, el `detail` y "Desactivar en su lugar", que ejecuta la desactivación en la misma ventana.
     - Tras desactivar, reactivar o reenviar, el detalle se recarga y avisa "Estudiante desactivado", "Estudiante reactivado" (o Administrador, Profesor).
   - **Sin pestañas:** `V-16` y `V-19` muestran solo los datos. Las pestañas "Matrículas", "Grupos" y "Horario" las agrega `matricula` (decisión 2 del mapa).
6. **`V-06` Mi perfil** (área `cuenta`): para el administrador, la acción "Editar mis datos", que abre `/administradores/<personaId>/editar` (decisión 1 de `SPEC-09-acceso`). Sin `personaId`, no se muestra.
7. **Identidad del administrador de la sesión** (supuesto 2, decisión 1): `SessionService` guarda `usuarioId` y `personaId` de `GET /me`, para saber si un registro de administrador es el propio, para la marca "Usted", la ventana de "Desactivar su propia cuenta" y "Editar mis datos". Después de editar sus propios datos, el nombre del menú de la cuenta se actualiza.
8. **`shared/ui`:** `StatusBadge` agrega la marca `usted` ("Usted"), con su ejemplo en el catálogo de componentes (decisión 7 del mapa). `ConfirmDialog` admite un error propio del SPA y reintentar (decisión 2), con su ejemplo en el catálogo.
9. **Menú:** las entradas "Estudiantes", "Profesores" y "Administradores" ya existen en `nav-items.ts`; dejan de caer en `V-10`.
10. **Cierre:**
    - La carga inicial: se mide y queda en 550 kB o menos, la meta que el usuario subió en T2 (verificación heredada de `componentes`). El área `personas` no entra en ella.
    - Verificación heredada de `catalogos`: si el cierre es el 2026-12-06 o después, `pnpm update cross-spawn`, los comandos de cierre y `pnpm audit` sin críticos, y se quita del mapa; si es antes, pasa a `grupos`.
    - Revisión manual de las nueve vistas y de "Editar mis datos" contra sus wireframes.
    - La versión sube a `0.7.0` (§11.3).
11. **Pruebas** (§9): las de *Testing Strategy*.

### Fuera de alcance
- **Pestañas "Matrículas" y "Horario" de `V-16`, y "Grupos" y "Horario" de `V-19`**, con `GET /estudiantes/{id}/matriculas`, `/horario`, `GET /profesores/{id}/grupos` y `/horario`, y los enlaces "Ver sus matrículas" (`409 RN-36`) y "Ver sus grupos" (`409 RN-37`): `matricula` (decisión 2 del mapa).
- **"Ver historial de cambios"** en `V-13`, `V-16` y `V-19`: `sistema`.
- **`PeriodoSelect` y `WeeklySchedule`**: `grupos`.
- El selector de profesores de `V-29`: `grupos`, con el `ProfesoresApi` de este módulo.
- Lighthouse y el CLS de una vista con listado: siguen en la verificación heredada de `sistema`.
- Pruebas e2e: siguen diferidas.

## Tech Stack

Lo de `docs/arquitectura.md` §1, ya instalado. **No agrega dependencias.** Usa `httpResource`, Reactive Forms tipados, `mat-datepicker` con `AppDateAdapter`, `mat-menu`, y las piezas de `shared/`: `PaginatedList`, `FilterBar`, `ContentState`, `StatusBadge`, `DetailHeader`, `Banner`, `ConfirmService`, `ActionError`, `NotificationService`, `SubmitButton`, `FieldError`, `FormErrors`, `ClearButton`, `applyServerErrors`, `focusFirstError`, los validadores (`cedula`, `telefono`, `notFutureDate`, `minDate`) y los pipes `smDate`, `smDateTime` y `smLabel`.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm start                         # http://localhost:5173/estudiantes, con la API en http://localhost:5022
pnpm test --watch=false
pnpm lint
pnpm format:check
pnpm build
pnpm audit
```

**Cierre del módulo:** `pnpm format:check && pnpm lint && pnpm test --watch=false && pnpm build` y `pnpm audit`. Después, la revisión de las nueve vistas contra sus wireframes con la API en marcha y la base sembrada por `datos-prueba`. En cada formulario, provocar el error de un campo y comprobar que los demás de su fila no cambian de alto.

## Project Structure

```
src/app/
  api/
    administradores-api.ts     nuevo
    estudiantes-api.ts         + list, get, create, update, deactivate, reactivate, delete
    profesores-api.ts          nuevo
    usuarios-api.ts            nuevo: reenviar temporal, desactivar y reactivar por usuarioId
    models.ts                  + los alias de las tres personas
  core/session/                + `usuarioId`, `personaId`, `isSelf()` y `updateNombre()` (decisión 1)
  shared/ui/status-badge/      + marca `usted`
  shared/ui/confirm-dialog/    + `ActionFailure` e "Intentar de nuevo" (decisión 2)
  core/pages/component-catalog/examples/
                               + sus ejemplos
  features/
    route-id.ts                `toId`, movido desde catalogos (supuesto 1)
    cuenta/profile/            + "Editar mis datos" del administrador
    personas/
      personas.routes.ts
      persona-params.ts        normalizar y construir los parámetros de los listados
      administrador-list/      V-11
      administrador-form/      V-12
      administrador-detail/    V-13
      administrador-actions.ts
      estudiante-list/         V-14
      estudiante-form/         V-15
      estudiante-detail/       V-16
      estudiante-actions.ts
      profesor-list/           V-17
      profesor-form/           V-18
      profesor-detail/         V-19
      profesor-actions.ts
      correo-change.ts         la confirmación del cambio de correo (RFF-13)
  app.routes.ts                + el área personas y AREA_SEGMENTS.personas
src/testing/                   + un AdministradorResponse, un EstudianteResponse y un ProfesorResponse de ejemplo
```

Los nombres siguen §10.1: la entidad en español y la parte técnica en inglés (`EstudianteList`, `EstudianteForm`, `EstudianteDetail`, `EstudianteActions`, `UsuariosApi`, `resendTemporaryPassword`).

## Code Style

El de `docs/arquitectura.md` §3.3, §5 y §6, y el de `catalogos`. Eliminar un estudiante, con la alternativa de RUI-04:

```ts
// features/personas/estudiante-actions.ts
async remove(estudiante: EstudianteResponse): Promise<boolean> {
  const nombre = `${estudiante.nombre} ${estudiante.apellidos}`;
  const deleted = await this.confirm.confirm({
    title: `¿Eliminar a ${nombre}?`,
    message:
      'También se elimina su cuenta. Solo es posible si el estudiante nunca tuvo matrículas, por ejemplo si se registró por error. Para dar de baja a un estudiante, desactívelo.',
    action: 'Eliminar estudiante',
    running: 'Eliminando…',
    irreversible: true,
    run: () => firstValueFrom(this.estudiantesApi.delete(estudiante.id)),
    alternative: { code: 'RN-34', label: 'Desactivar en su lugar', run: () => this.deactivateNow(estudiante) },
  });
  if (deleted) this.notifications.success('Estudiante eliminado');
  return deleted;
}
```

## Testing Strategy

- **Unitarias (Vitest, `TestBed`)**:
  - **Clientes de `api/`** (`HttpTestingController`): cada método con su verbo, URL, cuerpo y parámetros (sin los vacíos).
  - **Parámetros:** la normalización de `search`, `incluirInactivos` y la página, y los `queryParams` sin los valores por defecto.
  - **Listados:** columnas y filas (Especialidad solo en profesores); el menú de acciones según el estado (sin Eliminar en administradores); "Usted" en la fila propia; los vacíos (sin "vacío sin filtros" en `V-11`); filtros y página en la URL; el aviso después de eliminar.
  - **Formularios:** registrar y editar con el cuerpo correcto (opcionales vacíos como `null`, fechas como `'yyyy-MM-dd'` sin pasar por `new Date('yyyy-MM-dd')`); validación en el cliente; `400` por campo; `409 RN-13`; `409 RN-39` con "Reactivar" y el id de `data` (en el administrador, `usuarioId` y `V-11` filtrado por la cédula); la confirmación del cambio de correo solo si cambió, y cancelarla no guarda; el destino y el aviso de cada éxito, con el estado de `correoEnviado: false`; cambios sin guardar; "Editar mis datos" con su título, su miga y la vuelta a `V-06`.
  - **Detalles:** datos y "—"; "Nunca ha ingresado"; acciones según el estado y la entidad (sin Eliminar en `V-13`); reenviar con `correoEnviado` `true` y `false`, y `409 RN-29`; desactivar con `409 RN-30`, `RN-36` y `RN-37` (solo el mensaje); desactivar la propia cuenta termina la sesión y abre `V-02`; reactivar; eliminar con éxito y con `409 RN-34` y "Desactivar en su lugar"; el aviso fijo de `correoEnviado: false` y su cierre; `404` y `:id` inválido.
  - **`V-06`:** "Editar mis datos" solo para el administrador con `personaId`.
  - **`StatusBadge`:** la marca `usted`. **`ConfirmDialog`:** un `ActionFailure` muestra su mensaje sin cerrar la ventana y el botón pasa a "Intentar de nuevo"; un `ApiError` sigue como antes. **`SessionService`:** guarda y lee `usuarioId` y `personaId`; una sesión guardada sin ellos sigue válida; `isSelf()`; `updateNombre()`.
  - **Rutas:** cada ruta con su guarda, su título y su `canDeactivate`; cada ruta del área está en `AREA_SEGMENTS.personas`.
- **Manual**, con la API en marcha y los datos de `datos-prueba`, contra los wireframes de las nueve vistas, en escritorio y a 360 px:
  - Cada vista con sus estados, incluidos los rechazos `409` en las ventanas.
  - Registrar una persona con el envío de correo fallando (por ejemplo, con el servidor SMTP de desarrollo detenido) muestra el aviso fijo, y "Reenviar temporal" lo resuelve.
  - Un administrador edita sus datos desde `V-06` y el menú de la cuenta muestra el nombre nuevo; otro administrador de prueba se desactiva a sí mismo y vuelve a `V-02`.
  - El estudiante o el profesor que entra a `/estudiantes` ve `V-09`; un id inexistente muestra "no existe".
  - Recargar y volver atrás conservan filtros y página.

## Boundaries

- **Siempre:**
  - Las reglas de `AGENTS.md` y de la arquitectura §2.3: solo `api/` usa `HttpClient`; las vistas usan los clientes directamente (§2.1).
  - El estado de los listados en la URL, con los nombres de la API (§3.4).
  - Los textos de la API (`detail`) tal como llegan (RUI-01); los propios, los del wireframe.
  - Commit después de cada tarea, en la rama `personas` (decisión 5 del mapa).
- **Preguntar antes:**
  - Cambiar `SessionService`, los interceptores, las guardas o las piezas de `shared/` más allá de las decisiones 1 y 2 y del punto 8 del alcance.
  - Una dependencia o un ícono nuevo.
  - Si la API responde algo que esta spec no prevé (decisión 4 del mapa).
- **Nunca:**
  - Modificar la API desde este proyecto (decisión 4 del mapa).
  - Mostrar o guardar la contraseña temporal: la genera y la envía la API (RN-23).
  - Ofrecer "Eliminar" para un administrador (RN-35).
  - Pedir las matrículas, los grupos o los horarios de una persona en este módulo.
  - Reimplementar en el cliente reglas que no sean de validación de formulario (RN-30, RN-34, RN-36, RN-37 y RN-39 las decide la API).

## Success Criteria

1. Las nueve vistas se abren en sus rutas, cargadas en diferido en el área `personas`, solo para el administrador; el estudiante o el profesor que entra a una de ellas ve `V-09`.
2. `pnpm format:check`, `pnpm lint`, `pnpm test --watch=false` y `pnpm build` pasan; el área `personas` no entra en la carga inicial, y la carga inicial queda en 550 kB o menos (la meta subió de 500 kB en T2, decisión del usuario).
3. Las pruebas de la estrategia pasan.
4. Con la API en marcha, el administrador registra, edita, desactiva, reactiva y reenvía la temporal de un administrador, un estudiante y un profesor, y elimina un estudiante y un profesor, con los avisos y los destinos del alcance.
5. Los rechazos se muestran junto a la acción con su alternativa: `409 RN-13`, `RN-39` ("Reactivar", y `V-11` filtrado en el administrador), `RN-29`, `RN-30`, `RN-34` ("Desactivar en su lugar"), `RN-36` y `RN-37`.
6. `correoEnviado: false` muestra el aviso fijo en el detalle al registrar y deja reintentar el reenvío en su ventana.
7. El cambio de correo pide confirmación; sin cambio de correo, se guarda directo.
8. El administrador ve "Usted" en su fila y en su detalle, edita sus datos desde `V-06` y vuelve ahí, y al desactivarse a sí mismo su sesión termina y abre `V-02`.
9. La búsqueda, "Incluir inactivos" y la página de los listados viven en la URL (RUI-11).
10. Las vistas coinciden con sus wireframes en escritorio y a 360 px (tarjetas, sin desplazamiento horizontal), y se usan con el teclado.
11. `pnpm audit` no tiene hallazgos altos ni críticos, o quedan anotados con su justificación (`cross-spawn`, según la fecha del cierre).
12. La versión es `0.7.0`.

## Supuestos

1. **`toId` pasa a `features/route-id.ts`**, fuera de un área, porque lo usan `catalogos` y `personas` y las áreas no se importan entre sí (§2.3). La regla de ESLint lo admite: solo prohíbe importar la carpeta de otra área.
2. **"Editar mis datos" se decide por la identidad, no por la ruta.** Si el administrador abre la edición de su propio registro, desde `V-06` o desde `V-13`, el formulario se muestra como "Editar mis datos" y vuelve a `V-06`. Así basta una ruta (`/administradores/:id/editar`) y el modo sobrevive a recargar. La identidad la da la decisión 1.
3. **Textos sin género de la persona.** El wireframe dice "Puede reactivarla después" según el ejemplo; el SPA no conoce el género, así que dice "Puede reactivar su cuenta después". Los avisos usan el nombre del rol ("Estudiante reactivado").
4. **El aviso de `correoEnviado: false`** viaja en el estado de la navegación (como "Nuevo" en `V-23`), no en la URL: desaparece al recargar. Si el administrador lo pierde, "Reenviar temporal" sigue en el encabezado mientras la cuenta esté activa.
5. **`409 RN-36` y `RN-37` solo muestran el mensaje**, como `RN-37` del aula en `catalogos` (supuesto 8): sus enlaces llevan a pestañas que agrega `matricula`, que los agrega con ellas. Se anota en la decisión 2 del mapa.
6. **Reenviar temporal en el menú de las filas:** la regla de §6.2 pide todas las acciones del rol en el menú, así que incluye "Reenviar temporal" (solo activos), con la misma ventana del detalle.
7. **Fechas de nacimiento y de contratación** se envían como `'yyyy-MM-dd'` o `null`, como las fechas del periodo; la de contratación puede ser futura (RUI-06 solo pide que no sea anterior a 1900).

## Decisiones

1. **La identidad del administrador de la sesión la guarda `SessionService`** (2026-12-02, decidido por el usuario, opción A). Hace falta para "Usted" en `V-11` y `V-13`, para la ventana de "Desactivar su propia cuenta" y para "Editar mis datos". `SessionService` guarda también `usuarioId` y `personaId` de la llamada a `GET /me` que ya hace al iniciar sesión (de donde hoy saca solo el nombre), y expone `isSelf(usuarioId)` y `updateNombre(nombre)`, para que el menú de la cuenta muestre el nombre nuevo después de "Editar mis datos". No agrega peticiones. Una sesión guardada antes del cambio, sin esos campos, sigue válida: no muestra "Usted" hasta el próximo inicio de sesión, y si ese administrador se desactiva a sí mismo con la ventana común, el siguiente `401` aplica RFF-03 igual. Se descartó pedir `GET /me` en cada vista (opción B): más peticiones y el nombre del menú sin actualizar.
2. **`ConfirmDialog` admite un error propio del SPA y reintentar** (2026-12-02, decidido por el usuario, opción A). `POST /usuarios/{id}/reenviar-temporal` responde `200` con `correoEnviado: false` cuando el correo no salió, y el wireframe deja la ventana abierta con "No se pudo enviar el correo con la contraseña temporal. Intente de nuevo." y el botón "Intentar de nuevo". En `shared/ui`, `run` puede rechazar con un `ActionFailure` (un error local con su mensaje), que la ventana muestra en el lugar de los errores, sin cerrarse, y el botón de confirmar pasa a "Intentar de nuevo". Los `ApiError` se muestran como hasta ahora. Lleva su ejemplo en el catálogo de componentes (decisión 7 del mapa). Se descartó cerrar la ventana y mostrar el aviso fijo del detalle (opción B), que se apartaba del wireframe.

## Preguntas abiertas

Ninguna.

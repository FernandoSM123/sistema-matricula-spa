# Plan: personas

Módulo `personas` del [mapa](../../specs/mapa-modulos.md). Spec: [`specs/SPEC-12-personas.md`](../../specs/SPEC-12-personas.md) · Tareas: [`todo.md`](todo.md)

**Estado del plan:** Aprobado (2026-12-02)

## Enfoque

Nueve vistas de tres entidades que siguen el mismo patrón de `catalogos`: un listado, un detalle con las acciones sobre la cuenta y un formulario de registro y edición. Los estudiantes son la entidad más completa (campos opcionales, eliminar, `RN-36`), así que se construyen primero y fijan el patrón. Los profesores lo repiten con otros campos. Los administradores cierran con lo propio: sin eliminar, el `RN-39` que solo trae el `usuarioId`, la marca "Usted", la desactivación de la propia cuenta y "Editar mis datos" desde `V-06`.

Antes de las vistas van las piezas que no tienen vista: los clientes de la API, la identidad en la sesión (decisión 1) y los cambios de `shared/` (decisión 2, la marca `usted` y `toId`). Así cada vista se construye sobre piezas ya probadas.

Cada vista se construye en una tarea con su ruta, de modo que al terminarla ya se abre desde el menú con datos reales. El orden dentro de cada entidad es listado → detalle → formulario, como en `catalogos`: el formulario termina abriendo el detalle, que ya existe. El menú de acciones de cada listado se completa en la tarea del detalle, que crea el servicio de acciones (`EstudianteActions`…) que usan los dos.

1. **Sin vista:** clientes de la API y datos de prueba (T1); identidad en la sesión (T2); `ConfirmDialog`, `StatusBadge` y `toId` (T3).
2. **Estudiantes:** el área con `V-14` (T4), `V-16` con las acciones (T5) y `V-15` (T6).
3. **Profesores:** `V-17` y `V-19` (T7), y `V-18` (T8).
4. **Administradores:** `V-11` y `V-13` (T9), y `V-12` con "Editar mis datos" en `V-06` (T10).
5. **Cierre** (T11).

Las funciones puras (los parámetros de los listados, la lectura de la sesión guardada, `isSelf`, el cuerpo de cada formulario, si cambió el correo) se escriben con las pruebas primero. Las vistas se prueban con `TestBed`, los clientes con `HttpTestingController`, y todo se revisa a mano contra los wireframes con la API en marcha.

Cada tarea termina con:
- `pnpm lint`, `pnpm test --watch=false` y `pnpm build` en verde, con la carga inicial medida;
- la revisión de la vista contra su wireframe, en escritorio y a 360 px, con la API en marcha (desde T4);
- un commit en la rama `personas` (decisión 5 del mapa).

## Decisiones de implementación

- **Identidad en la sesión (decisión 1).** `Session` agrega `usuarioId` y `personaId` (`number | null`), que `start()` toma de la misma respuesta de `GET /me` de la que hoy saca el nombre. La lectura de `sessionStorage` acepta una sesión guardada sin ellos (quedan en `null`) y rechaza un valor de otro tipo, como hoy con `nombre`. Señales nuevas: `usuarioId()` y `personaId()`; métodos `isSelf(usuarioId)` (`false` sin identidad) y `updateNombre(nombre)`.
- **Terminar la sesión desde una vista.** La desactivación de la propia cuenta tiene que hacer lo mismo que el `401` sin renovación: descartar la sesión y abrir `V-02` con el aviso `sesion-terminada`. Hoy eso es `endSession()`, una función privada de `error-interceptor.ts`. Se mueve, sin cambiar su comportamiento, a `core/session/end-session.ts`, y la usan el interceptor y `AdministradorActions`. Al desactivarse a sí mismo no se pasa `volver`: la cuenta ya no puede iniciar sesión.
- **`ActionFailure` (decisión 2).** Una clase en `shared/ui/confirm-dialog/` (`new ActionFailure(message)`), exportada junto a `ConfirmOptions`. Si `run` rechaza con ella, la ventana muestra el mensaje con el mismo estilo de error de `ActionError`, no se cierra y el botón de confirmar dice "Intentar de nuevo". Cualquier otro error pasa por `asApiError` como hoy. Un `409` sigue siendo final (sin reintentar).
- **Los parámetros de los listados.** Un solo `features/personas/persona-params.ts` para los tres listados (`search`, `incluirInactivos`, `page`, `pageSize`), sobre `list-query.ts`: no tienen filtros propios.
- **El nombre completo.** Una función pura del área, `nombreCompleto(persona)` (`"María Fernanda Quesada Rojas"`), para la celda principal, el encabezado del detalle y los títulos de las ventanas.
- **Las acciones**, una clase por entidad (`EstudianteActions`, `ProfesorActions`, `AdministradorActions`), como `CursoActions`: cada método abre su ventana con `run` y devuelve cómo terminó (`changed`, `removed` o `null`). Quien llama decide qué hacer después: recargar, volver al listado o nada. Reenviar temporal es un método más, con `ActionFailure` cuando `correoEnviado` es `false`.
- **"Desactivar en su lugar"** (`RN-34`) cierra la reforzada y abre la confirmación de desactivar, como en `catalogos`.
- **`RN-36` y `RN-37`** (supuesto 5): la ventana muestra solo el `detail` y "Cerrar" (son `409`, finales), sin alternativa.
- **El aviso de `correoEnviado: false`** viaja en el estado de la navegación (`state: { correoNoEnviado: true }`), como "Nuevo" en `V-23`; el detalle lo lee con `router.currentNavigation()` al crearse y lo guarda en una señal que se apaga al cerrarlo o al reenviar con éxito.
- **El cambio de correo** (RFF-13): una función del área, `confirmCorreoChange(confirm, nombre, anterior, nuevo)`, en `correo-change.ts`, que abre la ventana simple del wireframe y devuelve si se confirma. Los tres formularios la llaman antes de `update` si el correo cambió (comparado sin distinguir mayúsculas ni espacios de los extremos).
- **Formularios:** un componente por entidad, con el modo según haya `id`, como `CursoForm`. `toXxxForm` y `toXxxRequest` en el mismo archivo; los opcionales vacíos van como `null` y las fechas como `'yyyy-MM-dd'` con `format` de date-fns, como `PeriodoForm`.
- **"Editar mis datos"** (supuesto 2): `AdministradorForm` es "mis datos" cuando el registro cargado cumple `session.isSelf(admin.usuarioId)`. Con éxito, además de volver a `V-06`, llama a `session.updateNombre()` con el nombre guardado.

## Componentes y orden

| # | Componente | Depende de | Notas |
|---|---|---|---|
| 1 | **Clientes de la API:** `AdministradoresApi`, `EstudiantesApi`, `ProfesoresApi`, `UsuariosApi`, alias y datos de prueba | — | Sin vista. Con la API en marcha, la comprobación de los parámetros y de los `data` de `RN-39` |
| 2 | **Identidad en la sesión** (decisión 1) y `end-session.ts` | — | Cambia `core`; sin cambio visible |
| 3 | **Piezas compartidas:** `ActionFailure` (decisión 2), marca `usted`, `toId` a `features/` | — | Con sus ejemplos en `/componentes` |
| 4 | **Área y `V-14` Estudiantes** | 1, 3 | Desde aquí "Estudiantes" del menú abre la vista |
| 5 | **`V-16` detalle de estudiante y acciones** (+ el menú de `V-14`) | 3, 4 | Reenviar, desactivar, reactivar, eliminar, aviso fijo |
| 6 | **`V-15` formulario de estudiante** | 5 | Primer formulario de una persona: `RN-39`, cambio de correo, `correoEnviado` |
| 7 | **Profesores: `V-17` y `V-19`** | 5 | El patrón de T4 y T5, con especialidad |
| 8 | **`V-18` formulario de profesor** | 6, 7 | El patrón de T6 |
| 9 | **Administradores: `V-11` y `V-13`** | 2, 5 | "Usted", la propia desactivación, `RN-30`, sin Eliminar |
| 10 | **`V-12` formulario de administrador y "Editar mis datos"** (`V-06`) | 6, 9 | `RN-39` con `usuarioId`, `updateNombre()` |
| 11 | **Cierre:** versión `0.7.0`, comando de cierre, `pnpm audit`, `cross-spawn`, criterios de éxito y documentos | 1 a 10 | Deja el PR listo |

Nada se hace en paralelo: el proyecto lo construye una sola persona.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| La carga inicial pasa de 500 kB: quedan 0,2 kB (499,80 kB al cerrar `catalogos`). **Pasó en T2** (500,33 kB) y el usuario subió la meta a 550 kB | Todo va en el área diferida. Lo que entra en la carga inicial es poco: la ruta del área, sus segmentos, los cambios de `SessionService` (que ya está en ella) y `ActionFailure` (si `ConfirmDialog` ya entra; si no, no suma). Se mide en cada tarea. Si se pasa, se detiene y se pregunta entre sacar el menú lateral de la carga inicial o subir la meta (verificación heredada), sin esperar al cierre |
| Una sesión guardada antes de T2 no trae la identidad | La lectura la acepta con `null` y se prueba; sin identidad no hay "Usted" ni "Editar mis datos" hasta volver a iniciar sesión (decisión 1) |
| Mover `endSession` cambia el comportamiento de RFF-03 | Las pruebas del interceptor siguen en verde sin cambiar sus expectativas |
| `ActionFailure` cambia cómo se ven los errores de las ventanas existentes | Solo actúa con un `ActionFailure`; las pruebas de `ConfirmDialog` y de las acciones de `catalogos` siguen en verde |
| Los `data` de `409 RN-39` no traen los nombres previstos (`estudianteId`, `profesorId`, `usuarioId`) | Se comprueba en T1 con la API en marcha; si difieren, se detiene y se pregunta (decisión 4 del mapa) |
| No se puede provocar `correoEnviado: false` en desarrollo | Se revisa en T1 cómo envía correos la API en desarrollo. Si no se puede hacer fallar, el aviso fijo y la ventana se cubren con las pruebas unitarias y se anota |
| `datos-prueba` no tiene los casos de los wireframes (inactivos, una persona sin matrículas o sin grupos para eliminar, un estudiante con matrículas activas, un profesor con grupos vigentes) | Se revisa en T1 qué hay. Lo que falte se crea con los formularios (una persona nueva se puede eliminar y desactivar) y se anota |
| Desactivarse a sí mismo deja la base sin el administrador de pruebas | Se prueba con un segundo administrador registrado para eso, que después reactiva el administrador principal |

## Puntos de verificación

- **Después de T1:** los tres listados filtran con sus parámetros en minúscula, y los `409 RN-39` traen los ids previstos.
- **Después de T3:** `/componentes` muestra la marca "Usted" y la ventana con "Intentar de nuevo".
- **Después de T6:** el ciclo completo de un estudiante (registrar, editar con cambio de correo, reenviar, desactivar, reactivar, eliminar) con la API en marcha.
- **Después de T8:** el mismo ciclo para un profesor.
- **Después de T10:** el de un administrador, sin eliminar, más "Editar mis datos" y la propia desactivación.
- **Después de T11:** se cumplen los 12 criterios de éxito de la spec.

## Fuera de este plan

- Lo que la spec deja fuera: las pestañas y los enlaces de `RN-36` y `RN-37` (`matricula`), "Ver historial de cambios" (`sistema`), `PeriodoSelect` y `WeeklySchedule` (`grupos`) y Lighthouse (`sistema`).
- Firefox y Safari, heredados por `sistema`.

# COR-SPA-05: El aviso de `ResizeObserver` como error en la consola

| Estado | Fecha | Origen | Módulos afectados |
|---|---|---|---|
| **Cerrado** | 2026-12-16 | El usuario, en la verificación en producción de `SPEC-21-despliegue` (T7), en las vistas con el horario | `fundacion`, `grupos` |

## Contexto

Al abrir una vista con el horario (FullCalendar), la consola muestra:

```
ERROR Error: ResizeObserver loop completed with undelivered notifications.
```

El calendario se dibuja completo y con sus datos: no es una falla. FullCalendar ajusta su tamaño con `ResizeObserver`, y cuando ese ajuste cambia el tamaño dentro del mismo cuadro, el navegador deja las notificaciones pendientes para el siguiente y lo avisa con un evento `error` de la ventana. `provideBrowserGlobalErrorListeners()` (`app.config.ts`) reenvía ese evento al `ErrorHandler` de Angular, que lo escribe como `ERROR`. No viene del despliegue: pasa también con `pnpm start`. Surge durante `SPEC-21-despliegue`, pero no es parte de su alcance: se trabaja al cerrarla (usuario, 2026-12-16).

| Punto | Tema | Decisión | Estado |
|---|---|---|---|
| C-01 | El aviso de `ResizeObserver` llega a la consola como `ERROR` | Un `ErrorHandler` propio en `core/` que ignora solo ese aviso y deja pasar los demás errores | Completado |

---

## C-01: el aviso de `ResizeObserver` como error

**Problema.** Un aviso del navegador, sin efecto para el usuario, aparece como error en la consola en cada vista con el horario. Ensucia la consola y puede tapar un error real.

**Verificación en el código.**
- `app.config.ts`, `provideBrowserGlobalErrorListeners()`: registra los listeners `error` y `unhandledrejection` de la ventana.
- `@angular/core` 22.2 (`_pending_tasks-chunk.mjs`, `errorListener`): un `ErrorEvent` sin `error` llega al `ErrorHandler` como `new Error(e.message, { cause: e })`. En desarrollo, el texto lleva antes "An ErrorEvent with no error occurred. See Error.cause for details:".
- FullCalendar en `WeeklyScheduleCalendar` (`shared/ui/weekly-schedule/`), en las vistas con el horario.

**Decisión** (usuario, 2026-12-16): silenciar solo ese aviso, por su texto exacto, con un `ErrorHandler` propio en `core/`; cualquier otro error sigue al manejador de Angular. Sin `console.*` en el código nuevo (AGENTS.md).

**Cambio.**
- `core/config/app-error-handler.ts`:
  - `isResizeObserverLoop(error)`: verdadero solo si el error es un `Error` cuyo `cause` es un `ErrorEvent` sin error propio y con el mensaje del aviso, el actual ("ResizeObserver loop completed with undelivered notifications.") o el de versiones anteriores de Chrome ("ResizeObserver loop limit exceeded"). Un error lanzado por el código con el mismo texto no se ignora.
  - `AppErrorHandler` extiende `ErrorHandler` y llama a `super.handleError()` con todo lo demás, así que el registro en la consola sigue siendo el de Angular.
  - `provideAppErrorHandler()`, en `app.config.ts`, junto a `provideBrowserGlobalErrorListeners()`.
- Carga inicial: 517,17 kB (+0,49 kB).

**Documentos afectados:** `docs/arquitectura.md` §2.2 (`app.config.ts` y `core/config/`).

**Estado:** Completado.

## Verificación

- `core/config/app-error-handler.spec.ts`, 6 pruebas: reconoce los dos textos del aviso; no ignora otros errores de la ventana, un texto con algo más, un evento con su propio error ni un `Error` del código con el mismo texto; `provideAppErrorHandler()` registra `AppErrorHandler`; el aviso no llega al manejador de Angular y otro error sí. 1865 pruebas en total.
- Una prueba que disparaba eventos reales en la ventana se descartó: el entorno de pruebas de Angular registra sus propios listeners y escribía el aviso en la salida de las pruebas.
- `pnpm format:check`, `pnpm lint`, `pnpm build` y `pnpm audit` en verde.

| Verificación manual (con la API en marcha) | Resultado |
|---|---|
| Abrir una vista con el horario (`pnpm start`) y comprobar que la consola no muestra el aviso de `ResizeObserver` | Correcto (usuario, 2026-12-16) |
| Después de mezclar, lo mismo en `https://sistema-matricula.pages.dev` | Al publicarse (usuario) |

## Historial

- 2026-12-16: el usuario ve el aviso en producción durante la verificación de `SPEC-21-despliegue` (T7) y aprueba silenciarlo como corrección aparte, al cerrar el despliegue.
- 2026-12-16: `despliegue` integrada a `main` (PR #22). C-01 implementado en la rama `cor-spa-05`, con sus pruebas; falta la verificación manual.
- 2026-12-16: el usuario comprueba con `pnpm start` que la consola ya no muestra el aviso. C-01 completado y corrección cerrada; el pull request a `main` lo abre el usuario.

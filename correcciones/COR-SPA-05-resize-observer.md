# COR-SPA-05: El aviso de `ResizeObserver` como error en la consola

| Estado | Fecha | Origen | Módulos afectados |
|---|---|---|---|
| **Abierto** | 2026-12-16 | El usuario, en la verificación en producción de `SPEC-21-despliegue` (T7), en las vistas con el horario | `fundacion`, `grupos` |

## Contexto

Al abrir una vista con el horario (FullCalendar), la consola muestra:

```
ERROR Error: ResizeObserver loop completed with undelivered notifications.
```

El calendario se dibuja completo y con sus datos: no es una falla. FullCalendar ajusta su tamaño con `ResizeObserver`, y cuando ese ajuste cambia el tamaño dentro del mismo cuadro, el navegador deja las notificaciones pendientes para el siguiente y lo avisa con un evento `error` de la ventana. `provideBrowserGlobalErrorListeners()` (`app.config.ts`) reenvía ese evento al `ErrorHandler` de Angular, que lo escribe como `ERROR`. No viene del despliegue: pasa también con `pnpm start`. Surge durante `SPEC-21-despliegue`, pero no es parte de su alcance: se trabaja al cerrarla (usuario, 2026-12-16).

| Punto | Tema | Decisión | Estado |
|---|---|---|---|
| C-01 | El aviso de `ResizeObserver` llega a la consola como `ERROR` | Un `ErrorHandler` propio en `core/` que ignora solo ese aviso y deja pasar los demás errores | Pendiente |

---

## C-01: el aviso de `ResizeObserver` como error

**Problema.** Un aviso del navegador, sin efecto para el usuario, aparece como error en la consola en cada vista con el horario. Ensucia la consola y puede tapar un error real.

**Verificación en el código.** Pendiente de hacer al implementar: `app.config.ts` (`provideBrowserGlobalErrorListeners()`) y las vistas con `WeeklyScheduleCalendar`.

**Decisión** (usuario, 2026-12-16): silenciar solo ese aviso, por su texto exacto, con un `ErrorHandler` propio en `core/`; cualquier otro error sigue al manejador de Angular. Sin `console.*` en el código nuevo (AGENTS.md).

**Cambio.** Por definir al implementar, dentro de la decisión.

**Documentos afectados:** `docs/arquitectura.md`, donde describe la configuración de `app.config.ts`, si corresponde.

**Estado:** Pendiente.

## Verificación

- Pruebas unitarias del manejador: ignora el aviso de `ResizeObserver` y pasa al de Angular cualquier otro error.
- Manual, con la API en marcha: abrir una vista con el horario y comprobar que la consola queda sin el aviso.

## Historial

- 2026-12-16: el usuario ve el aviso en producción durante la verificación de `SPEC-21-despliegue` (T7) y aprueba silenciarlo como corrección aparte, al cerrar el despliegue.

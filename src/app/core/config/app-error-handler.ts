import { ErrorHandler, Injectable, Provider } from '@angular/core';

/**
 * Los avisos del navegador cuando un `ResizeObserver` cambia el tamaño dentro del mismo cuadro: el
 * actual y el de versiones anteriores de Chrome. No son fallas: las notificaciones pendientes se
 * entregan en el cuadro siguiente.
 */
const RESIZE_OBSERVER_LOOP = /^ResizeObserver loop (completed with undelivered notifications|limit exceeded)\.?$/;

/**
 * Si el error es el aviso de `ResizeObserver` que el navegador emite como evento `error` de la
 * ventana, sin un error propio. `provideBrowserGlobalErrorListeners()` lo envuelve en un `Error` con
 * el `ErrorEvent` en `cause`; así se distingue de un error lanzado por el código con el mismo texto.
 */
export function isResizeObserverLoop(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const cause: unknown = error.cause;
  return cause instanceof ErrorEvent && cause.error == null && RESIZE_OBSERVER_LOOP.test(cause.message);
}

/**
 * El manejador de errores de la aplicación (COR-SPA-05): el de Angular, salvo el aviso de
 * `ResizeObserver` que dispara FullCalendar al ajustar el horario, que se ignora. Cualquier otro error
 * sigue al de Angular, que lo escribe en la consola.
 */
@Injectable()
export class AppErrorHandler extends ErrorHandler {
  override handleError(error: unknown): void {
    if (isResizeObserverLoop(error)) return;
    super.handleError(error);
  }
}

/** Registra `AppErrorHandler` como el `ErrorHandler` de la aplicación (`app.config.ts`). */
export function provideAppErrorHandler(): Provider {
  return { provide: ErrorHandler, useClass: AppErrorHandler };
}

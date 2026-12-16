import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppErrorHandler, isResizeObserverLoop, provideAppErrorHandler } from './app-error-handler';

const CURRENT = 'ResizeObserver loop completed with undelivered notifications.';
const OLD = 'ResizeObserver loop limit exceeded';

/**
 * Como lo entrega provideBrowserGlobalErrorListeners() con un ErrorEvent sin error propio: un Error con
 * el evento en `cause` (@angular/core 22.2, `errorListener`).
 */
function fromWindow(message: string, error?: unknown): Error {
  return new Error(message, { cause: new ErrorEvent('error', { message, error }) });
}

describe('AppErrorHandler (COR-SPA-05)', () => {
  describe('isResizeObserverLoop', () => {
    it('reconoce el aviso de ResizeObserver de la ventana, el actual y el anterior', () => {
      expect(isResizeObserverLoop(fromWindow(CURRENT))).toBe(true);
      expect(isResizeObserverLoop(fromWindow(OLD))).toBe(true);
    });

    it('no ignora otros errores de la ventana', () => {
      expect(isResizeObserverLoop(fromWindow('Script error.'))).toBe(false);
      expect(isResizeObserverLoop(fromWindow(`${CURRENT} y algo más`))).toBe(false);
    });

    it('no ignora un evento con su propio error, ni un error del código con el mismo texto', () => {
      expect(isResizeObserverLoop(fromWindow(CURRENT, new Error(CURRENT)))).toBe(false);
      expect(isResizeObserverLoop(new Error(CURRENT))).toBe(false);
      expect(isResizeObserverLoop(CURRENT)).toBe(false);
      expect(isResizeObserverLoop(null)).toBe(false);
    });
  });

  describe('handleError', () => {
    let handler: AppErrorHandler;
    let angular: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      TestBed.configureTestingModule({ providers: [provideAppErrorHandler()] });
      handler = TestBed.inject(ErrorHandler) as AppErrorHandler;
      angular = vi.spyOn(ErrorHandler.prototype, 'handleError').mockImplementation(() => undefined);
    });

    afterEach(() => angular.mockRestore());

    it('es el ErrorHandler de la aplicación', () => {
      expect(handler).toBeInstanceOf(AppErrorHandler);
    });

    it('ignora el aviso de ResizeObserver', () => {
      handler.handleError(fromWindow(CURRENT));
      expect(angular).not.toHaveBeenCalled();
    });

    it('pasa cualquier otro error al manejador de Angular', () => {
      const error = new Error('falla real');
      handler.handleError(error);
      expect(angular).toHaveBeenCalledWith(error);
    });
  });
});

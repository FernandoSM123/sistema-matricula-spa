import { computed, Injectable, InjectionToken, signal } from '@angular/core';
import { Observable } from 'rxjs';

/**
 * Tiempo de espera de las peticiones a la API: 30 s en desarrollo y 90 s en producción, porque la
 * API publicada tarda cerca de un minuto en despertar (§3.1, decisión 3 de SPEC-21-despliegue). Si
 * se agota, cuenta como sin respuesta (RUI-03). Lo entrega `app.config.ts` desde `environments/`.
 */
export const REQUEST_TIMEOUT = new InjectionToken<number>('REQUEST_TIMEOUT', { factory: () => 30_000 });

/** Después de cuánto una petición sin respuesta muestra el aviso del arranque en frío. */
export const SLOW_AFTER = 5_000;

/**
 * Las peticiones a la API que siguen sin respuesta después de `SLOW_AFTER` (SPEC-21-despliegue,
 * punto 3). `errorInterceptor` pasa cada una por `track()`, y `SlowServerNotice` muestra el aviso
 * mientras `waiting()` sea verdadero.
 */
@Injectable({ providedIn: 'root' })
export class SlowRequests {
  private readonly slow = signal(0);

  /** Hay al menos una petición a la API sin respuesta después de `SLOW_AFTER`. */
  readonly waiting = computed(() => this.slow() > 0);

  /**
   * La misma petición, vigilada: a los `SLOW_AFTER` sin terminar, cuenta como lenta hasta que
   * responda, falle o se cancele.
   */
  track<T>(request: Observable<T>): Observable<T> {
    return new Observable<T>((subscriber) => {
      let counted = false;
      const timer = setTimeout(() => {
        counted = true;
        this.slow.update((n) => n + 1);
      }, SLOW_AFTER);
      const subscription = request.subscribe(subscriber);
      return () => {
        clearTimeout(timer);
        subscription.unsubscribe();
        if (counted) this.slow.update((n) => n - 1);
      };
    });
  }
}

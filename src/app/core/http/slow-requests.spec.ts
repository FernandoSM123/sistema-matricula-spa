import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { SLOW_AFTER, SlowRequests } from './slow-requests';

describe('SlowRequests (SPEC-21-despliegue, punto 3)', () => {
  let slow: SlowRequests;

  beforeEach(() => {
    vi.useFakeTimers();
    slow = TestBed.inject(SlowRequests);
  });

  afterEach(() => vi.useRealTimers());

  /** Una petición que responde cuando la prueba quiera. */
  function request() {
    const response = new Subject<string>();
    const received: string[] = [];
    let failed: unknown = null;
    const subscription = slow.track(response).subscribe({
      next: (value) => received.push(value),
      error: (error: unknown) => (failed = error),
    });
    return { response, received, failed: () => failed, subscription };
  }

  it('una petición que responde antes de 5 s no muestra el aviso', () => {
    const { response, received } = request();
    vi.advanceTimersByTime(SLOW_AFTER - 1);
    response.next('ok');
    response.complete();
    vi.advanceTimersByTime(SLOW_AFTER);

    expect(slow.waiting()).toBe(false);
    expect(received).toEqual(['ok']);
  });

  it('a los 5 s sin respuesta muestra el aviso, y se quita al responder', () => {
    const { response, received } = request();
    vi.advanceTimersByTime(SLOW_AFTER);
    expect(slow.waiting()).toBe(true);

    response.next('ok');
    response.complete();
    expect(slow.waiting()).toBe(false);
    expect(received).toEqual(['ok']);
  });

  it('se quita también si la petición falla, y el error llega igual', () => {
    const { response, failed } = request();
    vi.advanceTimersByTime(SLOW_AFTER);
    response.error('sin respuesta');

    expect(slow.waiting()).toBe(false);
    expect(failed()).toBe('sin respuesta');
  });

  it('se quita si la petición se cancela', () => {
    const { subscription } = request();
    vi.advanceTimersByTime(SLOW_AFTER);
    subscription.unsubscribe();

    expect(slow.waiting()).toBe(false);
  });

  it('con dos peticiones lentas, sigue hasta que termina la última', () => {
    const first = request();
    const second = request();
    vi.advanceTimersByTime(SLOW_AFTER);

    first.response.complete();
    expect(slow.waiting()).toBe(true);
    second.response.complete();
    expect(slow.waiting()).toBe(false);
  });
});

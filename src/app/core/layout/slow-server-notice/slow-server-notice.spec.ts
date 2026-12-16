import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { Subject } from 'rxjs';
import { SLOW_AFTER, SlowRequests } from '../../http/slow-requests';
import { SLOW_SERVER_TEXT, SlowServerNotice } from './slow-server-notice';

describe('SlowServerNotice (SPEC-21-despliegue, punto 3)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ imports: [MatIconTestingModule] });
  });

  afterEach(() => vi.useRealTimers());

  function render() {
    const fixture = TestBed.createComponent(SlowServerNotice);
    fixture.detectChanges();
    return fixture;
  }

  it('es una región role="status", vacía mientras no haya peticiones lentas', () => {
    const fixture = render();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.getAttribute('role')).toBe('alert'); // ROTA A PROPÓSITO (SPEC-21-despliegue, T7): se revierte.
    expect(host.textContent?.trim()).toBe('');
  });

  it('muestra el aviso con una petición lenta y lo quita cuando responde', () => {
    const fixture = render();
    const host = fixture.nativeElement as HTMLElement;
    const response = new Subject<void>();
    TestBed.inject(SlowRequests).track(response).subscribe();

    vi.advanceTimersByTime(SLOW_AFTER);
    fixture.detectChanges();
    expect(host.textContent?.trim()).toBe(SLOW_SERVER_TEXT);
    expect(SLOW_SERVER_TEXT).toBe(
      'El servidor está tardando en responder. Si estuvo inactivo, puede tardar hasta un minuto.',
    );

    response.complete();
    fixture.detectChanges();
    expect(host.textContent?.trim()).toBe('');
  });
});

import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { endSession } from './end-session';
import { SessionService } from './session-service';

describe('endSession() (RFF-03)', () => {
  let token: string | null;
  let end: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.fn>;
  let router: Router;

  beforeEach(() => {
    token = 'token';
    end = vi.fn(() => (token = null));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SessionService, useValue: { token: () => token, end } }],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'url', 'get').mockReturnValue('/estudiantes/21?x=1');
    navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  const session = () => TestBed.inject(SessionService);

  it('descarta la sesión y abre V-02 con la vista actual y el aviso', () => {
    endSession(session(), router);

    expect(end).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/iniciar-sesion'], {
      queryParams: { volver: '/estudiantes/21?x=1', aviso: 'sesion-terminada' },
    });
  });

  it('con volver null abre V-02 solo con el aviso (la propia cuenta desactivada, RFF-16)', () => {
    endSession(session(), router, null);

    expect(end).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/iniciar-sesion'], { queryParams: { aviso: 'sesion-terminada' } });
  });

  it('sin sesión no hace nada: una sola vez aunque fallen varias peticiones', () => {
    endSession(session(), router);
    endSession(session(), router);

    expect(end).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledTimes(1);
  });
});

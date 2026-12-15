import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TRACE_ID } from '../../../../testing/problem-details';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { API_URL } from '../../../api/api-url';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY, SessionService } from '../../../core/session/session-service';
import { ChangePassword } from './change-password';

const API = 'http://api.prueba/api/v1';
const NEW_TOKEN = { ...ESTUDIANTE_TOKEN, accessToken: 'token-nuevo', refreshToken: 'refresh-nuevo' };

describe('ChangePassword (V-07, RFF-09)', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, nombre: 'María Fernanda' }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'cambiar-contrasena', component: ChangePassword }]),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
    harness = await RouterTestingHarness.create('/cambiar-contrasena');
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const inputs = () => page().querySelectorAll<HTMLInputElement>('sm-password-field input');

  function submit(actual = 'Secreta2026', nueva = 'Nueva2026x', confirmacion = nueva) {
    [actual, nueva, confirmacion].forEach((value, i) => {
      inputs()[i].value = value;
      inputs()[i].dispatchEvent(new Event('input'));
    });
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();
  }

  async function respond(body: object, status = 200) {
    const request = http().expectOne(`${API}/auth/cambiar-contrasena`);
    request.flush(body, { status, statusText: status === 200 ? 'OK' : 'Error' });
    await harness.fixture.whenStable();
    harness.detectChanges();
    return request;
  }

  /** El error de un campo, por la posición del campo de contraseña. */
  const fieldError = (index: number) =>
    page().querySelectorAll('sm-password-field')[index].querySelector('mat-error')?.textContent ?? '';

  it('con éxito: envía los tres campos, sigue con el par nuevo y reemplaza el formulario por el aviso', async () => {
    submit();
    const request = await respond(NEW_TOKEN);

    expect(request.request.body).toEqual({
      contrasenaActual: 'Secreta2026',
      nuevaContrasena: 'Nueva2026x',
      confirmacion: 'Nueva2026x',
    });
    expect(TestBed.inject(SessionService).token()).toBe('token-nuevo');
    expect(page().querySelector('form')).toBeNull();
    const banner = page().querySelector('sm-banner')!;
    expect(banner.textContent).toContain('Contraseña actualizada.');
    expect(banner.textContent).toContain('Las sesiones abiertas en otros dispositivos se cerraron.');
    expect(banner.querySelector('a[href="/mi-perfil"]')?.textContent).toContain('Volver a mi perfil');
  });

  it('409 RF-09: el mensaje en la contraseña actual, no arriba (RUI-04)', async () => {
    submit();
    const detail = 'La contraseña actual no es correcta.';
    await respond({ title: 'Conflict', status: 409, detail, code: 'RF-09', traceId: TRACE_ID }, 409);

    expect(fieldError(0)).toContain(detail);
    expect(page().querySelector('sm-action-error [role="alert"]')).toBeNull();
  });

  it('409 RN-25: el mensaje en la contraseña nueva', async () => {
    submit();
    const detail = 'La contraseña nueva debe ser diferente de la actual.';
    await respond({ title: 'Conflict', status: 409, detail, code: 'RN-25', traceId: TRACE_ID }, 409);

    expect(fieldError(1)).toContain(detail);
    expect(TestBed.inject(SessionService).token()).toBe(ESTUDIANTE_TOKEN.accessToken);
  });

  it('500: el error inesperado junto a la acción (RUI-03)', async () => {
    submit();
    await respond({ title: 'Error', status: 500, detail: 'Error', traceId: TRACE_ID }, 500);

    expect(page().querySelector('sm-action-error [role="alert"]')?.textContent).toContain(TRACE_ID);
    expect(page().querySelector('form')).not.toBeNull();
  });

  it('no envía si la confirmación no coincide', () => {
    submit('Secreta2026', 'Nueva2026x', 'Otra2026x');
    http().expectNone(`${API}/auth/cambiar-contrasena`);
  });
});

describe('ChangePassword con una cuenta de demostración (RN-53, SPEC-20-modo-demo)', () => {
  it('el aviso con "Volver a Mi perfil", sin el formulario', async () => {
    sessionStorage.clear();
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ ...ESTUDIANTE_TOKEN, nombre: 'Elena Demo', usuarioId: 223, personaId: 23, proteccion: 'Demo' }),
    );
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'cambiar-contrasena', component: ChangePassword }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
    const harness = await RouterTestingHarness.create('/cambiar-contrasena');
    const page = harness.routeNativeElement as HTMLElement;

    expect(page.querySelector('h1')?.textContent).toBe('Cambiar contraseña');
    expect(page.querySelector('form')).toBeNull();
    expect(page.querySelector('sm-banner')?.textContent).toContain(
      'Esta es una cuenta de demostración: no se puede modificar.',
    );
    const back = page.querySelector('sm-banner a');
    expect(back?.textContent?.trim()).toBe('Volver a Mi perfil');
    expect(back?.getAttribute('href')).toBe('/mi-perfil');
  });
});

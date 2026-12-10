import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TRACE_ID } from '../../../../testing/problem-details';
import { NOW } from '../../../../testing/session';
import { API_URL } from '../../../api/api-url';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { ForgotPassword } from './forgot-password';

const API = 'http://api.prueba/api/v1';
const MENSAJE = 'Si el correo está registrado, recibirá una contraseña temporal.';

describe('ForgotPassword (V-04, RFF-05)', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'olvido-contrasena', component: ForgotPassword }]),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
    harness = await RouterTestingHarness.create('/olvido-contrasena');
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;

  function submit(correo: string) {
    const input = page().querySelector<HTMLInputElement>('input[formcontrolname="correo"]')!;
    input.value = correo;
    input.dispatchEvent(new Event('input'));
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();
  }

  async function respond(body: object, status = 200, headers: Record<string, string> = {}) {
    const request = http().expectOne(`${API}/auth/olvido-contrasena`);
    request.flush(body, { status, statusText: status === 200 ? 'OK' : 'Error', headers });
    await harness.fixture.whenStable();
    harness.detectChanges();
    return request;
  }

  it('va en la card de acceso con degradado, con el ícono y la vuelta en el pie (SPEC-14-apariencia, punto 13)', () => {
    const card = page().querySelector('sm-access-card')!;
    expect(card.classList).toContain('gradient');
    expect(card.querySelector('h1')?.textContent?.trim()).toBe('¿Olvidó su contraseña?');
    expect(card.querySelector('.subtitle')?.textContent).toContain('le enviaremos una contraseña temporal');
    expect(card.querySelector('.badge mat-icon')?.getAttribute('data-mat-icon-name')).toBe('lock-reset');
    expect(card.querySelector('.card-footer a[href="/iniciar-sesion"]')).not.toBeNull();
    // El correo con su ícono al inicio (decisión 6, ampliada a V-04 por el usuario).
    const field = card.querySelector('sm-field-icon')!;
    expect(field.querySelector('.addon mat-icon')?.getAttribute('data-mat-icon-name')).toBe('mail');
    expect(field.querySelector('input[formcontrolname="correo"]')).not.toBeNull();
  });

  it('el resultado va en el cuerpo de la card, sin el subtítulo', async () => {
    submit('maria@prueba.test');
    await respond({ mensaje: MENSAJE });

    const card = page().querySelector('sm-access-card')!;
    expect(card.querySelector('.card-body .result')?.textContent).toContain(MENSAJE);
    expect(card.querySelector('.subtitle')).toBeNull();
  });

  it('con la respuesta, reemplaza el formulario por el mensaje de la API y lo que agrega el frontend', async () => {
    submit('maria@prueba.test');
    const request = await respond({ mensaje: MENSAJE });

    expect(request.request.body).toEqual({ correo: 'maria@prueba.test' });
    expect(page().querySelector('form')).toBeNull();
    const text = page().textContent ?? '';
    expect(text).toContain(MENSAJE);
    expect(text).toContain('La contraseña temporal vence en 1 hora.');
    expect(text).toContain('Al ingresar con ella, deberá definir una contraseña nueva.');
    expect(text).toContain('Mientras tanto, su contraseña actual sigue funcionando.');
  });

  it('429: la cuenta regresiva y el envío deshabilitado (RUI-03)', async () => {
    submit('maria@prueba.test');
    await respond(
      { title: 'Too Many Requests', status: 429, detail: 'Demasiadas solicitudes.', traceId: TRACE_ID },
      429,
      {
        'Retry-After': '900',
      },
    );

    expect(page().querySelector('[role="alert"]')?.textContent).toContain(
      'Demasiados intentos. Intente de nuevo en 900 segundos.',
    );
    expect(page().querySelector<HTMLButtonElement>('sm-submit-button button')!.disabled).toBe(true);
    expect(page().querySelector('form')).not.toBeNull();
  });

  it('no envía un correo inválido', () => {
    submit('no-es-un-correo');
    http().expectNone(`${API}/auth/olvido-contrasena`);
  });

  it('ofrece volver a iniciar sesión', () => {
    expect(page().querySelector('a[href="/iniciar-sesion"]')?.textContent).toContain('Volver a iniciar sesión');
  });
});

import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TRACE_ID } from '../../../../testing/problem-details';
import { ESTUDIANTE_TOKEN, NOW, PASSWORD_CHANGE_TOKEN } from '../../../../testing/session';
import { API_URL } from '../../../api/api-url';
import { TokenResponse } from '../../../api/models';
import { authGuard } from '../../../core/guards/auth-guard';
import { rolGuard } from '../../../core/guards/rol-guard';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SessionService } from '../../../core/session/session-service';
import { Login } from './login';

const API = 'http://api.prueba/api/v1';

@Component({ template: '' })
class View {}

const ROUTES: Routes = [
  { path: 'iniciar-sesion', component: Login },
  { path: 'cambio-obligatorio', component: View },
  { path: 'sin-permiso', component: View },
  { path: 'mi-perfil', canActivate: [authGuard], component: View },
  { path: 'mis-matriculas', canActivate: [rolGuard('Estudiante')], component: View },
  { path: 'grupos', canActivate: [rolGuard('Administrador')], component: View },
];

const problem = (status: number, detail: string, code?: string) => ({
  title: 'Error',
  status,
  detail,
  code,
  traceId: TRACE_ID,
});

describe('Login (V-02, RFF-01)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(ROUTES),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const input = (name: string) => page().querySelector<HTMLInputElement>(`input[formcontrolname="${name}"]`)!;
  const passwordInput = () => page().querySelector<HTMLInputElement>('sm-password-field input')!;
  const submitButton = () => page().querySelector<HTMLButtonElement>('sm-submit-button button')!;
  const alertText = () => page().querySelector('[role="alert"]')?.textContent?.trim() ?? '';

  async function open(url = '/iniciar-sesion', state?: Record<string, unknown>) {
    harness = await RouterTestingHarness.create();
    await TestBed.inject(Router).navigateByUrl(url, { state });
    harness.detectChanges();
  }

  function type(element: HTMLInputElement, value: string) {
    element.value = value;
    element.dispatchEvent(new Event('input'));
  }

  /** Escribe las credenciales y envía. */
  async function submit(correo = 'maria@prueba.test', contrasena = 'Secreta2026') {
    type(input('correo'), correo);
    type(passwordInput(), contrasena);
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();
  }

  /** Responde el login y espera la navegación que le sigue. */
  async function respond(body: TokenResponse | object, status = 200, headers: Record<string, string> = {}) {
    const request = http().expectOne(`${API}/auth/login`);
    request.flush(body, { status, statusText: status === 200 ? 'OK' : 'Error', headers });
    await harness.fixture.whenStable();
    harness.detectChanges();
    return request;
  }

  const url = () => TestBed.inject(Router).url;

  describe('con éxito', () => {
    it('envía el correo y la contraseña, guarda la sesión y abre el inicio del rol', async () => {
      await open();
      await submit();
      const request = await respond(ESTUDIANTE_TOKEN);

      expect(request.request.body).toEqual({ correo: 'maria@prueba.test', contrasena: 'Secreta2026' });
      expect(TestBed.inject(SessionService).rol()).toBe('Estudiante');
      await vi.waitFor(() => expect(url()).toBe('/mis-matriculas'));
      http().expectOne(`${API}/me`);
    });

    it('con una temporal, abre el cambio obligatorio y conserva volver (RFF-02)', async () => {
      await open('/iniciar-sesion?volver=%2Fmi-perfil');
      await submit();
      await respond(PASSWORD_CHANGE_TOKEN);

      await vi.waitFor(() => expect(url()).toBe('/cambio-obligatorio?volver=%2Fmi-perfil'));
    });

    it('vuelve a la vista pedida si el rol puede usarla', async () => {
      await open('/iniciar-sesion?volver=%2Fmi-perfil&aviso=sesion-terminada');
      await submit();
      await respond(ESTUDIANTE_TOKEN);

      await vi.waitFor(() => expect(url()).toBe('/mi-perfil'));
    });

    it('si el rol no puede usar la vista pedida, abre su inicio en lugar de V-09 (§2.5)', async () => {
      await open('/iniciar-sesion?volver=%2Fgrupos');
      await submit();
      await respond(ESTUDIANTE_TOKEN);

      await vi.waitFor(() => expect(url()).toBe('/mis-matriculas'));
    });

    it('ignora una ruta de vuelta externa (§4.2)', async () => {
      await open('/iniciar-sesion?volver=%2F%2Fotro.sitio');
      await submit();
      await respond(ESTUDIANTE_TOKEN);

      await vi.waitFor(() => expect(url()).toBe('/mis-matriculas'));
    });
  });

  describe('con un error, arriba del formulario', () => {
    it('401: el mensaje genérico de la API; limpia la contraseña y conserva el correo', async () => {
      await open();
      await submit();
      await respond(problem(401, 'El correo o la contraseña no son correctos.'), 401);

      expect(alertText()).toContain('El correo o la contraseña no son correctos.');
      expect(input('correo').value).toBe('maria@prueba.test');
      expect(passwordInput().value).toBe('');
      expect(url()).toBe('/iniciar-sesion');
    });

    it('403 RN-29: la cuenta desactivada, con el mensaje de la API', async () => {
      await open();
      await submit();
      await respond(problem(403, 'Su cuenta está desactivada. Contacte a la administración.', 'RN-29'), 403);

      expect(alertText()).toContain('Su cuenta está desactivada.');
      expect(url()).toBe('/iniciar-sesion');
    });

    it('429: la cuenta regresiva de Retry-After, con el envío deshabilitado (RUI-03)', async () => {
      await open();
      await submit();
      await respond(problem(429, 'Demasiadas solicitudes.'), 429, { 'Retry-After': '60' });

      expect(alertText()).toContain('Demasiados intentos. Intente de nuevo en 60 segundos.');
      expect(submitButton().disabled).toBe(true);
    });
  });

  it('no envía un formulario inválido', async () => {
    await open();
    await submit('no-es-un-correo', '');

    http().expectNone(`${API}/auth/login`);
    expect(page().textContent).toContain('correo');
  });

  it('con aviso=sesion-terminada, el aviso de RFF-03 y que volverá a la vista', async () => {
    await open('/iniciar-sesion?volver=%2Fmi-perfil&aviso=sesion-terminada');

    expect(page().textContent).toContain('Su sesión terminó. Inicie sesión de nuevo.');
    expect(page().textContent).toContain('Al ingresar, volverá a la página donde estaba.');
  });

  it('va en la card de acceso con degradado, íconos decorativos y los enlaces en el pie (SPEC-14-apariencia, punto 12)', async () => {
    await open();

    const card = page().querySelector('sm-access-card')!;
    expect(card.classList).toContain('gradient');
    expect(card.querySelector('h1')?.textContent?.trim()).toBe('Iniciar sesión');
    const addons = [...page().querySelectorAll('.addon')];
    expect(addons.map((a) => a.querySelector('mat-icon')?.getAttribute('data-mat-icon-name'))).toEqual([
      'mail',
      'lock',
    ]);
    expect(addons.every((a) => a.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect([...card.querySelectorAll('.card-footer a')].map((a) => a.getAttribute('href'))).toEqual([
      '/registro',
      '/olvido-contrasena',
    ]);
  });

  it('sin el aviso, no lo muestra', async () => {
    await open();
    expect(page().textContent).not.toContain('Su sesión terminó');
  });

  it('después del registro, el correo ya escrito (RFF-06)', async () => {
    await open('/iniciar-sesion', { correo: 'nueva@prueba.test' });
    expect(input('correo').value).toBe('nueva@prueba.test');
  });
});

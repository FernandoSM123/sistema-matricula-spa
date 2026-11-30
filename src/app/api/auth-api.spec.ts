import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ESTUDIANTE_TOKEN, PASSWORD_CHANGE_TOKEN } from '../../testing/session';
import { API_URL } from './api-url';
import { AuthApi } from './auth-api';
import { NO_SESSION } from './http-context';

const API = 'http://api.prueba/api/v1';
const FORGOT_MESSAGE = { mensaje: 'Si el correo está registrado, recibirá una contraseña temporal.' };

describe('AuthApi', () => {
  let api: AuthApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(AuthApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('login() envía el correo y la contraseña y devuelve la respuesta con token (RF-06)', async () => {
    const response = firstValueFrom(api.login({ correo: 'a@prueba.test', contrasena: 'Clave123' }));

    const request = http.expectOne(`${API}/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ correo: 'a@prueba.test', contrasena: 'Clave123' });
    expect(request.request.context.get(NO_SESSION)).toBe(false);
    request.flush(PASSWORD_CHANGE_TOKEN);

    await expect(response).resolves.toEqual(PASSWORD_CHANGE_TOKEN);
  });

  it('changeRequiredPassword() envía la nueva y su confirmación (RF-07)', async () => {
    const body = { nuevaContrasena: 'Nueva1234', confirmacion: 'Nueva1234' };
    const response = firstValueFrom(api.changeRequiredPassword(body));

    const request = http.expectOne(`${API}/auth/cambio-obligatorio`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(ESTUDIANTE_TOKEN);

    await expect(response).resolves.toEqual(ESTUDIANTE_TOKEN);
  });

  it('changePassword() envía la actual, la nueva y la confirmación (RF-09)', async () => {
    const body = { contrasenaActual: 'Vieja1234', nuevaContrasena: 'Nueva1234', confirmacion: 'Nueva1234' };
    const response = firstValueFrom(api.changePassword(body));

    const request = http.expectOne(`${API}/auth/cambiar-contrasena`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(ESTUDIANTE_TOKEN);

    await expect(response).resolves.toEqual(ESTUDIANTE_TOKEN);
  });

  it('forgotPassword() envía el correo y devuelve el mensaje de la API (RF-10)', async () => {
    const response = firstValueFrom(api.forgotPassword({ correo: 'a@prueba.test' }));

    const request = http.expectOne(`${API}/auth/olvido-contrasena`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ correo: 'a@prueba.test' });
    request.flush(FORGOT_MESSAGE);

    await expect(response).resolves.toEqual(FORGOT_MESSAGE);
  });

  it('refresh() envía el refresh token en el cuerpo, sin sesión, y devuelve el par nuevo (RF-60)', async () => {
    const response = firstValueFrom(api.refresh('refresh-viejo'));

    const request = http.expectOne(`${API}/auth/refresh`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ refreshToken: 'refresh-viejo' });
    expect(request.request.context.get(NO_SESSION)).toBe(true);
    request.flush(ESTUDIANTE_TOKEN);

    await expect(response).resolves.toEqual(ESTUDIANTE_TOKEN);
  });

  it('logout() es una petición con sesión', () => {
    void firstValueFrom(api.logout()).catch(() => undefined);

    const request = http.expectOne(`${API}/auth/logout`);
    expect(request.request.context.get(NO_SESSION)).toBe(false);
    request.flush(null, { status: 204, statusText: 'No Content' });
  });
});

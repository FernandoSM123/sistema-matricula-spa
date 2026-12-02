import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api-url';
import { UsuariosApi } from './usuarios-api';

const API = 'http://api.prueba/api/v1';

describe('UsuariosApi', () => {
  let api: UsuariosApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(UsuariosApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it.each([true, false])(
    'resendTemporaryPassword() envía POST /usuarios/{id}/reenviar-temporal y devuelve correoEnviado: %s',
    async (correoEnviado) => {
      const result = firstValueFrom(api.resendTemporaryPassword(101));

      const request = http.expectOne(`${API}/usuarios/101/reenviar-temporal`);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toBeNull();
      request.flush({ correoEnviado });

      expect(await result).toEqual({ correoEnviado });
    },
  );

  it.each([
    ['deactivate', `${API}/usuarios/101/desactivar`],
    ['reactivate', `${API}/usuarios/101/reactivar`],
  ] as const)('%s() envía POST %s', async (method, url) => {
    const result = firstValueFrom(api[method](101), { defaultValue: undefined });

    const request = http.expectOne(url);
    expect(request.request.method).toBe('POST');
    request.flush(null, { status: 204, statusText: 'No Content' });

    await result;
  });
});

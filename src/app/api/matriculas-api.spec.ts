import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MATRICULA_ACTIVA } from '../../testing/matriculas';
import { API_URL } from './api-url';
import { MatriculasApi } from './matriculas-api';

const API = 'http://api.prueba/api/v1';

describe('MatriculasApi', () => {
  let api: MatriculasApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(MatriculasApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('enroll() envía POST /matriculas con el estudiante y el grupo (RF-51, administrador)', async () => {
    const response = firstValueFrom(api.enroll(21, 61));

    const request = http.expectOne(`${API}/matriculas`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ estudianteId: 21, grupoId: 61 });
    request.flush(MATRICULA_ACTIVA, { status: 201, statusText: 'Created' });

    await expect(response).resolves.toEqual(MATRICULA_ACTIVA);
  });

  it('withdraw() envía POST /matriculas/{id}/retiro sin cuerpo (RF-52)', async () => {
    const result = firstValueFrom(api.withdraw(301), { defaultValue: undefined });

    const request = http.expectOne(`${API}/matriculas/301/retiro`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    request.flush(null, { status: 204, statusText: 'No Content' });

    await result;
  });

  it('changeGrupo() envía POST /matriculas/{id}/cambio-grupo con el grupo destino (RF-53)', async () => {
    const response = firstValueFrom(api.changeGrupo(301, 68));

    const request = http.expectOne(`${API}/matriculas/301/cambio-grupo`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ grupoDestinoId: 68 });
    request.flush(MATRICULA_ACTIVA, { status: 201, statusText: 'Created' });

    await expect(response).resolves.toEqual(MATRICULA_ACTIVA);
  });
});

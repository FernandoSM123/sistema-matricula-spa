import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ESTUDIANTE_PROFILE } from '../../testing/session';
import { API_URL } from './api-url';
import { MeApi } from './me-api';

const API = 'http://api.prueba/api/v1';

describe('MeApi', () => {
  let api: MeApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(MeApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('profileResource() pide GET /me y entrega el perfil (RF-13)', async () => {
    const resource = runInInjectionContext(TestBed.inject(Injector), () => api.profileResource());
    TestBed.tick();

    const request = http.expectOne(`${API}/me`);
    expect(request.request.method).toBe('GET');
    request.flush(ESTUDIANTE_PROFILE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(ESTUDIANTE_PROFILE);
  });

  it('getProfile() pide GET /me', async () => {
    const response = firstValueFrom(api.getProfile());

    const request = http.expectOne(`${API}/me`);
    expect(request.request.method).toBe('GET');
    request.flush(ESTUDIANTE_PROFILE);

    await expect(response).resolves.toEqual(ESTUDIANTE_PROFILE);
  });

  it('updateContacto() envía el teléfono y la dirección con PUT y devuelve el perfil', async () => {
    const body = { telefono: '8999-9999', direccion: null };
    const response = firstValueFrom(api.updateContacto(body));

    const request = http.expectOne(`${API}/me/datos-contacto`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(body);
    request.flush(ESTUDIANTE_PROFILE);

    await expect(response).resolves.toEqual(ESTUDIANTE_PROFILE);
  });
});

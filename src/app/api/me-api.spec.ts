import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { GRUPOS_PAGE } from '../../testing/grupos';
import { HORARIO_ESTUDIANTE, MATRICULA_ACTIVA, MATRICULAS_PAGE } from '../../testing/matriculas';
import { ESTUDIANTE_PROFILE } from '../../testing/session';
import { API_URL } from './api-url';
import { MatriculasFilters } from './matriculas-api';
import { MeApi } from './me-api';
import { ProfesorGruposFilters } from './profesores-api';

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

  function inContext<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(Injector), fn);
  }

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

  it('matriculasResource() pide GET /me/matriculas con los filtros, sin los vacíos, o nada con undefined', async () => {
    const filters = signal<MatriculasFilters | undefined>(undefined);
    const resource = inContext(() => api.matriculasResource(filters));
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/matriculas'));
    expect(resource.status()).toBe('idle');

    filters.set({ estado: 'Activa', periodoId: 2, search: ' ', page: 1, pageSize: 100 });
    TestBed.tick();
    const request = http.expectOne((r) => r.url === `${API}/me/matriculas`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['estado', 'page', 'pageSize', 'periodoId']);
    expect(request.request.params.get('estado')).toBe('Activa');
    request.flush(MATRICULAS_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(MATRICULAS_PAGE);
  });

  it('enroll() envía POST /me/matriculas solo con el grupo: la API toma al estudiante de la sesión (RN-18)', async () => {
    const response = firstValueFrom(api.enroll(61));

    const request = http.expectOne(`${API}/me/matriculas`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ grupoId: 61 });
    request.flush(MATRICULA_ACTIVA, { status: 201, statusText: 'Created' });

    await expect(response).resolves.toEqual(MATRICULA_ACTIVA);
  });

  it('gruposResource() pide GET /me/grupos con el periodo y la página, o nada con undefined', async () => {
    const filters = signal<ProfesorGruposFilters | undefined>(undefined);
    const resource = inContext(() => api.gruposResource(filters));
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/grupos'));

    filters.set({ periodoId: 2, page: 2, pageSize: 20 });
    TestBed.tick();
    const request = http.expectOne((r) => r.url === `${API}/me/grupos`);
    expect(request.request.params.get('periodoId')).toBe('2');
    expect(request.request.params.get('page')).toBe('2');
    request.flush(GRUPOS_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(GRUPOS_PAGE);
  });

  it('horarioResource() pide GET /me/horario con el periodo, sin él para el vigente, o nada con undefined', async () => {
    const periodo = signal<number | null | undefined>(undefined);
    const resource = inContext(() => api.horarioResource(periodo));
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/horario'));
    expect(resource.status()).toBe('idle');

    periodo.set(2);
    TestBed.tick();
    const request = http.expectOne((r) => r.url === `${API}/me/horario`);
    expect(request.request.params.get('periodoId')).toBe('2');
    request.flush(HORARIO_ESTUDIANTE);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(resource.value()).toEqual(HORARIO_ESTUDIANTE);

    periodo.set(null);
    TestBed.tick();
    const vigente = http.expectOne((r) => r.url === `${API}/me/horario`);
    expect(vigente.request.params.keys()).toEqual([]);
    vigente.flush([]);
  });
});

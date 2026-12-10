import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { GRUPOS_PAGE } from '../../testing/grupos';
import { HORARIO_PROFESOR } from '../../testing/matriculas';
import { PROFESOR_ACTIVO, PROFESORES_PAGE, profesorCreated } from '../../testing/personas';
import { API_URL } from './api-url';
import { CreateProfesorRequest } from './models';
import { ProfesoresApi, ProfesorGruposFilters } from './profesores-api';

const API = 'http://api.prueba/api/v1';

const BODY: CreateProfesorRequest = {
  cedula: '1-1023-0456',
  nombre: 'Laura',
  apellidos: 'Jiménez Mora',
  telefono: '8890-1234',
  correo: 'laura.jimenez@correo.test',
  especialidad: 'Inglés',
  fechaContratacion: null,
};

describe('ProfesoresApi', () => {
  let api: ProfesoresApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(ProfesoresApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function inContext<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(Injector), fn);
  }

  it('listResource() pide GET /profesores con los filtros, sin los vacíos, y entrega la página', async () => {
    const resource = inContext(() =>
      api.listResource(() => ({ search: ' inglés ', estado: 'Inactivos', page: 2, pageSize: 10 })),
    );
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/profesores`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['estado', 'page', 'pageSize', 'search']);
    expect(request.request.params.get('estado')).toBe('Inactivos');
    expect(request.request.params.get('search')).toBe('inglés');
    request.flush(PROFESORES_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(PROFESORES_PAGE);
  });

  it('listResource() sin filtros no envía parámetros', () => {
    inContext(() => api.listResource(() => ({})));
    TestBed.tick();

    const request = http.expectOne(`${API}/profesores`);
    expect(request.request.params.keys()).toEqual([]);
    request.flush(PROFESORES_PAGE);
  });

  it('list() pide GET /profesores con los filtros y devuelve la página', async () => {
    const result = firstValueFrom(api.list({ search: 'vargas', estado: 'Inactivos', pageSize: 10 }));
    const request = http.expectOne((r) => r.url === `${API}/profesores`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.toString()).toBe('search=vargas&estado=Inactivos&pageSize=10');
    request.flush(PROFESORES_PAGE);
    expect(await result).toEqual(PROFESORES_PAGE);
  });

  it('getResource() pide GET /profesores/{id} y entrega el profesor', async () => {
    const resource = inContext(() => api.getResource(() => 31));
    TestBed.tick();

    const request = http.expectOne(`${API}/profesores/31`);
    expect(request.request.method).toBe('GET');
    request.flush(PROFESOR_ACTIVO);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(PROFESOR_ACTIVO);
  });

  it('getResource() con un id null no pide nada', () => {
    const resource = inContext(() => api.getResource(() => null));
    TestBed.tick();

    http.expectNone(() => true);
    expect(resource.status()).toBe('idle');
  });

  it('create() envía POST /profesores y devuelve el profesor con correoEnviado', async () => {
    const result = firstValueFrom(api.create(BODY));

    const request = http.expectOne(`${API}/profesores`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(BODY);
    request.flush(profesorCreated(), { status: 201, statusText: 'Created' });

    expect(await result).toEqual(profesorCreated());
  });

  it('update() envía PUT /profesores/{id} con el cuerpo', async () => {
    const result = firstValueFrom(api.update(31, BODY));

    const request = http.expectOne(`${API}/profesores/31`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(BODY);
    request.flush(PROFESOR_ACTIVO);

    expect(await result).toEqual(PROFESOR_ACTIVO);
  });

  it.each([
    ['deactivate', 'POST', `${API}/profesores/31/desactivar`],
    ['reactivate', 'POST', `${API}/profesores/31/reactivar`],
    ['delete', 'DELETE', `${API}/profesores/31`],
  ] as const)('%s() envía %s %s', async (method, verb, url) => {
    const result = firstValueFrom(api[method](31), { defaultValue: undefined });

    const request = http.expectOne(url);
    expect(request.request.method).toBe(verb);
    request.flush(null, { status: 204, statusText: 'No Content' });

    await result;
  });

  it('gruposResource() pide GET /profesores/{id}/grupos con el periodo y la página, o nada sin id ni filtros', async () => {
    const id = signal<number | null>(null);
    const filters = signal<ProfesorGruposFilters | undefined>(undefined);
    const resource = inContext(() => api.gruposResource(id, filters));
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/grupos'));
    expect(resource.status()).toBe('idle');

    id.set(41);
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/grupos'));

    filters.set({ periodoId: undefined, page: 1, pageSize: 20 });
    TestBed.tick();
    const request = http.expectOne((r) => r.url === `${API}/profesores/41/grupos`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['page', 'pageSize']);
    request.flush(GRUPOS_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(resource.value()).toEqual(GRUPOS_PAGE);
  });

  it('horarioResource() pide GET /profesores/{id}/horario con el periodo, sin él para el vigente, o nada', async () => {
    const id = signal<number | null>(41);
    const periodo = signal<number | null | undefined>(undefined);
    const resource = inContext(() => api.horarioResource(id, periodo));
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/horario'));

    periodo.set(2);
    TestBed.tick();
    const request = http.expectOne((r) => r.url === `${API}/profesores/41/horario`);
    expect(request.request.params.get('periodoId')).toBe('2');
    request.flush(HORARIO_PROFESOR);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(resource.value()).toEqual(HORARIO_PROFESOR);

    periodo.set(null);
    TestBed.tick();
    const vigente = http.expectOne((r) => r.url === `${API}/profesores/41/horario`);
    expect(vigente.request.params.keys()).toEqual([]);
    vigente.flush([]);
  });
});

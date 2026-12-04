import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { CURSO_ACTIVO, CURSOS_PAGE, GRUPOS_CURSO_PAGE } from '../../testing/catalogos';
import { API_URL } from './api-url';
import { CursoGruposFilters, CursosApi, CursosFilters } from './cursos-api';
import { CreateCursoRequest } from './models';

const API = 'http://api.prueba/api/v1';

const BODY: CreateCursoRequest = {
  codigo: 'EXC-110',
  nombre: 'Excel para la oficina',
  descripcion: null,
  duracionHoras: 32,
  costo: 35000,
  nivel: 'Basico',
};

describe('CursosApi', () => {
  let api: CursosApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(CursosApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function inContext<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(Injector), fn);
  }

  it('listResource() pide GET /cursos con los filtros, sin los vacíos, y entrega la página', async () => {
    const filters: CursosFilters = { search: ' exc ', nivel: 'Basico', incluirInactivos: true, page: 2, pageSize: 10 };
    const resource = inContext(() => api.listResource(() => filters));
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/cursos`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['incluirInactivos', 'nivel', 'page', 'pageSize', 'search']);
    expect(request.request.params.get('search')).toBe('exc');
    expect(request.request.params.get('nivel')).toBe('Basico');
    expect(request.request.params.get('incluirInactivos')).toBe('true');
    request.flush(CURSOS_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(CURSOS_PAGE);
  });

  it('listResource() sin filtros no envía parámetros', () => {
    inContext(() => api.listResource(() => ({ search: ' ', nivel: undefined })));
    TestBed.tick();

    const request = http.expectOne(`${API}/cursos`);
    expect(request.request.params.keys()).toEqual([]);
    request.flush(CURSOS_PAGE);
  });

  it('list() pide GET /cursos con los filtros y devuelve la página', async () => {
    const result = firstValueFrom(api.list({ search: ' ing ', incluirInactivos: true, pageSize: 10 }));
    const request = http.expectOne((r) => r.url === `${API}/cursos`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.toString()).toBe('search=ing&incluirInactivos=true&pageSize=10');
    request.flush(CURSOS_PAGE);
    expect(await result).toEqual(CURSOS_PAGE);
  });

  it('getResource() pide GET /cursos/{id} y entrega el curso', async () => {
    const resource = inContext(() => api.getResource(() => 11));
    TestBed.tick();

    const request = http.expectOne(`${API}/cursos/11`);
    expect(request.request.method).toBe('GET');
    request.flush(CURSO_ACTIVO);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(CURSO_ACTIVO);
  });

  it('getResource() con un id null no pide nada (supuesto 4)', () => {
    const resource = inContext(() => api.getResource(() => null));
    TestBed.tick();

    http.expectNone(() => true);
    expect(resource.status()).toBe('idle');
  });

  it('gruposResource() pide GET /cursos/{id}/grupos con los filtros y entrega la página con horarios', async () => {
    const filters: CursoGruposFilters = { periodoId: 2, estado: 'Abierto', page: 1, pageSize: 20 };
    const resource = inContext(() =>
      api.gruposResource(
        () => 11,
        () => filters,
      ),
    );
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/cursos/11/grupos`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('periodoId')).toBe('2');
    expect(request.request.params.get('estado')).toBe('Abierto');
    request.flush(GRUPOS_CURSO_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()?.items[0].horarios).toHaveLength(2);
  });

  it('gruposResource() no pide nada con un id null ni sin filtros todavía', () => {
    const filters = signal<CursoGruposFilters | undefined>(undefined);
    inContext(() => api.gruposResource(() => 11, filters));
    inContext(() =>
      api.gruposResource(
        () => null,
        () => ({}),
      ),
    );
    TestBed.tick();
    http.expectNone(() => true);

    filters.set({});
    TestBed.tick();
    http.expectOne(`${API}/cursos/11/grupos`).flush(GRUPOS_CURSO_PAGE);
  });

  it('create() envía POST /cursos con el cuerpo', async () => {
    const result = firstValueFrom(api.create(BODY));

    const request = http.expectOne(`${API}/cursos`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(BODY);
    request.flush(CURSO_ACTIVO, { status: 201, statusText: 'Created' });

    expect(await result).toEqual(CURSO_ACTIVO);
  });

  it('update() envía PUT /cursos/{id} con el cuerpo', async () => {
    const result = firstValueFrom(api.update(11, BODY));

    const request = http.expectOne(`${API}/cursos/11`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(BODY);
    request.flush(CURSO_ACTIVO);

    expect(await result).toEqual(CURSO_ACTIVO);
  });

  it.each([
    ['deactivate', 'POST', `${API}/cursos/11/desactivar`],
    ['reactivate', 'POST', `${API}/cursos/11/reactivar`],
    ['delete', 'DELETE', `${API}/cursos/11`],
  ] as const)('%s() envía %s %s', async (method, verb, url) => {
    const result = firstValueFrom(api[method](11), { defaultValue: undefined });

    const request = http.expectOne(url);
    expect(request.request.method).toBe(verb);
    request.flush(null, { status: 204, statusText: 'No Content' });

    await result;
  });
});

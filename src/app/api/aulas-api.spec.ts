import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AULA_ACTIVA, AULAS_PAGE } from '../../testing/catalogos';
import { OCUPACION } from '../../testing/catalogos';
import { API_URL } from './api-url';
import { AulasApi } from './aulas-api';
import { CreateAulaRequest } from './models';

const API = 'http://api.prueba/api/v1';

const BODY: CreateAulaRequest = { codigo: 'B-201', ubicacion: null, capacidad: 18 };

describe('AulasApi', () => {
  let api: AulasApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(AulasApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function inContext<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(Injector), fn);
  }

  it('listResource() pide GET /aulas con los filtros, sin los vacíos, y entrega la página', async () => {
    const resource = inContext(() => api.listResource(() => ({ search: ' b ', estado: 'Inactivos', page: 1 })));
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/aulas`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['estado', 'page', 'search']);
    expect(request.request.params.get('estado')).toBe('Inactivos');
    expect(request.request.params.get('search')).toBe('b');
    request.flush(AULAS_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(AULAS_PAGE);
  });

  it('list() pide GET /aulas con los filtros y devuelve la página', async () => {
    const result = firstValueFrom(api.list({ search: 'a-1', pageSize: 10 }));
    const request = http.expectOne((r) => r.url === `${API}/aulas`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.toString()).toBe('search=a-1&pageSize=10');
    request.flush(AULAS_PAGE);
    expect(await result).toEqual(AULAS_PAGE);
  });

  it('getResource() pide GET /aulas/{id}, y con un id null no pide nada', async () => {
    const resource = inContext(() => api.getResource(() => 21));
    const none = inContext(() => api.getResource(() => null));
    TestBed.tick();

    http.expectOne(`${API}/aulas/21`).flush(AULA_ACTIVA);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(AULA_ACTIVA);
    expect(none.status()).toBe('idle');
  });

  it('ocupacionResource() pide GET /aulas/{id}/ocupacion con el periodo, o sin él para el vigente', async () => {
    const periodo = signal<number | null | undefined>(undefined);
    const resource = inContext(() => api.ocupacionResource(() => 21, periodo));
    const none = inContext(() =>
      api.ocupacionResource(
        () => null,
        () => 2,
      ),
    );
    TestBed.tick();

    // Sin decidir el periodo, ni con un id null, pide nada.
    http.expectNone((r) => r.url.endsWith('/ocupacion'));
    expect(resource.status()).toBe('idle');
    expect(none.status()).toBe('idle');

    periodo.set(2);
    TestBed.tick();
    const request = http.expectOne((r) => r.url === `${API}/aulas/21/ocupacion`);
    expect(request.request.params.get('periodoId')).toBe('2');
    request.flush(OCUPACION);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(resource.value()).toEqual(OCUPACION);

    periodo.set(null);
    TestBed.tick();
    const vigente = http.expectOne((r) => r.url === `${API}/aulas/21/ocupacion`);
    expect(vigente.request.params.keys()).toEqual([]);
    vigente.flush([]);
  });

  it('create() envía POST /aulas y update() PUT /aulas/{id}, con el cuerpo', async () => {
    const created = firstValueFrom(api.create(BODY));
    const createRequest = http.expectOne(`${API}/aulas`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(BODY);
    createRequest.flush(AULA_ACTIVA, { status: 201, statusText: 'Created' });
    expect(await created).toEqual(AULA_ACTIVA);

    const updated = firstValueFrom(api.update(21, BODY));
    const updateRequest = http.expectOne(`${API}/aulas/21`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(BODY);
    updateRequest.flush(AULA_ACTIVA);
    expect(await updated).toEqual(AULA_ACTIVA);
  });

  it.each([
    ['deactivate', 'POST', `${API}/aulas/21/desactivar`],
    ['reactivate', 'POST', `${API}/aulas/21/reactivar`],
    ['delete', 'DELETE', `${API}/aulas/21`],
  ] as const)('%s() envía %s %s', async (method, verb, url) => {
    const result = firstValueFrom(api[method](21), { defaultValue: undefined });

    const request = http.expectOne(url);
    expect(request.request.method).toBe(verb);
    request.flush(null, { status: 204, statusText: 'No Content' });

    await result;
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ERROR_DETAIL, ERRORES_PAGE } from '../../testing/registros';
import { API_URL } from './api-url';
import { ErroresApi } from './errores-api';

const API = 'http://api.prueba/api/v1';

describe('ErroresApi', () => {
  let api: ErroresApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(ErroresApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function inContext<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(Injector), fn);
  }

  it('listResource() pide GET /errores con los filtros, sin los vacíos, y entrega la página', async () => {
    const traceId = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01';
    const resource = inContext(() =>
      api.listResource(() => ({
        traceId: ` ${traceId} `,
        origen: 'Correo',
        desde: '2026-11-01',
        hasta: undefined,
        search: ' aulas ',
        page: 1,
        pageSize: 50,
      })),
    );
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/errores`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['desde', 'origen', 'page', 'pageSize', 'search', 'traceId']);
    expect(request.request.params.get('traceId')).toBe(traceId);
    expect(request.request.params.get('search')).toBe('aulas');
    request.flush(ERRORES_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(ERRORES_PAGE);
  });

  it('listResource() no pide nada mientras los filtros son undefined', () => {
    const resource = inContext(() => api.listResource(() => undefined));
    TestBed.tick();

    http.expectNone(`${API}/errores`);
    expect(resource.status()).toBe('idle');
  });

  it('getResource() pide GET /errores/{id} con el detalle, y con un id null no pide nada', async () => {
    const resource = inContext(() => api.getResource(() => 15));
    const none = inContext(() => api.getResource(() => null));
    TestBed.tick();

    const request = http.expectOne(`${API}/errores/15`);
    expect(request.request.method).toBe('GET');
    request.flush(ERROR_DETAIL);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(ERROR_DETAIL);
    expect(none.status()).toBe('idle');
  });
});

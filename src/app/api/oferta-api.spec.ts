import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OFERTA_PAGE } from '../../testing/oferta';
import { API_URL } from './api-url';
import { OfertaApi, OfertaFilters } from './oferta-api';

const API = 'http://api.prueba/api/v1';

describe('OfertaApi', () => {
  let api: OfertaApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(OfertaApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function create(filters: () => OfertaFilters) {
    return runInInjectionContext(TestBed.inject(Injector), () => api.listResource(filters));
  }

  it('listResource() pide GET /oferta-academica con los filtros, sin los vacíos, y entrega la página', async () => {
    const resource = create(() => ({ search: ' ing ', modalidad: 'Presencial', page: 2, pageSize: 10 }));
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/oferta-academica`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['modalidad', 'page', 'pageSize', 'search']);
    expect(request.request.params.get('search')).toBe('ing');
    expect(request.request.params.get('modalidad')).toBe('Presencial');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('10');
    request.flush(OFERTA_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(OFERTA_PAGE);
  });

  it('listResource() sin filtros no envía parámetros', () => {
    create(() => ({ search: '  ', modalidad: undefined }));
    TestBed.tick();

    const request = http.expectOne(`${API}/oferta-academica`);
    expect(request.request.params.keys()).toEqual([]);
    request.flush(OFERTA_PAGE);
  });

  it('listResource() vuelve a pedir cuando cambian los filtros', () => {
    const filters = signal<OfertaFilters>({ page: 1 });
    create(filters);
    TestBed.tick();
    http.expectOne((r) => r.url === `${API}/oferta-academica`).flush(OFERTA_PAGE);

    filters.set({ page: 1, modalidad: 'Virtual' });
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/oferta-academica`);
    expect(request.request.params.get('modalidad')).toBe('Virtual');
    request.flush(OFERTA_PAGE);
  });
});

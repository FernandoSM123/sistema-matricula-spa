import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { PERIODO_FUTURO, PERIODOS_PAGE } from '../../testing/catalogos';
import { PERIODO_VIGENTE } from '../../testing/oferta';
import { API_URL } from './api-url';
import { CreatePeriodoRequest } from './models';
import { PeriodosApi } from './periodos-api';

const API = 'http://api.prueba/api/v1';

describe('PeriodosApi', () => {
  let api: PeriodosApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(PeriodosApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('vigenteResource() pide GET /periodos/vigente y entrega el periodo (RF-38)', async () => {
    const resource = runInInjectionContext(TestBed.inject(Injector), () => api.vigenteResource());
    TestBed.tick();

    const request = http.expectOne(`${API}/periodos/vigente`);
    expect(request.request.method).toBe('GET');
    request.flush(PERIODO_VIGENTE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(PERIODO_VIGENTE);
  });

  it('vigenteResource() sin periodo vigente queda en error con el 404', async () => {
    const resource = runInInjectionContext(TestBed.inject(Injector), () => api.vigenteResource());
    TestBed.tick();

    http
      .expectOne(`${API}/periodos/vigente`)
      .flush({ status: 404, detail: 'No hay un periodo vigente.' }, { status: 404, statusText: 'Not Found' });
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.status()).toBe('error');
  });

  it('listResource() pide GET /periodos con la búsqueda y la página, y entrega la página', async () => {
    const resource = runInInjectionContext(TestBed.inject(Injector), () =>
      api.listResource(() => ({ search: ' 2026 ', page: 1, pageSize: 100 })),
    );
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/periodos`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('search')).toBe('2026');
    expect(request.request.params.get('pageSize')).toBe('100');
    request.flush(PERIODOS_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(PERIODOS_PAGE);
  });

  it('listResource() no pide nada con los filtros undefined', () => {
    const resource = runInInjectionContext(TestBed.inject(Injector), () => api.listResource(() => undefined));
    TestBed.tick();

    http.expectNone((r) => r.url === `${API}/periodos`);
    expect(resource.status()).toBe('idle');
  });

  it('list() pide GET /periodos con los filtros y devuelve la página', async () => {
    const result = firstValueFrom(api.list({ search: '2026', pageSize: 10 }));
    const request = http.expectOne((r) => r.url === `${API}/periodos`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.toString()).toBe('search=2026&pageSize=10');
    request.flush(PERIODOS_PAGE);
    expect(await result).toEqual(PERIODOS_PAGE);
  });

  it('vigenteResource() con enabled en false no pide nada', () => {
    runInInjectionContext(TestBed.inject(Injector), () => api.vigenteResource(() => false));
    TestBed.inject(ApplicationRef).tick();
    http.expectNone(`${API}/periodos/vigente`);
  });

  it('getResource() pide GET /periodos/{id}, y con un id null no pide nada', async () => {
    const resource = runInInjectionContext(TestBed.inject(Injector), () => api.getResource(() => 3));
    const none = runInInjectionContext(TestBed.inject(Injector), () => api.getResource(() => null));
    TestBed.tick();

    http.expectOne(`${API}/periodos/3`).flush(PERIODO_FUTURO);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(PERIODO_FUTURO);
    expect(none.status()).toBe('idle');
  });

  it('create() envía POST /periodos y update() PUT /periodos/{id}, con el cuerpo', async () => {
    const body: CreatePeriodoRequest = {
      nombre: '2027-I',
      inicioClases: '2027-03-01',
      finClases: '2027-05-28',
      inicioMatricula: '2027-02-01',
      finMatricula: '2027-02-19',
      fechaLimiteRetiro: '2027-03-12',
    };

    const created = firstValueFrom(api.create(body));
    const createRequest = http.expectOne(`${API}/periodos`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(body);
    createRequest.flush(PERIODO_FUTURO, { status: 201, statusText: 'Created' });
    expect(await created).toEqual(PERIODO_FUTURO);

    const updated = firstValueFrom(api.update(3, body));
    const updateRequest = http.expectOne(`${API}/periodos/3`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(body);
    updateRequest.flush(PERIODO_FUTURO);
    expect(await updated).toEqual(PERIODO_FUTURO);
  });

  it('delete() envía DELETE /periodos/{id}', async () => {
    const result = firstValueFrom(api.delete(3), { defaultValue: undefined });

    const request = http.expectOne(`${API}/periodos/3`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });

    await result;
  });
});

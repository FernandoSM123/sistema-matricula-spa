import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PERIODO_VIGENTE } from '../../testing/oferta';
import { API_URL } from './api-url';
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
});

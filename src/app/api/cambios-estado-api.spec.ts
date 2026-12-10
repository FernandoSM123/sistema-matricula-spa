import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { PREVIEW_APERTURA, RESULT_INICIO } from '../../testing/cambios-estado';
import { API_URL } from './api-url';
import { CambioEstadoParams, CambiosEstadoApi } from './cambios-estado-api';

const API = 'http://api.prueba/api/v1';

describe('CambiosEstadoApi', () => {
  let api: CambiosEstadoApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(CambiosEstadoApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function inContext<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(Injector), fn);
  }

  it('previewResource() pide GET con el proceso en minúsculas y entrega la vista previa', async () => {
    const resource = inContext(() => api.previewResource(() => ({ periodoId: 2, proceso: 'Apertura' })));
    TestBed.tick();

    const request = http.expectOne(`${API}/periodos/2/cambios-estado/apertura`);
    expect(request.request.method).toBe('GET');
    request.flush(PREVIEW_APERTURA);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(PREVIEW_APERTURA);
  });

  it('previewResource() usa la ruta de cada proceso', () => {
    const params = signal<CambioEstadoParams>({ periodoId: 3, proceso: 'Finalizacion' });
    inContext(() => api.previewResource(params));
    TestBed.tick();
    http.expectOne(`${API}/periodos/3/cambios-estado/finalizacion`).flush(PREVIEW_APERTURA);

    params.set({ periodoId: 3, proceso: 'Inicio' });
    TestBed.tick();
    http.expectOne(`${API}/periodos/3/cambios-estado/inicio`).flush(PREVIEW_APERTURA);

    params.set({ periodoId: 3, proceso: 'Cierre' });
    TestBed.tick();
    http.expectOne(`${API}/periodos/3/cambios-estado/cierre`).flush(PREVIEW_APERTURA);
  });

  it('previewResource() no pide nada sin periodo', () => {
    const resource = inContext(() => api.previewResource(() => undefined));
    TestBed.tick();

    http.expectNone(() => true);
    expect(resource.value()).toBeUndefined();
  });

  it('execute() envía POST con el proceso en minúsculas y { grupoIds }, y entrega el resultado', async () => {
    const result = firstValueFrom(api.execute(2, 'Inicio', [65, 71]));

    const request = http.expectOne(`${API}/periodos/2/cambios-estado/inicio`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ grupoIds: [65, 71] });
    request.flush(RESULT_INICIO);

    expect(await result).toEqual(RESULT_INICIO);
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AUDITORIA_PAGE } from '../../testing/registros';
import { API_URL } from './api-url';
import { AuditoriaApi } from './auditoria-api';

const API = 'http://api.prueba/api/v1';

describe('AuditoriaApi', () => {
  let api: AuditoriaApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(AuditoriaApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function inContext<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(Injector), fn);
  }

  it('listResource() pide GET /auditoria con todos los filtros, sin los vacíos, y entrega la página', async () => {
    const resource = inContext(() =>
      api.listResource(() => ({
        entidad: 'Estudiante',
        entidadId: 12,
        usuarioId: 7,
        accion: 'Modificacion',
        desde: '2026-11-01',
        hasta: '2026-11-30',
        operacionId: ' 9a41c0e2 ',
        search: '',
        page: 2,
        pageSize: undefined,
      })),
    );
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/auditoria`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual([
      'accion',
      'desde',
      'entidad',
      'entidadId',
      'hasta',
      'operacionId',
      'page',
      'usuarioId',
    ]);
    expect(request.request.params.get('entidadId')).toBe('12');
    expect(request.request.params.get('operacionId')).toBe('9a41c0e2');
    request.flush(AUDITORIA_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(AUDITORIA_PAGE);
  });

  it('listResource() no pide nada mientras los filtros son undefined', () => {
    const resource = inContext(() => api.listResource(() => undefined));
    TestBed.tick();

    http.expectNone(`${API}/auditoria`);
    expect(resource.status()).toBe('idle');
  });
});

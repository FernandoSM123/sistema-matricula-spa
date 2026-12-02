import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ADMINISTRADOR_ACTIVO, ADMINISTRADORES_PAGE, administradorCreated } from '../../testing/personas';
import { AdministradoresApi } from './administradores-api';
import { API_URL } from './api-url';
import { CreateAdministradorRequest } from './models';

const API = 'http://api.prueba/api/v1';

const BODY: CreateAdministradorRequest = {
  cedula: '2-0645-0321',
  nombre: 'Roberto',
  apellidos: 'Castillo Vega',
  telefono: '8712-9087',
  correo: 'roberto.castillo@correo.test',
};

describe('AdministradoresApi', () => {
  let api: AdministradoresApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(AdministradoresApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function inContext<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(Injector), fn);
  }

  it('listResource() pide GET /administradores con los filtros, sin los vacíos, y entrega la página', async () => {
    const resource = inContext(() =>
      api.listResource(() => ({ search: ' castillo ', incluirInactivos: true, page: 2, pageSize: 10 })),
    );
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/administradores`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['incluirInactivos', 'page', 'pageSize', 'search']);
    expect(request.request.params.get('search')).toBe('castillo');
    expect(request.request.params.get('incluirInactivos')).toBe('true');
    request.flush(ADMINISTRADORES_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(ADMINISTRADORES_PAGE);
  });

  it('listResource() sin filtros no envía parámetros', () => {
    inContext(() => api.listResource(() => ({ search: ' ' })));
    TestBed.tick();

    const request = http.expectOne(`${API}/administradores`);
    expect(request.request.params.keys()).toEqual([]);
    request.flush(ADMINISTRADORES_PAGE);
  });

  it('getResource() pide GET /administradores/{id} y entrega el administrador', async () => {
    const resource = inContext(() => api.getResource(() => 1));
    TestBed.tick();

    const request = http.expectOne(`${API}/administradores/1`);
    expect(request.request.method).toBe('GET');
    request.flush(ADMINISTRADOR_ACTIVO);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(ADMINISTRADOR_ACTIVO);
  });

  it('getResource() con un id null no pide nada', () => {
    const resource = inContext(() => api.getResource(() => null));
    TestBed.tick();

    http.expectNone(() => true);
    expect(resource.status()).toBe('idle');
  });

  it('create() envía POST /administradores y devuelve el administrador con correoEnviado', async () => {
    const result = firstValueFrom(api.create(BODY));

    const request = http.expectOne(`${API}/administradores`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(BODY);
    request.flush(administradorCreated(false), { status: 201, statusText: 'Created' });

    expect(await result).toEqual(administradorCreated(false));
  });

  it('update() envía PUT /administradores/{id} con el cuerpo', async () => {
    const result = firstValueFrom(api.update(1, BODY));

    const request = http.expectOne(`${API}/administradores/1`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(BODY);
    request.flush(ADMINISTRADOR_ACTIVO);

    expect(await result).toEqual(ADMINISTRADOR_ACTIVO);
  });
});

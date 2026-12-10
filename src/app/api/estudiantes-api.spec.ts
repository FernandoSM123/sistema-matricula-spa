import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { HORARIO_ESTUDIANTE, MATRICULAS_PAGE } from '../../testing/matriculas';
import { ESTUDIANTE_ACTIVO, ESTUDIANTES_PAGE, estudianteCreated } from '../../testing/personas';
import { API_URL } from './api-url';
import { EstudiantesApi } from './estudiantes-api';
import { MatriculasFilters } from './matriculas-api';
import { CreateEstudianteRequest, SignUpRequest } from './models';

const API = 'http://api.prueba/api/v1';

const BODY: CreateEstudianteRequest = {
  cedula: '1-1789-0345',
  nombre: 'María Fernanda',
  apellidos: 'Quesada Rojas',
  telefono: '8812-3456',
  correo: 'maria.quesada@correo.test',
  fechaNacimiento: '2002-05-22',
  direccion: null,
};

describe('EstudiantesApi', () => {
  let api: EstudiantesApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(EstudiantesApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function inContext<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(Injector), fn);
  }

  it('signUp() envía el registro público y devuelve el mensaje de la API (RF-01)', async () => {
    const body: SignUpRequest = {
      cedula: '1-2345-6789',
      nombre: 'Ana',
      apellidos: 'Mora Solís',
      telefono: '8888-1234',
      correo: 'ana@prueba.test',
      fechaNacimiento: '2000-05-17',
      direccion: null,
      contrasena: 'Clave1234',
      confirmacion: 'Clave1234',
    };
    const response = firstValueFrom(api.signUp(body));

    const request = http.expectOne(`${API}/estudiantes/registro`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush({ mensaje: 'Registro completado.' }, { status: 201, statusText: 'Created' });

    await expect(response).resolves.toEqual({ mensaje: 'Registro completado.' });
  });

  it('listResource() pide GET /estudiantes con los filtros, sin los vacíos, y entrega la página', async () => {
    const resource = inContext(() =>
      api.listResource(() => ({ search: ' quesada ', estado: 'Inactivos', page: 2, pageSize: 10 })),
    );
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/estudiantes`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['estado', 'page', 'pageSize', 'search']);
    expect(request.request.params.get('estado')).toBe('Inactivos');
    expect(request.request.params.get('search')).toBe('quesada');
    request.flush(ESTUDIANTES_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(ESTUDIANTES_PAGE);
  });

  it('listResource() sin filtros no envía parámetros', () => {
    inContext(() => api.listResource(() => ({ search: ' ', estado: undefined })));
    TestBed.tick();

    const request = http.expectOne(`${API}/estudiantes`);
    expect(request.request.params.keys()).toEqual([]);
    request.flush(ESTUDIANTES_PAGE);
  });

  it('getResource() pide GET /estudiantes/{id} y entrega el estudiante', async () => {
    const resource = inContext(() => api.getResource(() => 21));
    TestBed.tick();

    const request = http.expectOne(`${API}/estudiantes/21`);
    expect(request.request.method).toBe('GET');
    request.flush(ESTUDIANTE_ACTIVO);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(ESTUDIANTE_ACTIVO);
  });

  it('getResource() con un id null no pide nada', () => {
    const resource = inContext(() => api.getResource(() => null));
    TestBed.tick();

    http.expectNone(() => true);
    expect(resource.status()).toBe('idle');
  });

  it('create() envía POST /estudiantes y devuelve el estudiante con correoEnviado', async () => {
    const result = firstValueFrom(api.create(BODY));

    const request = http.expectOne(`${API}/estudiantes`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(BODY);
    request.flush(estudianteCreated(false), { status: 201, statusText: 'Created' });

    expect(await result).toEqual(estudianteCreated(false));
  });

  it('update() envía PUT /estudiantes/{id} con el cuerpo', async () => {
    const result = firstValueFrom(api.update(21, BODY));

    const request = http.expectOne(`${API}/estudiantes/21`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(BODY);
    request.flush(ESTUDIANTE_ACTIVO);

    expect(await result).toEqual(ESTUDIANTE_ACTIVO);
  });

  it.each([
    ['deactivate', 'POST', `${API}/estudiantes/21/desactivar`],
    ['reactivate', 'POST', `${API}/estudiantes/21/reactivar`],
    ['delete', 'DELETE', `${API}/estudiantes/21`],
  ] as const)('%s() envía %s %s', async (method, verb, url) => {
    const result = firstValueFrom(api[method](21), { defaultValue: undefined });

    const request = http.expectOne(url);
    expect(request.request.method).toBe(verb);
    request.flush(null, { status: 204, statusText: 'No Content' });

    await result;
  });

  it('matriculasResource() pide GET /estudiantes/{id}/matriculas con los filtros, o nada sin id ni filtros', async () => {
    const id = signal<number | null>(null);
    const filters = signal<MatriculasFilters | undefined>({ periodoId: 2 });
    const resource = inContext(() => api.matriculasResource(id, filters));
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/matriculas'));
    expect(resource.status()).toBe('idle');

    id.set(21);
    filters.set({ search: 'ING', estado: 'Retirada', periodoId: undefined, page: 2 });
    TestBed.tick();
    const request = http.expectOne((r) => r.url === `${API}/estudiantes/21/matriculas`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['estado', 'page', 'search']);
    request.flush(MATRICULAS_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(resource.value()).toEqual(MATRICULAS_PAGE);

    filters.set(undefined);
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/matriculas'));
  });

  it('horarioResource() pide GET /estudiantes/{id}/horario con el periodo, sin él para el vigente, o nada', async () => {
    const id = signal<number | null>(21);
    const periodo = signal<number | null | undefined>(undefined);
    const resource = inContext(() => api.horarioResource(id, periodo));
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/horario'));

    periodo.set(2);
    TestBed.tick();
    const request = http.expectOne((r) => r.url === `${API}/estudiantes/21/horario`);
    expect(request.request.params.get('periodoId')).toBe('2');
    request.flush(HORARIO_ESTUDIANTE);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(resource.value()).toEqual(HORARIO_ESTUDIANTE);

    periodo.set(null);
    TestBed.tick();
    const vigente = http.expectOne((r) => r.url === `${API}/estudiantes/21/horario`);
    expect(vigente.request.params.keys()).toEqual([]);
    vigente.flush([]);

    id.set(null);
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/horario'));
  });
});

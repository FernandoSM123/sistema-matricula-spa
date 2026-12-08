import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { GRUPO_DETAIL_ABIERTO, GRUPOS_PAGE } from '../../testing/grupos';
import { RETIRADOS_PAGE } from '../../testing/matriculas';
import { API_URL } from './api-url';
import { EstudiantesGrupoFilters, GruposApi } from './grupos-api';
import { AddHorarioRequest, CreateGrupoRequest } from './models';

const API = 'http://api.prueba/api/v1';

const BODY: CreateGrupoRequest = {
  nrc: '1001',
  cursoId: 11,
  profesorId: 41,
  periodoId: 2,
  aulaId: null,
  cupo: 30,
  modalidad: 'Virtual',
};

const HORARIO: AddHorarioRequest = { dia: 'Lunes', horaInicio: '18:00:00', horaFin: '20:00:00' };

describe('GruposApi', () => {
  let api: GruposApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
    api = TestBed.inject(GruposApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function inContext<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(Injector), fn);
  }

  it('listResource() pide GET /grupos con los filtros, sin los vacíos, y entrega la página', async () => {
    const resource = inContext(() =>
      api.listResource(() => ({
        search: ' 10 ',
        periodoId: 2,
        cursoId: 11,
        profesorId: 41,
        estado: 'EnCurso',
        modalidad: 'Hibrida',
        page: 2,
        pageSize: undefined,
      })),
    );
    TestBed.tick();

    const request = http.expectOne((r) => r.url === `${API}/grupos`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual([
      'cursoId',
      'estado',
      'modalidad',
      'page',
      'periodoId',
      'profesorId',
      'search',
    ]);
    expect(request.request.params.get('search')).toBe('10');
    expect(request.request.params.get('estado')).toBe('EnCurso');
    request.flush(GRUPOS_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(GRUPOS_PAGE);
  });

  it('list() pide GET /grupos con los filtros y devuelve la página', async () => {
    const result = firstValueFrom(api.list({ periodoId: 2, search: ' fot ', pageSize: 10 }));
    const request = http.expectOne((r) => r.url === `${API}/grupos`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.toString()).toBe('periodoId=2&search=fot&pageSize=10');
    request.flush(GRUPOS_PAGE);
    expect(await result).toEqual(GRUPOS_PAGE);
  });

  it('listResource() no pide nada mientras los filtros son undefined', () => {
    const resource = inContext(() => api.listResource(() => undefined));
    TestBed.tick();

    http.expectNone(`${API}/grupos`);
    expect(resource.status()).toBe('idle');
  });

  it('getResource() pide GET /grupos/{id}, y con un id null no pide nada', async () => {
    const resource = inContext(() => api.getResource(() => 61));
    const none = inContext(() => api.getResource(() => null));
    TestBed.tick();

    http.expectOne(`${API}/grupos/61`).flush(GRUPO_DETAIL_ABIERTO);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(GRUPO_DETAIL_ABIERTO);
    expect(none.status()).toBe('idle');
  });

  it('create() envía POST /grupos y update() PUT /grupos/{id}, con el cuerpo', async () => {
    const created = firstValueFrom(api.create(BODY));
    const createRequest = http.expectOne(`${API}/grupos`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(BODY);
    createRequest.flush(GRUPO_DETAIL_ABIERTO, { status: 201, statusText: 'Created' });
    expect(await created).toEqual(GRUPO_DETAIL_ABIERTO);

    const updated = firstValueFrom(api.update(61, BODY));
    const updateRequest = http.expectOne(`${API}/grupos/61`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(BODY);
    updateRequest.flush(GRUPO_DETAIL_ABIERTO);
    expect(await updated).toEqual(GRUPO_DETAIL_ABIERTO);
  });

  it('changeEstado() envía POST /grupos/{id}/estado con el estado nuevo', async () => {
    const result = firstValueFrom(api.changeEstado(61, 'Cancelado'), { defaultValue: undefined });

    const request = http.expectOne(`${API}/grupos/61/estado`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ estado: 'Cancelado' });
    request.flush(null, { status: 204, statusText: 'No Content' });

    await result;
  });

  it('addHorario() envía POST /grupos/{id}/horarios y entrega el detalle del grupo', async () => {
    const result = firstValueFrom(api.addHorario(61, HORARIO));

    const request = http.expectOne(`${API}/grupos/61/horarios`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(HORARIO);
    request.flush(GRUPO_DETAIL_ABIERTO, { status: 201, statusText: 'Created' });

    expect(await result).toEqual(GRUPO_DETAIL_ABIERTO);
  });

  it.each([
    ['delete() envía DELETE /grupos/{id}', () => api.delete(61), `${API}/grupos/61`],
    [
      'removeHorario() envía DELETE /grupos/{id}/horarios/{horarioId}',
      () => api.removeHorario(61, 71),
      `${API}/grupos/61/horarios/71`,
    ],
  ])('%s', async (_, call, url) => {
    const result = firstValueFrom(call(), { defaultValue: undefined });

    const request = http.expectOne(url);
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });

    await result;
  });

  it('estudiantesResource() pide GET /grupos/{id}/estudiantes con los filtros, o nada sin id ni filtros', async () => {
    const id = signal<number | null>(null);
    const filters = signal<EstudiantesGrupoFilters | undefined>({ estado: 'Activa' });
    const resource = inContext(() => api.estudiantesResource(id, filters));
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/estudiantes'));
    expect(resource.status()).toBe('idle');

    id.set(61);
    filters.set({ estado: 'Retirada', search: ' Quesada ', page: 1, pageSize: undefined });
    TestBed.tick();
    const request = http.expectOne((r) => r.url === `${API}/grupos/61/estudiantes`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['estado', 'page', 'search']);
    expect(request.request.params.get('search')).toBe('Quesada');
    request.flush(RETIRADOS_PAGE);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(resource.value()).toEqual(RETIRADOS_PAGE);

    filters.set(undefined);
    TestBed.tick();
    http.expectNone((r) => r.url.endsWith('/estudiantes'));
  });
});

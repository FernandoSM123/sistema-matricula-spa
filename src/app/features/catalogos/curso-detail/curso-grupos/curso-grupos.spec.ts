import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { NavigationEnd, provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import {
  GRUPO_ABIERTO,
  GRUPO_FINALIZADO,
  GRUPO_PLANIFICADO,
  GRUPOS_CURSO_PAGE,
  pageOf,
  PERIODO_VIGENTE,
  PERIODOS_PAGE,
} from '../../../../../testing/catalogos';
import { MATRICULA_ACTIVA } from '../../../../../testing/matriculas';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../../testing/session';
import { normalizeWhitespace } from '../../../../../testing/whitespace';
import { API_URL } from '../../../../api/api-url';
import type { GrupoResponse, MatriculaResponse } from '../../../../api/models';
import type { Page } from '../../../../api/pagination';
import { errorInterceptor } from '../../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../../core/http/token-interceptor';
import { CLOCK } from '../../../../core/session/clock';
import { SESSION_KEY } from '../../../../core/session/session-service';
import { CursoGrupos } from './curso-grupos';

const API = 'http://api.prueba/api/v1';
const GRUPOS_URL = `${API}/cursos/11/grupos`;
const EMPTY: Page<GrupoResponse> = pageOf([]);

let admin = true;
let estudiante = false;

/** El detalle, reducido a la sección: recibe los parámetros de la URL como `CursoDetail`. */
@Component({
  imports: [CursoGrupos],
  template: `<sm-curso-grupos
    [cursoId]="11"
    [isAdmin]="admin"
    [isEstudiante]="estudiante"
    [periodoId]="periodoId()"
    [estado]="estado()"
    [page]="page()"
    [pageSize]="pageSize()"
  />`,
})
class DetailStub {
  protected readonly admin = admin;
  protected readonly estudiante = estudiante;
  readonly periodoId = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();
}

describe('CursoGrupos (V-22, sección "Grupos", RFF-20)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol: 'Administrador', nombre: null }));
    admin = true;
    estudiante = false;
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'cursos/:id', component: DetailStub }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
  });

  afterEach(() => http().verify());

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const url = () => TestBed.inject(Router).url;
  const headers = () =>
    [...page().querySelectorAll('th')].map((th) => normalizeWhitespace(th.textContent ?? '').trim());
  const selects = () =>
    [...page().querySelectorAll('.filters mat-form-field')].map((f) => f.querySelector('mat-label')?.textContent);
  const selected = (label: string) => {
    const field = [...page().querySelectorAll('.filters mat-form-field')].find(
      (f) => f.querySelector('mat-label')?.textContent === label,
    );
    return normalizeWhitespace(field?.querySelector('.mat-mdc-select-value')?.textContent ?? '').trim();
  };
  const gruposRequest = (): TestRequest => http().expectOne((r) => r.url === GRUPOS_URL);

  async function render() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Abre la sección y responde los periodos, el vigente (o su `404`) y los grupos. */
  async function open(
    address = '/cursos/11',
    { grupos = GRUPOS_CURSO_PAGE, vigente = true }: { grupos?: Page<GrupoResponse>; vigente?: boolean } = {},
  ): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(address);
    http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    const vigenteRequest = http().expectOne(`${API}/periodos/vigente`);
    if (vigente) vigenteRequest.flush(PERIODO_VIGENTE);
    else
      vigenteRequest.flush(
        { status: 404, detail: 'No hay periodo vigente.' },
        { status: 404, statusText: 'Not Found' },
      );
    await render();
    const request = gruposRequest();
    request.flush(grupos);
    await render();
    return request;
  }

  /** Las celdas de la fila de un NRC, por el encabezado de su columna. */
  function row(nrc: string): Record<string, string> {
    const tr = [...page().querySelectorAll('tr.mat-mdc-row')].find((r) =>
      [...r.querySelectorAll('td')].some((td) => td.textContent?.trim() === nrc),
    );
    if (!tr) return {};
    const names = headers();
    return Object.fromEntries(
      [...tr.querySelectorAll('td')].map((td, i) => [names[i], normalizeWhitespace(td.textContent ?? '').trim()]),
    );
  }

  async function choose(field: string, option: string) {
    const formField = [...page().querySelectorAll('.filters mat-form-field')].find(
      (f) => f.querySelector('mat-label')?.textContent === field,
    )!;
    formField.querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    harness.detectChanges();
    const item = [...document.querySelectorAll<HTMLElement>('mat-option')].find(
      (o) => normalizeWhitespace(o.textContent ?? '').trim() === option,
    );
    await navigateBy(() => item!.click());
  }

  /** Hace la acción, espera la navegación y responde la consulta nueva de grupos. */
  async function navigateBy(action: () => void, grupos: Page<GrupoResponse> = GRUPOS_CURSO_PAGE) {
    const navigated = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
    action();
    await navigated;
    await render();
    gruposRequest().flush(grupos);
    await render();
  }

  it('el administrador: las columnas, una fila completa y el NRC enlazado al grupo', async () => {
    await open();

    expect(headers()).toEqual(['NRC', 'Periodo', 'Profesor', 'Modalidad', 'Horario', 'Cupos disponibles', 'Estado']);
    const abierto = row(GRUPO_ABIERTO.nrc);
    expect(abierto).toMatchObject({
      NRC: '1004',
      Periodo: '2026-III',
      Profesor: 'Carlos Vargas Solís',
      Modalidad: 'Presencial · B-201',
      'Cupos disponibles': '6 de 18',
      Estado: 'Abierto',
    });
    expect(abierto['Horario']).toContain('Martes y jueves');
    expect(abierto['Horario']).toContain('5:00 p. m. – 7:00 p. m.');
    const link = [...page().querySelectorAll<HTMLAnchorElement>('a')].find((a) => a.textContent?.trim() === '1004');
    expect(link?.getAttribute('href')).toBe('/grupos/31');
  });

  it('sin aula, solo la modalidad; sin bloques, "—"', async () => {
    await open();

    expect(row(GRUPO_FINALIZADO.nrc)['Modalidad']).toBe('Virtual');
    expect(row(GRUPO_FINALIZADO.nrc)['Cupos disponibles']).toBe('0 de 18');
    expect(row(GRUPO_PLANIFICADO.nrc)['Horario']).toBe('—');
  });

  it('sin periodoId empieza en el vigente, marcado "(vigente)"', async () => {
    const request = await open();

    expect(request.request.params.get('periodoId')).toBe('2');
    expect(selected('Periodo')).toBe('2026-III (vigente)');
  });

  it('periodoId=todos: sin periodoId, con "Todos los periodos"', async () => {
    const request = await open('/cursos/11?periodoId=todos');

    expect(request.request.params.has('periodoId')).toBe(false);
    expect(selected('Periodo')).toBe('Todos los periodos');
  });

  it('sin periodo vigente (404): todos los periodos', async () => {
    const request = await open('/cursos/11', { vigente: false });

    expect(request.request.params.has('periodoId')).toBe(false);
    expect(selected('Periodo')).toBe('Todos los periodos');
  });

  it('el administrador: el filtro de estado, que llega a la API', async () => {
    const request = await open('/cursos/11?periodoId=1&estado=Finalizado&page=2&pageSize=10');

    expect(selects()).toEqual(['Periodo', 'Estado']);
    expect(request.request.params.get('periodoId')).toBe('1');
    expect(request.request.params.get('estado')).toBe('Finalizado');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('10');
    expect(selected('Estado')).toBe('Finalizado');
  });

  it('estudiante y profesor: sin Estado ni su filtro, con el subtítulo; el estado de la URL se ignora', async () => {
    admin = false;
    const request = await open('/cursos/11?estado=Cancelado', { grupos: pageOf([GRUPO_ABIERTO]) });

    expect(request.request.params.has('estado')).toBe(false);
    expect(selects()).toEqual(['Periodo']);
    expect(headers()).not.toContain('Estado');
    expect(text('.subtitle')).toBe('Grupos abiertos de este curso.');
  });

  it('vacío en un periodo: "No hay grupos de este curso en 2026-III." con la sugerencia', async () => {
    await open('/cursos/11', { grupos: EMPTY });

    expect(text('sm-content-state .title')).toBe('No hay grupos de este curso en 2026-III.');
    expect(text('sm-content-state .hint')).toBe('Cambie el periodo para ver los grupos de otros periodos.');
  });

  it('vacío en todos los periodos: "Este curso todavía no tiene grupos."', async () => {
    await open('/cursos/11?periodoId=todos', { grupos: EMPTY });

    expect(text('sm-content-state .title')).toBe('Este curso todavía no tiene grupos.');
    expect(page().querySelector('sm-content-state .hint')).toBeNull();
  });

  describe('filtros y paginación en la URL del detalle (RUI-11)', () => {
    it('el periodo se aplica al elegirlo, con la página 1', async () => {
      await open('/cursos/11?page=2');

      await choose('Periodo', 'Todos los periodos');
      expect(url()).toBe('/cursos/11?periodoId=todos');
      await choose('Periodo', '2026-II');
      expect(url()).toBe('/cursos/11?periodoId=1');
    });

    it('el estado se aplica al elegirlo; "Todos" lo quita', async () => {
      await open('/cursos/11?periodoId=3');

      await choose('Estado', 'En curso');
      expect(url()).toBe('/cursos/11?periodoId=3&estado=EnCurso');
      await choose('Estado', 'Todos');
      expect(url()).toBe('/cursos/11?periodoId=3');
    });

    it('la página siguiente conserva los filtros', async () => {
      await open('/cursos/11?periodoId=3', { grupos: { ...GRUPOS_CURSO_PAGE, totalCount: 45 } });
      await navigateBy(() => page().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click());

      expect(url()).toBe('/cursos/11?periodoId=3&page=2');
    });

    it('vacío con el estado: "Limpiar filtros" vuelve al vigente y conserva el tamaño', async () => {
      await open('/cursos/11?periodoId=1&estado=Cancelado&pageSize=50', { grupos: EMPTY });

      expect(text('sm-content-state')).toContain('No hay resultados para los filtros aplicados.');
      const clear = [...page().querySelectorAll<HTMLButtonElement>('button')].find(
        (b) => b.textContent?.trim() === 'Limpiar filtros',
      );
      await navigateBy(() => clear!.click());
      expect(url()).toBe('/cursos/11?pageSize=50');
    });
  });

  describe('el estudiante: "Matricular" y "Ya matriculado" (RFF-30, supuesto 6 de SPEC-15-matricula)', () => {
    beforeEach(() => {
      admin = false;
      estudiante = true;
    });

    /** Abre la sección y responde los periodos, el vigente, sus matrículas activas y los grupos. */
    async function openAsEstudiante(address: string, activas: Page<MatriculaResponse>) {
      harness = await RouterTestingHarness.create(address);
      http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
      http().expectOne(`${API}/periodos/vigente`).flush(PERIODO_VIGENTE);
      await render();
      const request = http().expectOne((r) => r.url === `${API}/me/matriculas`);
      request.flush(activas);
      gruposRequest().flush(pageOf([GRUPO_ABIERTO, { ...GRUPO_ABIERTO, id: 32, nrc: '1005', cuposDisponibles: 0 }]));
      await render();
      return request;
    }

    it('pide sus matrículas activas del periodo elegido; "Matricular" con cupo y "—" sin cupo', async () => {
      const request = await openAsEstudiante('/cursos/11', pageOf([]));

      expect(request.request.params.get('estado')).toBe('Activa');
      expect(request.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
      expect(headers()).toContain('Acciones');
      expect(row('1004')['Acciones']).toBe('Matricular');
      expect(row('1005')['Acciones']).toBe('—');
    });

    it('"Ya matriculado" en el grupo con matrícula activa', async () => {
      await openAsEstudiante('/cursos/11', pageOf([{ ...MATRICULA_ACTIVA, grupoId: GRUPO_ABIERTO.id }]));

      expect(row('1004')['Acciones']).toBe('Ya matriculado');
    });

    it('con "Todos los periodos", sus matrículas activas de todos', async () => {
      const request = await openAsEstudiante('/cursos/11?periodoId=todos', pageOf([]));

      expect(request.request.params.has('periodoId')).toBe(false);
    });
  });

  it('el administrador: sin "Acciones" y sin pedir matrículas', async () => {
    await open();

    expect(headers()).not.toContain('Acciones');
    http().expectNone((r) => r.url === `${API}/me/matriculas`);
  });
});

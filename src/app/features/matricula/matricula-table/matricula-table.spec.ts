import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { OverlayContainer } from '@angular/cdk/overlay';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { NavigationEnd, provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import {
  GRUPO_DESTINO,
  GRUPOS_ING_101_PAGE,
  MATRICULA_ACTIVA,
  MATRICULA_CAMBIO_GRUPO,
  MATRICULA_CANCELACION,
  MATRICULAS_ACTUALES_PAGE,
  MATRICULAS_PAGE,
  pageOf,
  PERIODO_VIGENTE,
  PERIODOS_PAGE,
} from '../../../../testing/matriculas';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { MatriculaResponse, PeriodoResponse } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { MatriculaTable, MatriculaTableActions } from './matricula-table';

const API = 'http://api.prueba/api/v1';
const ME_URL = `${API}/me/matriculas`;
const EMPTY: Page<MatriculaResponse> = pageOf([]);

let actions: MatriculaTableActions = 'historial';
let estudianteId: number | null = null;
let vigente: PeriodoResponse | null = PERIODO_VIGENTE;
let nuevaId: number | null = null;
let notified: string[] = [];

/** La vista, reducida a la lista: recibe los parámetros de la URL y los pasa, como `MyMatriculas`. */
@Component({
  imports: [MatriculaTable],
  template: `<sm-matricula-table
    [actions]="actions"
    [estudianteId]="estudianteId"
    estudianteNombre="María Fernanda"
    [vigente]="vigente"
    [nuevaId]="nuevaId"
    [search]="search()"
    [periodoId]="periodoId()"
    [estado]="estado()"
    [page]="page()"
    [pageSize]="pageSize()"
  />`,
})
class ViewStub {
  protected readonly actions = actions;
  protected readonly estudianteId = estudianteId;
  protected readonly vigente = vigente;
  protected readonly nuevaId = nuevaId;
  readonly search = input<string>();
  readonly periodoId = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();
}

describe('MatriculaTable (V-31, pestaña "Matrículas" de V-16, RFF-32, RFF-35)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, nombre: null }));
    actions = 'historial';
    estudianteId = null;
    vigente = PERIODO_VIGENTE;
    nuevaId = null;
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'matriculas', component: ViewStub }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: NotificationService, useValue: { success: (m: string) => notified.push(m) } },
      ],
    });
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const url = () => TestBed.inject(Router).url;
  const headers = () =>
    [...page().querySelectorAll('th')].map((th) => normalizeWhitespace(th.textContent ?? '').trim());
  const fields = () => [...page().querySelectorAll('sm-filter-bar mat-form-field')];
  const labels = () => fields().map((f) => f.querySelector('mat-label')?.textContent);
  const selected = (label: string) => {
    const field = fields().find((f) => f.querySelector('mat-label')?.textContent === label);
    return normalizeWhitespace(field?.querySelector('.mat-mdc-select-value')?.textContent ?? '').trim();
  };
  const listRequest = (listUrl = ME_URL): TestRequest => http().expectOne((r) => r.url === listUrl);

  async function render() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /**
   * Abre la lista y responde el vigente (en `'admin'`, que lo pide la lista; COR-SPA-02 C-03), los
   * periodos (en el historial) y las matrículas.
   */
  async function open(
    address = '/matriculas',
    { matriculas = MATRICULAS_PAGE, listUrl = ME_URL }: { matriculas?: Page<MatriculaResponse>; listUrl?: string } = {},
  ): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(address);
    if (actions === 'admin') {
      const request = http().expectOne(`${API}/periodos/vigente`);
      if (vigente) request.flush(vigente);
      else request.flush({ status: 404, detail: 'No hay periodo vigente.' }, { status: 404, statusText: 'Not Found' });
    }
    if (actions !== 'actuales') http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    await render();
    const request = listRequest(listUrl);
    request.flush(matriculas);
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

  /** Abre el menú de la primera fila y devuelve sus opciones. */
  function openMenu(): HTMLElement[] {
    page().querySelector<HTMLButtonElement>('.row-menu')!.click();
    harness.detectChanges();
    return [...document.querySelectorAll<HTMLElement>('.mat-mdc-menu-item')];
  }

  async function choose(field: string, option: string, next: Page<MatriculaResponse> = MATRICULAS_PAGE) {
    const formField = fields().find((f) => f.querySelector('mat-label')?.textContent === field)!;
    formField.querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    harness.detectChanges();
    const item = [...document.querySelectorAll<HTMLElement>('mat-option')].find(
      (o) => normalizeWhitespace(o.textContent ?? '').trim() === option,
    );
    const navigated = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
    item!.click();
    await navigated;
    await render();
    listRequest().flush(next);
    await render();
  }

  describe('"Actuales"', () => {
    beforeEach(() => (actions = 'actuales'));

    it('pide las activas del vigente, sin filtros ni periodos, con sus columnas', async () => {
      const request = await open('/matriculas', { matriculas: MATRICULAS_ACTUALES_PAGE });

      expect(request.request.params.get('estado')).toBe('Activa');
      expect(request.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
      expect(page().querySelector('sm-filter-bar')).toBeNull();
      expect(headers()).toEqual([
        'Curso',
        'NRC',
        'Profesor',
        'Modalidad',
        'Estado del grupo',
        'Matriculado el',
        'Acciones',
      ]);
      expect(row('1001')).toMatchObject({
        Curso: 'ING-101 · Inglés conversacional I',
        Profesor: 'Laura Jiménez Mora',
        Modalidad: 'Presencial',
        'Estado del grupo': 'Abierto',
        'Matriculado el': '10/11/2026',
      });
    });

    it('la página de la URL llega a la API', async () => {
      const request = await open('/matriculas?page=2&pageSize=10', { matriculas: MATRICULAS_ACTUALES_PAGE });

      expect(request.request.params.get('page')).toBe('2');
      expect(request.request.params.get('pageSize')).toBe('10');
    });

    it('la matrícula recién registrada lleva la marca "Nueva" (supuesto 5)', async () => {
      nuevaId = MATRICULA_ACTIVA.id;
      await open('/matriculas', { matriculas: MATRICULAS_ACTUALES_PAGE });

      expect(row('1001')['Curso']).toBe('ING-101 · Inglés conversacional I Nueva');
      expect(row('1004')['Curso']).toBe('EXC-110 · Excel para la oficina');
    });

    it('vacío: "No tiene matrículas en el periodo 2026-III." y la oferta', async () => {
      await open('/matriculas', { matriculas: EMPTY });

      expect(text('sm-content-state .title')).toBe('No tiene matrículas en el periodo 2026-III.');
      expect(page().querySelector('sm-content-state a')?.getAttribute('href')).toBe('/oferta');
    });

    it('sin vigente, no pide nada', async () => {
      vigente = null;
      harness = await RouterTestingHarness.create('/matriculas');
      await render();

      http().expectNone((r) => r.url === ME_URL);
    });

    it('el menú de la fila: "Ver grupo" (abre V-30), "Cambiar de grupo" y "Retirarme"', async () => {
      await open('/matriculas', { matriculas: MATRICULAS_ACTUALES_PAGE });

      const items = openMenu();
      expect(items.map((i) => i.textContent?.trim())).toEqual(['Ver grupo', 'Cambiar de grupo', 'Retirarme']);
      expect(items[0].getAttribute('href')).toBe(`/grupos/${MATRICULA_ACTIVA.grupoId}`);
    });

    it('"Retirarme" (RFF-33): confirma, retira, avisa y recarga la lista', async () => {
      await open('/matriculas', { matriculas: MATRICULAS_ACTUALES_PAGE });

      openMenu()
        .find((i) => i.textContent?.trim() === 'Retirarme')!
        .click();
      await render();
      const overlay = TestBed.inject(OverlayContainer).getContainerElement();
      expect(overlay.querySelector('sm-confirm-dialog h2')?.textContent).toBe('¿Retirarse de ING-101, grupo 1001?');
      [...overlay.querySelectorAll<HTMLButtonElement>('sm-confirm-dialog button')]
        .find((b) => b.textContent?.trim() === 'Retirarme')!
        .click();
      http()
        .expectOne({ method: 'POST', url: `${API}/matriculas/${MATRICULA_ACTIVA.id}/retiro` })
        .flush(null, { status: 204, statusText: 'No Content' });
      await render();

      expect(notified).toEqual(['Se retiró del grupo 1001']);
      listRequest().flush(pageOf([MATRICULAS_ACTUALES_PAGE.items[1]]));
      await render();
      expect(page().querySelectorAll('tr.mat-mdc-row')).toHaveLength(1);
    });
  });

  describe('"Cambiar de grupo" en "Actuales" (RFF-34)', () => {
    beforeEach(() => (actions = 'actuales'));

    it('abre V-33 sobre la matrícula; con el cambio, avisa y recarga la lista', async () => {
      await open('/matriculas', { matriculas: MATRICULAS_ACTUALES_PAGE });

      openMenu()
        .find((i) => i.textContent?.trim() === 'Cambiar de grupo')!
        .click();
      await render();
      const overlay = TestBed.inject(OverlayContainer).getContainerElement();
      expect(overlay.querySelector('sm-change-grupo-dialog h2')?.textContent?.trim()).toBe(
        'Cambiar de grupo en ING-101 · Inglés conversacional I',
      );
      http()
        .expectOne((r) => r.url === `${API}/cursos/${MATRICULA_ACTIVA.cursoId}/grupos`)
        .flush(GRUPOS_ING_101_PAGE);
      await render();
      overlay.querySelector<HTMLInputElement>('mat-radio-button input')!.click();
      await render();
      overlay.querySelector<HTMLButtonElement>('sm-submit-button button')!.click();
      http()
        .expectOne({ method: 'POST', url: `${API}/matriculas/${MATRICULA_ACTIVA.id}/cambio-grupo` })
        .flush({ ...MATRICULA_ACTIVA, id: 310, grupoId: GRUPO_DESTINO.id, nrc: '1008' });
      await render();

      expect(notified).toEqual(['Cambio al grupo 1008 realizado']);
      listRequest().flush(MATRICULAS_ACTUALES_PAGE);
      await render();
    });

    it('cancelar no cambia nada ni recarga', async () => {
      await open('/matriculas', { matriculas: MATRICULAS_ACTUALES_PAGE });

      openMenu()
        .find((i) => i.textContent?.trim() === 'Cambiar de grupo')!
        .click();
      await render();
      http()
        .expectOne((r) => r.url === `${API}/cursos/${MATRICULA_ACTIVA.cursoId}/grupos`)
        .flush(GRUPOS_ING_101_PAGE);
      await render();
      const overlay = TestBed.inject(OverlayContainer).getContainerElement();
      [...overlay.querySelectorAll<HTMLButtonElement>('sm-change-grupo-dialog button')]
        .find((b) => b.textContent?.trim() === 'Cancelar')!
        .click();
      await render();

      expect(notified).toEqual([]);
      http().expectNone((r) => r.url === `${API}/me/matriculas`);
    });
  });

  describe('"Historial"', () => {
    it('empieza en el vigente, marcado "(vigente)" (COR-SPA-02 C-03)', async () => {
      const request = await open();

      expect(request.request.params.keys().sort()).toEqual(['page', 'pageSize', 'periodoId']);
      expect(request.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
      expect(selected('Periodo')).toBe('2026-III (vigente)');
      // El periodo no cuenta como filtro: "Limpiar filtros" queda deshabilitado.
      expect(page().querySelector<HTMLButtonElement>('sm-filter-bar .clear')?.disabled).toBe(true);
    });

    it('sin vigente, todos los periodos', async () => {
      vigente = null;
      const request = await open();

      expect(request.request.params.keys().sort()).toEqual(['page', 'pageSize']);
      expect(selected('Periodo')).toBe('Todos los periodos');
    });

    it('con "Todos los periodos", pide todas; las columnas, la matrícula y el retiro', async () => {
      const request = await open('/matriculas?periodoId=todos');

      expect(request.request.params.keys().sort()).toEqual(['page', 'pageSize']);
      expect(labels()).toEqual(['Buscar', 'Periodo', 'Estado']);
      expect(selected('Periodo')).toBe('Todos los periodos');
      expect(headers()).toEqual([
        'Curso',
        'NRC',
        'Periodo',
        'Profesor',
        'Estado del grupo',
        'Matrícula',
        'Retiro',
        'Acciones',
      ]);
      expect(row('1001')).toMatchObject({ Periodo: '2026-III', Matrícula: 'Activa 10/11/2026', Retiro: '—' });
      expect(row(MATRICULA_CAMBIO_GRUPO.nrc)).toMatchObject({
        Matrícula: 'Retirada 10/11/2026',
        Retiro: '19/11/2026 · Cambio de grupo',
      });
      expect(row(MATRICULA_CANCELACION.nrc)).toMatchObject({
        Periodo: '2026-II',
        'Estado del grupo': 'Cancelado',
        Retiro: '05/08/2026 · Cancelación del grupo',
      });
    });

    it('solo "Ver grupo" en el menú de la fila', async () => {
      await open();

      expect(openMenu().map((i) => i.textContent?.trim())).toEqual(['Ver grupo']);
    });

    it('los filtros de la URL llegan a la API con los nombres de la API', async () => {
      const request = await open('/matriculas?search=ING&periodoId=1&estado=Retirada&page=2&pageSize=50');

      expect(request.request.params.get('search')).toBe('ING');
      expect(request.request.params.get('periodoId')).toBe('1');
      expect(request.request.params.get('estado')).toBe('Retirada');
      expect(request.request.params.get('page')).toBe('2');
      expect(request.request.params.get('pageSize')).toBe('50');
      expect(selected('Periodo')).toBe('2026-II');
      expect(selected('Estado')).toBe('Retirada');
    });

    it('vacío en un periodo: "No tiene matrículas en el periodo…" y "Ver todos los periodos"', async () => {
      await open('/matriculas', { matriculas: EMPTY });

      expect(text('sm-content-state .title')).toBe('No tiene matrículas en el periodo 2026-III.');
      const all = page().querySelector<HTMLButtonElement>('sm-content-state button');
      expect(all?.textContent?.trim()).toBe('Ver todos los periodos');
      all!.click();
      await render();
      expect(url()).toBe('/matriculas?periodoId=todos');
      listRequest().flush(MATRICULAS_PAGE);
      await render();
    });

    it('vacío con "Todos los periodos": "Todavía no tiene matrículas." y la oferta', async () => {
      await open('/matriculas?periodoId=todos', { matriculas: EMPTY });

      expect(text('sm-content-state .title')).toBe('Todavía no tiene matrículas.');
      expect(page().querySelector('sm-content-state a')?.getAttribute('href')).toBe('/oferta');
    });

    it('vacío con filtros: el de RUI-13, con "Limpiar filtros"', async () => {
      await open('/matriculas?estado=Retirada', { matriculas: EMPTY });

      expect(text('sm-content-state .title')).toBe('No hay resultados para los filtros aplicados.');
    });

    it('los filtros conservan los demás parámetros de la vista (la pestaña) y vuelven a la página 1', async () => {
      await open('/matriculas?pestana=historial&page=2');

      await choose('Estado', 'Retirada');
      expect(url()).toBe('/matriculas?pestana=historial&estado=Retirada');
      await choose('Periodo', '2026-II');
      expect(url()).toBe('/matriculas?pestana=historial&estado=Retirada&periodoId=1');
      await choose('Periodo', 'Todos los periodos');
      expect(url()).toBe('/matriculas?pestana=historial&estado=Retirada&periodoId=todos');
    });
  });

  describe('administrador (pestaña "Matrículas" de V-16)', () => {
    beforeEach(() => {
      actions = 'admin';
      estudianteId = 21;
    });

    it('pide las matrículas del estudiante, no las de la sesión', async () => {
      await open('/matriculas', { listUrl: `${API}/estudiantes/21/matriculas` });

      http().expectNone((r) => r.url === ME_URL);
      expect(row('1001')['Retiro']).toBe('—');
    });

    it('el menú: en las activas, "Ver grupo", "Cambiar de grupo" y "Retirar"; en las retiradas, solo "Ver grupo"', async () => {
      await open('/matriculas', { listUrl: `${API}/estudiantes/21/matriculas` });

      expect(openMenu().map((i) => i.textContent?.trim())).toEqual(['Ver grupo', 'Cambiar de grupo', 'Retirar']);
      document.querySelector<HTMLElement>('.cdk-overlay-backdrop')?.click();
      await render();
      const retirada = [...page().querySelectorAll<HTMLButtonElement>('.row-menu')].find((b) =>
        b.getAttribute('aria-label')?.endsWith(MATRICULA_CAMBIO_GRUPO.nrc),
      )!;
      retirada.click();
      harness.detectChanges();
      expect([...document.querySelectorAll('.mat-mdc-menu-item')].map((i) => i.textContent?.trim())).toEqual([
        'Ver grupo',
      ]);
    });

    it('"Retirar" (contexto de V-16): el título con el nombre, retira, avisa y recarga', async () => {
      await open('/matriculas', { listUrl: `${API}/estudiantes/21/matriculas` });

      openMenu()
        .find((i) => i.textContent?.trim() === 'Retirar')!
        .click();
      await render();
      const overlay = TestBed.inject(OverlayContainer).getContainerElement();
      expect(overlay.querySelector('sm-confirm-dialog h2')?.textContent).toBe(
        '¿Retirar a María Fernanda de ING-101, grupo 1001?',
      );
      [...overlay.querySelectorAll<HTMLButtonElement>('sm-confirm-dialog button')]
        .find((b) => b.textContent?.trim() === 'Retirar')!
        .click();
      http()
        .expectOne({ method: 'POST', url: `${API}/matriculas/${MATRICULA_ACTIVA.id}/retiro` })
        .flush(null, { status: 204, statusText: 'No Content' });
      await render();

      expect(notified).toEqual(['Matrícula del grupo 1001 retirada']);
      listRequest(`${API}/estudiantes/21/matriculas`).flush(MATRICULAS_PAGE);
      await render();
    });

    it('pide el vigente y empieza en él, marcado "(vigente)" (COR-SPA-02 C-03)', async () => {
      const request = await open('/matriculas', { listUrl: `${API}/estudiantes/21/matriculas` });

      expect(request.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
      expect(selected('Periodo')).toBe('2026-III (vigente)');
    });

    it('vacío en un periodo: "Este estudiante no tiene matrículas en el periodo…"', async () => {
      await open('/matriculas', { listUrl: `${API}/estudiantes/21/matriculas`, matriculas: EMPTY });

      expect(text('sm-content-state .title')).toBe('Este estudiante no tiene matrículas en el periodo 2026-III.');
      expect(page().querySelector('sm-content-state button')?.textContent?.trim()).toBe('Ver todos los periodos');
    });

    it('vacío con "Todos los periodos": "Este estudiante todavía no tiene matrículas."', async () => {
      await open('/matriculas?periodoId=todos', {
        listUrl: `${API}/estudiantes/21/matriculas`,
        matriculas: EMPTY,
      });

      expect(text('sm-content-state .title')).toBe('Este estudiante todavía no tiene matrículas.');
      expect(page().querySelector('sm-content-state a')).toBeNull();
    });
  });
});

import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { NavigationEnd, provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import {
  CURSO_ACTIVO,
  CURSO_INACTIVO,
  CURSOS_PAGE,
  GRUPO_DETAIL_ABIERTO,
  GRUPO_DETAIL_CANCELADO,
  GRUPO_DETAIL_NUEVO,
  GRUPO_DETAIL_VIRTUAL,
  GRUPOS_PAGE,
  pageOf,
  PERIODO_PASADO,
  PERIODO_VIGENTE,
  PERIODOS_PAGE,
  PROFESOR_ACTIVO,
  PROFESORES_PAGE,
} from '../../../../testing/grupos';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { GrupoResponse } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { GrupoList } from './grupo-list';

const API = 'http://api.prueba/api/v1';
const EMPTY: Page<GrupoResponse> = pageOf([]);
const NOT_FOUND = { status: 404, statusText: 'Not Found' };

describe('GrupoList (V-28, RFF-23)', () => {
  let harness: RouterTestingHarness;
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    notified = [];
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol: 'Administrador', nombre: null }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'grupos', component: GrupoList }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: NotificationService, useValue: { success: (m: string) => notified.push(m) } },
      ],
    });
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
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
  const gruposRequest = (): TestRequest => http().expectOne((r) => r.url === `${API}/grupos`);
  const field = (label: string) =>
    [...page().querySelectorAll('sm-filter-bar mat-form-field')].find(
      (f) => f.querySelector('mat-label')?.textContent?.trim() === label,
    )!;
  const selected = (label: string) =>
    normalizeWhitespace(field(label).querySelector('.mat-mdc-select-value')?.textContent ?? '').trim();
  const searchInput = (label: string) => field(label).querySelector<HTMLInputElement>('input')!;
  const button = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label);
  const links = (label: string) =>
    [...page().querySelectorAll<HTMLAnchorElement>('a')].filter((a) => a.textContent?.trim() === label);

  async function render() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Abre la vista y responde los periodos, el vigente (o su `404`) y los grupos. */
  async function open(
    address = '/grupos',
    { grupos = GRUPOS_PAGE, vigente = true }: { grupos?: Page<GrupoResponse>; vigente?: boolean } = {},
  ): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(address);
    http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    const vigenteRequest = http().expectOne(`${API}/periodos/vigente`);
    if (vigente) vigenteRequest.flush(PERIODO_VIGENTE);
    else vigenteRequest.flush({ status: 404, detail: 'No hay periodo vigente.' }, NOT_FOUND);
    await render();
    const request = gruposRequest();
    request.flush(grupos);
    await render();
    return request;
  }

  /** Hace la acción, espera la navegación y responde la consulta nueva de grupos. */
  async function navigateBy(action: () => void, grupos: Page<GrupoResponse> = GRUPOS_PAGE): Promise<TestRequest> {
    const navigated = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
    action();
    await navigated;
    await render();
    const request = gruposRequest();
    request.flush(grupos);
    await render();
    return request;
  }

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

  async function rowActions(nrc: string): Promise<string[]> {
    const tr = [...page().querySelectorAll('tr.mat-mdc-row')].find((r) =>
      [...r.querySelectorAll('td')].some((td) => td.textContent?.trim() === nrc),
    )!;
    tr.querySelector<HTMLButtonElement>('.row-menu')!.click();
    await render();
    const items = [...overlay.querySelectorAll<HTMLElement>('[mat-menu-item]')];
    const labels = items.map((item) =>
      [
        item.textContent?.trim(),
        item.getAttribute('href') ?? '',
        item.hasAttribute('disabled') ? '(deshabilitada)' : '',
      ]
        .filter(Boolean)
        .join(' '),
    );
    overlay
      .querySelector('[role="menu"]')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    await render();
    return labels;
  }

  async function choose(label: string, option: string) {
    field(label).querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    harness.detectChanges();
    const item = [...document.querySelectorAll<HTMLElement>('mat-option')].find(
      (o) => normalizeWhitespace(o.textContent ?? '').trim() === option,
    );
    return navigateBy(() => item!.click());
  }

  /** Escribe en un filtro con búsqueda y presiona Enter. */
  async function searchFor(label: string, value: string) {
    const input = searchInput(label);
    input.focus();
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await render();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await render();
  }

  it('una fila completa, una virtual sin aula, el encabezado y "Registrar grupo"', async () => {
    await open();

    expect(text('h1')).toBe('Grupos');
    expect(text('.breadcrumb')).toBe('Académico');
    expect(links('Registrar grupo')[0]?.getAttribute('href')).toBe('/grupos/nuevo');
    expect(headers()).toEqual([
      'NRC',
      'Curso',
      'Profesor',
      'Periodo',
      'Modalidad',
      'Aula',
      'Cupos',
      'Estado',
      'Acciones',
    ]);
    expect(row(GRUPO_DETAIL_ABIERTO.nrc)).toMatchObject({
      NRC: '1001',
      Curso: 'EXC-110 · Excel para la oficina',
      Profesor: 'Laura Jiménez Mora',
      Periodo: '2026-III',
      Modalidad: 'Presencial',
      Aula: 'B-201',
      Cupos: '18 de 25',
      Estado: 'Abierto',
    });
    expect(row(GRUPO_DETAIL_VIRTUAL.nrc)).toMatchObject({ Modalidad: 'Virtual', Aula: '—', Cupos: '30 de 30' });
    expect(page().querySelectorAll('td.primary a')).toHaveLength(0);
  });

  it('el menú: todas las acciones del administrador según el estado (decisión 1)', async () => {
    await open();

    expect(await rowActions(GRUPO_DETAIL_ABIERTO.nrc)).toEqual([
      'Ver detalle /grupos/61',
      'Editar /grupos/61/editar',
      'Cerrar grupo',
      'Cancelar grupo',
      'Eliminar',
    ]);
    expect(await rowActions(GRUPO_DETAIL_NUEVO.nrc)).toEqual([
      'Ver detalle /grupos/62',
      'Editar /grupos/62/editar',
      'Abrir grupo (deshabilitada)',
      'Cancelar grupo',
      'Eliminar',
    ]);
    expect(await rowActions(GRUPO_DETAIL_CANCELADO.nrc)).toEqual(['Ver detalle /grupos/67', 'Eliminar']);
  });

  it('el menú: cada acción con su ícono, Eliminar al final y en rojo', async () => {
    await open();
    const tr = [...page().querySelectorAll('tr.mat-mdc-row')].find((r) => r.textContent?.includes('1001'))!;
    tr.querySelector<HTMLButtonElement>('.row-menu')!.click();
    await render();

    const items = [...overlay.querySelectorAll<HTMLElement>('[mat-menu-item]')];
    expect(items.map((i) => i.querySelector('mat-icon')?.getAttribute('data-mat-icon-name'))).toEqual([
      'visibility',
      'edit',
      'lock',
      'cancel',
      'delete',
    ]);
    expect(items.at(-1)?.classList.contains('danger')).toBe(true);
    overlay
      .querySelector('[role="menu"]')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    await render();
  });

  it('después de una acción del menú, el listado se recarga', async () => {
    await open();
    const tr = [...page().querySelectorAll('tr.mat-mdc-row')].find((r) => r.textContent?.includes('1001'))!;
    tr.querySelector<HTMLButtonElement>('.row-menu')!.click();
    await render();
    [...overlay.querySelectorAll<HTMLElement>('[mat-menu-item]')]
      .find((i) => i.textContent?.trim() === 'Cerrar grupo')!
      .click();
    await render();
    [...overlay.querySelectorAll<HTMLButtonElement>('sm-confirm-dialog button')]
      .find((b) => b.textContent?.trim() === 'Cerrar grupo')!
      .click();
    http()
      .expectOne(`${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}/estado`)
      .flush(null, { status: 204, statusText: 'No Content' });
    await render();

    gruposRequest().flush(GRUPOS_PAGE);
    await render();
    expect(notified).toEqual(['Grupo cerrado']);
  });

  it('sin periodo en la URL, el vigente, sin aviso', async () => {
    const request = await open();

    expect(request.request.params.get('periodoId')).toBe('2');
    expect(selected('Periodo')).toBe('2026-III (vigente)');
    expect(page().querySelector('sm-banner')).toBeNull();
  });

  it('sin vigente, todos los periodos con el aviso', async () => {
    const request = await open('/grupos', { vigente: false });

    expect(request.request.params.has('periodoId')).toBe(false);
    expect(selected('Periodo')).toBe('Todos los periodos');
    expect(text('sm-banner')).toBe('No hay un periodo vigente. Se muestran los grupos de todos los periodos.');
  });

  it('con un periodo en la URL ("Ver grupos" de V-23), ese periodo', async () => {
    const request = await open(`/grupos?periodoId=${PERIODO_PASADO.id}`);

    expect(request.request.params.get('periodoId')).toBe('1');
    expect(selected('Periodo')).toBe('2026-II');
  });

  describe('cada filtro navega con su parámetro y vuelve a la página 1', () => {
    it('periodo', async () => {
      await open('/grupos?page=2');
      const request = await choose('Periodo', 'Todos los periodos');
      expect(url()).toBe('/grupos?periodoId=todos');
      expect(request.request.params.has('periodoId')).toBe(false);
    });

    it('estado', async () => {
      await open('/grupos?page=2');
      const request = await choose('Estado', 'En curso');
      expect(url()).toBe('/grupos?estado=EnCurso');
      expect(request.request.params.get('estado')).toBe('EnCurso');
    });

    it('modalidad', async () => {
      await open('/grupos?page=2');
      await choose('Modalidad', 'Híbrida');
      expect(url()).toBe('/grupos?modalidad=Hibrida');
    });

    it('NRC', async () => {
      await open('/grupos?page=2');
      const input = page().querySelector<HTMLInputElement>('sm-filter-bar input')!;
      input.value = '1001';
      input.dispatchEvent(new Event('input'));
      const request = await navigateBy(() =>
        page().querySelector<HTMLButtonElement>('sm-filter-bar button[aria-label="Buscar"]')!.click(),
      );
      expect(url()).toBe('/grupos?search=1001');
      expect(request.request.params.get('search')).toBe('1001');
    });
  });

  describe('curso y profesor (decisión 3)', () => {
    it('buscan al presionar Enter, con los inactivos, y elegir una coincidencia aplica el filtro', async () => {
      await open('/grupos?page=2');

      await searchFor('Curso', 'exc');
      const search = http().expectOne((r) => r.url === `${API}/cursos`);
      expect(search.request.params.toString()).toBe('pageSize=10&incluirInactivos=true&search=exc');
      search.flush(CURSOS_PAGE);
      await render();
      const options = [...document.querySelectorAll<HTMLElement>('mat-option')];
      expect(options.map((o) => o.querySelector('.option-text')?.textContent?.trim())).toEqual([
        'EXC-110 · Excel para la oficina',
        `${CURSO_INACTIVO.codigo} · ${CURSO_INACTIVO.nombre}`,
      ]);
      expect(options[1].textContent).toContain('Inactivo');

      const request = await navigateBy(() => options[0].click());
      expect(url()).toBe(`/grupos?cursoId=${CURSO_ACTIVO.id}`);
      expect(request.request.params.get('cursoId')).toBe(String(CURSO_ACTIVO.id));
      // La vista pide el curso por su id, como al recargar; el campo sigue con el texto elegido.
      http().expectOne(`${API}/cursos/${CURSO_ACTIVO.id}`).flush(CURSO_ACTIVO);
      await render();
      expect(searchInput('Curso').value).toBe('EXC-110 · Excel para la oficina');
    });

    it('la "x" quita el filtro', async () => {
      await open(`/grupos?profesorId=${PROFESOR_ACTIVO.id}`);
      http().expectOne(`${API}/profesores/${PROFESOR_ACTIVO.id}`).flush(PROFESOR_ACTIVO);
      await render();

      await navigateBy(() => field('Profesor').querySelector<HTMLButtonElement>('button')!.click());
      expect(url()).toBe('/grupos');
      expect(searchInput('Profesor').value).toBe('');
    });

    it('con su id en la URL, muestran el nombre pedido por id', async () => {
      const request = await open(`/grupos?cursoId=${CURSO_ACTIVO.id}&profesorId=${PROFESOR_ACTIVO.id}`);
      http().expectOne(`${API}/cursos/${CURSO_ACTIVO.id}`).flush(CURSO_ACTIVO);
      http().expectOne(`${API}/profesores/${PROFESOR_ACTIVO.id}`).flush(PROFESOR_ACTIVO);
      await render();

      expect(request.request.params.get('cursoId')).toBe(String(CURSO_ACTIVO.id));
      expect(request.request.params.get('profesorId')).toBe(String(PROFESOR_ACTIVO.id));
      expect(searchInput('Curso').value).toBe('EXC-110 · Excel para la oficina');
      expect(searchInput('Profesor').value).toBe('Laura Jiménez Mora');
    });

    it('un id que no existe se quita del filtro, sin dejar la dirección vieja', async () => {
      await open('/grupos?profesorId=999');
      const navigated = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
      http().expectOne(`${API}/profesores/999`).flush({ status: 404, detail: 'No existe.' }, NOT_FOUND);
      await navigated;
      await render();
      gruposRequest().flush(GRUPOS_PAGE);
      await render();

      expect(url()).toBe('/grupos');
      expect(searchInput('Profesor').value).toBe('');
    });
  });

  describe('los vacíos (RUI-13)', () => {
    it('sin filtros, en el periodo vigente: "No hay grupos en el periodo 2026-III." y "Registrar grupo"', async () => {
      await open('/grupos', { grupos: EMPTY });
      expect(text('.empty .title')).toBe('No hay grupos en el periodo 2026-III.');
      expect(links('Registrar grupo').map((a) => a.getAttribute('href'))).toEqual(['/grupos/nuevo', '/grupos/nuevo']);
    });

    it('con todos los periodos: "No hay grupos registrados."', async () => {
      await open('/grupos?periodoId=todos', { grupos: EMPTY });
      expect(text('.empty .title')).toBe('No hay grupos registrados.');
    });

    it('con filtros: "Limpiar filtros" los quita y conserva el periodo', async () => {
      await open(`/grupos?periodoId=${PERIODO_PASADO.id}&estado=Cerrado&modalidad=Virtual&page=2`, { grupos: EMPTY });
      expect(page().textContent).toContain('No hay resultados para los filtros aplicados.');

      await navigateBy(() => button('Limpiar filtros')!.click());
      expect(url()).toBe(`/grupos?periodoId=${PERIODO_PASADO.id}`);
    });
  });

  it('la búsqueda de profesores pide los inactivos y marca los inactivos', async () => {
    await open();
    await searchFor('Profesor', 'laura');
    const search = http().expectOne((r) => r.url === `${API}/profesores`);
    expect(search.request.params.get('incluirInactivos')).toBe('true');
    search.flush(PROFESORES_PAGE);
    await render();
    const options = [...document.querySelectorAll<HTMLElement>('mat-option')].map((o) =>
      normalizeWhitespace(o.textContent ?? '').trim(),
    );
    expect(options[0]).toBe('Laura Jiménez Mora');
    expect(options[1]).toContain('Inactivo');
  });
});

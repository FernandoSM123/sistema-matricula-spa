import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { NavigationEnd, provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import { CURSO_ACTIVO, CURSO_INACTIVO, CURSOS_PAGE, pageOf } from '../../../../testing/catalogos';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { CursoResponse, Rol } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { CursoList } from './curso-list';

const API = 'http://api.prueba/api/v1';
const EMPTY: Page<CursoResponse> = pageOf([]);

describe('CursoList (V-20, RFF-18)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'cursos', component: CursoList }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
    signIn('Administrador');
  });

  afterEach(() => http().verify());

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const url = () => TestBed.inject(Router).url;
  const headers = () =>
    [...page().querySelectorAll('th')].map((th) => normalizeWhitespace(th.textContent ?? '').trim());
  const button = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label);
  const links = (label: string) =>
    [...page().querySelectorAll<HTMLAnchorElement>('a')].filter((a) => a.textContent?.trim() === label);

  function signIn(rol: Rol) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol, nombre: null }));
  }

  const cursosRequest = (): TestRequest => http().expectOne((r) => r.url === `${API}/cursos`);

  async function render() {
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  async function open(address = '/cursos', cursos: Page<CursoResponse> = CURSOS_PAGE): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(address);
    const request = cursosRequest();
    request.flush(cursos);
    await render();
    return request;
  }

  /** Las celdas de la fila de un código, por el encabezado de su columna. */
  function row(codigo: string): Record<string, string> {
    const tr = [...page().querySelectorAll('tr.mat-mdc-row')].find((r) =>
      [...r.querySelectorAll('td')].some((td) => td.textContent?.trim() === codigo),
    );
    if (!tr) return {};
    const names = headers();
    return Object.fromEntries(
      [...tr.querySelectorAll('td')].map((td, i) => [names[i], normalizeWhitespace(td.textContent ?? '').trim()]),
    );
  }

  /** Hace la acción, espera la navegación y responde la consulta nueva. */
  async function navigateBy(action: () => void, cursos: Page<CursoResponse> = CURSOS_PAGE) {
    const navigated = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
    action();
    await navigated;
    TestBed.tick();
    cursosRequest().flush(cursos);
    await render();
  }

  it('el administrador: una fila completa, con el nombre enlazado al detalle y el estado', async () => {
    await open();

    expect(text('h1')).toBe('Cursos');
    expect(text('.breadcrumb')).toBe('Académico');
    expect(row(CURSO_ACTIVO.codigo)).toEqual({
      Código: 'EXC-110',
      Nombre: 'Excel para la oficina',
      Nivel: 'Básico',
      Duración: '32 horas',
      Costo: '₡35 000,00',
      Estado: 'Activo',
    });
    expect(row(CURSO_INACTIVO.codigo)['Estado']).toBe('Inactivo');
    expect(links('Excel para la oficina')[0].getAttribute('href')).toBe('/cursos/11');
  });

  it('el administrador: "Registrar curso" y "Incluir inactivos"', async () => {
    await open();

    expect(links('Registrar curso').map((a) => a.getAttribute('href'))).toEqual(['/cursos/nuevo']);
    expect(page().querySelector('sm-filter-bar mat-checkbox')).not.toBeNull();
  });

  it.each<Rol>(['Estudiante', 'Profesor'])(
    '%s: sin "Registrar curso", sin inactivos ni Estado, con el subtítulo',
    async (rol) => {
      signIn(rol);
      const request = await open('/cursos?incluirInactivos=true', pageOf([CURSO_ACTIVO]));

      expect(request.request.params.has('incluirInactivos')).toBe(false);
      expect(links('Registrar curso')).toHaveLength(0);
      expect(page().querySelector('sm-filter-bar mat-checkbox')).toBeNull();
      expect(headers()).not.toContain('Estado');
      expect(page().querySelector('.breadcrumb')).toBeNull();
      expect(text('.subtitle')).toBe('Cursos que ofrece el instituto. Abra uno para ver sus grupos abiertos.');
    },
  );

  it('los parámetros de la URL llegan a la API, y los inválidos se normalizan', async () => {
    const request = await open('/cursos?search=exc&nivel=Avanzado&incluirInactivos=true&page=2&pageSize=10');
    expect(request.request.params.get('search')).toBe('exc');
    expect(request.request.params.get('nivel')).toBe('Avanzado');
    expect(request.request.params.get('incluirInactivos')).toBe('true');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('10');
  });

  it('un nivel desconocido no llega a la API', async () => {
    const request = await open('/cursos?nivel=Experto&page=abc');
    expect(request.request.params.has('nivel')).toBe(false);
    expect(request.request.params.get('page')).toBe('1');
  });

  it('vacío sin filtros: "No hay cursos registrados." y, para el administrador, "Registrar curso"', async () => {
    await open('/cursos', EMPTY);

    expect(text('sm-content-state .title')).toBe('No hay cursos registrados.');
    expect(links('Registrar curso')).toHaveLength(2);
  });

  it('vacío sin filtros para el estudiante: sin la acción de registrar', async () => {
    signIn('Estudiante');
    await open('/cursos', EMPTY);

    expect(text('sm-content-state .title')).toBe('No hay cursos registrados.');
    expect(links('Registrar curso')).toHaveLength(0);
  });

  describe('filtros y paginación en la URL (RUI-10, RUI-11)', () => {
    const searchBox = () => page().querySelector<HTMLInputElement>('sm-filter-bar input[type="search"]')!;

    it('buscar navega con la búsqueda y la página 1, conservando el tamaño', async () => {
      await open('/cursos?page=3&pageSize=10');
      searchBox().value = ' exc ';
      searchBox().dispatchEvent(new Event('input'));
      harness.detectChanges();
      await navigateBy(() => button('Buscar')!.click());

      expect(url()).toBe('/cursos?search=exc&pageSize=10');
    });

    it('el nivel se aplica al elegirlo; "Todos" lo quita', async () => {
      const choose = async (label: string) => {
        page().querySelector<HTMLElement>('mat-select .mat-mdc-select-trigger')!.click();
        harness.detectChanges();
        const option = [...document.querySelectorAll<HTMLElement>('mat-option')].find(
          (o) => o.textContent?.trim() === label,
        );
        await navigateBy(() => option!.click());
      };
      await open('/cursos?page=2');

      await choose('Intermedio');
      expect(url()).toBe('/cursos?nivel=Intermedio');
      await choose('Todos');
      expect(url()).toBe('/cursos');
    });

    it('"Incluir inactivos" se aplica al marcarlo, con la página 1', async () => {
      await open('/cursos?page=2');
      await navigateBy(() => page().querySelector<HTMLInputElement>('sm-filter-bar mat-checkbox input')!.click());

      expect(url()).toBe('/cursos?incluirInactivos=true');
    });

    it('la página siguiente conserva los filtros', async () => {
      await open('/cursos?nivel=Basico', { ...CURSOS_PAGE, totalCount: 45 });
      await navigateBy(() => page().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click());

      expect(url()).toBe('/cursos?nivel=Basico&page=2');
    });

    it('"Limpiar filtros" quita la búsqueda, el nivel y los inactivos, y conserva el tamaño', async () => {
      await open('/cursos?search=x&nivel=Basico&incluirInactivos=true&pageSize=50');
      await navigateBy(() => button('Limpiar filtros')!.click());

      expect(url()).toBe('/cursos?pageSize=50');
    });

    it('vacío con filtros: "No hay resultados..." (RUI-13)', async () => {
      await open('/cursos?search=xyz', EMPTY);

      expect(text('sm-content-state')).toContain('No hay resultados para los filtros aplicados.');
      expect(text('sm-content-state')).not.toContain('No hay cursos registrados');
    });
  });
});

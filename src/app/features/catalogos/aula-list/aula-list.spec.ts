import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { NavigationEnd, provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import { AULA_ACTIVA, AULA_INACTIVA, AULAS_PAGE, pageOf } from '../../../../testing/catalogos';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { AulaResponse, Rol } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { AulaList } from './aula-list';

const API = 'http://api.prueba/api/v1';
const EMPTY: Page<AulaResponse> = pageOf([]);

describe('AulaList (V-25, RFF-22)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'aulas', component: AulaList }], withComponentInputBinding()),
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

  const aulasRequest = (): TestRequest => http().expectOne((r) => r.url === `${API}/aulas`);

  async function render() {
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  async function open(address = '/aulas', aulas: Page<AulaResponse> = AULAS_PAGE): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(address);
    const request = aulasRequest();
    request.flush(aulas);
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
  async function navigateBy(action: () => void, aulas: Page<AulaResponse> = AULAS_PAGE) {
    const navigated = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
    action();
    await navigated;
    TestBed.tick();
    aulasRequest().flush(aulas);
    await render();
  }

  it('el administrador: una fila completa, con el código enlazado al detalle y el estado', async () => {
    await open();

    expect(text('h1')).toBe('Aulas');
    expect(text('.breadcrumb')).toBe('Académico');
    expect(row(AULA_ACTIVA.codigo)).toEqual({
      Código: 'B-201',
      Ubicación: 'Edificio B, laboratorio de cómputo',
      Capacidad: '18',
      Estado: 'Activa',
    });
    expect(row(AULA_INACTIVA.codigo)).toMatchObject({ Ubicación: '—', Estado: 'Inactiva' });
    expect(links('B-201')[0].getAttribute('href')).toBe('/aulas/21');
  });

  it('el administrador: "Registrar aula" y "Incluir inactivos"', async () => {
    await open();

    expect(links('Registrar aula').map((a) => a.getAttribute('href'))).toEqual(['/aulas/nueva']);
    expect(page().querySelector('sm-filter-bar mat-checkbox')).not.toBeNull();
  });

  it('el profesor: sin "Registrar aula", sin inactivos ni Estado', async () => {
    signIn('Profesor');
    const request = await open('/aulas?incluirInactivos=true', pageOf([AULA_ACTIVA]));

    expect(request.request.params.has('incluirInactivos')).toBe(false);
    expect(links('Registrar aula')).toHaveLength(0);
    expect(page().querySelector('sm-filter-bar mat-checkbox')).toBeNull();
    expect(headers()).not.toContain('Estado');
    expect(page().querySelector('.breadcrumb')).toBeNull();
  });

  it('los parámetros de la URL llegan a la API', async () => {
    const request = await open('/aulas?search=lab&incluirInactivos=true&page=2&pageSize=10');
    expect(request.request.params.get('search')).toBe('lab');
    expect(request.request.params.get('incluirInactivos')).toBe('true');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('10');
  });

  it('vacío sin filtros: "No hay aulas registradas." y, para el administrador, "Registrar aula"', async () => {
    await open('/aulas', EMPTY);

    expect(text('sm-content-state .title')).toBe('No hay aulas registradas.');
    expect(links('Registrar aula')).toHaveLength(2);
  });

  it('vacío sin filtros para el profesor: sin la acción de registrar', async () => {
    signIn('Profesor');
    await open('/aulas', EMPTY);

    expect(text('sm-content-state .title')).toBe('No hay aulas registradas.');
    expect(links('Registrar aula')).toHaveLength(0);
  });

  describe('filtros y paginación en la URL (RUI-10, RUI-11)', () => {
    const searchBox = () => page().querySelector<HTMLInputElement>('sm-filter-bar input[type="search"]')!;

    it('buscar navega con la búsqueda y la página 1, conservando el tamaño', async () => {
      await open('/aulas?page=3&pageSize=10');
      searchBox().value = ' edificio b ';
      searchBox().dispatchEvent(new Event('input'));
      harness.detectChanges();
      await navigateBy(() => button('Buscar')!.click());

      expect(url()).toBe('/aulas?search=edificio%20b&pageSize=10');
    });

    it('"Incluir inactivos" se aplica al marcarlo, con la página 1', async () => {
      await open('/aulas?page=2');
      await navigateBy(() => page().querySelector<HTMLInputElement>('sm-filter-bar mat-checkbox input')!.click());

      expect(url()).toBe('/aulas?incluirInactivos=true');
    });

    it('la página siguiente conserva los filtros', async () => {
      await open('/aulas?search=b', { ...AULAS_PAGE, totalCount: 45 });
      await navigateBy(() => page().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click());

      expect(url()).toBe('/aulas?search=b&page=2');
    });

    it('"Limpiar filtros" quita la búsqueda y los inactivos, y conserva el tamaño', async () => {
      await open('/aulas?search=x&incluirInactivos=true&pageSize=50');
      await navigateBy(() => button('Limpiar filtros')!.click());

      expect(url()).toBe('/aulas?pageSize=50');
    });

    it('vacío con filtros: "No hay resultados..." (RUI-13)', async () => {
      await open('/aulas?search=edificio%20D', EMPTY);

      expect(text('sm-content-state')).toContain('No hay resultados para los filtros aplicados.');
      expect(text('sm-content-state')).not.toContain('No hay aulas registradas');
    });
  });
});

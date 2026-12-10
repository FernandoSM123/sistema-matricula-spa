import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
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
import { NotificationService } from '../../../shared/ui/notification-service';
import { CursoList } from './curso-list';

const API = 'http://api.prueba/api/v1';
@Component({ template: '<h1>Detalle</h1>' })
class View {}

const EMPTY: Page<CursoResponse> = pageOf([]);

describe('CursoList (V-20, RFF-18)', () => {
  let harness: RouterTestingHarness;
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'cursos', component: CursoList },
            { path: 'cursos/:id', component: View },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: NotificationService, useValue: { success: (m: string) => notified.push(m) } },
      ],
    });
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
    signIn('Administrador');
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
  const button = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label);
  /** La lupa de la barra de filtros: un botón de ícono, sin texto. */
  const searchButton = () => page().querySelector<HTMLButtonElement>('sm-filter-bar button[aria-label="Buscar"]')!;
  const links = (label: string) =>
    [...page().querySelectorAll<HTMLAnchorElement>('a')].filter((a) => a.textContent?.trim() === label);

  function rowOf(codigo: string): Element | undefined {
    return [...page().querySelectorAll('tr.mat-mdc-row')].find((r) =>
      [...r.querySelectorAll('td')].some((td) => td.textContent?.trim() === codigo),
    );
  }

  /** Abre el menú de acciones de una fila (el botón de tres puntos). */
  async function openMenu(codigo: string) {
    rowOf(codigo)!.querySelector<HTMLButtonElement>('.row-menu')!.click();
    await settle();
  }

  const menuItems = () => [...overlay.querySelectorAll<HTMLElement>('[mat-menu-item]')];

  /** Cierra el menú abierto con Escape, como el usuario. El CDK lee `keyCode`, no `key`. */
  async function closeMenu() {
    overlay
      .querySelector('[role="menu"]')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    await settle();
  }

  /** Las opciones del menú de acciones de una fila; lo deja cerrado. */
  async function rowActions(codigo: string): Promise<string[]> {
    await openMenu(codigo);
    const labels = menuItems().map((item) => item.textContent?.trim() ?? '');
    await closeMenu();
    return labels;
  }

  /** Una opción del menú de acciones de una fila; lo deja abierto. */
  async function rowAction(codigo: string, label: string): Promise<HTMLElement> {
    await openMenu(codigo);
    return menuItems().find((item) => item.textContent?.trim() === label)!;
  }

  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((b) => b.textContent?.trim() === label);

  /** Como `render`, sin `whenStable`, que no termina con una ventana abierta. */
  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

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

  it('el administrador: una fila completa, sin enlace en la columna principal, con el estado y las acciones', async () => {
    await open();

    expect(text('h1')).toBe('Cursos');
    expect(text('.breadcrumb')).toBe('Académico');
    expect(row(CURSO_ACTIVO.codigo)).toMatchObject({
      Código: 'EXC-110',
      Nombre: 'Excel para la oficina',
      Nivel: 'Básico',
      Duración: '32 horas',
      Costo: '₡35 000,00',
      Estado: 'Activo',
    });
    expect(row(CURSO_INACTIVO.codigo)['Estado']).toBe('Inactivo');
    expect(headers().at(-1)).toBe('Acciones');
    expect(page().querySelectorAll('td.primary a')).toHaveLength(0);
    expect(rowOf(CURSO_ACTIVO.codigo)!.querySelector('.row-menu')?.getAttribute('aria-label')).toBe(
      'Acciones de EXC-110',
    );
    expect(await rowActions(CURSO_ACTIVO.codigo)).toEqual(['Ver detalle', 'Editar', 'Desactivar', 'Eliminar']);
    expect(await rowActions(CURSO_INACTIVO.codigo)).toEqual(['Ver detalle', 'Editar', 'Reactivar', 'Eliminar']);
    expect((await rowAction(CURSO_ACTIVO.codigo, 'Ver detalle')).getAttribute('href')).toBe('/cursos/11');
    await closeMenu();
    expect((await rowAction(CURSO_ACTIVO.codigo, 'Editar')).getAttribute('href')).toBe('/cursos/11/editar');
    await closeMenu();
  });

  it('el administrador: "Registrar curso" y el selector "Estado"', async () => {
    await open();

    expect(links('Registrar curso').map((a) => a.getAttribute('href'))).toEqual(['/cursos/nuevo']);
    expect(page().querySelector('sm-filter-bar .estado mat-select')).not.toBeNull();
  });

  it.each<Rol>(['Estudiante', 'Profesor'])(
    '%s: sin "Registrar curso", sin el selector ni la columna Estado, con el subtítulo',
    async (rol) => {
      signIn(rol);
      const request = await open('/cursos?estado=Todos', pageOf([CURSO_ACTIVO]));

      expect(request.request.params.has('estado')).toBe(false);
      expect(links('Registrar curso')).toHaveLength(0);
      expect(page().querySelector('sm-filter-bar .estado')).toBeNull();
      expect(headers()).not.toContain('Estado');
      expect(page().querySelector('.breadcrumb')).toBeNull();
      expect(text('.subtitle')).toBe('Cursos que ofrece el instituto. Abra uno para ver sus grupos abiertos.');
      expect(await rowActions(CURSO_ACTIVO.codigo)).toEqual(['Ver detalle']);
      expect(links('Excel para la oficina')).toHaveLength(0);
    },
  );

  describe('las acciones de cada fila (RUI-07)', () => {
    it('Desactivar: la misma confirmación que el detalle; con éxito, el aviso y la recarga', async () => {
      await open();
      (await rowAction(CURSO_ACTIVO.codigo, 'Desactivar')).click();
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar el curso EXC-110?');
      dialogButton('Desactivar curso')!.click();
      const request = http().expectOne(`${API}/cursos/11/desactivar`);
      expect(request.request.method).toBe('POST');
      request.flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Curso desactivado']);
      cursosRequest().flush(CURSOS_PAGE);
      await settle();
    });

    it('Reactivar en la fila inactiva', async () => {
      await open();
      (await rowAction(CURSO_INACTIVO.codigo, 'Reactivar')).click();
      await settle();
      dialogButton('Reactivar curso')!.click();
      http().expectOne(`${API}/cursos/12/reactivar`).flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Curso reactivado']);
      cursosRequest().flush(CURSOS_PAGE);
      await settle();
    });

    it('Eliminar: la reforzada; con éxito, el aviso y la recarga, sin salir del listado', async () => {
      await open('/cursos?page=2');
      (await rowAction(CURSO_ACTIVO.codigo, 'Eliminar')).click();
      await settle();

      expect(normalizeWhitespace(dialog()?.textContent ?? '')).toContain('Esta acción no se puede deshacer.');
      dialogButton('Eliminar curso')!.click();
      const request = http().expectOne(`${API}/cursos/11`);
      expect(request.request.method).toBe('DELETE');
      request.flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Curso eliminado']);
      expect(url()).toBe('/cursos?page=2');
      cursosRequest().flush(pageOf([CURSO_INACTIVO]));
      await settle();
    });

    it('Desactivar con 409 RN-37: "Ver sus grupos" abre el detalle en la sección Grupos', async () => {
      await open();
      (await rowAction(CURSO_ACTIVO.codigo, 'Desactivar')).click();
      await settle();
      dialogButton('Desactivar curso')!.click();
      http()
        .expectOne(`${API}/cursos/11/desactivar`)
        .flush(
          { status: 409, code: 'RN-37', detail: 'No se puede desactivar el curso porque tiene grupos vigentes.' },
          { status: 409, statusText: 'Conflict' },
        );
      await settle();
      dialogButton('Ver sus grupos')!.click();
      await settle();

      expect(url()).toBe('/cursos/11#grupos');
      expect(notified).toEqual([]);
    });
  });

  it('los parámetros de la URL llegan a la API, y los inválidos se normalizan', async () => {
    const request = await open('/cursos?search=exc&nivel=Avanzado&estado=Inactivos&page=2&pageSize=10');
    expect(request.request.params.get('search')).toBe('exc');
    expect(request.request.params.get('nivel')).toBe('Avanzado');
    expect(request.request.params.get('estado')).toBe('Inactivos');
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
      await navigateBy(() => searchButton().click());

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

    it('"Estado" se aplica al elegirlo, con la página 1 (RN-41)', async () => {
      await open('/cursos?page=2');
      page().querySelector<HTMLElement>('sm-filter-bar .estado .mat-mdc-select-trigger')!.click();
      harness.detectChanges();
      const option = [...document.querySelectorAll<HTMLElement>('mat-option')].find(
        (o) => o.textContent?.trim() === 'Inactivos',
      )!;
      await navigateBy(() => option.click());

      expect(url()).toBe('/cursos?estado=Inactivos');
    });

    it('una dirección vieja con incluirInactivos no llega a la API (supuesto 1)', async () => {
      const request = await open('/cursos?incluirInactivos=true');
      expect(request.request.params.has('incluirInactivos')).toBe(false);
      expect(request.request.params.has('estado')).toBe(false);
    });

    it('la página siguiente conserva los filtros', async () => {
      await open('/cursos?nivel=Basico', { ...CURSOS_PAGE, totalCount: 45 });
      await navigateBy(() => page().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click());

      expect(url()).toBe('/cursos?nivel=Basico&page=2');
    });

    it('"Limpiar filtros" quita la búsqueda, el nivel y el estado, y conserva el tamaño', async () => {
      await open('/cursos?search=x&nivel=Basico&estado=Todos&pageSize=50');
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

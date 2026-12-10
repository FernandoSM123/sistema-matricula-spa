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
import { NotificationService } from '../../../shared/ui/notification-service';
import { AulaList } from './aula-list';

const API = 'http://api.prueba/api/v1';
@Component({ template: '<h1>Detalle</h1>' })
class View {}

const EMPTY: Page<AulaResponse> = pageOf([]);

describe('AulaList (V-25, RFF-22)', () => {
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
            { path: 'aulas', component: AulaList },
            { path: 'aulas/:id', component: View },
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

  it('el administrador: una fila completa, sin enlace en la columna principal, con el estado y las acciones', async () => {
    await open();

    expect(text('h1')).toBe('Aulas');
    expect(text('.breadcrumb')).toBe('Académico');
    expect(row(AULA_ACTIVA.codigo)).toMatchObject({
      Código: 'B-201',
      Ubicación: 'Edificio B, laboratorio de cómputo',
      Capacidad: '18',
      Estado: 'Activa',
    });
    expect(row(AULA_INACTIVA.codigo)).toMatchObject({ Ubicación: '—', Estado: 'Inactiva' });
    expect(headers().at(-1)).toBe('Acciones');
    expect(page().querySelectorAll('td.primary a')).toHaveLength(0);
    expect(rowOf(AULA_ACTIVA.codigo)!.querySelector('.row-menu')?.getAttribute('aria-label')).toBe('Acciones de B-201');
    expect(await rowActions(AULA_ACTIVA.codigo)).toEqual(['Ver detalle', 'Editar', 'Desactivar', 'Eliminar']);
    expect(await rowActions(AULA_INACTIVA.codigo)).toEqual(['Ver detalle', 'Editar', 'Reactivar', 'Eliminar']);
    expect((await rowAction(AULA_ACTIVA.codigo, 'Ver detalle')).getAttribute('href')).toBe('/aulas/21');
    await closeMenu();
    expect((await rowAction(AULA_ACTIVA.codigo, 'Editar')).getAttribute('href')).toBe('/aulas/21/editar');
    await closeMenu();
  });

  it('el administrador: "Registrar aula" y el selector "Estado"', async () => {
    await open();

    expect(links('Registrar aula').map((a) => a.getAttribute('href'))).toEqual(['/aulas/nueva']);
    expect(page().querySelector('sm-filter-bar .estado mat-select')).not.toBeNull();
  });

  it('el profesor: sin "Registrar aula", sin el selector ni la columna Estado', async () => {
    signIn('Profesor');
    const request = await open('/aulas?estado=Todos', pageOf([AULA_ACTIVA]));

    expect(request.request.params.has('estado')).toBe(false);
    expect(links('Registrar aula')).toHaveLength(0);
    expect(page().querySelector('sm-filter-bar .estado')).toBeNull();
    expect(headers()).not.toContain('Estado');
    expect(page().querySelector('.breadcrumb')).toBeNull();
    expect(await rowActions(AULA_ACTIVA.codigo)).toEqual(['Ver detalle']);
  });

  describe('las acciones de cada fila (RUI-07)', () => {
    it('Desactivar: la misma confirmación que el detalle; con éxito, el aviso y la recarga', async () => {
      await open();
      (await rowAction(AULA_ACTIVA.codigo, 'Desactivar')).click();
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar el aula B-201?');
      dialogButton('Desactivar aula')!.click();
      const request = http().expectOne(`${API}/aulas/21/desactivar`);
      expect(request.request.method).toBe('POST');
      request.flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Aula desactivada']);
      aulasRequest().flush(AULAS_PAGE);
      await settle();
    });

    it('Desactivar con 409 RN-37: "Ver la ocupación" abre el detalle en su sección (supuesto 8)', async () => {
      await open();
      (await rowAction(AULA_ACTIVA.codigo, 'Desactivar')).click();
      await settle();
      dialogButton('Desactivar aula')!.click();
      http()
        .expectOne(`${API}/aulas/21/desactivar`)
        .flush(
          { status: 409, code: 'RN-37', detail: 'No se puede desactivar el aula porque tiene grupos vigentes.' },
          { status: 409, statusText: 'Conflict' },
        );
      await settle();

      dialogButton('Ver la ocupación')!.click();
      await settle();
      expect(url()).toBe('/aulas/21#ocupacion');
      expect(notified).toEqual([]);
    });

    it('Reactivar en la fila inactiva', async () => {
      await open();
      (await rowAction(AULA_INACTIVA.codigo, 'Reactivar')).click();
      await settle();
      dialogButton('Reactivar aula')!.click();
      http().expectOne(`${API}/aulas/22/reactivar`).flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Aula reactivada']);
      aulasRequest().flush(AULAS_PAGE);
      await settle();
    });

    it('Eliminar: la reforzada; con éxito, el aviso y la recarga, sin salir del listado', async () => {
      await open('/aulas?page=2');
      (await rowAction(AULA_ACTIVA.codigo, 'Eliminar')).click();
      await settle();

      expect(normalizeWhitespace(dialog()?.textContent ?? '')).toContain('Esta acción no se puede deshacer.');
      dialogButton('Eliminar aula')!.click();
      const request = http().expectOne(`${API}/aulas/21`);
      expect(request.request.method).toBe('DELETE');
      request.flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Aula eliminada']);
      expect(url()).toBe('/aulas?page=2');
      aulasRequest().flush(pageOf([AULA_INACTIVA]));
      await settle();
    });
  });

  it('los parámetros de la URL llegan a la API', async () => {
    const request = await open('/aulas?search=lab&estado=Inactivos&page=2&pageSize=10');
    expect(request.request.params.get('search')).toBe('lab');
    expect(request.request.params.get('estado')).toBe('Inactivos');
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
      await navigateBy(() => searchButton().click());

      expect(url()).toBe('/aulas?search=edificio%20b&pageSize=10');
    });

    it('"Estado" se aplica al elegirlo, con la página 1 (RN-41)', async () => {
      await open('/aulas?page=2');
      page().querySelector<HTMLElement>('sm-filter-bar .estado .mat-mdc-select-trigger')!.click();
      harness.detectChanges();
      const option = [...document.querySelectorAll<HTMLElement>('mat-option')].find(
        (o) => o.textContent?.trim() === 'Inactivos',
      )!;
      await navigateBy(() => option.click());

      expect(url()).toBe('/aulas?estado=Inactivos');
    });

    it('una dirección vieja con incluirInactivos no llega a la API (supuesto 1)', async () => {
      const request = await open('/aulas?incluirInactivos=true');
      expect(request.request.params.has('incluirInactivos')).toBe(false);
      expect(request.request.params.has('estado')).toBe(false);
    });

    it('la página siguiente conserva los filtros', async () => {
      await open('/aulas?search=b', { ...AULAS_PAGE, totalCount: 45 });
      await navigateBy(() => page().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click());

      expect(url()).toBe('/aulas?search=b&page=2');
    });

    it('"Limpiar filtros" quita la búsqueda y el estado, y conserva el tamaño', async () => {
      await open('/aulas?search=x&estado=Todos&pageSize=50');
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

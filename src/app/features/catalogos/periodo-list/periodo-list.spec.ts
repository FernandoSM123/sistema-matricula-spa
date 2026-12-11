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
import { pageOf, PERIODO_FUTURO, PERIODO_PASADO, PERIODO_VIGENTE, PERIODOS_PAGE } from '../../../../testing/catalogos';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { PeriodoResponse } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { PeriodoList } from './periodo-list';

const API = 'http://api.prueba/api/v1';
const EMPTY: Page<PeriodoResponse> = pageOf([]);

@Component({ template: '<h1>Otra vista</h1>' })
class View {}

describe('PeriodoList (V-23, RFF-21)', () => {
  let harness: RouterTestingHarness;
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol: 'Administrador', nombre: null }));
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'inicio', component: View },
            { path: 'periodos', component: PeriodoList },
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
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const router = () => TestBed.inject(Router);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const headers = () =>
    [...page().querySelectorAll('th')].map((th) => normalizeWhitespace(th.textContent ?? '').trim());
  /** La lupa de la barra de filtros: un botón de ícono, sin texto. */
  const searchButton = () => page().querySelector<HTMLButtonElement>('sm-filter-bar button[aria-label="Buscar"]')!;
  const links = (label: string) =>
    [...page().querySelectorAll<HTMLAnchorElement>('a')].filter((a) => a.textContent?.trim() === label);
  const buttons = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>('button')].filter((b) => b.textContent?.trim() === label);
  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button:not(.close)') ?? [])].find(
      (b) => b.textContent?.trim() === label,
    );
  const listRequest = (): TestRequest => http().expectOne((r) => r.url === `${API}/periodos`);

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Responde el listado y el vigente (o su `404`). */
  async function respond(periodos: Page<PeriodoResponse>, vigente: boolean): Promise<TestRequest> {
    const request = listRequest();
    request.flush(periodos);
    const vigenteRequest = http().expectOne(`${API}/periodos/vigente`);
    if (vigente) vigenteRequest.flush(PERIODO_VIGENTE);
    else
      vigenteRequest.flush(
        { status: 404, detail: 'No hay periodo vigente.' },
        { status: 404, statusText: 'Not Found' },
      );
    await settle();
    return request;
  }

  async function open(address = '/periodos', periodos = PERIODOS_PAGE, vigente = true): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(address);
    return respond(periodos, vigente);
  }

  /** Las celdas de la fila de un periodo, por el encabezado de su columna. */
  function row(nombre: string): Record<string, string> {
    const tr = [...page().querySelectorAll('tr.mat-mdc-row')].find((r) =>
      r.querySelector('td')?.textContent?.trim().startsWith(nombre),
    );
    if (!tr) return {};
    const names = headers();
    return Object.fromEntries(
      [...tr.querySelectorAll('td')].map((td, i) => [names[i], normalizeWhitespace(td.textContent ?? '').trim()]),
    );
  }

  /** La fila de un periodo, por el nombre exacto: "2026-II" no es "2026-III". */
  function rowOf(nombre: string): Element {
    return [...page().querySelectorAll('tr.mat-mdc-row')].find(
      (r) => r.querySelector('td')?.textContent?.trim().split(/\s+/)[0] === nombre,
    )!;
  }

  const menuItems = () => [...overlay.querySelectorAll<HTMLElement>('[mat-menu-item]')];

  /** Abre el menú de acciones de una fila (el botón de tres puntos) y devuelve sus opciones. */
  async function openMenu(nombre: string): Promise<HTMLElement[]> {
    rowOf(nombre).querySelector<HTMLButtonElement>('.row-menu')!.click();
    await settle();
    return menuItems();
  }

  /** Cierra el menú abierto con Escape, como el usuario. El CDK lee `keyCode`, no `key`. */
  async function closeMenu() {
    overlay
      .querySelector('[role="menu"]')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    await settle();
  }

  /** Una opción del menú de acciones de una fila; lo deja abierto. */
  async function rowAction(nombre: string, label: string): Promise<HTMLElement> {
    return (await openMenu(nombre)).find((item) => item.textContent?.trim() === label)!;
  }

  async function navigateBy(action: () => void, periodos = PERIODOS_PAGE) {
    const navigated = firstValueFrom(router().events.pipe(filter((e) => e instanceof NavigationEnd)));
    action();
    await navigated;
    await settle();
    listRequest().flush(periodos);
    await settle();
  }

  it('el encabezado y una fila completa, con "Vigente" en el de hoy', async () => {
    await open();

    expect(text('h1')).toBe('Periodos');
    expect(text('.breadcrumb')).toBe('Académico');
    expect(links('Registrar periodo').map((a) => a.getAttribute('href'))).toEqual(['/periodos/nuevo']);
    expect(page().querySelector('sm-filter-bar .estado')).toBeNull();
    expect(row(PERIODO_VIGENTE.nombre)).toMatchObject({
      Nombre: `${PERIODO_VIGENTE.nombre} Vigente`,
      Matrícula: '09/11/2026 – 28/11/2026',
      Clases: '07/12/2026 – 26/03/2027',
      'Límite de retiro': '21/12/2026',
    });
    expect(rowOf(PERIODO_VIGENTE.nombre).querySelector('.row-menu')?.getAttribute('aria-label')).toBe(
      'Acciones de 2026-III',
    );
    expect((await openMenu(PERIODO_VIGENTE.nombre)).map((item) => item.textContent?.trim())).toEqual([
      'Editar',
      'Ver grupos',
      'Cambiar estados',
      'Eliminar',
    ]);
    await closeMenu();
    expect(row(PERIODO_FUTURO.nombre)['Nombre']).toBe('2027-I');
    expect(page().querySelectorAll('sm-status-badge')).toHaveLength(1);
  });

  it('el nombre no es un enlace: los periodos no tienen detalle', async () => {
    await open();
    expect(links(PERIODO_PASADO.nombre)).toHaveLength(0);
  });

  it.each([
    [PERIODO_FUTURO.nombre, 3],
    [PERIODO_VIGENTE.nombre, 2],
    [PERIODO_PASADO.nombre, 1],
  ])('el menú de %s: Editar, "Ver grupos" y "Cambiar estados" con su periodoId', async (nombre, id) => {
    await open();
    const items = await openMenu(nombre);
    const href = (label: string) => items.find((item) => item.textContent?.trim() === label)?.getAttribute('href');

    expect(href('Editar')).toBe(`/periodos/${id}/editar`);
    expect(href('Ver grupos')).toBe(`/grupos?periodoId=${id}`);
    expect(href('Cambiar estados')).toBe(`/grupos/cambios-estado?periodoId=${id}`);
    await closeMenu();
  });

  it('sin periodo vigente (404): ninguna fila con "Vigente"', async () => {
    await open('/periodos', PERIODOS_PAGE, false);
    expect(page().querySelectorAll('sm-status-badge')).toHaveLength(0);
  });

  it('"Nuevo" en el periodo del estado de la navegación (supuesto 7), que no sobrevive a otra navegación', async () => {
    // Como V-24 al registrar: navega a /periodos con el id en el estado.
    harness = await RouterTestingHarness.create('/inicio');
    await router().navigate(['/periodos'], { state: { nuevo: PERIODO_FUTURO.id } });
    await settle();
    await respond(PERIODOS_PAGE, true);

    expect(row(PERIODO_FUTURO.nombre)['Nombre']).toBe('2027-I Nuevo');
    expect(row(PERIODO_VIGENTE.nombre)['Nombre']).toBe('2026-III Vigente');

    // Al volver sin el estado (otra vista, recargar), ya no está.
    await router().navigateByUrl('/inicio');
    await router().navigateByUrl('/periodos');
    await settle();
    await respond(PERIODOS_PAGE, true);
    expect(row(PERIODO_FUTURO.nombre)['Nombre']).toBe('2027-I');
  });

  describe('Eliminar (RUI-07)', () => {
    it('la reforzada; con éxito, "Periodo eliminado" y la recarga', async () => {
      await open();
      (await rowAction(PERIODO_FUTURO.nombre, 'Eliminar')).click();
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Eliminar el periodo 2027-I?');
      expect(normalizeWhitespace(dialog()?.textContent ?? '')).toContain('Esta acción no se puede deshacer.');
      dialogButton('Eliminar periodo')!.click();
      const request = http().expectOne(`${API}/periodos/3`);
      expect(request.request.method).toBe('DELETE');
      request.flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Periodo eliminado']);
      listRequest().flush(pageOf([PERIODO_VIGENTE, PERIODO_PASADO]));
      await settle();
      expect(row(PERIODO_FUTURO.nombre)).toEqual({});
    });

    it('409 RN-34: el mensaje, sin acción adicional', async () => {
      await open();
      (await rowAction(PERIODO_PASADO.nombre, 'Eliminar')).click();
      await settle();
      dialogButton('Eliminar periodo')!.click();
      http()
        .expectOne(`${API}/periodos/1`)
        .flush(
          { status: 409, code: 'RN-34', detail: 'No se puede eliminar el periodo porque tiene grupos.' },
          { status: 409, statusText: 'Conflict' },
        );
      await settle();

      expect(normalizeWhitespace(dialog()?.textContent ?? '')).toContain(
        'No se puede eliminar el periodo porque tiene grupos.',
      );
      expect([...dialog()!.querySelectorAll('button:not(.close)')].map((b) => b.textContent?.trim())).toEqual([
        'Cerrar',
      ]);
      dialogButton('Cerrar')!.click();
      await settle();
      expect(notified).toEqual([]);
    });
  });

  it('vacío sin filtros: "No hay periodos registrados." con "Registrar periodo"', async () => {
    await open('/periodos', EMPTY);

    expect(text('sm-content-state .title')).toBe('No hay periodos registrados.');
    expect(links('Registrar periodo')).toHaveLength(2);
  });

  describe('búsqueda y paginación en la URL (RUI-10, RUI-11)', () => {
    it('los parámetros de la URL llegan a la API', async () => {
      const request = await open('/periodos?search=2026&page=2&pageSize=10');
      expect(request.request.params.get('search')).toBe('2026');
      expect(request.request.params.get('page')).toBe('2');
      expect(request.request.params.get('pageSize')).toBe('10');
    });

    it('buscar navega con la búsqueda y la página 1', async () => {
      await open('/periodos?page=3');
      const box = page().querySelector<HTMLInputElement>('sm-filter-bar input[type="search"]')!;
      box.value = '2027';
      box.dispatchEvent(new Event('input'));
      harness.detectChanges();
      await navigateBy(() => searchButton().click());

      expect(router().url).toBe('/periodos?search=2027');
    });

    it('la página siguiente conserva la búsqueda', async () => {
      await open('/periodos?search=20', { ...PERIODOS_PAGE, totalCount: 45 });
      await navigateBy(() => page().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click());

      expect(router().url).toBe('/periodos?search=20&page=2');
    });

    it('vacío con la búsqueda: "No hay resultados..." y "Limpiar filtros"', async () => {
      await open('/periodos?search=2025&pageSize=50', EMPTY);

      expect(text('sm-content-state')).toContain('No hay resultados para los filtros aplicados.');
      await navigateBy(() => buttons('Limpiar filtros')[0].click());
      expect(router().url).toBe('/periodos?pageSize=50');
    });
  });
});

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
import {
  ESTUDIANTE_ACTIVO,
  ESTUDIANTE_DEMO,
  ESTUDIANTE_INACTIVO,
  ESTUDIANTES_PAGE,
  pageOf,
} from '../../../../testing/personas';
import { ADMINISTRADOR_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { EstudianteResponse } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { EstudianteList } from './estudiante-list';

const API = 'http://api.prueba/api/v1';
@Component({ template: '<h1>Detalle</h1>' })
class View {}

const EMPTY: Page<EstudianteResponse> = pageOf([]);

describe('EstudianteList (V-14, RFF-11)', () => {
  let harness: RouterTestingHarness;
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    notified = [];
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ADMINISTRADOR_TOKEN, nombre: null }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'estudiantes', component: EstudianteList },
            { path: 'estudiantes/:id', component: View },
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

  function rowOf(cedula: string): Element | undefined {
    return [...page().querySelectorAll('tr.mat-mdc-row')].find((r) =>
      [...r.querySelectorAll('td')].some((td) => td.textContent?.trim() === cedula),
    );
  }

  /** Las celdas de la fila de una cédula, por el encabezado de su columna. */
  function row(cedula: string): Record<string, string> {
    const tr = rowOf(cedula);
    if (!tr) return {};
    const names = headers();
    return Object.fromEntries(
      [...tr.querySelectorAll('td')].map((td, i) => [names[i], normalizeWhitespace(td.textContent ?? '').trim()]),
    );
  }

  const menuItems = () => [...overlay.querySelectorAll<HTMLElement>('[mat-menu-item]')];

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  const estudiantesRequest = (): TestRequest => http().expectOne((r) => r.url === `${API}/estudiantes`);

  async function render() {
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  async function open(
    address = '/estudiantes',
    estudiantes: Page<EstudianteResponse> = ESTUDIANTES_PAGE,
  ): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(address);
    const request = estudiantesRequest();
    request.flush(estudiantes);
    await render();
    return request;
  }

  /** Hace la acción, espera la navegación y responde la consulta nueva. */
  async function navigateBy(action: () => void, estudiantes: Page<EstudianteResponse> = ESTUDIANTES_PAGE) {
    const navigated = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
    action();
    await navigated;
    TestBed.tick();
    estudiantesRequest().flush(estudiantes);
    await render();
  }

  it('una fila completa: el nombre completo sin enlace, el estado y el menú de acciones', async () => {
    await open();

    expect(text('h1')).toBe('Estudiantes');
    expect(text('.breadcrumb')).toBe('Personas');
    expect(headers()).toEqual(['Cédula', 'Nombre', 'Correo', 'Teléfono', 'Estado', 'Acciones']);
    expect(row(ESTUDIANTE_ACTIVO.cedula)).toMatchObject({
      Cédula: '1-1789-0345',
      Nombre: 'María Fernanda Quesada Rojas',
      Correo: 'maria.quesada@correo.test',
      Teléfono: '8812-3456',
      Estado: 'Activo',
    });
    expect(row(ESTUDIANTE_INACTIVO.cedula)).toMatchObject({ Nombre: 'Daniela Campos Herrera', Estado: 'Inactivo' });
    expect(page().querySelectorAll('td.primary a')).toHaveLength(0);
    expect(rowOf(ESTUDIANTE_ACTIVO.cedula)!.querySelector('.row-menu')?.getAttribute('aria-label')).toBe(
      'Acciones de María Fernanda Quesada Rojas',
    );
  });

  /** Abre el menú de acciones de una fila (el botón de tres puntos). */
  async function openMenu(cedula: string) {
    rowOf(cedula)!.querySelector<HTMLButtonElement>('.row-menu')!.click();
    await settle();
  }

  /** Cierra el menú abierto con Escape, como el usuario. El CDK lee `keyCode`, no `key`. */
  async function closeMenu() {
    overlay
      .querySelector('[role="menu"]')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    await settle();
  }

  /** Las opciones del menú de acciones de una fila; lo deja cerrado. */
  async function rowActions(cedula: string): Promise<string[]> {
    await openMenu(cedula);
    const labels = menuItems().map((item) => item.textContent?.trim() ?? '');
    await closeMenu();
    return labels;
  }

  /** Una opción del menú de acciones de una fila; lo deja abierto. */
  async function rowAction(cedula: string, label: string): Promise<HTMLElement> {
    await openMenu(cedula);
    return menuItems().find((item) => item.textContent?.trim() === label)!;
  }

  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((b) => b.textContent?.trim() === label)!;
  const noContent = { status: 204, statusText: 'No Content' };

  describe('el menú de acciones de cada fila (RFF-14, §6.2)', () => {
    it('el estudiante de demostración: la marca "Demo" y solo "Ver detalle" (RN-53, SPEC-20-modo-demo)', async () => {
      await open('/estudiantes', pageOf([ESTUDIANTE_ACTIVO, ESTUDIANTE_DEMO]));

      expect(row(ESTUDIANTE_DEMO.cedula)).toMatchObject({ Nombre: 'Elena Demo Demo' });
      expect(row(ESTUDIANTE_ACTIVO.cedula)).toMatchObject({ Nombre: 'María Fernanda Quesada Rojas' });
      expect(await rowActions(ESTUDIANTE_DEMO.cedula)).toEqual(['Ver detalle']);
    });

    it('según el estado, con Eliminar al final y en rojo', async () => {
      await open();

      expect(await rowActions(ESTUDIANTE_ACTIVO.cedula)).toEqual([
        'Ver detalle',
        'Editar',
        'Reenviar temporal',
        'Desactivar',
        'Eliminar',
      ]);
      expect(await rowActions(ESTUDIANTE_INACTIVO.cedula)).toEqual(['Ver detalle', 'Editar', 'Reactivar', 'Eliminar']);
      expect((await rowAction(ESTUDIANTE_ACTIVO.cedula, 'Eliminar')).classList).toContain('danger');
      await closeMenu();
    });

    it('"Ver detalle" y Editar llevan al detalle y al formulario', async () => {
      await open();

      expect((await rowAction(ESTUDIANTE_ACTIVO.cedula, 'Ver detalle')).getAttribute('href')).toBe('/estudiantes/21');
      await closeMenu();
      expect((await rowAction(ESTUDIANTE_ACTIVO.cedula, 'Editar')).getAttribute('href')).toBe('/estudiantes/21/editar');
      await closeMenu();
    });

    it('Reenviar temporal: la misma ventana que el detalle; con éxito, el aviso y la recarga', async () => {
      await open();
      (await rowAction(ESTUDIANTE_ACTIVO.cedula, 'Reenviar temporal')).click();
      await settle();
      dialogButton('Reenviar temporal').click();
      http().expectOne(`${API}/usuarios/221/reenviar-temporal`).flush({ correoEnviado: true });
      await settle();

      expect(notified).toEqual(['Contraseña temporal enviada']);
      estudiantesRequest().flush(ESTUDIANTES_PAGE);
      await settle();
    });

    it('Desactivar: con éxito, el aviso y la recarga', async () => {
      await open();
      (await rowAction(ESTUDIANTE_ACTIVO.cedula, 'Desactivar')).click();
      await settle();
      dialogButton('Desactivar estudiante').click();
      http().expectOne(`${API}/estudiantes/21/desactivar`).flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Estudiante desactivado']);
      estudiantesRequest().flush(ESTUDIANTES_PAGE);
      await settle();
    });

    it('Desactivar con 409 RN-36: "Ver sus matrículas" abre V-16 en la pestaña "Matrículas"', async () => {
      await open();
      (await rowAction(ESTUDIANTE_ACTIVO.cedula, 'Desactivar')).click();
      await settle();
      dialogButton('Desactivar estudiante').click();
      http()
        .expectOne(`${API}/estudiantes/21/desactivar`)
        .flush(
          { status: 409, code: 'RN-36', detail: 'Tiene matrículas activas.' },
          { status: 409, statusText: 'Conflict' },
        );
      await settle();
      dialogButton('Ver sus matrículas').click();
      await settle();

      expect(TestBed.inject(Router).url).toBe('/estudiantes/21?pestana=matriculas');
      expect(notified).toEqual([]);
    });

    it('Reactivar en la fila inactiva', async () => {
      await open();
      (await rowAction(ESTUDIANTE_INACTIVO.cedula, 'Reactivar')).click();
      await settle();
      dialogButton('Reactivar estudiante').click();
      http().expectOne(`${API}/estudiantes/22/reactivar`).flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Estudiante reactivado']);
      estudiantesRequest().flush(ESTUDIANTES_PAGE);
      await settle();
    });

    it('Eliminar: con éxito, el aviso y la recarga, sin salir del listado', async () => {
      await open('/estudiantes?page=2');
      (await rowAction(ESTUDIANTE_ACTIVO.cedula, 'Eliminar')).click();
      await settle();
      dialogButton('Eliminar estudiante').click();
      http().expectOne(`${API}/estudiantes/21`).flush(null, noContent);
      await settle();

      expect(notified).toEqual(['Estudiante eliminado']);
      expect(url()).toBe('/estudiantes?page=2');
      estudiantesRequest().flush(pageOf([ESTUDIANTE_INACTIVO]));
      await settle();
    });
  });

  it('"Registrar estudiante" y la búsqueda con su texto de ayuda', async () => {
    await open();

    expect(links('Registrar estudiante').map((a) => a.getAttribute('href'))).toEqual(['/estudiantes/nuevo']);
    expect(page().querySelector('sm-filter-bar input[type="search"]')?.getAttribute('placeholder')).toBe(
      'Nombre, apellidos, cédula o correo',
    );
    expect(page().querySelector('sm-filter-bar mat-select')).not.toBeNull();
  });

  it('los parámetros de la URL llegan a la API', async () => {
    const request = await open('/estudiantes?search=rojas&estado=Inactivos&page=2&pageSize=10');
    expect(request.request.params.get('search')).toBe('rojas');
    expect(request.request.params.get('estado')).toBe('Inactivos');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('10');
  });

  it('vacío sin filtros: "No hay estudiantes registrados." y "Registrar estudiante"', async () => {
    await open('/estudiantes', EMPTY);

    expect(text('sm-content-state .title')).toBe('No hay estudiantes registrados.');
    expect(links('Registrar estudiante')).toHaveLength(2);
  });

  describe('filtros y paginación en la URL (RUI-10, RUI-11)', () => {
    const searchBox = () => page().querySelector<HTMLInputElement>('sm-filter-bar input[type="search"]')!;

    it('buscar navega con la búsqueda y la página 1, conservando el tamaño', async () => {
      await open('/estudiantes?page=3&pageSize=10');
      searchBox().value = ' quesada ';
      searchBox().dispatchEvent(new Event('input'));
      harness.detectChanges();
      await navigateBy(() => searchButton().click());

      expect(url()).toBe('/estudiantes?search=quesada&pageSize=10');
    });

    it('"Estado" se aplica al elegirlo, con la página 1 (RN-41)', async () => {
      await open('/estudiantes?page=2');
      page().querySelector<HTMLElement>('sm-filter-bar mat-select .mat-mdc-select-trigger')!.click();
      harness.detectChanges();
      const option = [...document.querySelectorAll<HTMLElement>('mat-option')].find(
        (o) => o.textContent?.trim() === 'Inactivos',
      )!;
      await navigateBy(() => option.click());

      expect(url()).toBe('/estudiantes?estado=Inactivos');
    });

    it('una dirección vieja con incluirInactivos no llega a la API (supuesto 1)', async () => {
      const request = await open('/estudiantes?incluirInactivos=true');
      expect(request.request.params.has('incluirInactivos')).toBe(false);
      expect(request.request.params.has('estado')).toBe(false);
    });

    it('la página siguiente conserva los filtros', async () => {
      await open('/estudiantes?search=a', { ...ESTUDIANTES_PAGE, totalCount: 45 });
      await navigateBy(() => page().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click());

      expect(url()).toBe('/estudiantes?search=a&page=2');
    });

    it('"Limpiar filtros" quita la búsqueda y el estado, y conserva el tamaño', async () => {
      await open('/estudiantes?search=x&estado=Todos&pageSize=50');
      await navigateBy(() => button('Limpiar filtros')!.click());

      expect(url()).toBe('/estudiantes?pageSize=50');
    });

    it('vacío con filtros: "No hay resultados..." (RUI-13)', async () => {
      await open('/estudiantes?search=zzz', EMPTY);

      expect(text('sm-content-state')).toContain('No hay resultados para los filtros aplicados.');
      expect(text('sm-content-state')).not.toContain('No hay estudiantes registrados');
    });
  });
});

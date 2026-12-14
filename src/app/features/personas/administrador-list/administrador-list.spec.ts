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
  ADMINISTRADOR_ACTIVO,
  ADMINISTRADOR_DEMO,
  ADMINISTRADOR_INACTIVO,
  ADMINISTRADOR_PROPIETARIO,
  pageOf,
} from '../../../../testing/personas';
import { ADMINISTRADOR_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { AdministradorResponse } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { AdministradorList } from './administrador-list';

const API = 'http://api.prueba/api/v1';
@Component({ template: '<h1>Otra vista</h1>' })
class View {}

/** Otro administrador activo: no es el de la sesión. */
const OTRO: AdministradorResponse = {
  ...ADMINISTRADOR_ACTIVO,
  id: 3,
  usuarioId: 103,
  cedula: '1-0999-0876',
  nombre: 'Patricia',
  apellidos: 'Rojas Soto',
  correo: 'patricia.rojas@correo.test',
};
const PAGE = pageOf([ADMINISTRADOR_ACTIVO, OTRO, ADMINISTRADOR_INACTIVO]);
const EMPTY: Page<AdministradorResponse> = pageOf([]);

describe('AdministradorList (V-11, RFF-11)', () => {
  let harness: RouterTestingHarness;
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    // La sesión es la de ADMINISTRADOR_ACTIVO (usuarioId 101).
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ ...ADMINISTRADOR_TOKEN, nombre: 'Roberto Castillo Vega', usuarioId: 101, personaId: 1 }),
    );
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'administradores', component: AdministradorList },
            { path: 'administradores/:id', component: View },
            { path: 'iniciar-sesion', component: View },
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
  const links = (label: string) =>
    [...page().querySelectorAll<HTMLAnchorElement>('a')].filter((a) => a.textContent?.trim() === label);

  function rowOf(cedula: string): Element | undefined {
    return [...page().querySelectorAll('tr.mat-mdc-row')].find((r) =>
      [...r.querySelectorAll('td')].some((td) => td.textContent?.trim() === cedula),
    );
  }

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

  async function openMenu(cedula: string) {
    rowOf(cedula)!.querySelector<HTMLButtonElement>('.row-menu')!.click();
    await settle();
  }

  async function closeMenu() {
    overlay
      .querySelector('[role="menu"]')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    await settle();
  }

  async function rowActions(cedula: string): Promise<string[]> {
    await openMenu(cedula);
    const labels = menuItems().map((item) => item.textContent?.trim() ?? '');
    await closeMenu();
    return labels;
  }

  async function rowAction(cedula: string, label: string): Promise<HTMLElement> {
    await openMenu(cedula);
    return menuItems().find((item) => item.textContent?.trim() === label)!;
  }

  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((b) => b.textContent?.trim() === label)!;
  const noContent = { status: 204, statusText: 'No Content' };

  const administradoresRequest = (): TestRequest => http().expectOne((r) => r.url === `${API}/administradores`);

  async function open(address = '/administradores', administradores: Page<AdministradorResponse> = PAGE) {
    harness = await RouterTestingHarness.create(address);
    const request = administradoresRequest();
    request.flush(administradores);
    await harness.fixture.whenStable();
    harness.detectChanges();
    return request;
  }

  it('las filas, con "Usted" solo en la del administrador de la sesión', async () => {
    await open();

    expect(text('h1')).toBe('Administradores');
    expect(text('.breadcrumb')).toBe('Personas');
    expect(headers()).toEqual(['Cédula', 'Nombre', 'Correo', 'Teléfono', 'Estado', 'Acciones']);
    expect(row(ADMINISTRADOR_ACTIVO.cedula)).toMatchObject({
      Cédula: '2-0645-0321',
      Nombre: 'Roberto Castillo Vega Usted',
      Correo: 'roberto.castillo@correo.test',
      Teléfono: '8712-9087',
      Estado: 'Activo',
    });
    expect(row(OTRO.cedula)).toMatchObject({ Nombre: 'Patricia Rojas Soto' });
    expect(row(ADMINISTRADOR_INACTIVO.cedula)).toMatchObject({ Nombre: 'Sofía Méndez Arias', Estado: 'Inactivo' });
    expect(page().querySelectorAll('td.primary a')).toHaveLength(0);
    expect(links('Registrar administrador').map((a) => a.getAttribute('href'))).toEqual(['/administradores/nuevo']);
  });

  it('el menú según el estado, sin Eliminar (RN-35)', async () => {
    await open();

    expect(await rowActions(OTRO.cedula)).toEqual(['Ver detalle', 'Editar', 'Reenviar temporal', 'Desactivar']);
    expect(await rowActions(ADMINISTRADOR_INACTIVO.cedula)).toEqual(['Ver detalle', 'Editar', 'Reactivar']);
    expect((await rowAction(OTRO.cedula, 'Ver detalle')).getAttribute('href')).toBe('/administradores/3');
    await closeMenu();
    expect((await rowAction(OTRO.cedula, 'Editar')).getAttribute('href')).toBe('/administradores/3/editar');
    await closeMenu();
  });

  it('las cuentas protegidas: la marca y el menú solo con "Ver detalle" (RN-53, SPEC-20-modo-demo)', async () => {
    await open('/administradores', pageOf([ADMINISTRADOR_ACTIVO, ADMINISTRADOR_PROPIETARIO, ADMINISTRADOR_DEMO]));

    expect(row(ADMINISTRADOR_PROPIETARIO.cedula)).toMatchObject({ Nombre: 'John Doe Propietario' });
    expect(row(ADMINISTRADOR_DEMO.cedula)).toMatchObject({ Nombre: 'Adriana Demo Demo' });
    expect(row(ADMINISTRADOR_ACTIVO.cedula)).toMatchObject({ Nombre: 'Roberto Castillo Vega Usted' });
    expect(await rowActions(ADMINISTRADOR_PROPIETARIO.cedula)).toEqual(['Ver detalle']);
    expect(await rowActions(ADMINISTRADOR_DEMO.cedula)).toEqual(['Ver detalle']);
    expect(await rowActions(ADMINISTRADOR_ACTIVO.cedula)).toEqual([
      'Ver detalle',
      'Editar',
      'Reenviar temporal',
      'Desactivar',
    ]);
  });

  it('el propietario en su propia fila: "Usted", "Propietario" y todas las acciones', async () => {
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        ...ADMINISTRADOR_TOKEN,
        nombre: 'John Doe',
        usuarioId: 105,
        personaId: 5,
        proteccion: 'Propietario',
      }),
    );
    await open('/administradores', pageOf([ADMINISTRADOR_PROPIETARIO]));

    const marcas = [...rowOf(ADMINISTRADOR_PROPIETARIO.cedula)!.querySelectorAll('sm-status-badge')].map((b) =>
      b.textContent?.trim(),
    );
    expect(marcas).toEqual(['Usted', 'Propietario', 'Activo']);
    expect(await rowActions(ADMINISTRADOR_PROPIETARIO.cedula)).toEqual([
      'Ver detalle',
      'Editar',
      'Reenviar temporal',
      'Desactivar',
    ]);
  });

  it('Desactivar a otro: el aviso y la recarga', async () => {
    await open();
    (await rowAction(OTRO.cedula, 'Desactivar')).click();
    await settle();
    dialogButton('Desactivar administrador').click();
    http().expectOne(`${API}/usuarios/103/desactivar`).flush(null, noContent);
    await settle();

    expect(notified).toEqual(['Administrador desactivado']);
    administradoresRequest().flush(PAGE);
    await settle();
  });

  it('Desactivar la propia fila: la ventana propia; con éxito, V-02 sin recargar el listado', async () => {
    await open();
    (await rowAction(ADMINISTRADOR_ACTIVO.cedula, 'Desactivar')).click();
    await settle();

    expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar su propia cuenta?');
    dialogButton('Desactivar mi cuenta').click();
    http().expectOne(`${API}/usuarios/101/desactivar`).flush(null, noContent);
    await settle();

    expect(url()).toBe('/iniciar-sesion?aviso=sesion-terminada');
    http().expectNone((r) => r.url === `${API}/administradores`);
  });

  it('Reactivar en la fila inactiva', async () => {
    await open();
    (await rowAction(ADMINISTRADOR_INACTIVO.cedula, 'Reactivar')).click();
    await settle();
    dialogButton('Reactivar administrador').click();
    http().expectOne(`${API}/usuarios/102/reactivar`).flush(null, noContent);
    await settle();

    expect(notified).toEqual(['Administrador reactivado']);
    administradoresRequest().flush(PAGE);
    await settle();
  });

  it('sin el vacío sin filtros: ni texto ni "Registrar" dentro de la tabla', async () => {
    await open('/administradores', EMPTY);

    expect(text('sm-content-state')).toBe('');
    expect(links('Registrar administrador')).toHaveLength(1);
  });

  it('vacío con filtros: "No hay resultados..." (RUI-13)', async () => {
    await open('/administradores?search=1-0999-0876', EMPTY);

    expect(text('sm-content-state')).toContain('No hay resultados para los filtros aplicados.');
  });

  it('los parámetros de la URL llegan a la API, y "Limpiar filtros" los quita', async () => {
    const request = await open('/administradores?search=rojas&estado=Inactivos&pageSize=50');
    expect(request.request.params.get('search')).toBe('rojas');
    expect(request.request.params.get('estado')).toBe('Inactivos');

    const navigated = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
    button('Limpiar filtros')!.click();
    await navigated;
    TestBed.tick();
    administradoresRequest().flush(PAGE);
    await settle();
    expect(url()).toBe('/administradores?pageSize=50');
  });
});

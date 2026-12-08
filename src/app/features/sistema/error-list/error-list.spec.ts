import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { NavigationEnd, provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import { ERROR_CORREO, ERROR_SIN_SESION, ERROR_SOLICITUD, ERRORES_PAGE, pageOf } from '../../../../testing/registros';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { RegistroErrorResponse } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { provideMaterialDefaults } from '../../../core/config/material-defaults';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { ErrorList } from './error-list';

const API = 'http://api.prueba/api/v1';
const EMPTY: Page<RegistroErrorResponse> = pageOf([]);
const TRACE = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01';

describe('ErrorList (V-37, RFF-41)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol: 'Administrador', nombre: null }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'errores', component: ErrorList }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        provideMaterialDefaults(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const clean = (value: string | null | undefined) =>
    normalizeWhitespace(value ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  const url = () => TestBed.inject(Router).url;
  const erroresRequest = (): TestRequest => http().expectOne((r) => r.url === `${API}/errores`);
  const field = (label: string) =>
    [...page().querySelectorAll('sm-filter-bar mat-form-field')].find(
      (f) => f.querySelector('mat-label')?.textContent?.trim() === label,
    )!;
  const input = (label: string) => field(label).querySelector<HTMLInputElement>('input')!;
  const selected = (label: string) => clean(field(label).querySelector('.mat-mdc-select-value')?.textContent);
  const fieldError = (label: string) => clean(field(label).querySelector('mat-error')?.textContent);
  const headers = () => [...page().querySelectorAll('th')].map((th) => clean(th.textContent));
  const rows = () =>
    [...page().querySelectorAll('tbody tr')].map((tr) =>
      [...tr.querySelectorAll('td')].map((td) => clean(td.textContent)),
    );
  const alert = () => clean(page().querySelector('.frame [role="alert"]')?.textContent);

  async function render() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Abre la vista y responde la consulta de los errores. */
  async function open(address = '/errores', errores = ERRORES_PAGE): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(address);
    await render();
    const request = erroresRequest();
    request.flush(errores);
    await render();
    return request;
  }

  async function navigated(action: () => void): Promise<void> {
    const done = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
    action();
    await done;
    await render();
  }

  async function choose(label: string, option: string): Promise<void> {
    field(label).querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    harness.detectChanges();
    const item = [...document.querySelectorAll<HTMLElement>('mat-option')].find((o) => clean(o.textContent) === option);
    await navigated(() => item!.click());
  }

  function pressEnter(label: string, value: string): void {
    const box = input(label);
    box.value = value;
    box.dispatchEvent(new Event('input'));
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  }

  it('sin filtros pide la primera página y muestra las columnas de la spec', async () => {
    const request = await open();

    expect(request.request.params.toString()).toBe('page=1&pageSize=20');
    expect(clean(page().querySelector('h1')?.textContent)).toBe('Errores');
    expect(headers()).toEqual([
      'Fecha y hora',
      'Origen',
      'Descripción',
      'Tipo de error',
      'Método y ruta',
      'Rol',
      'Acciones',
    ]);
    expect(rows().map((r) => r.slice(0, 6))).toEqual([
      [
        '19/11/2026 9:40 a. m.',
        'Correo',
        ERROR_CORREO.descripcion,
        'MailKit.Net.Smtp.SmtpCommandException',
        '—',
        'Administrador',
      ],
      [
        '18/11/2026 4:15 p. m.',
        'Solicitud',
        ERROR_SOLICITUD.descripcion,
        'Npgsql.PostgresException',
        'GET /api/v1/aulas',
        'Profesor',
      ],
      [
        '12/11/2026 7:48 p. m.',
        'Solicitud',
        ERROR_SIN_SESION.descripcion,
        'System.InvalidOperationException',
        'GET /api/v1/oferta-academica',
        'Sin sesión',
      ],
    ]);
  });

  it('el menú de la fila tiene "Ver detalle", que abre V-38', async () => {
    await open();
    page().querySelectorAll<HTMLButtonElement>('.row-menu')[1].click();
    harness.detectChanges();

    const items = [...document.querySelectorAll<HTMLAnchorElement>('[mat-menu-item]')];
    expect(items.map((i) => [clean(i.textContent), i.getAttribute('href')])).toEqual([['Ver detalle', '/errores/15']]);
  });

  it('lee los filtros de la URL y los envía a la API con sus nombres', async () => {
    const request = await open(
      `/errores?search=smtp&traceId=${TRACE}&origen=Correo&desde=2026-11-01&hasta=2026-11-30&page=2`,
    );

    expect(request.request.params.toString()).toBe(
      `page=2&pageSize=20&traceId=${TRACE}&origen=Correo&desde=2026-11-01&hasta=2026-11-30&search=smtp`,
    );
    expect(input('Código de error').value).toBe(TRACE);
    expect(selected('Origen')).toBe('Correo');
    expect(input('Desde').value).toBe('01/11/2026');
    expect(input('Hasta').value).toBe('30/11/2026');
  });

  it('el código se aplica con Enter, como se escribió, y su "x" quita el filtro', async () => {
    await open('/errores?origen=Peticion');
    expect(clean(field('Código de error').querySelector('mat-hint')?.textContent)).toBe(
      'Completo, como lo ve el usuario, o sus 32 caracteres centrales.',
    );

    await navigated(() => pressEnter('Código de error', ` ${TRACE} `));
    expect(url()).toBe(`/errores?traceId=${TRACE}&origen=Peticion`);
    erroresRequest().flush(pageOf([ERROR_SOLICITUD]));
    await render();

    const clear = field('Código de error').querySelector<HTMLButtonElement>('sm-clear-button button')!;
    await navigated(() => clear.click());
    expect(url()).toBe('/errores?origen=Peticion');
    erroresRequest().flush(ERRORES_PAGE);
  });

  it('el origen filtra en la página 1, y "Todos" lo quita', async () => {
    await open('/errores?page=3');

    await choose('Origen', 'Solicitud');
    expect(url()).toBe('/errores?origen=Peticion');
    erroresRequest().flush(ERRORES_PAGE);
    await render();

    await choose('Origen', 'Todos');
    expect(url()).toBe('/errores');
    erroresRequest().flush(ERRORES_PAGE);
  });

  it('"Desde" posterior a "Hasta" se marca en "Hasta" y no pide la lista', async () => {
    harness = await RouterTestingHarness.create('/errores?desde=2026-11-30&hasta=2026-11-01');
    await render();

    http().expectNone((r) => r.url === `${API}/errores`);
    expect(fieldError('Hasta')).toBe('Debe ser igual o posterior a la fecha "Desde".');
    expect(alert()).toBe('Corrija el filtro marcado para ver los resultados.');
  });

  it('un código inválido (400) muestra el mensaje de la API en su campo, en lugar de la ayuda', async () => {
    harness = await RouterTestingHarness.create('/errores?traceId=4bf92f35');
    await render();
    erroresRequest().flush(
      {
        status: 400,
        detail: 'Revise los datos enviados.',
        errors: { TraceId: ['El código de error no tiene un formato válido.'] },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await render();

    expect(fieldError('Código de error')).toBe('El código de error no tiene un formato válido.');
    expect(field('Código de error').querySelector('mat-hint')).toBeNull();
    expect(alert()).toBe('Corrija el filtro marcado para ver los resultados.');
    expect(page().querySelector('table')).toBeNull();
  });

  it('sin errores ni filtros: "No hay errores registrados." y su conservación', async () => {
    await open('/errores', EMPTY);
    expect([...page().querySelectorAll('.empty p')].map((p) => clean(p.textContent))).toEqual([
      'No hay errores registrados.',
      'Los errores se conservan 90 días.',
    ]);
  });

  it('sin resultados para los filtros: el vacío de RUI-13, y "Limpiar filtros" los quita', async () => {
    await open('/errores?search=smtp&pageSize=50', EMPTY);

    expect(page().textContent).toContain('No hay resultados para los filtros aplicados.');
    const clear = [...page().querySelectorAll<HTMLButtonElement>('.frame button')].find(
      (b) => clean(b.textContent) === 'Limpiar filtros',
    )!;
    await navigated(() => clear.click());
    expect(url()).toBe('/errores?pageSize=50');
    erroresRequest().flush(EMPTY);
  });

  it('cambiar de página conserva los filtros', async () => {
    await open('/errores?origen=Correo', { ...ERRORES_PAGE, totalCount: 45 });

    const next = page().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!;
    await navigated(() => next.click());
    expect(url()).toBe('/errores?origen=Correo&page=2');
    erroresRequest().flush(ERRORES_PAGE);
  });
});

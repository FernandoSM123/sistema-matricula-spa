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
  AUDITORIA_CURSO,
  AUDITORIA_GRUPO,
  AUDITORIA_MODIFICACION,
  AUDITORIA_PAGE,
  AUDITORIA_SISTEMA,
  pageOf,
} from '../../../../testing/registros';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { RegistroAuditoriaResponse } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { provideMaterialDefaults } from '../../../core/config/material-defaults';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { AuditoriaList } from './auditoria-list';

const API = 'http://api.prueba/api/v1';
const EMPTY: Page<RegistroAuditoriaResponse> = pageOf([]);

describe('AuditoriaList (V-36, RFF-39)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol: 'Administrador', nombre: null }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'auditoria', component: AuditoriaList }], withComponentInputBinding()),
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
  const clean = (value: string | null | undefined) => normalizeWhitespace(value ?? '').trim();
  const url = () => TestBed.inject(Router).url;
  const auditoriaRequest = (): TestRequest => http().expectOne((r) => r.url === `${API}/auditoria`);
  const field = (label: string) =>
    [...page().querySelectorAll('sm-filter-bar mat-form-field')].find(
      (f) => f.querySelector('mat-label')?.textContent?.trim() === label,
    )!;
  const input = (label: string) => field(label).querySelector<HTMLInputElement>('input')!;
  const selected = (label: string) => clean(field(label).querySelector('.mat-mdc-select-value')?.textContent);
  const fieldError = (label: string) => clean(field(label).querySelector('mat-error')?.textContent);
  const cells = (element: Element | null, selector: string) =>
    [...(element?.querySelectorAll(selector) ?? [])].map((e) => clean(e.textContent).replace(/\s+/g, ' ')).join(' ');
  const summaries = () =>
    [...page().querySelectorAll('.summary')].map((s) =>
      cells(s, '.fecha, .accion, .registro, .correo, .rol, .autor sm-status-badge, .operacion > *'),
    );

  async function render() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Abre la vista y responde la consulta de la auditoría. */
  async function open(address = '/auditoria', registros = AUDITORIA_PAGE): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(address);
    await render();
    const request = auditoriaRequest();
    request.flush(registros);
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
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  }

  it('sin filtros pide la primera página y muestra la fila resumida de cada registro', async () => {
    const request = await open();

    expect(request.request.params.toString()).toBe('page=1&pageSize=20');
    expect(clean(page().querySelector('h1')?.textContent)).toBe('Auditoría');
    expect(cells(page(), '.columns span')).toBe('Fecha y hora Acción Registro Autor Operación');
    expect(summaries()[0]).toBe(
      '19/11/2026 10:12 a. m. Modificación Matrícula #2047 sofia.mendez@correo.test Administrador ' +
        'Operación 9a41c0e25b7d4f3a8e6c1d2b0a9f8e7d 9a41c0e2…',
    );
    expect(page().querySelector('mat-paginator')).not.toBeNull();
  });

  it('el autor sin usuario se muestra como "Sistema", en texto y sin marca (RN-45, COR-SPA-02 C-02)', async () => {
    await open('/auditoria', pageOf([AUDITORIA_SISTEMA]));

    expect(summaries()[0]).toContain('Periodo #5');
    expect(clean(page().querySelector('.autor .correo')?.textContent)).toBe('Sistema');
    expect(page().querySelector('.autor sm-status-badge')).toBeNull();
  });

  it('lee los filtros de la URL y los envía a la API con sus nombres', async () => {
    const request = await open(
      '/auditoria?search=sofia&entidad=Estudiante&entidadId=12&accion=Creacion&desde=2026-11-01&hasta=2026-11-30&operacionId=9a41&usuarioId=7&page=2',
    );

    expect(request.request.params.toString()).toBe(
      'page=2&pageSize=20&entidad=Estudiante&entidadId=12&usuarioId=7&accion=Creacion&desde=2026-11-01&hasta=2026-11-30&operacionId=9a41&search=sofia',
    );
    expect(selected('Entidad')).toBe('Estudiante');
    expect(input('Id del registro').value).toBe('12');
    expect(selected('Acción')).toBe('Creación');
    expect(input('Desde').value).toBe('01/11/2026');
    expect(input('Hasta').value).toBe('30/11/2026');
    expect(input('Operación').value).toBe('9a41');
  });

  it('el id del registro está deshabilitado hasta elegir una entidad', async () => {
    await open();

    expect(input('Id del registro').disabled).toBe(true);
    expect(clean(field('Id del registro').querySelector('mat-hint')?.textContent)).toBe('Elija primero una entidad.');
  });

  it('elegir una entidad filtra, y quitarla quita también el id del registro', async () => {
    await open('/auditoria?entidad=Curso&entidadId=4');

    await choose('Entidad', 'Grupo');
    expect(url()).toBe('/auditoria?entidad=Grupo&entidadId=4');
    auditoriaRequest().flush(AUDITORIA_PAGE);
    await render();

    await choose('Entidad', 'Todas');
    expect(url()).toBe('/auditoria');
    auditoriaRequest().flush(AUDITORIA_PAGE);
  });

  it('el id del registro se aplica con Enter; si no es un número, se marca sin filtrar', async () => {
    await open('/auditoria?entidad=Estudiante');

    pressEnter('Id del registro', 'abc');
    harness.detectChanges();
    expect(fieldError('Id del registro')).toBe('El id del registro debe ser un número mayor que 0.');
    expect(url()).toBe('/auditoria?entidad=Estudiante');

    await navigated(() => pressEnter('Id del registro', ' 12 '));
    expect(url()).toBe('/auditoria?entidad=Estudiante&entidadId=12');
    auditoriaRequest().flush(AUDITORIA_PAGE);
    await render();
    expect(fieldError('Id del registro')).toBe('');
  });

  it('la "x" del id del registro y la de la operación quitan su filtro', async () => {
    await open('/auditoria?entidad=Estudiante&entidadId=12&operacionId=9a41');
    const clear = (label: string) => field(label).querySelector<HTMLButtonElement>('sm-clear-button button')!;

    await navigated(() => clear('Id del registro').click());
    expect(url()).toBe('/auditoria?entidad=Estudiante&operacionId=9a41');
    auditoriaRequest().flush(AUDITORIA_PAGE);
    await render();

    await navigated(() => clear('Operación').click());
    expect(url()).toBe('/auditoria?entidad=Estudiante');
    auditoriaRequest().flush(AUDITORIA_PAGE);
    await render();
    expect(field('Operación').querySelector('sm-clear-button button')).toBeNull();
  });

  it('la acción y la operación filtran, en la página 1', async () => {
    await open('/auditoria?page=3');

    await choose('Acción', 'Eliminación');
    expect(url()).toBe('/auditoria?accion=Eliminacion');
    auditoriaRequest().flush(AUDITORIA_PAGE);
    await render();

    await navigated(() => pressEnter('Operación', ' 9a41c0e2 '));
    expect(url()).toBe('/auditoria?accion=Eliminacion&operacionId=9a41c0e2');
    auditoriaRequest().flush(AUDITORIA_PAGE);
  });

  it('"Desde" posterior a "Hasta" se marca en "Hasta" y no pide la lista', async () => {
    harness = await RouterTestingHarness.create('/auditoria?desde=2026-11-30&hasta=2026-11-01');
    await render();

    http().expectNone((r) => r.url === `${API}/auditoria`);
    expect(fieldError('Hasta')).toBe('Debe ser igual o posterior a la fecha "Desde".');
    expect(clean(page().querySelector('.frame [role="alert"]')?.textContent)).toBe(
      'Corrija el filtro marcado para ver los resultados.',
    );
  });

  it('un filtro inválido (400) muestra el mensaje de la API en su campo', async () => {
    harness = await RouterTestingHarness.create('/auditoria?entidad=Estudiante&entidadId=12');
    await render();
    auditoriaRequest().flush(
      {
        status: 400,
        detail: 'Revise los datos enviados.',
        errors: { EntidadId: ['Indique la entidad del registro: los ids se repiten entre entidades.'] },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await render();

    expect(fieldError('Id del registro')).toBe('Indique la entidad del registro: los ids se repiten entre entidades.');
    expect(clean(page().querySelector('.frame [role="alert"]')?.textContent)).toBe(
      'Corrija el filtro marcado para ver los resultados.',
    );
    expect(page().querySelector('mat-accordion')).toBeNull();
  });

  it('un 400 sin el mensaje de un filtro muestra el detail', async () => {
    harness = await RouterTestingHarness.create('/auditoria');
    await render();
    auditoriaRequest().flush(
      { status: 400, detail: 'La consulta no es válida.', errors: {} },
      { status: 400, statusText: 'Bad Request' },
    );
    await render();

    expect(clean(page().querySelector('.frame [role="alert"]')?.textContent)).toBe('La consulta no es válida.');
  });

  it('sin registros ni filtros: "Todavía no hay cambios registrados."', async () => {
    await open('/auditoria', EMPTY);
    expect(clean(page().querySelector('.empty')?.textContent)).toBe('Todavía no hay cambios registrados.');
  });

  it('sin resultados para los filtros: el vacío de RUI-13, y "Limpiar filtros" los quita', async () => {
    await open('/auditoria?accion=Creacion&pageSize=50', EMPTY);

    expect(page().textContent).toContain('No hay resultados para los filtros aplicados.');
    const clear = [...page().querySelectorAll<HTMLButtonElement>('.frame button')].find(
      (b) => clean(b.textContent) === 'Limpiar filtros',
    )!;
    await navigated(() => clear.click());
    expect(url()).toBe('/auditoria?pageSize=50');
    auditoriaRequest().flush(EMPTY);
  });

  it('expandir un registro muestra su tabla de cambios', async () => {
    await open('/auditoria', pageOf([AUDITORIA_MODIFICACION]));
    expect(page().querySelector('sm-audit-changes')).toBeNull();

    page().querySelector<HTMLElement>('mat-expansion-panel-header')!.click();
    await render();

    const changes = page().querySelector('sm-audit-changes');
    expect(cells(changes, 'tbody tr:first-child > *')).toBe('Estado Activa Retirada');
  });

  it('el encabezado del registro se expande con Espacio', async () => {
    await open('/auditoria', pageOf([AUDITORIA_MODIFICACION]));
    const header = page().querySelector<HTMLElement>('mat-expansion-panel-header')!;

    header.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', keyCode: 32, bubbles: true }));
    await render();

    expect(header.getAttribute('aria-expanded')).toBe('true');
  });

  it('el encabezado del registro se expande con el teclado (Enter)', async () => {
    await open('/auditoria', pageOf([AUDITORIA_MODIFICACION]));
    const header = page().querySelector<HTMLElement>('mat-expansion-panel-header')!;

    header.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
    await render();

    expect(header.getAttribute('aria-expanded')).toBe('true');
  });

  async function expand(index = 0): Promise<HTMLElement> {
    const panel = page().querySelectorAll<HTMLElement>('mat-expansion-panel')[index];
    panel.querySelector<HTMLElement>('mat-expansion-panel-header')!.click();
    await render();
    return panel;
  }

  const actions = (panel: HTMLElement) =>
    [...panel.querySelectorAll<HTMLElement>('.record-actions a, .record-actions button')].map((a) =>
      [clean(a.textContent), a.getAttribute('href') ?? ''].filter(Boolean).join(' '),
    );

  const notices = () =>
    [...page().querySelectorAll('sm-banner')].map((b) =>
      clean(b.querySelector('p, .message')?.textContent ?? b.textContent),
    );

  it('el registro expandido ofrece abrir el registro, ver los cambios del autor y la operación', async () => {
    await open('/auditoria', pageOf([AUDITORIA_GRUPO, AUDITORIA_MODIFICACION, AUDITORIA_SISTEMA]));

    const first = await expand(0);
    expect(actions(first)).toEqual([
      'Abrir registro /grupos/5',
      'Ver los cambios de este autor',
      'Ver toda la operación',
    ]);
    // Con borde: botones de contorno (COR-SPA-02 C-05).
    for (const action of first.querySelectorAll('.record-actions a, .record-actions button')) {
      expect(action.classList).toContain('mat-mdc-outlined-button');
    }
    // Una matrícula no tiene vista (supuesto 5); el Sistema no es un autor que se pueda filtrar.
    expect(actions(await expand(1))).toEqual(['Ver los cambios de este autor', 'Ver toda la operación']);
    expect(actions(await expand(2))).toEqual(['Ver toda la operación']);
  });

  it('"Ver los cambios de este autor" y "Ver toda la operación" reemplazan los filtros por el suyo', async () => {
    await open('/auditoria?accion=Modificacion&entidad=Curso&page=2&pageSize=50', pageOf([AUDITORIA_CURSO]));
    const panel = await expand();
    const button = (label: string) =>
      [...panel.querySelectorAll<HTMLButtonElement>('.record-actions button')].find(
        (b) => clean(b.textContent) === label,
      )!;

    await navigated(() => button('Ver los cambios de este autor').click());
    expect(url()).toBe('/auditoria?usuarioId=2&pageSize=50');
    auditoriaRequest().flush(pageOf([AUDITORIA_CURSO]));
    await render();
    expect(notices()).toEqual(['Cambios hechos por roberto.castillo@correo.test.']);

    const again = await expand();
    await navigated(() =>
      [...again.querySelectorAll<HTMLButtonElement>('.record-actions button')]
        .find((b) => clean(b.textContent) === 'Ver toda la operación')!
        .click(),
    );
    expect(url()).toBe('/auditoria?operacionId=e5b20f7c3a1d4b6e8f0a2c4d6e8f0a1b&pageSize=50');
    auditoriaRequest().flush(pageOf([AUDITORIA_CURSO]));
    await render();
    expect(notices()).toEqual(['Cambios de una operación: todos los registros que guardó una misma petición.']);
  });

  it('el historial de un registro desde un detalle lleva el nombre del estado de la navegación', async () => {
    harness = await RouterTestingHarness.create();
    await TestBed.inject(Router).navigateByUrl('/auditoria?entidad=Estudiante&entidadId=12', {
      state: { auditRecord: { entidad: 'Estudiante', entidadId: 12, name: 'María Fernanda Quesada Rojas' } },
    });
    await render();
    auditoriaRequest().flush(EMPTY);
    await render();

    expect(notices()).toEqual(['Historial de cambios del registro Estudiante #12 (María Fernanda Quesada Rojas).']);
  });

  it('al recargar, el aviso del registro queda sin el nombre', async () => {
    await open('/auditoria?entidad=Estudiante&entidadId=12', EMPTY);
    expect(notices()).toEqual(['Historial de cambios del registro Estudiante #12.']);
  });

  it('"Quitar el filtro" del registro quita la entidad y el id, y conserva los demás', async () => {
    await open('/auditoria?entidad=Estudiante&entidadId=12&accion=Creacion', EMPTY);
    const quitar = page().querySelector<HTMLButtonElement>('sm-banner button')!;

    await navigated(() => quitar.click());
    expect(url()).toBe('/auditoria?accion=Creacion');
    auditoriaRequest().flush(EMPTY);
  });

  it('filtrado solo por una operación sin cambios: "Esta operación no dejó cambios."', async () => {
    await open('/auditoria?operacionId=4bf92f3577b34da6a3ce929d0e0e4736', EMPTY);

    expect(clean(page().querySelector('.empty .title')?.textContent)).toBe('Esta operación no dejó cambios.');
    expect(page().textContent).not.toContain('No hay resultados para los filtros aplicados.');
  });

  it('cambiar de página conserva los filtros', async () => {
    await open('/auditoria?accion=Modificacion');

    const next = page().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!;
    await navigated(() => next.click());
    expect(url()).toBe('/auditoria?accion=Modificacion&page=2');
    auditoriaRequest().flush(AUDITORIA_PAGE);
  });
});

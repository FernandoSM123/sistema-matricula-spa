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
  PERIODO_VIGENTE,
  PERIODOS_PAGE,
  PREVIEW_APERTURA,
  PREVIEW_CIERRE_CON_AVISO,
  PREVIEW_INICIO,
  PREVIEW_VACIA,
  RESULT_CON_OMITIDOS,
  RESULT_INICIO,
} from '../../../../testing/cambios-estado';
import { TRACE_ID } from '../../../../testing/problem-details';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { CambioEstadoPreviewResponse } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { CambioEstado } from './cambio-estado';

const API = 'http://api.prueba/api/v1';
const NOT_FOUND = { status: 404, statusText: 'Not Found' };
const ROUTE = '/grupos/cambios-estado';

describe('CambioEstado (V-39, RFF-42)', () => {
  let harness: RouterTestingHarness;
  let notified: string[];

  beforeEach(() => {
    // Hoy, en Costa Rica: 2026-11-20, dentro de la matrícula de 2026-III (sugiere Abrir matrícula).
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-20T18:00:00Z'));
    notified = [];
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol: 'Administrador', nombre: null }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'grupos/cambios-estado', component: CambioEstado }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: NotificationService, useValue: { success: (m: string) => notified.push(m) } },
      ],
    });
  });

  afterEach(() => {
    // Primero la fecha real: si verify() falla, la falsa no debe quedar para las demás pruebas.
    vi.useRealTimers();
    TestBed.inject(OverlayContainer).ngOnDestroy();
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((e) => normalizeWhitespace(e.textContent ?? '').trim());
  const url = () => TestBed.inject(Router).url;
  const previewRequest = (path: string): TestRequest => http().expectOne(`${API}/periodos/${path}`);
  const toggle = (label: string) =>
    [...page().querySelectorAll<HTMLElement>('mat-button-toggle')].find((t) =>
      normalizeWhitespace(t.textContent ?? '').includes(label),
    )!;
  const checkedToggle = () =>
    normalizeWhitespace(
      page().querySelector('mat-button-toggle.mat-button-toggle-checked .toggle-text span')?.textContent ?? '',
    );

  async function render() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Abre la vista y responde los periodos y el vigente (o su `404`). */
  async function open(address = ROUTE, { vigente = true } = {}) {
    harness = await RouterTestingHarness.create(address);
    http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    const vigenteRequest = http().expectOne(`${API}/periodos/vigente`);
    if (vigente) vigenteRequest.flush(PERIODO_VIGENTE);
    else vigenteRequest.flush({ status: 404, detail: 'No hay periodo vigente.' }, NOT_FOUND);
    await render();
  }

  async function respond(path: string, preview: CambioEstadoPreviewResponse) {
    previewRequest(path).flush(preview);
    await render();
  }

  async function navigateBy(action: () => void) {
    const navigated = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
    action();
    await navigated;
    await render();
  }

  it('sin parámetros, el periodo vigente y el proceso que sugieren sus fechas, sin escribirlos en la URL', async () => {
    await open();
    await respond('2/cambios-estado/apertura', PREVIEW_APERTURA);

    expect(url()).toBe(ROUTE);
    expect(text('h1')).toBe('Cambios de estado');
    expect(normalizeWhitespace(page().querySelector('sm-periodo-select')?.textContent ?? '')).toContain(
      '2026-III (vigente)',
    );
    expect(checkedToggle()).toBe('Abrir matrícula');
  });

  it('el proceso sugerido sigue a la fecha de hoy: Iniciar clases desde el inicio de clases', async () => {
    vi.setSystemTime(new Date('2026-12-08T18:00:00Z'));
    await open();
    await respond('2/cambios-estado/inicio', PREVIEW_INICIO);
    expect(checkedToggle()).toBe('Iniciar clases');
  });

  it('la línea del proceso, y solo las secciones con grupos', async () => {
    await open();
    await respond('2/cambios-estado/apertura', PREVIEW_APERTURA);

    expect(text('.summary strong')).toBe('2026-III');
    expect(texts('.summary sm-status-badge')).toEqual(['Planificado', 'Abierto']);
    expect(text('.summary .visually-hidden')).toBe('a');
    expect(text('.summary')).toContain('Inicio de la matrícula: 9 de noviembre de 2026');
    expect(texts('section h2')).toEqual(['Grupos que pasarán a Abierto', 'Grupos que no pueden cambiar']);
    expect(page().querySelector('sm-banner')).toBeNull();

    const [cambiar, excluidos] = [...page().querySelectorAll('sm-cambio-estado-table')];
    // La primera columna es la de las casillas, sin texto.
    expect([...cambiar.querySelectorAll('th')].map((th) => th.textContent?.trim())).toEqual([
      '',
      'NRC',
      'Curso',
      'Profesor',
      'Modalidad',
      'Cupos',
    ]);
    expect([...cambiar.querySelectorAll('tr.mat-mdc-row td:nth-child(2)')].map((td) => td.textContent?.trim())).toEqual(
      ['1010', '1003'],
    );
    expect(cambiar.querySelector('a')?.getAttribute('href')).toBe('/grupos/70');
    expect([...excluidos.querySelectorAll('th')].map((th) => th.textContent?.trim())).toContain('Motivo');
    expect(normalizeWhitespace(excluidos.querySelector('tr.mat-mdc-row')?.textContent ?? '')).toContain(
      'El grupo no tiene horarios.',
    );
  });

  it('Iniciar clases: los grupos a cancelar con su explicación, y el aviso de la API, que no bloquea', async () => {
    await open(`${ROUTE}?periodoId=2&proceso=inicio`);
    await respond('2/cambios-estado/inicio', PREVIEW_INICIO);

    expect(texts('section h2')).toEqual(['Grupos que pasarán a En curso', 'Grupos que se cancelarán']);
    expect(text('.help')).toBe('No tienen matrículas activas: se cancelan en lugar de iniciar (RF-61).');
    expect(texts('sm-banner p')).toEqual([
      'Las clases del periodo 2026-III empiezan el 07/12/2026.',
      'Puede ejecutarlo igual.',
    ]);
    expect(page().querySelector('sm-banner')?.classList).toContain('tone-warning');
  });

  it('Cerrar matrícula con aviso, con la fecha de su rótulo', async () => {
    await open(`${ROUTE}?proceso=cierre`);
    await respond('2/cambios-estado/cierre', PREVIEW_CIERRE_CON_AVISO);

    expect(text('.summary')).toContain('Fin de la matrícula: 28 de noviembre de 2026');
    expect(text('sm-banner')).toContain('los estudiantes todavía pueden matricularse.');
    expect(texts('section h2')).toEqual(['Grupos que pasarán a Cerrado']);
  });

  it('sin grupos en ninguna sección: el vacío con el estado de origen, sin aviso ni secciones', async () => {
    await open(`${ROUTE}?proceso=finalizacion`);
    await respond('2/cambios-estado/finalizacion', PREVIEW_VACIA);

    expect(text('sm-content-state')).toBe('No hay grupos en estado En curso en este periodo.');
    expect(page().querySelector('section')).toBeNull();
    expect(page().querySelector('sm-banner')).toBeNull();
  });

  it('un periodo que no existe (404): el aviso y el enlace a Periodos', async () => {
    await open(`${ROUTE}?periodoId=99999`);
    // El periodo no está en la lista: no hay fechas para sugerir, y se pide Abrir matrícula.
    previewRequest('99999/cambios-estado/apertura').flush(
      { status: 404, detail: 'No existe el periodo 99999.' },
      NOT_FOUND,
    );
    await render();

    expect(text('sm-content-state .title')).toBe('El periodo que busca no existe.');
    expect(page().querySelector('sm-content-state a')?.getAttribute('href')).toBe('/periodos');
  });

  it('elegir un proceso lo deja en la URL, sin el periodo vigente, y pide su vista previa', async () => {
    await open();
    await respond('2/cambios-estado/apertura', PREVIEW_APERTURA);

    await navigateBy(() => toggle('Cerrar matrícula').querySelector('button')!.click());
    expect(url()).toBe(`${ROUTE}?proceso=cierre`);
    await respond('2/cambios-estado/cierre', PREVIEW_CIERRE_CON_AVISO);
    expect(checkedToggle()).toBe('Cerrar matrícula');
  });

  async function choosePeriodo(option: string) {
    page().querySelector<HTMLElement>('sm-periodo-select .mat-mdc-select-trigger')!.click();
    harness.detectChanges();
    const item = [...document.querySelectorAll<HTMLElement>('mat-option')].find(
      (o) => normalizeWhitespace(o.textContent ?? '').trim() === option,
    );
    await navigateBy(() => item!.click());
  }

  it('elegir otro periodo sin proceso en la URL vuelve a sugerir el proceso por sus fechas', async () => {
    await open();
    await respond('2/cambios-estado/apertura', PREVIEW_APERTURA);

    await choosePeriodo('2026-II');
    expect(url()).toBe(`${ROUTE}?periodoId=1`);
    // 2026-II terminó sus clases el 2026-11-13: se sugiere Finalizar.
    await respond('1/cambios-estado/finalizacion', PREVIEW_VACIA);
    expect(checkedToggle()).toBe('Finalizar');
  });

  it('elegir otro periodo conserva el proceso de la URL', async () => {
    await open(`${ROUTE}?proceso=cierre`);
    await respond('2/cambios-estado/cierre', PREVIEW_CIERRE_CON_AVISO);

    await choosePeriodo('2026-II');
    expect(url()).toBe(`${ROUTE}?periodoId=1&proceso=cierre`);
    await respond('1/cambios-estado/cierre', PREVIEW_VACIA);
  });

  it('sin periodo vigente ni periodo en la URL: pide elegir uno, sin vista previa', async () => {
    await open(ROUTE, { vigente: false });

    expect(text('sm-banner')).toBe('No hay un periodo vigente. Elija un periodo para ver sus grupos.');
    expect(page().querySelector('sm-content-state')).toBeNull();
    expect(toggle('Abrir matrícula').querySelector('button')?.disabled).toBe(true);
  });

  describe('selección y ejecución', () => {
    const checkbox = (label: string) => page().querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
    const executeButton = () => page().querySelector<HTMLButtonElement>('.execute button')!;
    const dialog = () => document.querySelector<HTMLElement>('sm-confirm-dialog');
    const dialogButton = (label: string) =>
      [...(dialog()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find(
        (b) => normalizeWhitespace(b.textContent ?? '').trim() === label,
      );

    async function click(element: HTMLElement) {
      element.click();
      await render();
    }

    async function openApertura() {
      await open();
      await respond('2/cambios-estado/apertura', PREVIEW_APERTURA);
    }

    it('todos empiezan elegidos; el botón dice el verbo y la cantidad', async () => {
      await openApertura();

      expect(checkbox('Incluir el grupo 1010').checked).toBe(true);
      expect(checkbox('Incluir el grupo 1003').checked).toBe(true);
      expect(checkbox('Incluir todos los grupos que pasarán a Abierto').checked).toBe(true);
      // Los excluidos no tienen casilla.
      expect(page().querySelector('input[aria-label="Incluir el grupo 1009"]')).toBeNull();
      expect(executeButton().textContent?.trim()).toBe('Abrir 2 grupos');
      expect(text('.execute-help')).toBe('2 de 2 grupos elegidos');
    });

    it('desmarcar uno cambia el botón; sin elegidos se deshabilita y explica por qué', async () => {
      await openApertura();

      await click(checkbox('Incluir el grupo 1010'));
      expect(executeButton().textContent?.trim()).toBe('Abrir 1 grupo');
      expect(checkbox('Incluir todos los grupos que pasarán a Abierto').indeterminate).toBe(true);

      await click(checkbox('Incluir todos los grupos que pasarán a Abierto'));
      expect(checkbox('Incluir el grupo 1003').checked).toBe(true);
      await click(checkbox('Incluir todos los grupos que pasarán a Abierto'));
      expect(checkbox('Incluir el grupo 1003').checked).toBe(false);
      expect(executeButton().disabled).toBe(true);
      expect(text('.execute-help')).toBe('Elija al menos un grupo.');
    });

    it('Iniciar clases: el botón con los grupos a cancelar', async () => {
      await open(`${ROUTE}?proceso=inicio`);
      await respond('2/cambios-estado/inicio', PREVIEW_INICIO);
      expect(executeButton().textContent?.trim()).toBe('Iniciar 1 grupo y cancelar 1');

      await click(checkbox('Incluir el grupo 1011'));
      expect(executeButton().textContent?.trim()).toBe('Iniciar 1 grupo');
    });

    it('la confirmación simple envía solo los elegidos; el resultado con omitidos y la vista previa recargada', async () => {
      await openApertura();
      await click(checkbox('Incluir el grupo 1010'));
      await click(executeButton());

      expect(dialog()?.classList).not.toContain('irreversible');
      expect(normalizeWhitespace(dialog()?.querySelector('h2')?.textContent ?? '')).toBe(
        '¿Abrir 1 grupo del periodo 2026-III?',
      );
      expect(normalizeWhitespace(dialog()?.textContent ?? '')).toContain(
        '1 grupo pasa de Planificado a Abierto. No se puede volver a Planificado.',
      );
      await click(dialogButton('Abrir 1 grupo')!);

      const request = previewRequest('2/cambios-estado/apertura');
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ grupoIds: [63] });
      request.flush(RESULT_CON_OMITIDOS);
      await render();

      expect(notified).toEqual(['Se abrió 1 grupo']);
      // El foco va al resumen, que queda aunque el botón se deshabilite.
      expect(document.activeElement?.classList).toContain('result');
      // La vista previa se vuelve a pedir.
      await respond('2/cambios-estado/apertura', { ...PREVIEW_APERTURA, aCambiar: [] });
      const result = page().querySelector('sm-banner.result');
      expect(result?.classList).toContain('tone-warning');
      expect(normalizeWhitespace(result?.textContent ?? '')).toContain('Se abrió 1 grupo.');
      expect(normalizeWhitespace(result?.textContent ?? '')).toContain('1 grupo no cambió:');
      expect(normalizeWhitespace(result?.querySelector('li')?.textContent ?? '').trim()).toBe(
        '1010: El grupo ya no está en estado Planificado.',
      );
      expect(texts('section h2')).toEqual(['Grupos que no pueden cambiar']);
      expect(text('.execute-help')).toBe('No hay grupos para abrir.');
    });

    it('con grupos a cancelar y aviso, la confirmación es reforzada y repite el aviso; sin omitidos, el resumen es de éxito', async () => {
      await open(`${ROUTE}?proceso=inicio`);
      await respond('2/cambios-estado/inicio', PREVIEW_INICIO);
      await click(executeButton());

      expect(dialog()?.classList).toContain('irreversible');
      expect(normalizeWhitespace(dialog()?.textContent ?? '')).toContain(
        '1 grupo sin matrículas activas pasa a Cancelado. No se puede volver a Cerrado. Aviso: Las clases del periodo 2026-III empiezan el 07/12/2026.',
      );
      expect(dialogButton('Volver')).toBeDefined();
      await click(dialogButton('Iniciar 1 grupo y cancelar 1')!);

      const request = previewRequest('2/cambios-estado/inicio');
      expect(request.request.body).toEqual({ grupoIds: [65, 71] });
      request.flush(RESULT_INICIO);
      await render();
      await respond('2/cambios-estado/inicio', PREVIEW_VACIA);

      expect(notified).toEqual(['Se inició 1 grupo y se canceló 1']);
      expect(page().querySelector('sm-banner.result')?.classList).toContain('tone-success');
    });

    it('con aviso y sin grupos a cancelar, también es reforzada', async () => {
      await open(`${ROUTE}?proceso=cierre`);
      await respond('2/cambios-estado/cierre', PREVIEW_CIERRE_CON_AVISO);
      await click(executeButton());

      expect(dialog()?.classList).toContain('irreversible');
      expect(dialogButton('Cancelar')).toBeDefined();
      await click(dialogButton('Cancelar')!);
      expect(dialog()).toBeNull();
    });

    it('409 CONCURRENCIA: el mensaje en la confirmación y "Actualizar la vista previa", que recarga', async () => {
      await open(`${ROUTE}?proceso=inicio`);
      await respond('2/cambios-estado/inicio', PREVIEW_INICIO);
      await click(executeButton());
      await click(dialogButton('Iniciar 1 grupo y cancelar 1')!);

      previewRequest('2/cambios-estado/inicio').flush(
        {
          title: 'Conflicto de concurrencia',
          status: 409,
          detail: 'Los datos cambiaron mientras se procesaba la solicitud. Intente de nuevo.',
          code: 'CONCURRENCIA',
          traceId: TRACE_ID,
        },
        { status: 409, statusText: 'Conflict' },
      );
      await render();

      const content = normalizeWhitespace(dialog()?.textContent ?? '');
      expect(content).toContain('Ningún grupo cambió');
      expect(content).toContain('Los datos cambiaron mientras se procesaba la solicitud.');
      await click(dialogButton('Actualizar la vista previa')!);

      expect(dialog()).toBeNull();
      await respond('2/cambios-estado/inicio', PREVIEW_INICIO);
      expect(notified).toEqual([]);
      expect(page().querySelector('sm-banner.result')).toBeNull();
    });

    it('el resumen se borra al cambiar de proceso', async () => {
      await openApertura();
      await click(executeButton());
      await click(dialogButton('Abrir 2 grupos')!);
      previewRequest('2/cambios-estado/apertura').flush(RESULT_CON_OMITIDOS);
      await render();
      await respond('2/cambios-estado/apertura', PREVIEW_APERTURA);
      expect(page().querySelector('sm-banner.result')).not.toBeNull();

      await navigateBy(() => toggle('Cerrar matrícula').querySelector('button')!.click());
      await respond('2/cambios-estado/cierre', PREVIEW_CIERRE_CON_AVISO);
      expect(page().querySelector('sm-banner.result')).toBeNull();
    });
  });
});

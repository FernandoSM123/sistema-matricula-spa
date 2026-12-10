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
} from '../../../../testing/cambios-estado';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { CambioEstadoPreviewResponse } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { CambioEstado } from './cambio-estado';

const API = 'http://api.prueba/api/v1';
const NOT_FOUND = { status: 404, statusText: 'Not Found' };
const ROUTE = '/grupos/cambios-estado';

describe('CambioEstado (V-39, RFF-42)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    // Hoy, en Costa Rica: 2026-11-20, dentro de la matrícula de 2026-III (sugiere Abrir matrícula).
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-20T18:00:00Z'));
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
    expect([...cambiar.querySelectorAll('th')].map((th) => th.textContent?.trim())).toEqual([
      'NRC',
      'Curso',
      'Profesor',
      'Modalidad',
      'Cupos',
    ]);
    expect([...cambiar.querySelectorAll('tr.mat-mdc-row td:first-child')].map((td) => td.textContent?.trim())).toEqual([
      '1010',
      '1003',
    ]);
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
});

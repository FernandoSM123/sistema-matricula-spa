import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { NavigationEnd, provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import {
  MATRICULA_ACTIVA,
  MATRICULAS_ACTUALES_PAGE,
  MATRICULAS_PAGE,
  PERIODO_VIGENTE,
  PERIODOS_PAGE,
} from '../../../../testing/matriculas';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { MyMatriculas, MyMatriculasState } from './my-matriculas';

const API = 'http://api.prueba/api/v1';
const ME_URL = `${API}/me/matriculas`;

describe('MyMatriculas (V-31, RFF-32)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, nombre: null }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'mis-matriculas', component: MyMatriculas }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
  });

  afterEach(() => http().verify());

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const router = () => TestBed.inject(Router);
  const tabs = () => [...page().querySelectorAll<HTMLElement>('[role="tab"]')];
  const activeTab = () =>
    normalizeWhitespace(page().querySelector('[role="tab"][aria-selected="true"]')?.textContent ?? '').trim();

  async function render() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  function flushVigente(found = true) {
    const request = http().expectOne(`${API}/periodos/vigente`);
    if (found) request.flush(PERIODO_VIGENTE);
    else request.flush({ status: 404, detail: 'No hay un periodo vigente.' }, { status: 404, statusText: 'Not Found' });
  }

  /** Abre "Actuales": responde el vigente y las activas. */
  async function openActuales(vigente = true): Promise<TestRequest | null> {
    harness = await RouterTestingHarness.create('/mis-matriculas');
    flushVigente(vigente);
    await render();
    if (!vigente) return null;
    const request = http().expectOne((r) => r.url === ME_URL);
    request.flush(MATRICULAS_ACTUALES_PAGE);
    await render();
    return request;
  }

  /** Abre "Historial": responde el vigente, los periodos y todas las matrículas. */
  async function openHistorial(address = '/mis-matriculas?pestana=historial'): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(address);
    flushVigente();
    http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    await render();
    const request = http().expectOne((r) => r.url === ME_URL);
    request.flush(MATRICULAS_PAGE);
    await render();
    return request;
  }

  async function navigateBy(action: () => void) {
    const navigated = firstValueFrom(router().events.pipe(filter((e) => e instanceof NavigationEnd)));
    action();
    await navigated;
    await render();
  }

  it('el encabezado, la oferta y la barra del periodo vigente con la fecha límite de retiro', async () => {
    await openActuales();

    expect(text('h1')).toBe('Mis matrículas');
    expect(text('.subtitle')).toBe('Sus cursos del periodo y su historial.');
    expect(page().querySelector('header a')?.getAttribute('href')).toBe('/oferta');
    expect(text('.periodo strong')).toBe('Periodo 2026-III');
    const spans = [...page().querySelectorAll('.periodo span')].map((s) =>
      normalizeWhitespace(s.textContent ?? '').trim(),
    );
    expect(spans).toEqual(['Matrícula del 09/11/2026 al 28/11/2026', 'Retiros hasta el 21/12/2026']);
  });

  it('sin pestaña en la URL, "Actuales": las activas del periodo vigente', async () => {
    const request = await openActuales();

    expect(tabs().map((t) => t.textContent?.trim())).toEqual(['Actuales', 'Historial']);
    expect(activeTab()).toBe('Actuales');
    expect(request!.request.params.get('estado')).toBe('Activa');
    expect(request!.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
    expect(page().querySelectorAll('tr.mat-mdc-row')).toHaveLength(2);
  });

  it('sin periodo vigente (404): sin barra, y "Actuales" avisa sin pedir las matrículas', async () => {
    await openActuales(false);

    http().expectNone((r) => r.url === ME_URL);
    expect(page().querySelector('.periodo')).toBeNull();
    expect(text('.empty .title')).toBe('No hay un periodo vigente.');
    expect(text('.empty p:last-child')).toBe('Sus matrículas anteriores están en la pestaña Historial.');
  });

  it('?pestana=historial abre "Historial", con sus filtros de la URL', async () => {
    const request = await openHistorial('/mis-matriculas?pestana=historial&estado=Retirada');

    expect(activeTab()).toBe('Historial');
    expect(request.request.params.get('estado')).toBe('Retirada');
    // Sin periodo en la URL, el vigente (COR-SPA-02 C-03).
    expect(request.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
    expect(page().querySelector('sm-filter-bar')).not.toBeNull();
  });

  it('cambiar a "Historial" deja solo la pestaña en la URL (supuesto 8)', async () => {
    harness = await RouterTestingHarness.create('/mis-matriculas?page=2');
    flushVigente();
    await render();
    http()
      .expectOne((r) => r.url === ME_URL)
      .flush(MATRICULAS_ACTUALES_PAGE);
    await render();

    await navigateBy(() => tabs()[1].click());
    expect(router().url).toBe('/mis-matriculas?pestana=historial');
    http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    await render();
    // `mat-tab-group` cambia de pestaña al hacer clic, antes de que la navegación quite `page`: puede
    // salir antes una petición con los parámetros viejos. La última es la que vale.
    const requests = http().match((r) => r.url === ME_URL);
    const last = requests[requests.length - 1];
    expect(last.request.params.has('estado')).toBe(false);
    expect(last.request.params.get('page')).toBe('1');
    for (const request of requests) if (!request.cancelled) request.flush(MATRICULAS_PAGE);
    await render();
    expect(activeTab()).toBe('Historial');
  });

  it('volver a "Actuales" quita la pestaña y los filtros del historial', async () => {
    await openHistorial('/mis-matriculas?pestana=historial&estado=Retirada&search=ING');

    await navigateBy(() => tabs()[0].click());
    expect(router().url).toBe('/mis-matriculas');
    http()
      .expectOne((r) => r.url === ME_URL)
      .flush(MATRICULAS_ACTUALES_PAGE);
    await render();
    expect(activeTab()).toBe('Actuales');
  });

  it('al llegar de matricular, la matrícula nueva lleva la marca "Nueva" (supuesto 5)', async () => {
    harness = await RouterTestingHarness.create();
    const state: MyMatriculasState = { nueva: MATRICULA_ACTIVA.id };
    await router().navigateByUrl('/mis-matriculas', { state });
    harness.detectChanges();
    flushVigente();
    await render();
    http()
      .expectOne((r) => r.url === ME_URL)
      .flush(MATRICULAS_ACTUALES_PAGE);
    await render();

    const badges = [...page().querySelectorAll('sm-status-badge')].map((b) => b.textContent?.trim());
    expect(badges.filter((b) => b === 'Nueva')).toHaveLength(1);
  });

  it('sin el estado de la navegación (al recargar), ninguna fila lleva la marca', async () => {
    await openActuales();

    const badges = [...page().querySelectorAll('sm-status-badge')].map((b) => b.textContent?.trim());
    expect(badges).not.toContain('Nueva');
  });
});

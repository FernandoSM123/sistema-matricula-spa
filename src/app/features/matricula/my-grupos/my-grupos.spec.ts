import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { GRUPOS_PROFESOR_PAGE, PERIODO_PASADO, PERIODO_VIGENTE, PERIODOS_PAGE } from '../../../../testing/matriculas';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { MyGrupos } from './my-grupos';

const API = 'http://api.prueba/api/v1';

describe('MyGrupos (V-35, RFF-37)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol: 'Profesor', nombre: null }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'mis-grupos', component: MyGrupos }], withComponentInputBinding()),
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

  async function render() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Abre la vista: el vigente (de la barra y de la lista, o su `404`), los periodos y los grupos. */
  async function open(address = '/mis-grupos', vigente = true) {
    harness = await RouterTestingHarness.create(address);
    http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    for (const request of http().match(`${API}/periodos/vigente`)) {
      if (vigente) request.flush(PERIODO_VIGENTE);
      else request.flush({ status: 404, detail: 'No hay periodo vigente.' }, { status: 404, statusText: 'Not Found' });
    }
    await render();
    const request = http().expectOne((r) => r.url === `${API}/me/grupos`);
    request.flush(GRUPOS_PROFESOR_PAGE);
    await render();
    return request;
  }

  it('el encabezado, "Ver mi horario" y la barra del periodo vigente con las fechas de clases', async () => {
    await open();

    expect(text('h1')).toBe('Mis grupos');
    expect(text('.subtitle')).toBe('Los grupos que imparte. Cada uno abre su detalle con los estudiantes inscritos.');
    const horario = page().querySelector('header a');
    expect(horario?.textContent?.trim()).toBe('Ver mi horario');
    expect(horario?.getAttribute('href')).toBe('/mi-horario');
    expect(
      [...page().querySelectorAll('.periodo > *')].map((e) => normalizeWhitespace(e.textContent ?? '').trim()),
    ).toEqual(['Periodo 2026-III', 'Clases del 07/12/2026 al 26/03/2027']);
    expect(page().querySelectorAll('tr.mat-mdc-row')).toHaveLength(2);
  });

  it('sin vigente: sin la barra, y la lista en "Todos los periodos"', async () => {
    const request = await open(undefined, false);

    expect(page().querySelector('.periodo')).toBeNull();
    expect(request.request.params.has('periodoId')).toBe(false);
  });

  it('el periodo de la URL llega a la lista', async () => {
    const request = await open(`/mis-grupos?periodoId=${PERIODO_PASADO.id}`);

    expect(request.request.params.get('periodoId')).toBe(String(PERIODO_PASADO.id));
  });
});

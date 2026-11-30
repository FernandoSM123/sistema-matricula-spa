import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  GRUPO_CON_CUPO,
  GRUPO_RANGOS_DISTINTOS,
  GRUPO_SIN_CUPO,
  OFERTA_PAGE,
  PERIODO_VIGENTE,
} from '../../../../testing/oferta';
import { NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { OfertaAcademicaResponse, PeriodoResponse } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { OfertaList } from './oferta-list';

const API = 'http://api.prueba/api/v1';
const EMPTY: Page<OfertaAcademicaResponse> = { items: [], page: 1, pageSize: 20, totalCount: 0 };

describe('OfertaList (V-01, RFF-07)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'oferta', component: OfertaList }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
  });

  afterEach(() => http().verify());

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();

  const ofertaRequest = (): TestRequest => http().expectOne((r) => r.url === `${API}/oferta-academica`);
  const periodoRequest = (): TestRequest => http().expectOne(`${API}/periodos/vigente`);

  async function render() {
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  /** Abre la oferta y responde las dos consultas; sin periodo, el `404`. */
  async function open(
    url = '/oferta',
    oferta: Page<OfertaAcademicaResponse> = OFERTA_PAGE,
    periodo: PeriodoResponse | null = PERIODO_VIGENTE,
  ): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(url);
    const request = ofertaRequest();
    request.flush(oferta);
    if (periodo) periodoRequest().flush(periodo);
    else periodoRequest().flush({ status: 404 }, { status: 404, statusText: 'Not Found' });
    await render();
    return request;
  }

  /** Las celdas de la fila de un NRC, por el encabezado de su columna. */
  function row(nrc: string): Record<string, string> {
    const headers = [...page().querySelectorAll('th')].map((th) => normalizeWhitespace(th.textContent ?? ''));
    const tr = [...page().querySelectorAll('tr.mat-mdc-row')].find((r) =>
      [...r.querySelectorAll('td')].some((td) => td.textContent?.trim() === nrc),
    );
    if (!tr) return {};
    return Object.fromEntries(
      [...tr.querySelectorAll('td')].map((td, i) => [headers[i], normalizeWhitespace(td.textContent ?? '').trim()]),
    );
  }

  it('muestra el título y una fila completa con las columnas de RFF-07', async () => {
    await open();

    expect(text('h1')).toBe('Oferta académica');
    expect(row(GRUPO_CON_CUPO.nrc)).toEqual({
      Curso: 'ING-101 · Inglés conversacional I',
      NRC: '1001',
      Profesor: 'Laura Jiménez Mora',
      Modalidad: 'Presencial',
      Aula: 'A-101',
      Horario: 'Lunes y miércoles6:00 p. m. – 8:00 p. m.',
      'Cupos disponibles': '7 de 25',
    });
  });

  it('sin aula, "—"; con 0 cupos, "Sin cupo" (verificación de SPEC-grupos)', async () => {
    await open();

    const fila = row(GRUPO_SIN_CUPO.nrc);
    expect(fila['Aula']).toBe('—');
    expect(fila['Cupos disponibles']).toBe('0 de 30 Sin cupo');
    expect(row(GRUPO_CON_CUPO.nrc)['Cupos disponibles']).not.toContain('Sin cupo');
  });

  it('horarios con rangos distintos, una línea por rango; sin bloques, "—"', async () => {
    const sinHorario = { ...GRUPO_CON_CUPO, grupoId: 9, nrc: '1009', horarios: [] };
    await open('/oferta', { ...OFERTA_PAGE, items: [GRUPO_RANGOS_DISTINTOS, sinHorario], totalCount: 2 });

    expect(row('1004')['Horario']).toBe('Martes5:00 p. m. – 7:00 p. m.Sábado9:00 a. m. – 12:00 p. m.');
    expect(row('1009')['Horario']).toBe('—');
  });

  it('la barra del periodo vigente con su rango de matrícula', async () => {
    await open();

    expect(text('.periodo strong')).toBe('Periodo 2026-III');
    expect(text('.periodo span')).toBe('Matrícula del 09/11/2026 al 28/11/2026');
  });

  it('sin periodo vigente (404): sin la barra y con el mensaje de vacío', async () => {
    await open('/oferta', EMPTY, null);

    expect(page().querySelector('.periodo')).toBeNull();
    expect(text('sm-content-state')).toBe('No hay oferta disponible en este momento.');
  });

  it('con periodo vigente y sin grupos abiertos: la barra y el mensaje de vacío (decisión 1)', async () => {
    await open('/oferta', EMPTY);

    expect(text('.periodo')).toContain('Periodo 2026-III');
    expect(text('sm-content-state')).toBe('No hay oferta disponible en este momento.');
  });

  it('un error del periodo que no es 404 tampoco muestra la barra (supuesto 2)', async () => {
    harness = await RouterTestingHarness.create('/oferta');
    ofertaRequest().flush(OFERTA_PAGE);
    periodoRequest().flush({ status: 500 }, { status: 500, statusText: 'Server Error' });
    await render();

    expect(page().querySelector('.periodo')).toBeNull();
    expect(row(GRUPO_CON_CUPO.nrc)['NRC']).toBe('1001');
  });

  it('los parámetros de la URL llegan a la API', async () => {
    const request = await open('/oferta?search=ing&modalidad=Virtual&page=2&pageSize=10');

    expect(request.request.params.get('search')).toBe('ing');
    expect(request.request.params.get('modalidad')).toBe('Virtual');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('10');
  });

  it('los parámetros inválidos se normalizan antes de llegar a la API (supuesto 3)', async () => {
    const request = await open('/oferta?modalidad=Foo&page=abc&pageSize=15');

    expect(request.request.params.has('modalidad')).toBe(false);
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('pageSize')).toBe('20');
  });

  it('un error de la oferta muestra el estado de error con "Reintentar"', async () => {
    harness = await RouterTestingHarness.create('/oferta');
    ofertaRequest().flush({ status: 500, traceId: 'abc' }, { status: 500, statusText: 'Server Error' });
    periodoRequest().flush(PERIODO_VIGENTE);
    await render();

    expect(page().querySelector('sm-content-state [role="alert"]')).not.toBeNull();
    expect([...page().querySelectorAll('sm-content-state button')].map((b) => b.textContent?.trim())).toContain(
      'Reintentar',
    );
  });
});

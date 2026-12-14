import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { NavigationEnd, provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  GRUPO_CON_CUPO,
  GRUPO_RANGOS_DISTINTOS,
  GRUPO_SIN_CUPO,
  OFERTA_PAGE,
  PERIODO_VIGENTE,
} from '../../../../testing/oferta';
import { MATRICULA_ACTIVA, pageOf } from '../../../../testing/matriculas';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { OfertaAcademicaResponse, PeriodoResponse } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import type { MatriculaResponse, Rol } from '../../../api/models';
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
      Acciones: 'Inicie sesión para matricular',
    });
  });

  it('sin aula, "—"; con 0 cupos, "Sin cupo" (verificación de SPEC-06-grupos)', async () => {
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

  describe('filtros y paginación en la URL (RUI-10, RUI-11)', () => {
    const url = () => TestBed.inject(Router).url;
    const button = (label: string) =>
      [...page().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label);
    /** La lupa de la barra de filtros: un botón de ícono, sin texto. */
    const searchButton = () => page().querySelector<HTMLButtonElement>('sm-filter-bar button[aria-label="Buscar"]')!;
    const searchBox = () => page().querySelector<HTMLInputElement>('sm-filter-bar input[type="search"]')!;

    /**
     * Hace la acción, espera la navegación que provoca y responde la consulta nueva de la oferta.
     * No usa `whenStable()`: esperaría también la consulta pendiente.
     */
    async function navigateBy(action: () => void, oferta: Page<OfertaAcademicaResponse> = OFERTA_PAGE) {
      const navigated = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
      action();
      await navigated;
      TestBed.tick();
      ofertaRequest().flush(oferta);
      await render();
    }

    async function search(text: string) {
      searchBox().value = text;
      searchBox().dispatchEvent(new Event('input'));
      harness.detectChanges();
      await navigateBy(() => searchButton().click());
    }

    async function chooseModalidad(label: string) {
      page().querySelector<HTMLElement>('mat-select .mat-mdc-select-trigger')!.click();
      harness.detectChanges();
      const option = [...document.querySelectorAll<HTMLElement>('mat-option')].find(
        (o) => o.textContent?.trim() === label,
      );
      await navigateBy(() => option!.click());
    }

    it('buscar navega con la búsqueda y vuelve a la página 1, conservando el tamaño', async () => {
      await open('/oferta?page=3&pageSize=10');
      await search('  adm ');

      expect(url()).toBe('/oferta?search=adm&pageSize=10');
    });

    it('la modalidad se aplica al elegirla, con la página 1; "Todas" la quita', async () => {
      await open('/oferta?search=ing&page=2');
      await chooseModalidad('Híbrida');
      expect(url()).toBe('/oferta?search=ing&modalidad=Hibrida');

      await chooseModalidad('Todas');
      expect(url()).toBe('/oferta?search=ing');
    });

    it('el campo de búsqueda y el selector muestran lo que trae la URL', async () => {
      await open('/oferta?search=ing&modalidad=Virtual');

      expect(searchBox().value).toBe('ing');
      expect(text('mat-select')).toBe('Virtual');
    });

    it('la página siguiente conserva los filtros; el tamaño también', async () => {
      await open('/oferta?search=ing', { ...OFERTA_PAGE, totalCount: 45 });
      await navigateBy(() => page().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click(), {
        ...OFERTA_PAGE,
        page: 2,
        totalCount: 45,
      });

      expect(url()).toBe('/oferta?search=ing&page=2');
    });

    it('"Limpiar filtros" quita la búsqueda y la modalidad, y conserva el tamaño', async () => {
      await open('/oferta?search=ing&modalidad=Virtual&page=2&pageSize=50');
      await navigateBy(() => button('Limpiar filtros')!.click());

      expect(url()).toBe('/oferta?pageSize=50');
    });

    it('sin filtros, "Limpiar filtros" queda deshabilitado (COR-SPA-02 C-01)', async () => {
      await open('/oferta?page=2');

      expect((button('Limpiar filtros') as HTMLButtonElement).disabled).toBe(true);
    });

    it('vacío con filtros: "No hay resultados..." y su "Limpiar filtros" (RUI-13)', async () => {
      await open('/oferta?search=xyz', EMPTY);

      const state = page().querySelector('sm-content-state')!;
      expect(normalizeWhitespace(state.textContent ?? '')).toContain('No hay resultados para los filtros aplicados.');
      expect(normalizeWhitespace(state.textContent ?? '')).not.toContain('No hay oferta disponible');
      await navigateBy(() => state.querySelector<HTMLButtonElement>('button')!.click());

      expect(url()).toBe('/oferta');
    });

    it('un filtro nuevo quita los parámetros que no son del listado', async () => {
      await open('/oferta?aviso=otro');
      await search('adm');

      expect(url()).toBe('/oferta?search=adm');
    });
  });

  describe('acciones del visitante y aviso "Cerró sesión" (RFF-07, RFF-04)', () => {
    const url = () => TestBed.inject(Router).url;
    const headerActions = () =>
      [...page().querySelectorAll('header .actions a')].map((a) => [a.textContent?.trim(), a.getAttribute('href')]);
    const headers = () => [...page().querySelectorAll('th')].map((th) => th.textContent?.trim());
    const rowLinks = () =>
      [...page().querySelectorAll<HTMLAnchorElement>('td a')].filter((a) =>
        a.textContent?.includes('Inicie sesión para matricular'),
      );

    it('visitante: "Iniciar sesión" y "Registrarse" en el encabezado', async () => {
      await open();

      expect(headerActions()).toEqual([
        ['Iniciar sesión', '/iniciar-sesion'],
        ['Registrarse', '/registro'],
      ]);
    });

    it('visitante: "Inicie sesión para matricular" en cada grupo, que vuelve a la oferta con sus filtros y sin el aviso', async () => {
      await open('/oferta?search=ing&modalidad=Virtual&page=2&aviso=sesion-cerrada');

      expect(headers()).toContain('Acciones');
      const links = rowLinks();
      expect(links).toHaveLength(OFERTA_PAGE.items.length);
      expect(links[0].getAttribute('href')).toBe(
        '/iniciar-sesion?volver=' + encodeURIComponent('/oferta?search=ing&modalidad=Virtual&page=2'),
      );
    });

    it.each<Rol>(['Profesor', 'Administrador'])(
      'con sesión (%s): sin las acciones del visitante ni la columna, y sin pedir matrículas',
      async (rol) => {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol, nombre: null }));
        await open();

        expect(headerActions()).toEqual([]);
        expect(headers()).not.toContain('Acciones');
        expect(rowLinks()).toHaveLength(0);
        http().expectNone((r) => r.url === `${API}/me/matriculas`);
      },
    );

    it('con aviso=sesion-cerrada-demo, solo "Cerró sesión.": la API cerró solo esa sesión (RN-52, SPEC-20-modo-demo)', async () => {
      await open('/oferta?aviso=sesion-cerrada-demo');
      expect(text('sm-banner')).toContain('Cerró sesión.');
      expect(text('sm-banner')).not.toContain('dispositivos');
    });

    it('con aviso=sesion-cerrada, el aviso arriba', async () => {
      await open('/oferta?aviso=sesion-cerrada');
      expect(text('sm-banner')).toContain('Cerró sesión. La sesión se cerró en todos sus dispositivos.');
    });

    it.each(['/oferta', '/oferta?aviso=otro'])('%s no muestra el aviso', async (address) => {
      await open(address);
      expect(page().querySelector('sm-banner')).toBeNull();
    });

    it('"Cerrar" quita el aviso de la dirección y conserva los filtros, sin volver a pedir la oferta', async () => {
      await open('/oferta?search=ing&aviso=sesion-cerrada');
      const navigated = firstValueFrom(TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)));
      [...page().querySelectorAll<HTMLButtonElement>('sm-banner button')]
        .find((b) => b.textContent?.trim() === 'Cerrar')!
        .click();
      await navigated;
      await render();

      expect(url()).toBe('/oferta?search=ing');
      expect(page().querySelector('sm-banner')).toBeNull();
    });
  });

  describe('el estudiante: "Matricular" y "Ya matriculado" (RFF-30, supuesto 6 de SPEC-15-matricula)', () => {
    beforeEach(() => sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, nombre: null })));

    /** Abre la oferta como estudiante y responde sus matrículas activas del vigente. */
    async function openAsEstudiante(activas: Page<MatriculaResponse>): Promise<TestRequest> {
      // Sin `open()`: su `whenStable` esperaría la petición de las matrículas, que sale después del vigente.
      harness = await RouterTestingHarness.create('/oferta');
      ofertaRequest().flush(OFERTA_PAGE);
      periodoRequest().flush(PERIODO_VIGENTE);
      for (let i = 0; i < 3; i++) {
        TestBed.tick();
        await new Promise((resolve) => setTimeout(resolve));
      }
      const request = http().expectOne((r) => r.url === `${API}/me/matriculas`);
      request.flush(activas);
      await render();
      return request;
    }

    const acciones = (nrc: string) => row(nrc)['Acciones'];
    const headers = () => [...page().querySelectorAll('th')].map((th) => th.textContent?.trim());
    const headerActions = () => [...page().querySelectorAll('header a')].map((a) => a.textContent?.trim());

    it('pide sus matrículas activas del vigente una sola vez, con hasta 100', async () => {
      const request = await openAsEstudiante(pageOf([]));

      expect(request.request.params.get('estado')).toBe('Activa');
      expect(request.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
      expect(request.request.params.get('pageSize')).toBe('100');
    });

    it('"Matricular" con cupo, "Ya matriculado" donde tiene matrícula activa y "—" sin cupo', async () => {
      await openAsEstudiante(pageOf([{ ...MATRICULA_ACTIVA, grupoId: GRUPO_RANGOS_DISTINTOS.grupoId }]));

      expect(headers()).toContain('Acciones');
      expect(acciones(GRUPO_CON_CUPO.nrc)).toBe('Matricular');
      expect(acciones(GRUPO_RANGOS_DISTINTOS.nrc)).toBe('Ya matriculado');
      expect(acciones(GRUPO_SIN_CUPO.nrc)).toBe('—');
      expect(headerActions()).toEqual([]);
    });

    it('sin periodo vigente no pide sus matrículas', async () => {
      await open('/oferta', EMPTY, null);

      http().expectNone((r) => r.url === `${API}/me/matriculas`);
    });
  });
});

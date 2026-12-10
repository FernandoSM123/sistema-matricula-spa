import { BreakpointObserver } from '@angular/cdk/layout';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import {
  HORARIO_ESTUDIANTE,
  HORARIO_PROFESOR,
  PERIODO_PASADO,
  PERIODO_VIGENTE,
  PERIODOS_PAGE,
} from '../../../../testing/matriculas';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import type { HorarioMode } from './horario-block';
import { HorarioSection, HorarioSource } from './horario-section';

const API = 'http://api.prueba/api/v1';

let source: HorarioSource = 'me';
let mode: HorarioMode = 'estudiante';
let showOferta = false;

/** La vista, reducida a la sección: recibe el `periodoId` de la URL y lo pasa. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HorarioSection],
  template: `<sm-horario-section
    [source]="source"
    [mode]="mode"
    [periodoId]="periodoId()"
    [showOferta]="showOferta"
  />`,
})
class Host {
  readonly periodoId = input<string>();
  protected readonly source = source;
  protected readonly mode = mode;
  protected readonly showOferta = showOferta;
}

@Component({ template: '<h1>Grupo</h1>' })
class GrupoStub {}

describe('HorarioSection (RFF-36, decisión 1 de SPEC-15-matricula)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    source = 'me';
    mode = 'estudiante';
    showOferta = false;
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'horario', component: Host },
            { path: 'grupos/:id', component: GrupoStub },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        // Pantalla angosta: la lista por día, sin cargar FullCalendar.
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: true, breakpoints: {} }) } },
      ],
    });
  });

  afterEach(() => http().verify());

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const url = () => TestBed.inject(Router).url;
  const blocks = () =>
    [...page().querySelectorAll<HTMLButtonElement>('button.block')].map((b) =>
      normalizeWhitespace(b.textContent ?? '').trim(),
    );

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Abre la sección y responde los periodos y el vigente (o su `404`). */
  async function open(address = '/horario', vigente = true) {
    harness = await RouterTestingHarness.create(address);
    http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    const request = http().expectOne(`${API}/periodos/vigente`);
    if (vigente) request.flush(PERIODO_VIGENTE);
    else request.flush({ status: 404, detail: 'No hay periodo vigente.' }, { status: 404, statusText: 'Not Found' });
    await settle();
  }

  const horarioRequest = (horarioUrl = `${API}/me/horario`): TestRequest =>
    http().expectOne((r) => r.url === horarioUrl);

  it('empieza en el vigente: /me/horario con su periodo, y los bloques con el aula y el profesor', async () => {
    await open();
    const request = horarioRequest();
    expect(request.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
    request.flush(HORARIO_ESTUDIANTE);
    await settle();

    expect(text('h2')).toBe('Horario semanal');
    expect(text('.mat-mdc-select-value')).toBe('2026-III (vigente)');
    expect(blocks()[0]).toBe('6:00 p. m. – 8:00 p. m. · 1001 Inglés conversacional I · A-101 · Laura Jiménez Mora');
  });

  it('el modo profesor: el aula o "Virtual"', async () => {
    mode = 'profesor';
    await open();
    horarioRequest().flush(HORARIO_PROFESOR);
    await settle();

    expect(blocks()).toContain('6:00 p. m. – 8:00 p. m. · 1001 Inglés conversacional I · A-101');
    expect(blocks()).toContain('8:00 a. m. – 11:00 a. m. · 1002 Inglés conversacional I · Virtual');
  });

  it('con un periodo en la URL, ese periodo', async () => {
    await open(`/horario?periodoId=${PERIODO_PASADO.id}`);
    const request = horarioRequest();
    expect(request.request.params.get('periodoId')).toBe(String(PERIODO_PASADO.id));
    request.flush([]);
    await settle();

    expect(text('.empty .title')).toBe('No hay clases en el periodo 2026-II.');
  });

  it('sin vigente: "Elija un periodo", sin pedir el horario (RFF-29)', async () => {
    await open(undefined, false);

    http().expectNone((r) => r.url === `${API}/me/horario`);
    expect(text('.mat-mdc-select-placeholder')).toBe('Elija un periodo');
    expect(text('.empty .title')).toBe('No hay un periodo vigente.');
    expect(text('.empty .hint')).toBe('Elija un periodo para ver el horario.');
  });

  it('el vacío, con el nombre del periodo y sin acción', async () => {
    await open();
    horarioRequest().flush([]);
    await settle();
    expect(text('.empty .title')).toBe('No hay clases en el periodo 2026-III.');
    expect(page().querySelector('.empty a')).toBeNull();
  });

  it('con showOferta, el vacío lleva "Ver la oferta académica"', async () => {
    showOferta = true;
    await open();
    horarioRequest().flush([]);
    await settle();

    const link = page().querySelector('.empty a');
    expect(link?.textContent?.trim()).toBe('Ver la oferta académica');
    expect(link?.getAttribute('href')).toBe('/oferta');
  });

  it('cambiar el periodo lo pone en la URL', async () => {
    await open();
    horarioRequest().flush([]);
    await settle();

    page().querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    await settle();
    [...document.querySelectorAll<HTMLElement>('mat-option')]
      .find((o) => o.textContent?.trim() === PERIODO_PASADO.nombre)!
      .click();
    await settle();

    expect(url()).toBe(`/horario?periodoId=${PERIODO_PASADO.id}`);
    expect(horarioRequest().request.params.get('periodoId')).toBe(String(PERIODO_PASADO.id));
  });

  it('un bloque abre su grupo (V-30)', async () => {
    await open();
    horarioRequest().flush(HORARIO_ESTUDIANTE);
    await settle();

    page().querySelector<HTMLButtonElement>('button.block')!.click();
    await settle();
    expect(url()).toBe('/grupos/61');
  });

  it.each<[HorarioSource, string]>([
    [{ estudianteId: 7 }, `${API}/estudiantes/7/horario`],
    [{ profesorId: 41 }, `${API}/profesores/41/horario`],
  ])('con otra fuente (%o), su endpoint', async (other, horarioUrl) => {
    source = other;
    await open();

    expect(horarioRequest(horarioUrl).request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
    http().expectNone((r) => r.url === `${API}/me/horario`);
  });
});

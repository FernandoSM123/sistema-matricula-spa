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
  AULA_ACTIVA,
  OCUPACION,
  PERIODO_PASADO,
  PERIODO_VIGENTE,
  PERIODOS_PAGE,
} from '../../../../../testing/catalogos';
import { normalizeWhitespace } from '../../../../../testing/whitespace';
import { API_URL } from '../../../../api/api-url';
import { errorInterceptor } from '../../../../core/http/error-interceptor';
import { AulaOcupacion, toScheduleBlock } from './aula-ocupacion';

const API = 'http://api.prueba/api/v1';
const OCUPACION_URL = `${API}/aulas/${AULA_ACTIVA.id}/ocupacion`;

/** El detalle, reducido a la sección: recibe el `periodoId` de la URL y lo pasa. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AulaOcupacion],
  template: `<sm-aula-ocupacion [aulaId]="21" [periodoId]="periodoId()" />`,
})
class Host {
  readonly periodoId = input<string>();
}

@Component({ template: '<h1>Grupo</h1>' })
class GrupoStub {}

describe('AulaOcupacion (V-27, RFF-22, RF-41)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'aulas/:id', component: Host },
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
  async function open(address = `/aulas/${AULA_ACTIVA.id}`, vigente = true) {
    harness = await RouterTestingHarness.create(address);
    http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    const request = http().expectOne(`${API}/periodos/vigente`);
    if (vigente) request.flush(PERIODO_VIGENTE);
    else request.flush({ status: 404, detail: 'No hay periodo vigente.' }, { status: 404, statusText: 'Not Found' });
    await settle();
  }

  const ocupacionRequest = (): TestRequest => http().expectOne((r) => r.url === OCUPACION_URL);

  it('toScheduleBlock(): NRC, curso y el profesor de detalle', () => {
    expect(toScheduleBlock(OCUPACION[0])).toEqual({
      dia: 'Lunes',
      horaInicio: '17:30:00',
      horaFin: '20:30:00',
      grupoId: 91,
      nrc: '1005',
      curso: 'Programación en Python',
      detail: 'Carlos Vargas Solís',
    });
  });

  it('empieza en el vigente y muestra los bloques con NRC, curso y profesor', async () => {
    await open();
    const request = ocupacionRequest();
    expect(request.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
    request.flush(OCUPACION);
    await settle();

    expect(text('.mat-mdc-select-value')).toBe('2026-III (vigente)');
    expect(blocks()).toEqual([
      '5:30 p. m. – 8:30 p. m. · 1005 Programación en Python · Carlos Vargas Solís',
      '5:00 p. m. – 7:00 p. m. · 1004 Excel para la oficina · Carlos Vargas Solís',
      '8:00 a. m. – 10:00 a. m. · 1004 Excel para la oficina · Carlos Vargas Solís',
    ]);
  });

  it('con un periodo en la URL, ese periodo', async () => {
    await open(`/aulas/${AULA_ACTIVA.id}?periodoId=${PERIODO_PASADO.id}`);
    const request = ocupacionRequest();
    expect(request.request.params.get('periodoId')).toBe(String(PERIODO_PASADO.id));
    request.flush([]);
    await settle();
    expect(text('.empty .title')).toBe('El aula no tiene clases en 2026-II.');
  });

  it('sin vigente: "Elija un periodo", sin pedir la ocupación (RFF-29)', async () => {
    await open(undefined, false);
    http().expectNone((r) => r.url === OCUPACION_URL);
    expect(text('.mat-mdc-select-placeholder')).toBe('Elija un periodo');
    expect(text('.empty .title')).toBe('Elija un periodo para ver la ocupación.');
  });

  it('el vacío con el nombre del periodo y la sugerencia', async () => {
    await open();
    ocupacionRequest().flush([]);
    await settle();
    expect(text('.empty .title')).toBe('El aula no tiene clases en 2026-III.');
    expect(text('.empty .hint')).toBe('Cambie el periodo para ver la ocupación de otros periodos.');
  });

  it('cambiar el periodo lo pone en la URL del detalle', async () => {
    await open();
    ocupacionRequest().flush([]);
    await settle();

    page().querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    await settle();
    [...document.querySelectorAll<HTMLElement>('mat-option')]
      .find((o) => o.textContent?.trim() === PERIODO_PASADO.nombre)!
      .click();
    await settle();

    expect(url()).toBe(`/aulas/${AULA_ACTIVA.id}?periodoId=${PERIODO_PASADO.id}#ocupacion`);
    expect(ocupacionRequest().request.params.get('periodoId')).toBe(String(PERIODO_PASADO.id));
  });

  it('un bloque abre su grupo (V-30)', async () => {
    await open();
    ocupacionRequest().flush(OCUPACION);
    await settle();

    page().querySelector<HTMLButtonElement>('button.block')!.click();
    await settle();
    expect(url()).toBe('/grupos/91');
  });
});

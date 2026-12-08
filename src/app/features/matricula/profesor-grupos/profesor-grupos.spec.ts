import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  GRUPOS_PROFESOR_PAGE,
  pageOf,
  PERIODO_PASADO,
  PERIODO_VIGENTE,
  PERIODOS_PAGE,
} from '../../../../testing/matriculas';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { GrupoResponse } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { ProfesorGrupos } from './profesor-grupos';

const API = 'http://api.prueba/api/v1';
const ME_URL = `${API}/me/grupos`;

let profesorId: number | null = null;

/** La vista, reducida a la sección: recibe los parámetros de la URL y los pasa. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProfesorGrupos],
  template: `<sm-profesor-grupos
    [profesorId]="profesorId"
    [periodoId]="periodoId()"
    [page]="page()"
    [pageSize]="pageSize()"
  />`,
})
class Host {
  readonly periodoId = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();
  protected readonly profesorId = profesorId;
}

describe('ProfesorGrupos (V-35, pestaña "Grupos" de V-19, RFF-37)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    profesorId = null;
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'grupos-profesor', component: Host }], withComponentInputBinding()),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
  });

  afterEach(() => http().verify());

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const url = () => TestBed.inject(Router).url;
  const headers = () => [...page().querySelectorAll('th')].map((th) => th.textContent?.trim());
  function row(nrc: string): Record<string, string> {
    const tr = [...page().querySelectorAll('tr.mat-mdc-row')].find(
      (r) => r.querySelector('td')?.textContent?.trim() === nrc,
    );
    const names = headers();
    return Object.fromEntries(
      [...(tr?.querySelectorAll('td') ?? [])].map((td, i) => [
        names[i] ?? '',
        normalizeWhitespace(td.textContent ?? '').trim(),
      ]),
    );
  }

  async function render() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Abre la sección, responde los periodos y el vigente (o su `404`) y los grupos. */
  async function open(
    address = '/grupos-profesor',
    { vigente = true, grupos = GRUPOS_PROFESOR_PAGE, listUrl = ME_URL } = {},
  ): Promise<TestRequest> {
    harness = await RouterTestingHarness.create(address);
    http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
    const vigenteRequest = http().expectOne(`${API}/periodos/vigente`);
    if (vigente) vigenteRequest.flush(PERIODO_VIGENTE);
    else
      vigenteRequest.flush(
        { status: 404, detail: 'No hay periodo vigente.' },
        { status: 404, statusText: 'Not Found' },
      );
    await render();
    const request = http().expectOne((r) => r.url === listUrl);
    request.flush(grupos);
    await render();
    return request;
  }

  it('empieza en el vigente: /me/grupos con su periodo y las columnas de la spec', async () => {
    const request = await open();

    expect(request.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
    expect(text('.mat-mdc-select-value')).toBe('2026-III (vigente)');
    expect(headers()).toEqual([
      'NRC',
      'Curso',
      'Periodo',
      'Modalidad',
      'Aula',
      'Horario',
      'Cupos ocupados',
      'Estado',
      'Acciones',
    ]);
    expect(row('1001')).toEqual({
      NRC: '1001',
      Curso: 'ING-101 · Inglés conversacional I',
      Periodo: '2026-III',
      Modalidad: 'Presencial',
      Aula: 'A-101',
      Horario: 'Lunes y miércoles6:00 p. m. – 8:00 p. m.',
      'Cupos ocupados': '18 de 25',
      Estado: 'Abierto',
      Acciones: '',
    });
  });

  it('sin aula, "—"; los cupos ocupados de un grupo lleno', async () => {
    await open();

    expect(row('1002')['Aula']).toBe('—');
    expect(row('1002')['Cupos ocupados']).toBe('30 de 30');
  });

  it('sin vigente: empieza en "Todos los periodos", sin periodoId', async () => {
    const request = await open(undefined, { vigente: false });

    expect(request.request.params.has('periodoId')).toBe(false);
    expect(text('.mat-mdc-select-value')).toBe('Todos los periodos');
  });

  it('el periodo y la página de la URL', async () => {
    const request = await open(`/grupos-profesor?periodoId=${PERIODO_PASADO.id}&page=2&pageSize=50`);

    expect(request.request.params.get('periodoId')).toBe(String(PERIODO_PASADO.id));
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('50');
  });

  it('el vacío con el nombre del periodo y la sugerencia', async () => {
    await open(undefined, { grupos: pageOf<GrupoResponse>([]) });

    expect(text('.empty .title')).toBe('No tiene grupos en el periodo 2026-III.');
    expect(text('.empty .hint')).toBe('Elija "Todos los periodos" para ver sus grupos anteriores.');
  });

  it('elegir "Todos los periodos" lo pone en la URL, con la página 1', async () => {
    await open('/grupos-profesor?page=2');

    page().querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    await render();
    [...document.querySelectorAll<HTMLElement>('mat-option')]
      .find((o) => o.textContent?.trim() === 'Todos los periodos')!
      .click();
    await render();

    expect(url()).toBe('/grupos-profesor?periodoId=todos');
    expect(
      http()
        .expectOne((r) => r.url === ME_URL)
        .request.params.has('periodoId'),
    ).toBe(false);
  });

  it('"Ver grupo" en el menú de la fila abre V-30', async () => {
    await open();

    page().querySelector<HTMLButtonElement>('.row-menu')!.click();
    await render();
    const items = [...document.querySelectorAll<HTMLElement>('.mat-mdc-menu-item')];
    expect(items.map((i) => i.textContent?.trim())).toEqual(['Ver grupo']);
    expect(items[0].getAttribute('href')).toBe('/grupos/61');
  });

  it('con profesorId, /profesores/{id}/grupos', async () => {
    profesorId = 41;
    await open(undefined, { listUrl: `${API}/profesores/41/grupos` });

    http().expectNone((r) => r.url === ME_URL);
  });
});

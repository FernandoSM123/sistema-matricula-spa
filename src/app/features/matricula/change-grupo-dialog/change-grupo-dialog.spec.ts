import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { firstValueFrom } from 'rxjs';
import {
  GRUPO_DESTINO,
  GRUPO_DESTINO_SIN_CUPO,
  GRUPO_ORIGEN,
  GRUPOS_ING_101_PAGE,
  MATRICULA_ACTIVA,
  pageOf,
} from '../../../../testing/matriculas';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { GrupoResponse, MatriculaResponse } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { ChangeGrupoDialog, ChangeGrupoDialogData } from './change-grupo-dialog';

const API = 'http://api.prueba/api/v1';
const GRUPOS_URL = `${API}/cursos/${MATRICULA_ACTIVA.cursoId}/grupos`;
const CAMBIO_URL = `${API}/matriculas/${MATRICULA_ACTIVA.id}/cambio-grupo`;
const NUEVA: MatriculaResponse = { ...MATRICULA_ACTIVA, id: 310, grupoId: GRUPO_DESTINO.id, nrc: '1008' };
const conflict = (code: string, detail: string) =>
  [
    { status: 409, code, detail },
    { status: 409, statusText: 'Conflict' },
  ] as const;

describe('ChangeGrupoDialog (V-33, RFF-34)', () => {
  let overlay: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const dialog = () => overlay.querySelector<HTMLElement>('sm-change-grupo-dialog')!;
  const text = (selector: string) => normalizeWhitespace(dialog().querySelector(selector)?.textContent ?? '').trim();
  const buttons = () =>
    [...dialog().querySelectorAll<HTMLButtonElement>('mat-dialog-actions button')].map((b) =>
      normalizeWhitespace(b.textContent ?? '').trim(),
    );
  const button = (label: string) =>
    [...dialog().querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => normalizeWhitespace(b.textContent ?? '').trim() === label,
    )!;
  const submitButton = () => dialog().querySelector<HTMLButtonElement>('sm-submit-button button')!;
  const options = () =>
    [...dialog().querySelectorAll('mat-radio-button')].map((o) => ({
      text: [...(o.querySelector('.option')?.children ?? [])].map((c) =>
        normalizeWhitespace(c.textContent ?? '').trim(),
      ),
      disabled: o.querySelector('input')!.disabled,
      checked: o.querySelector('input')!.checked,
    }));
  const radio = (index: number) => dialog().querySelectorAll<HTMLInputElement>('mat-radio-button input')[index];
  const errorParagraphs = () =>
    [...dialog().querySelectorAll('sm-action-error p')].map((p) => normalizeWhitespace(p.textContent ?? '').trim());

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  function flushGrupos(page: Page<GrupoResponse> = GRUPOS_ING_101_PAGE): TestRequest {
    const request = http().expectOne((r) => r.url === GRUPOS_URL);
    request.flush(page);
    return request;
  }

  /** Abre la ventana y responde los grupos del curso en el periodo. */
  async function open(data: Partial<ChangeGrupoDialogData> = {}, page?: Page<GrupoResponse>) {
    const ref = TestBed.inject(MatDialog).open<ChangeGrupoDialog, ChangeGrupoDialogData, MatriculaResponse>(
      ChangeGrupoDialog,
      { data: { matricula: MATRICULA_ACTIVA, ...data } },
    );
    const closed = firstValueFrom(ref.afterClosed());
    await settle();
    const request = flushGrupos(page);
    await settle();
    return { closed, request };
  }

  /** Elige el destino 1008 y "Cambiar al grupo 1008", con la respuesta de la API. */
  async function change(...response: Parameters<TestRequest['flush']>) {
    radio(0).click();
    await settle();
    button('Cambiar al grupo 1008').click();
    await settle();
    const request = http().expectOne({ method: 'POST', url: CAMBIO_URL });
    request.flush(...response);
    await settle();
    return request;
  }

  it('pide los grupos del curso en el periodo de la matrícula (hasta 100)', async () => {
    const { request } = await open();

    expect(request.request.params.get('periodoId')).toBe(String(MATRICULA_ACTIVA.periodoId));
    expect(request.request.params.get('pageSize')).toBe('100');
  });

  it('el título, el grupo actual, los destinos, el aviso y "Cambiar de grupo" deshabilitado', async () => {
    await open();

    expect(text('h2')).toBe('Cambiar de grupo en ING-101 · Inglés conversacional I');
    expect(text('section:first-of-type p')).toBe(
      '1001 · Laura Jiménez Mora · Presencial, A-101 · Lunes y miércoles, 6:00 p. m. – 8:00 p. m.',
    );
    expect(options()).toEqual([
      {
        text: [
          '1008 · Laura Jiménez Mora · Presencial, A-101',
          'Viernes, 5:00 p. m. – 8:00 p. m. · 15 de 25 cupos disponibles',
          'Abierto',
        ],
        disabled: false,
        checked: false,
      },
      {
        text: [
          '1002 · Laura Jiménez Mora · Virtual',
          'Sábado, 8:00 a. m. – 11:00 a. m. · 0 de 30 cupos disponibles',
          'Sin cupo',
        ],
        disabled: true,
        checked: false,
      },
    ]);
    expect(text('.note')).toBe(
      'El cambio se hace completo o no se hace: si no se puede matricular en el grupo destino, conserva su matrícula en el grupo 1001.',
    );
    expect(buttons()).toEqual(['Cancelar', 'Cambiar de grupo']);
    expect(submitButton().disabled).toBe(true);
  });

  it('sin el grupo de origen en la lista: el grupo actual con los datos de la matrícula (supuesto 3)', async () => {
    await open({}, pageOf([GRUPO_DESTINO]));

    expect(text('section:first-of-type p')).toBe('1001 · Laura Jiménez Mora · Presencial');
  });

  it('sin destinos con cupo: el mensaje, y "Cambiar" sigue deshabilitado', async () => {
    await open({}, pageOf([GRUPO_ORIGEN, GRUPO_DESTINO_SIN_CUPO]));

    expect(text('.empty')).toBe('No hay otros grupos de ING-101 con cupo en el periodo 2026-III.');
    expect(options()).toHaveLength(1);
    expect(submitButton().disabled).toBe(true);
  });

  it('elegir un destino: "Cambiar al grupo 1008"; con 201 se cierra con la matrícula nueva', async () => {
    const { closed } = await open();
    const request = await change(NUEVA, { status: 201, statusText: 'Created' });

    expect(request.request.body).toEqual({ grupoDestinoId: GRUPO_DESTINO.id });
    expect(await closed).toEqual(NUEVA);
  });

  it('el destino que llega de V-32 (decisión 3), ya elegido', async () => {
    await open({ destinoId: GRUPO_DESTINO.id });

    expect(options()[0].checked).toBe(true);
    expect(buttons()).toEqual(['Cancelar', 'Cambiar al grupo 1008']);
    expect(submitButton().disabled).toBe(false);
  });

  it('un destino de V-32 sin cupo no queda elegido', async () => {
    await open({ destinoId: GRUPO_DESTINO_SIN_CUPO.id });

    expect(options().some((o) => o.checked)).toBe(false);
    expect(submitButton().disabled).toBe(true);
  });

  it.each<[string, string]>([
    ['RN-06', 'Choque de horario'],
    ['RN-10', 'Fuera de la fecha límite de retiro'],
    ['RN-03', 'Sin cupo'],
  ])('409 %s: "%s" con el detail, sin "Cambiar"; elegir otro destino lo quita', async (code, heading) => {
    await open();
    await change(...conflict(code, 'Conserva su matrícula en el grupo 1001.'));

    expect(errorParagraphs()).toEqual([heading, 'Conserva su matrícula en el grupo 1001.']);
    expect(buttons()).toEqual(['Cancelar']);
  });

  it('409 RF-53: solo el detail', async () => {
    await open();
    await change(...conflict('RF-53', 'El grupo destino es de otro curso.'));

    expect(errorParagraphs()).toEqual(['El grupo destino es de otro curso.']);
  });

  it('CONCURRENCIA: "Volver a cargar los grupos" pide los destinos de nuevo y vuelve "Cambiar"', async () => {
    await open();
    await change(...conflict('CONCURRENCIA', 'Otra matrícula ocupó el último cupo del grupo 1008.'));

    expect(errorParagraphs()).toEqual([
      'Otra persona tomó el cupo',
      'Otra matrícula ocupó el último cupo del grupo 1008.',
    ]);
    expect(button('Intentar de nuevo')).toBeUndefined();
    button('Volver a cargar los grupos').click();
    await settle();
    flushGrupos();
    await settle();

    expect(errorParagraphs()).toEqual([]);
    expect(buttons()).toEqual(['Cancelar', 'Cambiar al grupo 1008']);
  });
});

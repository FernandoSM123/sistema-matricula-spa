import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { GRUPO_DETAIL_NUEVO, GRUPO_DETAIL_PLANIFICADO } from '../../../../testing/grupos';
import { TRACE_ID } from '../../../../testing/problem-details';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { GrupoDetailResponse } from '../../../api/models';
import { provideAppDateAdapter } from '../../../core/config/app-date-adapter';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { HorarioDialog, HorarioDialogData } from './horario-dialog';

const API = 'http://api.prueba/api/v1';
const URL = `${API}/grupos/${GRUPO_DETAIL_NUEVO.id}/horarios`;

describe('HorarioDialog (RFF-27, RF-48)', () => {
  let overlay: HTMLElement;
  let ref: MatDialogRef<HorarioDialog, GrupoDetailResponse>;
  let result: GrupoDetailResponse | undefined | 'abierta';

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        provideAppDateAdapter(),
        { provide: API_URL, useValue: API },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
    result = 'abierta';
    ref = TestBed.inject(MatDialog).open<HorarioDialog, HorarioDialogData, GrupoDetailResponse>(HorarioDialog, {
      data: { grupo: GRUPO_DETAIL_NUEVO },
    });
    ref.afterClosed().subscribe((value) => (result = value));
    await settle();
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const dialog = () => overlay.querySelector<HTMLElement>('sm-horario-dialog')!;
  const text = (selector: string) => normalizeWhitespace(dialog().querySelector(selector)?.textContent ?? '').trim();
  const formField = (label: string) =>
    [...dialog().querySelectorAll<HTMLElement>('mat-form-field')].find(
      (f) => f.querySelector('mat-label')?.textContent?.trim() === label,
    )!;
  const fieldError = (label: string) =>
    normalizeWhitespace(formField(label).querySelector('mat-error')?.textContent ?? '').trim();
  const form = () => ref.componentInstance['form'];

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  /** Los `Date` con la hora local, como los entrega `mat-timepicker`. */
  function fill(inicio: [number, number], fin: [number, number]) {
    form().setValue({
      dia: 'Miercoles',
      horaInicio: new Date(2026, 0, 1, ...inicio),
      horaFin: new Date(2026, 0, 1, ...fin),
    });
    form().markAsDirty();
  }

  async function submit() {
    dialog().querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
  }

  it('el título, los campos, los días de lunes a domingo y la ayuda', async () => {
    expect(text('h2')).toBe('Agregar horario al grupo 1003');
    expect([...dialog().querySelectorAll('mat-form-field mat-label')].map((l) => l.textContent?.trim())).toEqual([
      'Día',
      'Hora de inicio',
      'Hora de fin',
    ]);
    expect(text('.note')).toContain('el mensaje indica con qué NRC');
    formField('Día').querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    await settle();
    expect([...overlay.querySelectorAll('mat-option')].map((o) => o.textContent?.trim())).toEqual([
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado',
      'Domingo',
    ]);
  });

  it('los obligatorios, sin enviar nada', async () => {
    await submit();
    expect(fieldError('Día')).toBe('Indique el día.');
    expect(fieldError('Hora de inicio')).toBe('Indique la hora de inicio.');
    expect(fieldError('Hora de fin')).toBe('Indique la hora de fin.');
    http().expectNone(URL);
  });

  it('RN-15 en el cliente: el fin igual al inicio se marca en la hora de fin', async () => {
    fill([18, 0], [18, 0]);
    await submit();
    expect(fieldError('Hora de fin')).toBe('La hora de fin debe ser posterior a la hora de inicio.');
    http().expectNone(URL);
  });

  it('envía el día y las horas como HH:mm:ss y cierra con el detalle de la respuesta', async () => {
    fill([18, 0], [20, 30]);
    await submit();

    const request = http().expectOne({ method: 'POST', url: URL });
    expect(request.request.body).toEqual({ dia: 'Miercoles', horaInicio: '18:00:00', horaFin: '20:30:00' });
    const updated = { ...GRUPO_DETAIL_PLANIFICADO, id: GRUPO_DETAIL_NUEVO.id };
    request.flush(updated, { status: 201, statusText: 'Created' });
    await settle();

    expect(result).toEqual(updated);
  });

  it('un 409 se muestra en la ventana, sin cerrarla ni perder lo elegido', async () => {
    fill([18, 0], [20, 0]);
    await submit();
    http().expectOne(URL).flush(
      {
        status: 409,
        code: 'RN-07',
        detail: 'La profesora Laura Jiménez Mora ya tiene el grupo 1002 en ese horario.',
        traceId: TRACE_ID,
      },
      { status: 409, statusText: 'Conflict' },
    );
    await settle();

    expect(text('sm-action-error')).toBe('La profesora Laura Jiménez Mora ya tiene el grupo 1002 en ese horario.');
    expect(result).toBe('abierta');
    expect(form().controls.dia.value).toBe('Miercoles');
  });

  it('un 400 va a su campo', async () => {
    fill([18, 0], [20, 0]);
    await submit();
    http()
      .expectOne(URL)
      .flush(
        { title: 'Bad Request', status: 400, errors: { HoraFin: ['La hora no es válida.'] }, traceId: TRACE_ID },
        { status: 400, statusText: 'Bad Request' },
      );
    await settle();
    expect(fieldError('Hora de fin')).toBe('La hora no es válida.');
    expect(result).toBe('abierta');
  });

  it('Cancelar cierra sin resultado', async () => {
    [...dialog().querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.trim() === 'Cancelar')!
      .click();
    await settle();
    expect(result).toBeUndefined();
  });
});

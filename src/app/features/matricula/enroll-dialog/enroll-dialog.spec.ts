import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { firstValueFrom } from 'rxjs';
import {
  GRUPO_DETAIL_ABIERTO,
  GRUPO_DETAIL_VIRTUAL,
  MATRICULA_ACTIVA,
  MATRICULA_ACTIVA_OTRO_CURSO,
  ESTUDIANTE_ACTIVO,
  GRUPO_ORIGEN,
  pageOf,
  PERIODO_VIGENTE,
  PERIODOS_PAGE,
} from '../../../../testing/matriculas';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { GrupoDetailResponse, MatriculaResponse } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { SEARCH_DELAY_MS } from '../../../shared/ui/search-select/search-select';
import { EnrollDialog, EnrollDialogData, EnrollDialogResult, toGrupoOption } from './enroll-dialog';

const API = 'http://api.prueba/api/v1';
const GRUPO_URL = `${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}`;
const conflict = (code: string, detail: string) =>
  [
    { status: 409, code, detail },
    { status: 409, statusText: 'Conflict' },
  ] as const;

describe('EnrollDialog (V-32 del estudiante, RFF-30)', () => {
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
  const dialog = () => overlay.querySelector<HTMLElement>('sm-enroll-dialog')!;
  const text = (selector: string) => normalizeWhitespace(dialog().querySelector(selector)?.textContent ?? '').trim();
  const buttons = () =>
    [...dialog().querySelectorAll<HTMLButtonElement>('mat-dialog-actions button')].map((b) =>
      normalizeWhitespace(b.textContent ?? '').trim(),
    );
  const button = (label: string) =>
    [...dialog().querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => normalizeWhitespace(b.textContent ?? '').trim() === label,
    )!;
  const errorParagraphs = () =>
    [...dialog().querySelectorAll('sm-action-error p')].map((p) => normalizeWhitespace(p.textContent ?? '').trim());
  /** Los datos del resumen, por su rótulo. */
  const summary = () =>
    Object.fromEntries(
      [...dialog().querySelectorAll('dl > div')].map((d) => [
        d.querySelector('dt')?.textContent?.trim(),
        normalizeWhitespace(d.querySelector('dd')?.textContent ?? '').trim(),
      ]),
    );

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  /** Abre la ventana y responde el grupo. */
  async function open(grupo: GrupoDetailResponse = GRUPO_DETAIL_ABIERTO, activas: MatriculaResponse[] = []) {
    const ref = TestBed.inject(MatDialog).open<EnrollDialog, EnrollDialogData, EnrollDialogResult>(EnrollDialog, {
      data: { grupoId: grupo.id, activas },
    });
    const closed = firstValueFrom(ref.afterClosed());
    await settle();
    http().expectOne(`${API}/grupos/${grupo.id}`).flush(grupo);
    await settle();
    // En un objeto: si `open` devolviera la promesa, `await open()` esperaría el cierre.
    return { closed };
  }

  /** "Matricular" y la respuesta de la API. */
  async function enroll(...response: Parameters<ReturnType<HttpTestingController['expectOne']>['flush']>) {
    button('Matricular').click();
    await settle();
    const request = http().expectOne({ method: 'POST', url: `${API}/me/matriculas` });
    request.flush(...response);
    await settle();
    return request;
  }

  it('el resumen del grupo que pide (supuesto 2): curso, NRC, profesor, modalidad y aula, horario y cupos', async () => {
    await open();

    expect(text('h2')).toBe('Matricular en un grupo');
    expect(text('h3')).toBe('EXC-110 · Excel para la oficina');
    expect(summary()).toEqual({
      NRC: '1001',
      Profesor: 'Laura Jiménez Mora',
      Modalidad: 'Presencial · B-201',
      Horario: 'Lunes y miércoles, 6:00 p. m. – 8:00 p. m.',
      'Cupos disponibles': '7 de 25',
    });
    expect(buttons()).toEqual(['Cancelar', 'Matricular']);
  });

  it('un grupo virtual: la modalidad sin aula', async () => {
    await open(GRUPO_DETAIL_VIRTUAL);

    expect(summary()['Modalidad']).toBe('Virtual');
  });

  it('"Matricular" envía solo el grupo; con 201 se cierra con la matrícula nueva', async () => {
    const { closed } = await open();

    const request = await enroll(MATRICULA_ACTIVA, { status: 201, statusText: 'Created' });

    expect(request.request.body).toEqual({ grupoId: GRUPO_DETAIL_ABIERTO.id });
    await expect(closed).resolves.toEqual({ matricula: MATRICULA_ACTIVA });
  });

  it('mientras se envía: "Matriculando…" y los botones deshabilitados (RUI-08)', async () => {
    await open();

    button('Matricular').click();
    await settle();
    expect(buttons()).toEqual(['Cancelar', 'Matriculando…']);
    expect(button('Cancelar').disabled).toBe(true);
    http().expectOne(`${API}/me/matriculas`).flush(MATRICULA_ACTIVA, { status: 201, statusText: 'Created' });
    await settle();
  });

  it.each([
    ['RN-01', 'Estudiante inactivo', 'La cuenta del estudiante está inactiva y no puede matricularse.'],
    ['RN-02', 'El grupo no está abierto', 'El grupo 1001 ya no está abierto a matrícula.'],
    ['RN-03', 'Sin cupo', 'El grupo 1001 no tiene cupos disponibles.'],
    ['RN-04', 'Fuera de las fechas de matrícula', 'La matrícula del periodo 2026-III es del 09/11/2026 al 28/11/2026.'],
    ['RN-05', 'Ya matriculado en el curso', 'Ya tiene una matrícula activa en EXC-110 en el periodo 2026-III.'],
    ['RN-06', 'Choque de horario', 'El horario del grupo 1001 choca con el de otra matrícula activa.'],
  ])('409 %s: el título y el detail arriba del resumen; "Matricular" desaparece', async (code, heading, detail) => {
    const { closed } = await open();

    await enroll(...conflict(code, detail));

    expect(errorParagraphs()).toEqual([heading, detail]);
    expect(dialog().querySelector('sm-action-error + sm-content-state')).not.toBeNull();
    expect(buttons()).toEqual(['Cancelar']);
    button('Cancelar').click();
    await settle();
    await expect(closed).resolves.toBeUndefined();
  });

  describe('409 RN-05 (decisión 3)', () => {
    const RN_05 = conflict('RN-05', 'Ya tiene una matrícula activa en EXC-110 en el periodo 2026-III.');

    it('con la matrícula activa del mismo curso y periodo: "Cambiar de grupo" cierra con ella', async () => {
      const { closed } = await open(GRUPO_DETAIL_ABIERTO, [MATRICULA_ACTIVA_OTRO_CURSO]);
      await enroll(...RN_05);

      button('Cambiar de grupo').click();
      await settle();
      await expect(closed).resolves.toEqual({
        changeFrom: MATRICULA_ACTIVA_OTRO_CURSO,
        destinoId: GRUPO_DETAIL_ABIERTO.id,
      });
    });

    it('sin esa matrícula (se retiró mientras tanto, u otro curso): sin "Cambiar de grupo"', async () => {
      await open(GRUPO_DETAIL_ABIERTO, [{ ...MATRICULA_ACTIVA_OTRO_CURSO, cursoId: 99 }]);
      await enroll(...RN_05);

      expect(button('Cambiar de grupo')).toBeUndefined();
    });

    it('otro rechazo no ofrece el cambio, aunque haya una matrícula del curso', async () => {
      await open(GRUPO_DETAIL_ABIERTO, [MATRICULA_ACTIVA_OTRO_CURSO]);
      await enroll(...conflict('RN-06', 'Choque.'));

      expect(button('Cambiar de grupo')).toBeUndefined();
    });
  });

  it('un code sin título: solo el detail', async () => {
    await open();

    await enroll(...conflict('RN-99', 'Otra regla.'));

    expect(errorParagraphs()).toEqual(['Otra regla.']);
  });

  it('409 CONCURRENCIA: "Intentar de nuevo" vuelve a pedir el grupo y muestra "Matricular" otra vez', async () => {
    await open();
    await enroll(...conflict('CONCURRENCIA', 'Otra matrícula ocupó el último cupo al mismo tiempo.'));

    expect(errorParagraphs()).toEqual([
      'Otra persona tomó el cupo',
      'Otra matrícula ocupó el último cupo al mismo tiempo.',
    ]);
    button('Intentar de nuevo').click();
    await settle();
    http()
      .expectOne(GRUPO_URL)
      .flush({ ...GRUPO_DETAIL_ABIERTO, cuposOcupados: 24, cuposDisponibles: 1 });
    await settle();

    expect(dialog().querySelector('sm-action-error [role="alert"]')).toBeNull();
    expect(summary()['Cupos disponibles']).toBe('1 de 25');
    expect(buttons()).toEqual(['Cancelar', 'Matricular']);
  });

  it('sin respuesta: el error con "Reintentar", que vuelve a enviar, y "Matricular" sigue', async () => {
    await open();
    button('Matricular').click();
    await settle();
    http().expectOne(`${API}/me/matriculas`).error(new ProgressEvent('error'));
    await settle();

    expect(buttons()).toEqual(['Cancelar', 'Matricular']);
    button('Reintentar').click();
    await settle();
    http().expectOne(`${API}/me/matriculas`).flush(MATRICULA_ACTIVA, { status: 201, statusText: 'Created' });
    await settle();
  });

  describe('el administrador (sobre V-16, RFF-31)', () => {
    const ESTUDIANTE = { id: ESTUDIANTE_ACTIVO.id, nombreCompleto: 'María Fernanda Quesada Rojas' };
    const GRUPO_OPCION = { ...GRUPO_ORIGEN, id: GRUPO_DETAIL_ABIERTO.id };

    const field = (label: string) =>
      [...dialog().querySelectorAll<HTMLElement>('mat-form-field')].find(
        (f) => f.querySelector('mat-label')?.textContent?.trim() === label,
      )!;

    /** Abre la ventana del administrador y responde los periodos y el vigente (o su `404`). */
    async function openAdmin(vigente = true) {
      const ref = TestBed.inject(MatDialog).open<EnrollDialog, EnrollDialogData, EnrollDialogResult>(EnrollDialog, {
        data: { estudiante: ESTUDIANTE },
      });
      const closed = firstValueFrom(ref.afterClosed());
      await settle();
      http().expectOne(`${API}/periodos?pageSize=100`).flush(PERIODOS_PAGE);
      const request = http().expectOne(`${API}/periodos/vigente`);
      if (vigente) request.flush(PERIODO_VIGENTE);
      else request.flush({ status: 404, detail: 'No hay periodo vigente.' }, { status: 404, statusText: 'Not Found' });
      await settle();
      return { closed };
    }

    /** Busca en "Grupo", responde las coincidencias y elige la primera; luego responde el grupo. */
    async function pickGrupo(search = 'ing') {
      const box = field('Grupo').querySelector<HTMLInputElement>('input')!;
      box.focus();
      box.value = search;
      box.dispatchEvent(new Event('input'));
      await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS + 20));
      await settle();
      const request = http().expectOne((r) => r.url === `${API}/grupos`);
      request.flush(pageOf([GRUPO_OPCION]));
      await settle();
      const options = [...document.querySelectorAll<HTMLElement>('mat-option')];
      const texts = options.map((o) =>
        ['.option-text', '.option-detail'].map((c) =>
          normalizeWhitespace(o.querySelector(c)?.textContent ?? '').trim(),
        ),
      );
      options[0].click();
      await settle();
      http().expectOne(`${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}`).flush(GRUPO_DETAIL_ABIERTO);
      await settle();
      return { request, texts };
    }

    it('el título con el nombre, el aviso, el periodo en el vigente y "Elija un grupo…"; "Matricular" deshabilitado', async () => {
      await openAdmin();

      expect(text('h2')).toBe('Matricular a María Fernanda Quesada Rojas');
      expect(text('sm-banner')).toBe(
        'Como administrador, no se le aplican las restricciones del estado del grupo ni de las fechas del periodo. Se aplican las demás reglas.',
      );
      expect(
        normalizeWhitespace(field('Periodo').querySelector('.mat-mdc-select-value')?.textContent ?? '').trim(),
      ).toBe('2026-III (vigente)');
      expect(text('mat-hint')).toBe('Por NRC o curso. Muestra los grupos de todos los estados.');
      expect(text('.choose')).toBe('Elija un grupo para ver su resumen.');
      expect(buttons()).toEqual(['Cancelar', 'Matricular']);
      expect(button('Matricular').disabled).toBe(true);
    });

    it('busca en el periodo elegido, con todos los estados; la opción y su detalle; al elegirla, el resumen', async () => {
      await openAdmin();
      const { request, texts } = await pickGrupo('ing');

      expect(request.request.params.get('periodoId')).toBe(String(PERIODO_VIGENTE.id));
      expect(request.request.params.get('search')).toBe('ing');
      expect(request.request.params.has('estado')).toBe(false);
      expect(texts[0]).toEqual([
        '1001 · ING-101 Inglés conversacional I',
        'Abierto · Lunes y miércoles 6:00 p. m. – 8:00 p. m. · 7 cupos disponibles',
      ]);
      expect(summary()['NRC']).toBe('1001');
      expect(button('Matricular').disabled).toBe(false);
    });

    it('"Matricular" envía POST /matriculas con el estudiante y el grupo; con 201 cierra con la matrícula', async () => {
      const { closed } = await openAdmin();
      await pickGrupo();

      button('Matricular').click();
      await settle();
      const request = http().expectOne({ method: 'POST', url: `${API}/matriculas` });
      expect(request.request.body).toEqual({ estudianteId: ESTUDIANTE.id, grupoId: GRUPO_DETAIL_ABIERTO.id });
      request.flush(MATRICULA_ACTIVA, { status: 201, statusText: 'Created' });
      await settle();
      await expect(closed).resolves.toEqual({ matricula: MATRICULA_ACTIVA });
    });

    it('sin vigente: "Elija un periodo" y el buscador no pide nada', async () => {
      await openAdmin(false);

      expect(
        normalizeWhitespace(field('Periodo').querySelector('.mat-mdc-select-placeholder')?.textContent ?? '').trim(),
      ).toBe('Elija un periodo');
      const box = field('Grupo').querySelector<HTMLInputElement>('input')!;
      box.focus();
      box.value = 'ing';
      box.dispatchEvent(new Event('input'));
      await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS + 20));
      await settle();
      http().expectNone((r) => r.url === `${API}/grupos`);
    });

    it('un rechazo quita "Matricular"; elegir otro grupo lo devuelve', async () => {
      await openAdmin();
      await pickGrupo();
      button('Matricular').click();
      await settle();
      http()
        .expectOne(`${API}/matriculas`)
        .flush(...conflict('RN-06', 'El horario del grupo 1001 choca con el de otra matrícula activa del estudiante.'));
      await settle();
      expect(errorParagraphs()[0]).toBe('Choque de horario');
      expect(buttons()).toEqual(['Cancelar']);

      await pickGrupo('exc');
      expect(errorParagraphs()).toEqual([]);
      expect(buttons()).toEqual(['Cancelar', 'Matricular']);
    });

    it('409 RN-05: pide sus matrículas activas del periodo y ofrece "Cambiar de grupo" con la del mismo curso', async () => {
      const { closed } = await openAdmin();
      await pickGrupo();
      button('Matricular').click();
      await settle();
      http()
        .expectOne(`${API}/matriculas`)
        .flush(...conflict('RN-05', 'Ya tiene una matrícula activa en EXC-110 en el periodo 2026-III (grupo 1004).'));
      await settle();
      const activas = http().expectOne((r) => r.url === `${API}/estudiantes/${ESTUDIANTE.id}/matriculas`);
      expect(activas.request.params.get('estado')).toBe('Activa');
      expect(activas.request.params.get('periodoId')).toBe(String(GRUPO_DETAIL_ABIERTO.periodoId));
      activas.flush(pageOf([MATRICULA_ACTIVA_OTRO_CURSO]));
      await settle();

      button('Cambiar de grupo').click();
      await settle();
      await expect(closed).resolves.toEqual({
        changeFrom: MATRICULA_ACTIVA_OTRO_CURSO,
        destinoId: GRUPO_DETAIL_ABIERTO.id,
      });
    });
  });

  it('toGrupoOption: sin cupos en un grupo Cancelado', () => {
    expect(toGrupoOption({ ...GRUPO_ORIGEN, estado: 'Cancelado', horarios: [] })).toEqual({
      id: GRUPO_ORIGEN.id,
      text: '1001 · ING-101 Inglés conversacional I',
      detail: 'Cancelado',
    });
  });
});

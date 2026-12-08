import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  GRUPO_DETAIL_ABIERTO,
  GRUPO_DETAIL_CANCELADO,
  GRUPO_DETAIL_CERRADO,
  GRUPO_DETAIL_EN_CURSO,
  GRUPO_DETAIL_FINALIZADO,
  GRUPO_DETAIL_NUEVO,
  GRUPO_DETAIL_PLANIFICADO,
  GRUPO_DETAIL_VIRTUAL,
} from '../../../../testing/grupos';
import { MATRICULA_ACTIVA, pageOf } from '../../../../testing/matriculas';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { GrupoDetailResponse, MatriculaResponse, Rol } from '../../../api/models';
import type { Page } from '../../../api/pagination';
import { provideAppDateAdapter } from '../../../core/config/app-date-adapter';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { GrupoActions } from '../grupo-actions';
import { HorarioDialog } from '../horario-dialog/horario-dialog';
import { GrupoDetail } from './grupo-detail';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Sin permiso</h1>' })
class ForbiddenStub {}

@Component({ template: '<h1>Grupos</h1>' })
class ListStub {}

describe('GrupoDetail (V-30, RFF-25)', () => {
  let harness: RouterTestingHarness;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'grupos', component: ListStub },
            { path: 'grupos/:id', component: GrupoDetail },
            { path: 'sin-permiso', component: ForbiddenStub },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        provideAppDateAdapter(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: NotificationService, useValue: { success: (m: string) => notified.push(m) } },
      ],
    });
    signIn('Administrador');
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    // La sección "Estudiantes inscritos" tiene sus propias pruebas (grupo-inscritos.spec.ts).
    http().match((r) => r.url.endsWith('/estudiantes'));
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((e) => normalizeWhitespace(e.textContent ?? '').trim());

  function signIn(rol: Rol) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol, nombre: null }));
  }

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Responde las matrículas activas del estudiante, para "Ya matriculado". */
  async function flushActivas(activas: Page<MatriculaResponse> = pageOf([])): Promise<TestRequest> {
    const request = http().expectOne((r) => r.url === `${API}/me/matriculas`);
    request.flush(activas);
    await settle();
    return request;
  }

  async function open(grupo: GrupoDetailResponse = GRUPO_DETAIL_ABIERTO) {
    harness = await RouterTestingHarness.create(`/grupos/${grupo.id}`);
    http().expectOne(`${API}/grupos/${grupo.id}`).flush(grupo);
    await settle();
  }

  /** Los pares de una lista de datos (`dl`), por el título de su sección. */
  function data(heading: string): string[][] {
    const section = [...page().querySelectorAll('section')].find((s) => s.querySelector('h2')?.textContent === heading);
    return [...(section?.querySelectorAll('dl > div') ?? [])].map((d) => [
      d.querySelector('dt')?.textContent?.trim() ?? '',
      normalizeWhitespace(d.querySelector('dd')?.textContent ?? '').trim(),
    ]);
  }

  it('un grupo presencial: el encabezado, los datos, los cupos y los horarios', async () => {
    await open();

    expect(text('h1')).toBe('Grupo 1001 · Excel para la oficina');
    expect(text('sm-detail-header sm-status-badge')).toBe('Abierto');
    expect(data('Datos del grupo')).toEqual([
      ['NRC', '1001'],
      ['Curso', 'EXC-110 · Excel para la oficina'],
      ['Profesor', 'Laura Jiménez Mora'],
      ['Periodo', '2026-III'],
      ['Modalidad', 'Presencial'],
      ['Aula', 'B-201'],
    ]);
    expect(data('Cupos')).toEqual([
      ['Total', '25'],
      ['Ocupados', '18'],
      ['Disponibles', '7'],
    ]);
    expect(texts('.horarios th')).toEqual(['Día', 'Inicio', 'Fin']);
    expect(
      [...page().querySelectorAll('.horarios tbody tr')].map((tr) =>
        [...tr.querySelectorAll('td')].map((td) => td.textContent?.trim()),
      ),
    ).toEqual([
      ['Lunes', '6:00 p. m.', '8:00 p. m.'],
      ['Miércoles', '6:00 p. m.', '8:00 p. m.'],
    ]);
    expect(page().querySelector('sm-banner')).toBeNull();
  });

  it('un grupo virtual: el aula con "—"', async () => {
    await open(GRUPO_DETAIL_VIRTUAL);

    expect(data('Datos del grupo')).toContainEqual(['Modalidad', 'Virtual']);
    expect(data('Datos del grupo')).toContainEqual(['Aula', '—']);
  });

  it.each<[Rol, string, string]>([
    ['Administrador', 'Grupos', '/grupos'],
    ['Profesor', 'Mis grupos', '/mis-grupos'],
    ['Estudiante', 'Excel para la oficina', `/cursos/${GRUPO_DETAIL_ABIERTO.cursoId}`],
  ])('la miga del %s: "%s"', async (rol, label, href) => {
    signIn(rol);
    await open();
    if (rol === 'Estudiante') await flushActivas();

    const link = page().querySelector('sm-detail-header nav a');
    expect(link?.textContent?.trim()).toBe(label);
    expect(link?.getAttribute('href')).toBe(href);
  });

  it('Profesor: sin acciones, y sin pedir matrículas', async () => {
    signIn('Profesor');
    await open();
    expect(page().querySelectorAll('sm-detail-header .actions a, sm-detail-header .actions button')).toHaveLength(0);
    http().expectNone((r) => r.url === `${API}/me/matriculas`);
  });

  describe('el estudiante: "Matricular" o "Ya matriculado" en el encabezado (RFF-30)', () => {
    beforeEach(() => signIn('Estudiante'));

    const headerActions = () =>
      [...page().querySelectorAll('sm-detail-header .actions a, sm-detail-header .actions button')].map((b) =>
        b.textContent?.trim(),
      );

    it('pide sus matrículas activas del periodo del grupo; sin matrícula y con cupo, solo "Matricular"', async () => {
      await open();
      const request = await flushActivas();

      expect(request.request.params.get('estado')).toBe('Activa');
      expect(request.request.params.get('periodoId')).toBe(String(GRUPO_DETAIL_ABIERTO.periodoId));
      expect(headerActions()).toEqual(['Matricular']);
    });

    it('con matrícula activa en el grupo: la etiqueta "Ya matriculado", sin botón', async () => {
      await open();
      await flushActivas(pageOf([{ ...MATRICULA_ACTIVA, grupoId: GRUPO_DETAIL_ABIERTO.id }]));

      expect(headerActions()).toEqual([]);
      expect(texts('sm-detail-header sm-status-badge')).toEqual(['Abierto', 'Ya matriculado']);
    });

    it('sin cupo o no Abierto: nada', async () => {
      await open(GRUPO_DETAIL_VIRTUAL);
      await flushActivas();
      expect(headerActions()).toEqual([]);
      expect(text('sm-detail-header sm-enroll-button')).toBe('');
    });
  });

  it('el administrador: "Editar" lleva al formulario', async () => {
    await open();
    const edit = [...page().querySelectorAll('sm-detail-header a')].find((l) => l.textContent?.trim() === 'Editar');
    expect(edit?.getAttribute('href')).toBe(`/grupos/${GRUPO_DETAIL_ABIERTO.id}/editar`);
  });

  it.each([GRUPO_DETAIL_FINALIZADO, GRUPO_DETAIL_CANCELADO])('$estado: sin "Editar"', async (grupo) => {
    await open(grupo);
    expect([...page().querySelectorAll('sm-detail-header a')].map((l) => l.textContent?.trim())).not.toContain(
      'Editar',
    );
  });

  describe('las acciones del administrador (RFF-26 a RFF-28)', () => {
    const overlay = () => TestBed.inject(OverlayContainer).getContainerElement();
    const actions = () =>
      [...page().querySelectorAll<HTMLElement>('sm-detail-header .actions a, sm-detail-header .actions button')].map(
        (b) => (b.hasAttribute('disabled') ? `${b.textContent?.trim()} (deshabilitada)` : b.textContent?.trim()),
      );
    const action = (label: string) =>
      [...page().querySelectorAll<HTMLButtonElement>('sm-detail-header button')].find(
        (b) => b.textContent?.trim() === label,
      )!;
    const dialogButton = (label: string) =>
      [...overlay().querySelectorAll<HTMLButtonElement>('sm-confirm-dialog button')].find(
        (b) => b.textContent?.trim() === label,
      )!;

    it.each<[GrupoDetailResponse, string[]]>([
      [
        GRUPO_DETAIL_NUEVO,
        ['Abrir grupo (deshabilitada)', 'Editar', 'Cancelar grupo', 'Eliminar', 'Ver historial de cambios'],
      ],
      [GRUPO_DETAIL_PLANIFICADO, ['Abrir grupo', 'Editar', 'Cancelar grupo', 'Eliminar', 'Ver historial de cambios']],
      [GRUPO_DETAIL_ABIERTO, ['Cerrar grupo', 'Editar', 'Cancelar grupo', 'Eliminar', 'Ver historial de cambios']],
      [GRUPO_DETAIL_CERRADO, ['Iniciar clases', 'Editar', 'Cancelar grupo', 'Eliminar', 'Ver historial de cambios']],
      [GRUPO_DETAIL_EN_CURSO, ['Finalizar grupo', 'Editar', 'Cancelar grupo', 'Eliminar', 'Ver historial de cambios']],
      [GRUPO_DETAIL_FINALIZADO, ['Eliminar', 'Ver historial de cambios']],
      [GRUPO_DETAIL_CANCELADO, ['Eliminar', 'Ver historial de cambios']],
    ])('$estado (NRC $nrc): %#', async (grupo, expected) => {
      await open(grupo);
      expect(actions()).toEqual(expected);
    });

    it('después de un cambio de estado, recarga el detalle', async () => {
      await open(GRUPO_DETAIL_ABIERTO);
      action('Cerrar grupo').click();
      await settle();
      dialogButton('Cerrar grupo').click();
      http()
        .expectOne(`${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}/estado`)
        .flush(null, { status: 204, statusText: 'No Content' });
      await settle();
      http().expectOne(`${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}`).flush(GRUPO_DETAIL_CERRADO);
      await settle();

      expect(notified).toEqual(['Grupo cerrado']);
      expect(text('sm-detail-header sm-status-badge')).toBe('Cerrado');
    });

    it('después de eliminar, vuelve a V-28', async () => {
      await open(GRUPO_DETAIL_NUEVO);
      action('Eliminar').click();
      await settle();
      dialogButton('Eliminar grupo').click();
      http().expectOne(`${API}/grupos/${GRUPO_DETAIL_NUEVO.id}`).flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      expect(notified).toEqual(['Grupo eliminado']);
      expect(TestBed.inject(Router).url).toBe('/grupos');
    });
  });

  describe('los horarios (RFF-27)', () => {
    const overlay = () => TestBed.inject(OverlayContainer).getContainerElement();
    const horariosSection = () =>
      [...page().querySelectorAll('section')].find((sec) => sec.querySelector('h2')?.textContent === 'Horarios')!;
    const addButtons = () =>
      [...page().querySelectorAll<HTMLButtonElement>('button')].filter(
        (b) => b.textContent?.trim() === 'Agregar horario',
      );
    const removeButtons = () =>
      [...horariosSection().querySelectorAll<HTMLButtonElement>('button')].filter(
        (b) => b.textContent?.trim() === 'Quitar',
      );
    const note = () => normalizeWhitespace(horariosSection().querySelector('.note')?.textContent ?? '').trim();
    const dialogButton = (label: string) =>
      [...overlay().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label)!;
    const rows = () =>
      [...horariosSection().querySelectorAll('tbody tr')].map((tr) =>
        [...tr.querySelectorAll('td')].slice(0, 3).map((td) => td.textContent?.trim()),
      );

    it('Planificado sin horarios: "Agregar horario" en el aviso y en la sección, sin explicación', async () => {
      await open(GRUPO_DETAIL_NUEVO);
      expect(addButtons()).toHaveLength(2);
      expect(page().querySelector('sm-banner button')?.textContent?.trim()).toBe('Agregar horario');
      expect(note()).toBe('');
    });

    it('Planificado con horarios: "Quitar" en cada bloque, con su nombre accesible', async () => {
      await open(GRUPO_DETAIL_PLANIFICADO);
      expect(addButtons()).toHaveLength(1);
      expect(removeButtons().map((b) => b.getAttribute('aria-label'))).toEqual([
        'Quitar el horario del Lunes',
        'Quitar el horario del Miércoles',
      ]);
    });

    it('Abierto: agregar sí, quitar no, con la explicación', async () => {
      await open(GRUPO_DETAIL_ABIERTO);
      expect(addButtons()).toHaveLength(1);
      expect(removeButtons()).toHaveLength(0);
      expect(note()).toBe('Los horarios solo se pueden quitar mientras el grupo está Planificado.');
    });

    it.each([GRUPO_DETAIL_FINALIZADO, GRUPO_DETAIL_CANCELADO])(
      '$estado: sin cambios de horario, con la explicación',
      async (grupo) => {
        await open(grupo);
        expect(addButtons()).toHaveLength(0);
        expect(removeButtons()).toHaveLength(0);
        expect(note()).toBe('Un grupo Finalizado o Cancelado no admite cambios de horario.');
      },
    );

    it('el profesor: sin cambios de horario ni explicaciones', async () => {
      signIn('Profesor');
      await open(GRUPO_DETAIL_PLANIFICADO);
      expect(addButtons()).toHaveLength(0);
      expect(removeButtons()).toHaveLength(0);
      expect(note()).toBe('');
    });

    it('agregar: el detalle toma la respuesta sin otra petición y avisa "Horario agregado"', async () => {
      await open(GRUPO_DETAIL_NUEVO);
      addButtons()[0].click();
      await settle();
      const dialog = overlay().querySelector('sm-horario-dialog')!;
      expect(dialog.querySelector('h2')?.textContent?.trim()).toBe('Agregar horario al grupo 1003');

      const updated: GrupoDetailResponse = {
        ...GRUPO_DETAIL_NUEVO,
        horarios: [{ id: 81, dia: 'Martes', horaInicio: '08:00:00', horaFin: '10:00:00' }],
      };
      // Se elige como lo entrega mat-timepicker: un Date con la hora local.
      const form = (TestBed.inject(MatDialog).openDialogs[0].componentInstance as HorarioDialog)['form'];
      form.setValue({ dia: 'Martes', horaInicio: new Date(2026, 0, 1, 8, 0), horaFin: new Date(2026, 0, 1, 10, 0) });
      dialog.querySelector('form')!.dispatchEvent(new Event('submit'));
      await settle();
      http()
        .expectOne({ method: 'POST', url: `${API}/grupos/${GRUPO_DETAIL_NUEVO.id}/horarios` })
        .flush(updated, { status: 201, statusText: 'Created' });
      await settle();

      expect(notified).toEqual(['Horario agregado']);
      expect(rows()).toEqual([['Martes', '8:00 a. m.', '10:00 a. m.']]);
      expect(page().querySelector('sm-banner')).toBeNull();
    });

    it('quitar: la ventana simple, recarga y avisa "Horario quitado"', async () => {
      await open(GRUPO_DETAIL_PLANIFICADO);
      removeButtons()[0].click();
      await settle();

      const dialog = overlay().querySelector('sm-confirm-dialog')!;
      expect(dialog.querySelector('h2')?.textContent?.trim()).toBe('¿Quitar el horario del lunes?');
      expect(normalizeWhitespace(dialog.textContent ?? '')).toContain(
        'Se quita el bloque de lunes de 6:00 p. m. a 8:00 p. m. del grupo 1009.',
      );
      dialogButton('Quitar horario').click();
      http()
        .expectOne({ method: 'DELETE', url: `${API}/grupos/${GRUPO_DETAIL_PLANIFICADO.id}/horarios/71` })
        .flush(null, { status: 204, statusText: 'No Content' });
      await settle();
      http()
        .expectOne(`${API}/grupos/${GRUPO_DETAIL_PLANIFICADO.id}`)
        .flush({ ...GRUPO_DETAIL_PLANIFICADO, horarios: GRUPO_DETAIL_PLANIFICADO.horarios.slice(1) });
      await settle();

      expect(notified).toEqual(['Horario quitado']);
      expect(rows()).toEqual([['Miércoles', '6:00 p. m.', '8:00 p. m.']]);
    });

    it('quitar con 409 RF-48: el detail, sin recargar', async () => {
      await open(GRUPO_DETAIL_PLANIFICADO);
      removeButtons()[0].click();
      await settle();
      dialogButton('Quitar horario').click();
      http()
        .expectOne(`${API}/grupos/${GRUPO_DETAIL_PLANIFICADO.id}/horarios/71`)
        .flush(
          { status: 409, code: 'RF-48', detail: 'Solo se pueden quitar horarios de un grupo Planificado.' },
          { status: 409, statusText: 'Conflict' },
        );
      await settle();

      expect(normalizeWhitespace(overlay().querySelector('sm-confirm-dialog')?.textContent ?? '')).toContain(
        'Solo se pueden quitar horarios de un grupo Planificado.',
      );
      dialogButton('Cerrar').click();
      await settle();
      expect(notified).toEqual([]);
    });
  });

  describe('los avisos fijos', () => {
    it('Planificado sin horarios: el aviso para agregar uno y el vacío de la tabla', async () => {
      await open(GRUPO_DETAIL_NUEVO);
      expect(text('sm-banner')).toContain('El grupo se creó en estado Planificado.');
      expect(text('sm-banner')).toContain('Para abrirlo a matrícula, agréguele al menos un horario.');
      expect(text('.empty')).toBe('El grupo todavía no tiene horarios.');
      expect(page().querySelector('.horarios')).toBeNull();
    });

    it('Planificado con horarios: sin aviso', async () => {
      await open(GRUPO_DETAIL_PLANIFICADO);
      expect(page().querySelector('sm-banner')).toBeNull();
    });

    it('Cancelado: el aviso de las matrículas retiradas', async () => {
      await open(GRUPO_DETAIL_CANCELADO);
      expect(text('sm-banner')).toBe('Este grupo fue cancelado. Sus matrículas se retiraron.');
    });
  });

  describe('"Estudiantes inscritos" (RFF-38)', () => {
    const inscritosRequests = () =>
      http().match((r) => r.url === `${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}/estudiantes`);

    it.each<Rol>(['Administrador', 'Profesor'])('%s: la sección, con sus inscritos', async (rol) => {
      signIn(rol);
      await open();

      expect(page().querySelector('sm-grupo-inscritos')).not.toBeNull();
      expect(inscritosRequests()).toHaveLength(1);
    });

    it('Estudiante: sin la sección ni la petición', async () => {
      signIn('Estudiante');
      await open();
      await flushActivas();

      expect(page().querySelector('sm-grupo-inscritos')).toBeNull();
      expect(inscritosRequests()).toHaveLength(0);
    });

    it('después de cancelar el grupo, el detalle y los inscritos se recargan', async () => {
      await open();
      inscritosRequests()[0].flush(pageOf([]));
      await settle();
      vi.spyOn(TestBed.inject(GrupoActions), 'cancel').mockResolvedValue('changed');

      [...page().querySelectorAll<HTMLButtonElement>('sm-detail-header button')]
        .find((b) => b.textContent?.trim() === 'Cancelar grupo')!
        .click();
      await settle();

      http().expectOne(`${API}/grupos/${GRUPO_DETAIL_ABIERTO.id}`).flush(GRUPO_DETAIL_CANCELADO);
      expect(inscritosRequests()).toHaveLength(1);
    });
  });

  describe('los errores', () => {
    it.each<[Rol, string, string]>([
      ['Administrador', 'Ir a Grupos', '/grupos'],
      ['Profesor', 'Ir a Mis grupos', '/mis-grupos'],
      ['Estudiante', 'Ir a Mis matrículas', '/mis-matriculas'],
    ])('404 con el %s: "no existe" y "%s"', async (rol, label, href) => {
      signIn(rol);
      harness = await RouterTestingHarness.create('/grupos/999');
      http()
        .expectOne(`${API}/grupos/999`)
        .flush({ status: 404, detail: 'No existe el grupo 999.' }, { status: 404, statusText: 'Not Found' });
      await settle();

      expect(text('.not-found .title')).toBe('El grupo que busca no existe.');
      const link = page().querySelector('.not-found a');
      expect(link?.textContent?.trim()).toBe(label);
      expect(link?.getAttribute('href')).toBe(href);
    });

    it('un id inválido: "no existe", sin pedir nada', async () => {
      harness = await RouterTestingHarness.create('/grupos/abc');
      await settle();
      expect(text('.state .title')).toBe('El grupo que busca no existe.');
      expect(page().querySelector('.state a')?.getAttribute('href')).toBe('/grupos');
    });

    it('403 RN-18: el aviso de V-09', async () => {
      signIn('Profesor');
      harness = await RouterTestingHarness.create('/grupos/61');
      http()
        .expectOne(`${API}/grupos/61`)
        .flush(
          { status: 403, code: 'RN-18', detail: 'No tiene permiso para ver este grupo.' },
          { status: 403, statusText: 'Forbidden' },
        );
      await settle();
      expect(text('h1')).toBe('Sin permiso');
    });
  });
  describe('el historial de cambios (RFF-40)', () => {
    const links = () =>
      [...page().querySelectorAll<HTMLAnchorElement>('sm-detail-header .actions a')].filter((a) =>
        a.getAttribute('href')?.startsWith('/auditoria'),
      );

    it('"Ver historial de cambios" abre V-36 con el nombre en el estado', async () => {
      signIn('Administrador');
      await open();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

      expect(links().map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
        ['Ver historial de cambios', '/auditoria?entidad=Grupo&entidadId=61'],
      ]);
      links()[0].click();
      expect(navigate.mock.calls[0][1]?.state).toEqual({
        auditRecord: { entidad: 'Grupo', entidadId: 61, name: 'Grupo 1001' },
      });
    });
  });
});

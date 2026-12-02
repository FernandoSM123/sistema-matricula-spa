import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PERIODO_FUTURO, PERIODO_VIGENTE } from '../../../../testing/catalogos';
import { TRACE_ID } from '../../../../testing/problem-details';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import { provideMaterialDefaults } from '../../../core/config/material-defaults';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { PeriodoForm, toPeriodoForm, toPeriodoRequest } from './periodo-form';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Otra vista</h1>' })
class View {}

describe('PeriodoForm (V-24, RFF-21)', () => {
  let harness: RouterTestingHarness;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, rol: 'Administrador', nombre: null }));
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'periodos', component: View },
            { path: 'periodos/nuevo', component: PeriodoForm },
            { path: 'periodos/:id/editar', component: PeriodoForm },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        provideMaterialDefaults(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: NotificationService, useValue: { success: (m: string) => notified.push(m) } },
      ],
    });
  });

  afterEach(() => http().verify());

  const http = () => TestBed.inject(HttpTestingController);
  const router = () => TestBed.inject(Router);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const component = () => harness.routeDebugElement!.componentInstance as PeriodoForm;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const field = (name: string) => page().querySelector<HTMLInputElement>(`[formcontrolname="${name}"]`)!;
  const fieldError = (name: string) =>
    normalizeWhitespace(
      page().querySelector(`mat-form-field:has([formcontrolname="${name}"]) mat-error`)?.textContent ?? '',
    ).trim();
  const fieldHint = (name: string) => text(`mat-form-field:has([formcontrolname="${name}"]) mat-hint`);
  const invalid = (name: string) => field(name).getAttribute('aria-invalid') === 'true';

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  async function open(address: string) {
    harness = await RouterTestingHarness.create(address);
    await settle();
  }

  async function openEdit() {
    await open(`/periodos/${PERIODO_VIGENTE.id}/editar`);
    http().expectOne(`${API}/periodos/${PERIODO_VIGENTE.id}`).flush(PERIODO_VIGENTE);
    await settle();
  }

  /** Escribe en el campo y sale de él, como el usuario. */
  function type(name: string, value: string) {
    field(name).value = value;
    field(name).dispatchEvent(new Event('input'));
    field(name).dispatchEvent(new Event('blur'));
    harness.detectChanges();
  }

  /** Las fechas de 2027-I, escritas como dd/mm/aaaa. */
  function fillValid() {
    type('nombre', '2027-i');
    type('inicioMatricula', '01/02/2027');
    type('finMatricula', '19/02/2027');
    type('inicioClases', '1/3/2027');
    type('finClases', '28/05/2027');
    type('fechaLimiteRetiro', '12/03/2027');
  }

  async function submit() {
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
  }

  async function respond(request: TestRequest, body: object | null, status = 200) {
    request.flush(body, { status, statusText: status < 300 ? 'OK' : 'Error' });
    await settle();
  }

  const BODY_2027_I = {
    nombre: '2027-I',
    inicioMatricula: '2027-02-01',
    finMatricula: '2027-02-19',
    inicioClases: '2027-03-01',
    finClases: '2027-05-28',
    fechaLimiteRetiro: '2027-03-12',
  };

  it('toPeriodoForm() y toPeriodoRequest(): las fechas van y vuelven sin cambiar de día', () => {
    const value = toPeriodoForm(PERIODO_VIGENTE);
    expect(value.inicioMatricula).toEqual(new Date(2026, 10, 9));
    expect(value.finClases).toEqual(new Date(2027, 2, 26));
    expect(toPeriodoRequest({ ...value, nombre: ' 2026-iii ' })).toEqual({
      nombre: '2026-III',
      inicioMatricula: '2026-11-09',
      finMatricula: '2026-11-28',
      inicioClases: '2026-12-07',
      finClases: '2027-03-26',
      fechaLimiteRetiro: '2026-12-21',
    });
  });

  describe('registro (/periodos/nuevo)', () => {
    it('el título, las migas, las secciones, las ayudas y "Cancelar" al listado', async () => {
      await open('/periodos/nuevo');

      expect(text('h1')).toBe('Registrar periodo');
      expect(text('.breadcrumb')).toBe('PeriodosRegistrar');
      expect([...page().querySelectorAll('legend')].map((l) => l.textContent?.trim())).toEqual([
        'Periodo',
        'Matrícula',
        'Clases',
        'Retiro',
      ]);
      expect(text('.required-note')).toBe('Todos los campos son obligatorios.');
      expect(fieldHint('finClases')).toBe('No puede ser anterior al fin de la matrícula.');
      expect(fieldHint('fechaLimiteRetiro')).toBe('Entre el inicio de la matrícula y el fin de clases.');
      expect(page().querySelectorAll('mat-datepicker-toggle')).toHaveLength(5);
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/periodos');
      expect(component().hasUnsavedChanges()).toBe(false);
    });

    it('con éxito: el cuerpo con las fechas como yyyy-MM-dd, "Periodo registrado" y "Nuevo" en V-23', async () => {
      await open('/periodos/nuevo');
      fillValid();
      expect(field('nombre').value).toBe('2027-I');
      await submit();

      const request = http().expectOne(`${API}/periodos`);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual(BODY_2027_I);
      await respond(request, PERIODO_FUTURO, 201);

      expect(notified).toEqual(['Periodo registrado']);
      expect(router().url).toBe('/periodos');
      expect(router().lastSuccessfulNavigation()?.extras.state).toEqual({ nuevo: PERIODO_FUTURO.id });
    });

    it('sin datos no envía nada y marca los obligatorios (RUI-06)', async () => {
      await open('/periodos/nuevo');
      await submit();

      http().expectNone(`${API}/periodos`);
      expect(fieldError('nombre')).toBe('Indique el nombre.');
      expect(fieldError('inicioMatricula')).toBe('Indique el inicio de la matrícula.');
      expect(fieldError('finMatricula')).toBe('Indique el fin de la matrícula.');
      expect(fieldError('inicioClases')).toBe('Indique el inicio de clases.');
      expect(fieldError('finClases')).toBe('Indique el fin de clases.');
      expect(fieldError('fechaLimiteRetiro')).toBe('Indique la fecha límite de retiro.');
    });

    it('una fecha que no se reconoce: "Escriba la fecha como dd/mm/aaaa."', async () => {
      await open('/periodos/nuevo');
      type('inicioClases', '31/02/2027x');

      expect(fieldError('inicioClases')).toBe('Escriba la fecha como dd/mm/aaaa.');
    });

    it('RN-16 en el cliente: cada error en la fecha que falla, sin enviar nada', async () => {
      await open('/periodos/nuevo');
      fillValid();
      type('finMatricula', '25/01/2027');
      type('fechaLimiteRetiro', '15/06/2027');
      await submit();

      http().expectNone(`${API}/periodos`);
      expect(fieldError('finMatricula')).toBe('Debe ser posterior al inicio de la matrícula.');
      expect(fieldError('fechaLimiteRetiro')).toBe('Debe estar entre el inicio de la matrícula y el fin de clases.');
      expect(invalid('finMatricula')).toBe(true);
      expect(invalid('inicioMatricula')).toBe(false);
      expect(invalid('finClases')).toBe(false);
      expect(document.activeElement).toBe(field('finMatricula'));
    });

    it('RN-16: la matrícula que termina después del fin de clases marca el fin de clases', async () => {
      await open('/periodos/nuevo');
      fillValid();
      type('finClases', '15/02/2027');
      type('fechaLimiteRetiro', '10/02/2027');
      await submit();

      http().expectNone(`${API}/periodos`);
      expect(fieldError('finClases')).toBe('Debe ser posterior al inicio de clases.');
      type('inicioClases', '01/02/2027');
      expect(fieldError('finClases')).toBe('No puede ser anterior al fin de la matrícula.');
      expect(invalid('finMatricula')).toBe(false);
    });

    it('400: cada error en su campo (RUI-02)', async () => {
      await open('/periodos/nuevo');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/periodos`),
        {
          title: 'Bad Request',
          status: 400,
          traceId: TRACE_ID,
          errors: {
            FechaLimiteRetiro: [
              'La fecha límite de retiro debe estar entre el inicio de la matrícula y el fin de clases.',
            ],
          },
        },
        400,
      );

      expect(fieldError('fechaLimiteRetiro')).toBe(
        'La fecha límite de retiro debe estar entre el inicio de la matrícula y el fin de clases.',
      );
      expect(router().url).toBe('/periodos/nuevo');
    });

    it('409 RN-13: el detail arriba, sin perder lo escrito', async () => {
      await open('/periodos/nuevo');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/periodos`),
        {
          title: 'Conflict',
          status: 409,
          code: 'RN-13',
          detail: 'Ya existe un periodo con el nombre 2027-I.',
          traceId: TRACE_ID,
        },
        409,
      );

      expect(text('sm-action-error')).toContain('Ya existe un periodo con el nombre 2027-I.');
      expect(field('nombre').value).toBe('2027-I');
      expect(field('finClases').value).toBe('28/05/2027');
      expect(component().hasUnsavedChanges()).toBe(true);
      expect(notified).toEqual([]);
    });
  });

  describe('edición (/periodos/:id/editar)', () => {
    it('carga el periodo: "Editar periodo 2026-III", las fechas como dd/mm/aaaa y sin cambios pendientes', async () => {
      await openEdit();

      expect(text('h1')).toBe('Editar periodo 2026-III');
      expect(text('.breadcrumb')).toBe('PeriodosEditar');
      expect(field('nombre').value).toBe('2026-III');
      expect(field('inicioMatricula').value).toBe('09/11/2026');
      expect(field('finClases').value).toBe('26/03/2027');
      expect(field('fechaLimiteRetiro').value).toBe('21/12/2026');
      expect(component().hasUnsavedChanges()).toBe(false);
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/periodos');
    });

    it('con éxito: PUT con el cuerpo, "Cambios guardados" y V-23 sin "Nuevo"', async () => {
      await openEdit();
      type('finClases', '02/04/2027');
      expect(text('h1')).toBe('Editar periodo 2026-III');
      await submit();

      const request = http().expectOne(`${API}/periodos/2`);
      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        nombre: '2026-III',
        inicioMatricula: '2026-11-09',
        finMatricula: '2026-11-28',
        inicioClases: '2026-12-07',
        finClases: '2027-04-02',
        fechaLimiteRetiro: '2026-12-21',
      });
      await respond(request, { ...PERIODO_VIGENTE, finClases: '2027-04-02' });

      expect(notified).toEqual(['Cambios guardados']);
      expect(router().url).toBe('/periodos');
      expect(router().lastSuccessfulNavigation()?.extras.state).toBeUndefined();
    });

    it('cambiar un dato deja cambios pendientes (RUI-09)', async () => {
      await openEdit();
      type('nombre', '2026-iv');
      expect(component().hasUnsavedChanges()).toBe(true);
    });

    it('404: "El periodo que busca no existe." con "Ir a Periodos"', async () => {
      await open('/periodos/999/editar');
      await respond(
        http().expectOne(`${API}/periodos/999`),
        { title: 'Not Found', status: 404, detail: 'El periodo no existe.', traceId: TRACE_ID },
        404,
      );

      expect(text('sm-content-state .title')).toBe('El periodo que busca no existe.');
      expect(page().querySelector('form')).toBeNull();
    });

    it('un id inválido muestra "no existe" sin llamar a la API', async () => {
      await open('/periodos/abc/editar');

      http().expectNone(() => true);
      expect(text('.state .title')).toBe('El periodo que busca no existe.');
      expect(page().querySelector('form')).toBeNull();
    });
  });
});

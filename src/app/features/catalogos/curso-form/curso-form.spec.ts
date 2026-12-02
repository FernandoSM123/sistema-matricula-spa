import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CURSO_ACTIVO, CURSO_INACTIVO } from '../../../../testing/catalogos';
import { TRACE_ID } from '../../../../testing/problem-details';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { CursoForm, toCursoRequest } from './curso-form';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Otra vista</h1>' })
class View {}

describe('CursoForm (V-21, RFF-19)', () => {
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
            { path: 'cursos', component: View },
            { path: 'cursos/nuevo', component: CursoForm },
            { path: 'cursos/:id/editar', component: CursoForm },
            { path: 'cursos/:id', component: View },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: NotificationService, useValue: { success: (m: string) => notified.push(m) } },
      ],
    });
  });

  afterEach(() => http().verify());

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const component = () => harness.routeDebugElement!.componentInstance as CursoForm;
  const url = () => TestBed.inject(Router).url;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const field = (name: string) =>
    page().querySelector<HTMLInputElement | HTMLTextAreaElement>(`[formcontrolname="${name}"]`)!;
  const fieldError = (name: string) =>
    normalizeWhitespace(
      page().querySelector(`mat-form-field:has([formcontrolname="${name}"]) mat-error`)?.textContent ?? '',
    ).trim();
  const button = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label);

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

  async function openEdit(curso = CURSO_ACTIVO) {
    await open(`/cursos/${curso.id}/editar`);
    http().expectOne(`${API}/cursos/${curso.id}`).flush(curso);
    await settle();
  }

  function type(name: string, value: string) {
    field(name).value = value;
    field(name).dispatchEvent(new Event('input'));
    harness.detectChanges();
  }

  async function chooseNivel(label: string) {
    page().querySelector<HTMLElement>('mat-select[formcontrolname="nivel"] .mat-mdc-select-trigger')!.click();
    harness.detectChanges();
    [...document.querySelectorAll<HTMLElement>('mat-option')].find((o) => o.textContent?.trim() === label)!.click();
    await settle();
  }

  async function fillValid() {
    type('codigo', 'fra-110');
    await chooseNivel('Intermedio');
    type('nombre', '  Francés intermedio ');
    type('duracionHoras', '40');
    type('costo', '44000.5');
    type('descripcion', '   ');
  }

  async function submit() {
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
  }

  async function respond(request: TestRequest, body: object | null, status = 200) {
    request.flush(body, { status, statusText: status < 300 ? 'OK' : 'Error' });
    await settle();
  }

  const conflict = (code: string, detail: string, extra: object = {}) => ({
    title: 'Conflict',
    status: 409,
    code,
    detail,
    traceId: TRACE_ID,
    ...extra,
  });

  it('toCursoRequest(): recorta, pasa el código a mayúsculas y la descripción vacía es null', () => {
    expect(
      toCursoRequest({
        codigo: ' exc-110 ',
        nivel: 'Basico',
        nombre: ' Excel ',
        duracionHoras: 32,
        costo: 35000,
        descripcion: '  ',
      }),
    ).toEqual({
      codigo: 'EXC-110',
      nivel: 'Basico',
      nombre: 'Excel',
      duracionHoras: 32,
      costo: 35000,
      descripcion: null,
    });
  });

  describe('registro (/cursos/nuevo)', () => {
    it('el título, las migas, "Cancelar" al listado y la nota de obligatorios', async () => {
      await open('/cursos/nuevo');

      expect(text('h1')).toBe('Registrar curso');
      expect(text('.breadcrumb')).toBe('CursosRegistrar');
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/cursos');
      expect(button('Registrar curso')).toBeDefined();
      expect(text('.required-note')).toBe('Los campos con * son obligatorios.');
      expect(component().hasUnsavedChanges()).toBe(false);
    });

    it('el código pasa a mayúsculas al escribirlo', async () => {
      await open('/cursos/nuevo');
      type('codigo', 'fra-110');

      expect(field('codigo').value).toBe('FRA-110');
      expect(component().hasUnsavedChanges()).toBe(true);
    });

    it('con éxito: envía el cuerpo, avisa "Curso registrado" y abre el detalle', async () => {
      await open('/cursos/nuevo');
      await fillValid();
      await submit();

      const request = http().expectOne(`${API}/cursos`);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        codigo: 'FRA-110',
        nivel: 'Intermedio',
        nombre: 'Francés intermedio',
        duracionHoras: 40,
        costo: 44000.5,
        descripcion: null,
      });
      await respond(request, { ...CURSO_INACTIVO, id: 13, codigo: 'FRA-110', activo: true }, 201);

      expect(notified).toEqual(['Curso registrado']);
      expect(url()).toBe('/cursos/13');
    });

    it('sin datos no envía nada y marca los obligatorios (RUI-06)', async () => {
      await open('/cursos/nuevo');
      await submit();

      http().expectNone(`${API}/cursos`);
      expect(fieldError('codigo')).toBe('Indique el código.');
      expect(fieldError('nivel')).toBe('Indique el nivel.');
      expect(fieldError('nombre')).toBe('Indique el nombre.');
      expect(fieldError('duracionHoras')).toBe('Indique la duración.');
      expect(fieldError('costo')).toBe('Indique el costo.');
    });

    it.each([
      ['duracionHoras', '0', 'Use un valor mayor que 0.'],
      ['duracionHoras', '1.5', 'Use un número entero, sin decimales.'],
      ['costo', '-1', 'Use un valor mayor o igual a 0.'],
      ['costo', '100.555', 'Use hasta 8 dígitos enteros y 2 decimales.'],
      ['costo', '123456789', 'Use hasta 8 dígitos enteros y 2 decimales.'],
    ])('%s = %s: "%s"', async (name, value, message) => {
      await open('/cursos/nuevo');
      type(name, value);
      await submit();

      http().expectNone(`${API}/cursos`);
      expect(fieldError(name)).toBe(message);
    });

    it('400: cada error en su campo (RUI-02)', async () => {
      await open('/cursos/nuevo');
      await fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/cursos`),
        {
          title: 'Bad Request',
          status: 400,
          traceId: TRACE_ID,
          errors: { Codigo: ['El código admite hasta 20 caracteres.'], Costo: ['El costo no puede ser negativo.'] },
        },
        400,
      );

      expect(fieldError('codigo')).toBe('El código admite hasta 20 caracteres.');
      expect(fieldError('costo')).toBe('El costo no puede ser negativo.');
      expect(url()).toBe('/cursos/nuevo');
    });

    it('409 RN-13: el detail arriba, sin perder lo escrito', async () => {
      await open('/cursos/nuevo');
      await fillValid();
      await submit();
      await respond(http().expectOne(`${API}/cursos`), conflict('RN-13', 'Ya existe un curso con ese código.'), 409);

      expect(text('sm-action-error')).toContain('Ya existe un curso con ese código.');
      expect(page().querySelector('.note')).toBeNull();
      expect(field('codigo').value).toBe('FRA-110');
      expect(component().hasUnsavedChanges()).toBe(true);
    });

    it('409 RN-39: la aclaración y "Reactivar curso", que reactiva el inactivo y abre su detalle', async () => {
      await open('/cursos/nuevo');
      await fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/cursos`),
        conflict('RN-39', 'Ya existe un curso inactivo con el código FRA-110.', { cursoId: 12 }),
        409,
      );

      expect(text('sm-action-error')).toContain('Ya existe un curso inactivo con el código FRA-110.');
      expect(text('.note')).toBe(
        'Al reactivarlo se recuperan sus datos anteriores, no los de este formulario. Después puede editarlos.',
      );
      button('Reactivar curso')!.click();
      await settle();
      const request = http().expectOne(`${API}/cursos/12/reactivar`);
      expect(request.request.method).toBe('POST');
      await respond(request, null, 204);

      expect(notified).toEqual(['Curso reactivado']);
      expect(url()).toBe('/cursos/12');
    });
  });

  describe('edición (/cursos/:id/editar)', () => {
    it('carga el curso, lo pone en el formulario sin cambios pendientes, y "Cancelar" va al detalle', async () => {
      await openEdit();

      expect(text('h1')).toBe('Editar curso');
      expect(text('.breadcrumb')).toBe('CursosEditar');
      expect(field('codigo').value).toBe('EXC-110');
      expect(field('nombre').value).toBe('Excel para la oficina');
      expect(field('duracionHoras').value).toBe('32');
      expect(field('costo').value).toBe('35000');
      expect(text('mat-select[formcontrolname="nivel"]')).toBe('Básico');
      expect(component().hasUnsavedChanges()).toBe(false);
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/cursos/11');
    });

    it('con éxito: PUT con el cuerpo, "Cambios guardados" y el detalle', async () => {
      await openEdit();
      type('nombre', 'Excel avanzado para la oficina');
      await submit();

      const request = http().expectOne(`${API}/cursos/11`);
      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        codigo: 'EXC-110',
        nivel: 'Basico',
        nombre: 'Excel avanzado para la oficina',
        duracionHoras: 32,
        costo: 35000,
        descripcion: 'Fórmulas, tablas y gráficos para el trabajo diario.',
      });
      await respond(request, { ...CURSO_ACTIVO, nombre: 'Excel avanzado para la oficina' });

      expect(notified).toEqual(['Cambios guardados']);
      expect(url()).toBe('/cursos/11');
    });

    it('404: "El curso que busca no existe." con "Ir a Cursos"', async () => {
      await open('/cursos/999/editar');
      await respond(
        http().expectOne(`${API}/cursos/999`),
        { title: 'Not Found', status: 404, detail: 'El curso no existe.', traceId: TRACE_ID },
        404,
      );

      expect(text('sm-content-state .title')).toBe('El curso que busca no existe.');
      expect(page().querySelector('form')).toBeNull();
    });

    it('un id inválido muestra "no existe" sin llamar a la API', async () => {
      await open('/cursos/abc/editar');

      http().expectNone(() => true);
      expect(text('.state .title')).toBe('El curso que busca no existe.');
      expect(page().querySelector('form')).toBeNull();
    });
  });
});

import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  AULA_ACTIVA,
  CURSO_ACTIVO,
  GRUPO_DETAIL_NUEVO,
  pageOf,
  PERIODO_VIGENTE,
  PROFESOR_ACTIVO,
} from '../../../../testing/grupos';
import { TRACE_ID } from '../../../../testing/problem-details';
import { ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { SEARCH_DELAY_MS } from '../../../shared/ui/search-select/search-select';
import { GrupoForm } from './grupo-form';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Otra vista</h1>' })
class View {}

describe('GrupoForm (V-29, RFF-24): registro', () => {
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
            { path: 'grupos', component: View },
            { path: 'grupos/nuevo', component: GrupoForm },
            { path: 'grupos/:id', component: View },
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
  const component = () => harness.routeDebugElement!.componentInstance as GrupoForm;
  const url = () => TestBed.inject(Router).url;
  const texts = (selector: string) =>
    [...page().querySelectorAll(selector)].map((e) => normalizeWhitespace(e.textContent ?? '').trim());
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  /** El `mat-form-field` por su etiqueta. */
  const formField = (label: string) =>
    [...page().querySelectorAll<HTMLElement>('mat-form-field')].find(
      (f) => f.querySelector('mat-label')?.textContent?.trim() === label,
    );
  const input = (label: string) => formField(label)!.querySelector<HTMLInputElement>('input')!;
  const hint = (label: string) =>
    normalizeWhitespace(formField(label)?.querySelector('mat-hint')?.textContent ?? '').trim();
  const fieldError = (label: string) =>
    normalizeWhitespace(formField(label)?.querySelector('mat-error')?.textContent ?? '').trim();

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  /** Abre el registro; responde el periodo vigente, o `404` si no hay. */
  async function open(vigente = true) {
    harness = await RouterTestingHarness.create('/grupos/nuevo');
    const request = http().expectOne(`${API}/periodos/vigente`);
    if (vigente) request.flush(PERIODO_VIGENTE);
    else request.flush({ status: 404, detail: 'No hay periodo vigente.' }, { status: 404, statusText: 'Not Found' });
    await settle();
  }

  function type(label: string, value: string) {
    input(label).value = value;
    input(label).dispatchEvent(new Event('input'));
    harness.detectChanges();
  }

  /** Escribe en un selector con búsqueda, responde la búsqueda y elige la opción. */
  async function pick(label: string, search: string, resource: string, items: object[], option: string) {
    input(label).focus();
    type(label, search);
    await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS + 20));
    await settle();
    const request = http().expectOne((r) => r.url === `${API}/${resource}`);
    expect(request.request.params.get('search')).toBe(search);
    request.flush(pageOf(items));
    await settle();
    const item = [...document.querySelectorAll<HTMLElement>('mat-option')].find(
      (o) => o.querySelector('.option-text')?.textContent?.trim() === option,
    );
    item!.click();
    await settle();
  }

  async function chooseModalidad(label: string) {
    formField('Modalidad')!.querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    harness.detectChanges();
    [...document.querySelectorAll<HTMLElement>('mat-option')].find((o) => o.textContent?.trim() === label)!.click();
    await settle();
  }

  async function fillValid(modalidad = 'Presencial') {
    type('NRC', '1010a');
    await pick('Curso', 'exc', 'cursos', [CURSO_ACTIVO], 'EXC-110 · Excel para la oficina');
    await pick('Profesor', 'laura', 'profesores', [PROFESOR_ACTIVO], 'Laura Jiménez Mora');
    await chooseModalidad(modalidad);
    if (modalidad !== 'Virtual') await pick('Aula', 'b-2', 'aulas', [AULA_ACTIVA], 'B-201');
    type('Cupo', '18');
  }

  async function submit() {
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
  }

  async function respond(request: TestRequest, body: object, status = 200) {
    request.flush(body, { status, statusText: status < 300 ? 'OK' : 'Error' });
    await settle();
  }

  it('el encabezado, el aviso de Planificado, los grupos de campos y "Cancelar" al listado', async () => {
    await open();

    expect(text('h1')).toBe('Registrar grupo');
    expect(texts('.breadcrumb > *')).toEqual(['Grupos', 'Registrar']);
    expect(text('sm-banner')).toBe(
      'El grupo se crea en estado Planificado. Después de crearlo, agregue sus horarios para poder abrirlo.',
    );
    expect([...page().querySelectorAll('legend')].map((l) => l.textContent?.trim())).toEqual([
      'Grupo',
      'Modalidad y cupo',
    ]);
    expect(hint('NRC')).toBe('Único en todo el sistema.');
    expect(hint('Curso')).toBe('Solo cursos activos.');
    expect(hint('Modalidad')).toBe('Presencial e híbrida usan aula; virtual, no.');
    const cancel = [...page().querySelectorAll('a')].find((a) => a.textContent?.trim() === 'Cancelar');
    expect(cancel?.getAttribute('href')).toBe('/grupos');
  });

  it('el periodo empieza en el vigente, sin contar como un cambio', async () => {
    await open();
    expect(input('Periodo').value).toBe('2026-III');
    expect(hint('Periodo')).toBe('Empieza en el periodo vigente.');
    expect(component().hasUnsavedChanges()).toBe(false);
  });

  it('sin periodo vigente, el periodo empieza vacío', async () => {
    await open(false);
    expect(input('Periodo').value).toBe('');
  });

  it('el NRC se pasa a mayúsculas al escribir', async () => {
    await open();
    type('NRC', 'abc1');
    expect(input('NRC').value).toBe('ABC1');
  });

  it('las opciones del curso, el profesor y el aula, con su detalle', async () => {
    await open();
    input('Curso').focus();
    type('Curso', 'exc');
    await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS + 20));
    await settle();
    const request = http().expectOne((r) => r.url === `${API}/cursos`);
    expect(request.request.params.toString()).toBe('pageSize=10&search=exc');
    await respond(request, pageOf([CURSO_ACTIVO]));
    expect(
      [...document.querySelectorAll('mat-option')].map((o) => [
        o.querySelector('.option-text')?.textContent?.trim(),
        o.querySelector('.option-detail')?.textContent?.trim(),
      ]),
    ).toEqual([['EXC-110 · Excel para la oficina', 'Básico · 32 horas']]);
  });

  describe('el aula según la modalidad y la capacidad junto al cupo', () => {
    it('sin aula elegida: "Elija un aula para ver su capacidad."', async () => {
      await open();
      expect(formField('Aula')).toBeDefined();
      expect(hint('Cupo')).toBe('Elija un aula para ver su capacidad.');
    });

    it('con un aula elegida, su capacidad', async () => {
      await open();
      await chooseModalidad('Presencial');
      await pick('Aula', 'b-2', 'aulas', [AULA_ACTIVA], 'B-201');
      expect(hint('Cupo')).toBe('Capacidad del aula B-201: 18.');
    });

    it('virtual: el aula desaparece y el cupo no depende de una capacidad', async () => {
      await open();
      await chooseModalidad('Virtual');
      expect(formField('Aula')).toBeUndefined();
      expect(hint('Cupo')).toBe('Sin aula: el cupo no depende de una capacidad.');
    });
  });

  it('la validación en el cliente: los obligatorios y el cupo, sin enviar nada', async () => {
    await open();
    type('Cupo', '0');
    await submit();

    expect(fieldError('NRC')).toBe('Indique el NRC.');
    expect(fieldError('Curso')).toBe('Indique el curso.');
    expect(fieldError('Profesor')).toBe('Indique el profesor.');
    expect(fieldError('Modalidad')).toBe('Indique la modalidad.');
    expect(fieldError('Aula')).toBe('Indique el aula.');
    expect(fieldError('Cupo')).toBe('Use un valor mayor que 0.');
    expect(document.activeElement).toBe(input('NRC'));
    http().expectNone(`${API}/grupos`);
  });

  it('registra un grupo presencial: el cuerpo, "Grupo registrado" y V-30', async () => {
    await open();
    await fillValid();
    expect(component().hasUnsavedChanges()).toBe(true);
    await submit();

    const request = http().expectOne({ method: 'POST', url: `${API}/grupos` });
    expect(request.request.body).toEqual({
      nrc: '1010A',
      periodoId: PERIODO_VIGENTE.id,
      cursoId: CURSO_ACTIVO.id,
      profesorId: PROFESOR_ACTIVO.id,
      modalidad: 'Presencial',
      aulaId: AULA_ACTIVA.id,
      cupo: 18,
    });
    await respond(request, GRUPO_DETAIL_NUEVO, 201);

    expect(notified).toEqual(['Grupo registrado']);
    expect(url()).toBe(`/grupos/${GRUPO_DETAIL_NUEVO.id}`);
  });

  it('registra un grupo virtual con aulaId null', async () => {
    await open();
    await fillValid('Virtual');
    await submit();

    const request = http().expectOne({ method: 'POST', url: `${API}/grupos` });
    expect(request.request.body).toMatchObject({ modalidad: 'Virtual', aulaId: null });
    await respond(request, GRUPO_DETAIL_NUEVO, 201);
  });

  describe('los rechazos de la API', () => {
    it('400: el mensaje en su campo', async () => {
      await open();
      await fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/grupos`),
        { title: 'Bad Request', status: 400, errors: { Nrc: ['El NRC no es válido.'] }, traceId: TRACE_ID },
        400,
      );
      expect(fieldError('NRC')).toBe('El NRC no es válido.');
      expect(url()).toBe('/grupos/nuevo');
    });

    it('409 RN-13: el detail arriba, sin perder lo escrito', async () => {
      await open();
      await fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/grupos`),
        { status: 409, code: 'RN-13', detail: 'Ya existe un grupo con el NRC 1010A.', traceId: TRACE_ID },
        409,
      );
      expect(text('sm-action-error')).toBe('Ya existe un grupo con el NRC 1010A.');
      expect(input('NRC').value).toBe('1010A');
      expect(input('Curso').value).toBe('EXC-110 · Excel para la oficina');
      expect(component().hasUnsavedChanges()).toBe(true);
    });

    it('404 de un dato referenciado: el detail arriba (decisión 2)', async () => {
      await open();
      await fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/grupos`),
        { status: 404, detail: 'No existe el profesor 31.', traceId: TRACE_ID },
        404,
      );
      expect(text('sm-action-error')).toBe('No existe el profesor 31.');
      expect(input('Profesor').value).toBe('Laura Jiménez Mora');
    });
  });

  it('con cambios sin guardar, los reporta para la confirmación al salir', async () => {
    await open();
    expect(component().hasUnsavedChanges()).toBe(false);
    type('NRC', '1010');
    expect(component().hasUnsavedChanges()).toBe(true);
  });
});

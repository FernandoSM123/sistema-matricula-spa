import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  ESTUDIANTE_ACTIVO,
  ESTUDIANTE_DEMO,
  ESTUDIANTE_INACTIVO,
  estudianteCreated,
} from '../../../../testing/personas';
import { TRACE_ID } from '../../../../testing/problem-details';
import { ADMINISTRADOR_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { provideMaterialDefaults } from '../../../core/config/material-defaults';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { EstudianteForm, toEstudianteForm, toEstudianteRequest } from './estudiante-form';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Otra vista</h1>' })
class View {}

describe('EstudianteForm (V-15, RFF-12, RFF-13)', () => {
  let harness: RouterTestingHarness;
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ADMINISTRADOR_TOKEN, nombre: null }));
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'estudiantes', component: View },
            { path: 'estudiantes/nuevo', component: EstudianteForm },
            { path: 'estudiantes/:id/editar', component: EstudianteForm },
            { path: 'estudiantes/:id', component: View },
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
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const component = () => harness.routeDebugElement!.componentInstance as EstudianteForm;
  const router = () => TestBed.inject(Router);
  const url = () => router().url;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const field = (name: string) =>
    page().querySelector<HTMLInputElement | HTMLTextAreaElement>(`[formcontrolname="${name}"]`)!;
  const fieldError = (name: string) =>
    normalizeWhitespace(
      page().querySelector(`mat-form-field:has([formcontrolname="${name}"]) mat-error`)?.textContent ?? '',
    ).trim();
  const fieldHint = (name: string) =>
    normalizeWhitespace(
      page().querySelector(`mat-form-field:has([formcontrolname="${name}"]) mat-hint`)?.textContent ?? '',
    ).trim();
  const button = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label);
  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((b) => b.textContent?.trim() === label)!;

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

  async function openEdit(estudiante = ESTUDIANTE_ACTIVO) {
    await open(`/estudiantes/${estudiante.id}/editar`);
    http().expectOne(`${API}/estudiantes/${estudiante.id}`).flush(estudiante);
    await settle();
  }

  function type(name: string, value: string) {
    field(name).value = value;
    field(name).dispatchEvent(new Event('input'));
    harness.detectChanges();
  }

  function fillValid() {
    type('cedula', '1-1802-0456');
    type('fechaNacimiento', '14/02/2004');
    type('nombre', ' José ');
    type('apellidos', 'Mora Solano');
    type('correo', 'jose.mora@correo.test');
    type('telefono', '8899-0011');
    type('direccion', '   ');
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

  describe('el cuerpo (toEstudianteRequest)', () => {
    it('recorta, los opcionales vacíos son null y la fecha va como yyyy-MM-dd local', () => {
      expect(
        toEstudianteRequest({
          cedula: ' 1-1802-0456 ',
          nombre: ' José ',
          apellidos: ' Mora Solano ',
          telefono: ' 8899-0011 ',
          correo: ' jose.mora@correo.test ',
          fechaNacimiento: new Date(2004, 1, 14),
          direccion: '  ',
        }),
      ).toEqual({
        cedula: '1-1802-0456',
        nombre: 'José',
        apellidos: 'Mora Solano',
        telefono: '8899-0011',
        correo: 'jose.mora@correo.test',
        fechaNacimiento: '2004-02-14',
        direccion: null,
      });
    });

    it('sin fecha, null; la dirección escrita, recortada', () => {
      expect(
        toEstudianteRequest({
          cedula: '1',
          nombre: 'a',
          apellidos: 'b',
          telefono: '8899-0011',
          correo: 'a@b.test',
          fechaNacimiento: null,
          direccion: ' San José ',
        }),
      ).toMatchObject({ fechaNacimiento: null, direccion: 'San José' });
    });

    it('toEstudianteForm lee la fecha a medianoche local, sin pasar por UTC', () => {
      const value = toEstudianteForm(ESTUDIANTE_ACTIVO);
      expect(value.fechaNacimiento).toEqual(new Date(2002, 4, 22));
      expect(toEstudianteForm(ESTUDIANTE_INACTIVO)).toMatchObject({ fechaNacimiento: null, direccion: '' });
    });
  });

  describe('registro (/estudiantes/nuevo)', () => {
    it('el título, las migas, el aviso de la temporal, los grupos y "Cancelar" al listado', async () => {
      await open('/estudiantes/nuevo');

      expect(text('h1')).toBe('Registrar estudiante');
      expect(text('.breadcrumb')).toBe('EstudiantesRegistrar');
      expect(text('sm-banner')).toContain(
        'No necesita definir una contraseña: el sistema genera una contraseña temporal y la envía al correo del estudiante, que deberá cambiarla al ingresar.',
      );
      expect([...page().querySelectorAll('legend')].map((l) => l.textContent?.trim())).toEqual([
        'Datos personales',
        'Contacto y cuenta',
      ]);
      expect(text('.required-note')).toBe('Los campos con * son obligatorios.');
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/estudiantes');
      expect(button('Registrar estudiante')).toBeDefined();
      expect(fieldHint('correo')).toBe('');
      expect(component().hasUnsavedChanges()).toBe(false);
    });

    it('con éxito: envía el cuerpo, avisa "Estudiante registrado" y abre el detalle sin el aviso fijo', async () => {
      await open('/estudiantes/nuevo');
      fillValid();
      await submit();

      const request = http().expectOne(`${API}/estudiantes`);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        cedula: '1-1802-0456',
        nombre: 'José',
        apellidos: 'Mora Solano',
        telefono: '8899-0011',
        correo: 'jose.mora@correo.test',
        fechaNacimiento: '2004-02-14',
        direccion: null,
      });
      await respond(request, estudianteCreated(true), 201);

      expect(notified).toEqual(['Estudiante registrado']);
      expect(url()).toBe('/estudiantes/21');
      expect(router().lastSuccessfulNavigation()?.extras.state).toBeUndefined();
    });

    it('con correoEnviado: false, el detalle recibe el estado del aviso fijo (RFF-12)', async () => {
      await open('/estudiantes/nuevo');
      fillValid();
      await submit();
      await respond(http().expectOne(`${API}/estudiantes`), estudianteCreated(false), 201);

      expect(notified).toEqual(['Estudiante registrado']);
      expect(url()).toBe('/estudiantes/21');
      expect(router().lastSuccessfulNavigation()?.extras.state).toEqual({ correoNoEnviado: true });
    });

    it('con el tope de correos (RN-54), el detalle recibe el estado del aviso del tope (COR-SPA-04 C-02)', async () => {
      await open('/estudiantes/nuevo');
      fillValid();
      await submit();
      await respond(http().expectOne(`${API}/estudiantes`), estudianteCreated(false, true), 201);

      expect(url()).toBe('/estudiantes/21');
      expect(router().lastSuccessfulNavigation()?.extras.state).toEqual({
        correoNoEnviado: true,
        topeCorreoAlcanzado: true,
      });
    });

    it('sin datos no envía nada y marca los obligatorios (RUI-06)', async () => {
      await open('/estudiantes/nuevo');
      await submit();

      http().expectNone(`${API}/estudiantes`);
      expect(fieldError('cedula')).toBe('Indique la cédula.');
      expect(fieldError('nombre')).toBe('Indique el nombre.');
      expect(fieldError('apellidos')).toBe('Indique los apellidos.');
      expect(fieldError('correo')).toBe('Indique el correo.');
      expect(fieldError('telefono')).toBe('Indique el teléfono.');
      expect(fieldError('fechaNacimiento')).toBe('');
      expect(fieldError('direccion')).toBe('');
    });

    it.each([
      ['01/01/2999', 'La fecha no puede ser futura.'],
      ['31/12/1899', 'La fecha no puede ser anterior al 01/01/1900.'],
    ])('la fecha de nacimiento %s: "%s"', async (value, message) => {
      await open('/estudiantes/nuevo');
      fillValid();
      type('fechaNacimiento', value);
      await submit();

      http().expectNone(`${API}/estudiantes`);
      expect(fieldError('fechaNacimiento')).toBe(message);
    });

    it('400: cada error en su campo (RUI-02)', async () => {
      await open('/estudiantes/nuevo');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/estudiantes`),
        {
          title: 'Bad Request',
          status: 400,
          traceId: TRACE_ID,
          errors: { Cedula: ['La cédula no tiene un formato válido.'], Telefono: ['El teléfono no es válido.'] },
        },
        400,
      );

      expect(fieldError('cedula')).toBe('La cédula no tiene un formato válido.');
      expect(fieldError('telefono')).toBe('El teléfono no es válido.');
      expect(url()).toBe('/estudiantes/nuevo');
    });

    it('409 RN-13: el detail arriba, sin perder lo escrito', async () => {
      await open('/estudiantes/nuevo');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/estudiantes`),
        conflict('RN-13', 'Ya existe un estudiante con esa cédula o ese correo.'),
        409,
      );

      expect(text('sm-action-error')).toContain('Ya existe un estudiante con esa cédula o ese correo.');
      expect(page().querySelector('.note')).toBeNull();
      expect(field('nombre').value).toBe(' José ');
      expect(component().hasUnsavedChanges()).toBe(true);
    });

    it('409 RN-39: la aclaración y "Reactivar estudiante", que reactiva y abre su detalle', async () => {
      await open('/estudiantes/nuevo');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/estudiantes`),
        conflict('RN-39', 'Ya existe un estudiante inactivo con esa cédula.', { estudianteId: 22, usuarioId: 222 }),
        409,
      );

      expect(text('sm-action-error')).toContain('Ya existe un estudiante inactivo con esa cédula.');
      expect(text('.note')).toBe(
        'Al reactivarlo se recuperan sus datos anteriores, no los de este formulario. Después puede editarlos.',
      );
      button('Reactivar estudiante')!.click();
      await settle();
      const request = http().expectOne(`${API}/estudiantes/22/reactivar`);
      expect(request.request.method).toBe('POST');
      await respond(request, null, 204);

      expect(notified).toEqual(['Estudiante reactivado']);
      expect(url()).toBe('/estudiantes/22');
    });
  });

  describe('el estudiante de demostración (RN-53, SPEC-20-modo-demo)', () => {
    it('el aviso con "Volver al detalle", sin el formulario', async () => {
      await openEdit(ESTUDIANTE_DEMO);

      expect(text('h1')).toBe('Editar estudiante');
      expect(page().querySelector('form')).toBeNull();
      expect(text('sm-banner')).toContain('Esta es una cuenta de demostración: no se puede modificar.');
      const back = page().querySelector('sm-banner a');
      expect(back?.textContent?.trim()).toBe('Volver al detalle');
      expect(back?.getAttribute('href')).toBe(`/estudiantes/${ESTUDIANTE_DEMO.id}`);
      expect(component().hasUnsavedChanges()).toBe(false);
    });
  });

  describe('edición (/estudiantes/:id/editar)', () => {
    it('carga el estudiante sin cambios pendientes, con la ayuda del correo, y "Cancelar" va al detalle', async () => {
      await openEdit();

      expect(text('h1')).toBe('Editar estudiante');
      expect(text('.breadcrumb')).toBe('EstudiantesEditar');
      expect(page().querySelector('sm-banner')).toBeNull();
      expect(field('cedula').value).toBe('1-1789-0345');
      expect(field('nombre').value).toBe('María Fernanda');
      expect(field('fechaNacimiento').value).toBe('22/05/2002');
      expect(field('direccion').value).toBe('Barrio Escalante, San José');
      expect(fieldHint('correo')).toBe('Es el correo con el que inicia sesión.');
      expect(button('Guardar cambios')).toBeDefined();
      expect(component().hasUnsavedChanges()).toBe(false);
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/estudiantes/21');
    });

    it('sin cambio de correo: guarda directo, "Cambios guardados" y el detalle', async () => {
      await openEdit();
      type('telefono', '8812-0000');
      type('correo', ' MARIA.QUESADA@correo.test ');
      await submit();

      expect(dialog()).toBeNull();
      const request = http().expectOne(`${API}/estudiantes/21`);
      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        cedula: '1-1789-0345',
        nombre: 'María Fernanda',
        apellidos: 'Quesada Rojas',
        telefono: '8812-0000',
        correo: 'MARIA.QUESADA@correo.test',
        fechaNacimiento: '2002-05-22',
        direccion: 'Barrio Escalante, San José',
      });
      await respond(request, ESTUDIANTE_ACTIVO);

      expect(notified).toEqual(['Cambios guardados']);
      expect(url()).toBe('/estudiantes/21');
    });

    it('con el correo cambiado: confirma antes y, al confirmar, guarda', async () => {
      await openEdit();
      type('correo', 'mafer.quesada@correo.test');
      await submit();

      http().expectNone(`${API}/estudiantes/21`);
      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Cambiar el correo de María Fernanda Quesada Rojas?');
      dialogButton('Cambiar correo y guardar').click();
      await settle();

      const request = http().expectOne(`${API}/estudiantes/21`);
      expect(request.request.body).toMatchObject({ correo: 'mafer.quesada@correo.test' });
      await respond(request, { ...ESTUDIANTE_ACTIVO, correo: 'mafer.quesada@correo.test' });
      expect(notified).toEqual(['Cambios guardados']);
    });

    it('con el correo cambiado: cancelar no guarda y deja lo escrito', async () => {
      await openEdit();
      type('correo', 'mafer.quesada@correo.test');
      await submit();
      dialogButton('Cancelar').click();
      await settle();

      http().expectNone(`${API}/estudiantes/21`);
      expect(field('correo').value).toBe('mafer.quesada@correo.test');
      expect(url()).toBe('/estudiantes/21/editar');
      expect(button('Guardar cambios')?.disabled).toBe(false);
    });

    it('se puede editar un estudiante inactivo', async () => {
      await openEdit(ESTUDIANTE_INACTIVO);
      expect(field('fechaNacimiento').value).toBe('');
      type('direccion', 'Heredia');
      await submit();

      const request = http().expectOne(`${API}/estudiantes/22`);
      expect(request.request.body).toMatchObject({ fechaNacimiento: null, direccion: 'Heredia' });
      await respond(request, ESTUDIANTE_INACTIVO);
    });

    it('404: "El estudiante que busca no existe." con "Ir a Estudiantes"', async () => {
      await open('/estudiantes/999/editar');
      await respond(
        http().expectOne(`${API}/estudiantes/999`),
        { title: 'Not Found', status: 404, detail: 'El estudiante no existe.', traceId: TRACE_ID },
        404,
      );

      expect(text('sm-content-state .title')).toBe('El estudiante que busca no existe.');
      expect(page().querySelector('sm-content-state a')?.getAttribute('href')).toBe('/estudiantes');
      expect(page().querySelector('form')).toBeNull();
    });

    it('un id inválido muestra "no existe" sin llamar a la API', async () => {
      await open('/estudiantes/abc/editar');

      http().expectNone(() => true);
      expect(text('.state .title')).toBe('El estudiante que busca no existe.');
      expect(page().querySelector('form')).toBeNull();
    });
  });
});

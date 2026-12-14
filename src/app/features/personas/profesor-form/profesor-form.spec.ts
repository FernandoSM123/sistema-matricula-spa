import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PROFESOR_ACTIVO, PROFESOR_DEMO, PROFESOR_INACTIVO, profesorCreated } from '../../../../testing/personas';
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
import { ProfesorForm, toProfesorForm, toProfesorRequest } from './profesor-form';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Otra vista</h1>' })
class View {}

describe('ProfesorForm (V-18, RFF-12, RFF-13)', () => {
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
            { path: 'profesores', component: View },
            { path: 'profesores/nuevo', component: ProfesorForm },
            { path: 'profesores/:id/editar', component: ProfesorForm },
            { path: 'profesores/:id', component: View },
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
  const component = () => harness.routeDebugElement!.componentInstance as ProfesorForm;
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

  async function openEdit(profesor = PROFESOR_ACTIVO) {
    await open(`/profesores/${profesor.id}/editar`);
    http().expectOne(`${API}/profesores/${profesor.id}`).flush(profesor);
    await settle();
  }

  function type(name: string, value: string) {
    field(name).value = value;
    field(name).dispatchEvent(new Event('input'));
    harness.detectChanges();
  }

  function fillValid() {
    type('cedula', '1-1802-0456');
    type('telefono', '8899-0011');
    type('nombre', ' José ');
    type('apellidos', 'Mora Solano');
    type('correo', 'jose.mora@correo.test');
    type('especialidad', '   ');
    type('fechaContratacion', '14/02/2027');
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

  describe('el cuerpo (toProfesorRequest)', () => {
    it('recorta, los opcionales vacíos son null y la fecha va como yyyy-MM-dd local', () => {
      expect(
        toProfesorRequest({
          cedula: ' 1-1802-0456 ',
          nombre: ' José ',
          apellidos: ' Mora Solano ',
          telefono: ' 8899-0011 ',
          correo: ' jose.mora@correo.test ',
          especialidad: '  ',
          fechaContratacion: new Date(2027, 1, 14),
        }),
      ).toEqual({
        cedula: '1-1802-0456',
        nombre: 'José',
        apellidos: 'Mora Solano',
        telefono: '8899-0011',
        correo: 'jose.mora@correo.test',
        especialidad: null,
        fechaContratacion: '2027-02-14',
      });
    });

    it('sin fecha, null; la especialidad escrita, recortada', () => {
      expect(
        toProfesorRequest({
          cedula: '1',
          nombre: 'a',
          apellidos: 'b',
          telefono: '8899-0011',
          correo: 'a@b.test',
          especialidad: ' Química ',
          fechaContratacion: null,
        }),
      ).toMatchObject({ fechaContratacion: null, especialidad: 'Química' });
    });

    it('toProfesorForm lee la fecha a medianoche local, sin pasar por UTC', () => {
      const value = toProfesorForm(PROFESOR_ACTIVO);
      expect(value.fechaContratacion).toEqual(new Date(2020, 0, 15));
      expect(toProfesorForm(PROFESOR_INACTIVO)).toMatchObject({ fechaContratacion: null, especialidad: '' });
    });
  });

  describe('registro (/profesores/nuevo)', () => {
    it('el título, las migas, el aviso de la temporal, los grupos y "Cancelar" al listado', async () => {
      await open('/profesores/nuevo');

      expect(text('h1')).toBe('Registrar profesor');
      expect(text('.breadcrumb')).toBe('ProfesoresRegistrar');
      expect(text('sm-banner')).toContain(
        'No necesita definir una contraseña: el sistema genera una contraseña temporal y la envía al correo del profesor, que deberá cambiarla al ingresar.',
      );
      expect([...page().querySelectorAll('legend')].map((l) => l.textContent?.trim())).toEqual([
        'Datos personales',
        'Cuenta y datos laborales',
      ]);
      expect(text('.required-note')).toBe('Los campos con * son obligatorios.');
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/profesores');
      expect(button('Registrar profesor')).toBeDefined();
      expect(fieldHint('correo')).toBe('');
      expect(component().hasUnsavedChanges()).toBe(false);
    });

    it('con éxito: envía el cuerpo, avisa "Profesor registrado" y abre el detalle sin el aviso fijo', async () => {
      await open('/profesores/nuevo');
      fillValid();
      await submit();

      const request = http().expectOne(`${API}/profesores`);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        cedula: '1-1802-0456',
        nombre: 'José',
        apellidos: 'Mora Solano',
        telefono: '8899-0011',
        correo: 'jose.mora@correo.test',
        especialidad: null,
        fechaContratacion: '2027-02-14',
      });
      await respond(request, profesorCreated(true), 201);

      expect(notified).toEqual(['Profesor registrado']);
      expect(url()).toBe('/profesores/31');
      expect(router().lastSuccessfulNavigation()?.extras.state).toBeUndefined();
    });

    it('con correoEnviado: false, el detalle recibe el estado del aviso fijo (RFF-12)', async () => {
      await open('/profesores/nuevo');
      fillValid();
      await submit();
      await respond(http().expectOne(`${API}/profesores`), profesorCreated(false), 201);

      expect(notified).toEqual(['Profesor registrado']);
      expect(url()).toBe('/profesores/31');
      expect(router().lastSuccessfulNavigation()?.extras.state).toEqual({ correoNoEnviado: true });
    });

    it('sin datos no envía nada y marca los obligatorios (RUI-06)', async () => {
      await open('/profesores/nuevo');
      await submit();

      http().expectNone(`${API}/profesores`);
      expect(fieldError('cedula')).toBe('Indique la cédula.');
      expect(fieldError('nombre')).toBe('Indique el nombre.');
      expect(fieldError('apellidos')).toBe('Indique los apellidos.');
      expect(fieldError('correo')).toBe('Indique el correo.');
      expect(fieldError('telefono')).toBe('Indique el teléfono.');
      expect(fieldError('especialidad')).toBe('');
      expect(fieldError('fechaContratacion')).toBe('');
    });

    it('la fecha de contratación anterior a 1900: "La fecha no puede ser anterior al 01/01/1900."', async () => {
      await open('/profesores/nuevo');
      fillValid();
      type('fechaContratacion', '31/12/1899');
      await submit();

      http().expectNone(`${API}/profesores`);
      expect(fieldError('fechaContratacion')).toBe('La fecha no puede ser anterior al 01/01/1900.');
    });

    it('la fecha de contratación puede ser futura (supuesto 7)', async () => {
      await open('/profesores/nuevo');
      fillValid();
      type('fechaContratacion', '01/01/2999');
      await submit();

      const request = http().expectOne(`${API}/profesores`);
      expect(request.request.body).toMatchObject({ fechaContratacion: '2999-01-01' });
      await respond(request, profesorCreated(true), 201);
    });

    it('400: cada error en su campo (RUI-02)', async () => {
      await open('/profesores/nuevo');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/profesores`),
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
      expect(url()).toBe('/profesores/nuevo');
    });

    it('409 RN-13: el detail arriba, sin perder lo escrito', async () => {
      await open('/profesores/nuevo');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/profesores`),
        conflict('RN-13', 'Ya existe un profesor con esa cédula o ese correo.'),
        409,
      );

      expect(text('sm-action-error')).toContain('Ya existe un profesor con esa cédula o ese correo.');
      expect(page().querySelector('.note')).toBeNull();
      expect(field('nombre').value).toBe(' José ');
      expect(component().hasUnsavedChanges()).toBe(true);
    });

    it('409 RN-39: la aclaración y "Reactivar profesor", que reactiva y abre su detalle', async () => {
      await open('/profesores/nuevo');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/profesores`),
        conflict('RN-39', 'Ya existe un profesor inactivo con esa cédula.', { profesorId: 32, usuarioId: 332 }),
        409,
      );

      expect(text('sm-action-error')).toContain('Ya existe un profesor inactivo con esa cédula.');
      expect(text('.note')).toBe(
        'Al reactivarlo se recuperan sus datos anteriores, no los de este formulario. Después puede editarlos.',
      );
      button('Reactivar profesor')!.click();
      await settle();
      const request = http().expectOne(`${API}/profesores/32/reactivar`);
      expect(request.request.method).toBe('POST');
      await respond(request, null, 204);

      expect(notified).toEqual(['Profesor reactivado']);
      expect(url()).toBe('/profesores/32');
    });
  });

  describe('el profesor de demostración (RN-53, SPEC-20-modo-demo)', () => {
    it('el aviso con "Volver al detalle", sin el formulario', async () => {
      await openEdit(PROFESOR_DEMO);

      expect(text('h1')).toBe('Editar profesor');
      expect(page().querySelector('form')).toBeNull();
      expect(text('sm-banner')).toContain('Esta es una cuenta de demostración: no se puede modificar.');
      const back = page().querySelector('sm-banner a');
      expect(back?.textContent?.trim()).toBe('Volver al detalle');
      expect(back?.getAttribute('href')).toBe(`/profesores/${PROFESOR_DEMO.id}`);
      expect(component().hasUnsavedChanges()).toBe(false);
    });
  });

  describe('edición (/profesores/:id/editar)', () => {
    it('carga el profesor sin cambios pendientes, con la ayuda del correo, y "Cancelar" va al detalle', async () => {
      await openEdit();

      expect(text('h1')).toBe('Editar profesor');
      expect(text('.breadcrumb')).toBe('ProfesoresEditar');
      expect(page().querySelector('sm-banner')).toBeNull();
      expect(field('cedula').value).toBe('1-1023-0456');
      expect(field('nombre').value).toBe('Laura');
      expect(field('especialidad').value).toBe('Inglés');
      expect(field('fechaContratacion').value).toBe('15/01/2020');
      expect(fieldHint('correo')).toBe('Es el correo con el que inicia sesión.');
      expect(button('Guardar cambios')).toBeDefined();
      expect(component().hasUnsavedChanges()).toBe(false);
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/profesores/31');
    });

    it('sin cambio de correo: guarda directo, "Cambios guardados" y el detalle', async () => {
      await openEdit();
      type('telefono', '8890-0000');
      type('correo', ' LAURA.JIMENEZ@correo.test ');
      await submit();

      expect(dialog()).toBeNull();
      const request = http().expectOne(`${API}/profesores/31`);
      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        cedula: '1-1023-0456',
        nombre: 'Laura',
        apellidos: 'Jiménez Mora',
        telefono: '8890-0000',
        correo: 'LAURA.JIMENEZ@correo.test',
        especialidad: 'Inglés',
        fechaContratacion: '2020-01-15',
      });
      await respond(request, PROFESOR_ACTIVO);

      expect(notified).toEqual(['Cambios guardados']);
      expect(url()).toBe('/profesores/31');
    });

    it('con el correo cambiado: confirma antes y, al confirmar, guarda', async () => {
      await openEdit();
      type('correo', 'laura.mora@correo.test');
      await submit();

      http().expectNone(`${API}/profesores/31`);
      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Cambiar el correo de Laura Jiménez Mora?');
      dialogButton('Cambiar correo y guardar').click();
      await settle();

      const request = http().expectOne(`${API}/profesores/31`);
      expect(request.request.body).toMatchObject({ correo: 'laura.mora@correo.test' });
      await respond(request, { ...PROFESOR_ACTIVO, correo: 'laura.mora@correo.test' });
      expect(notified).toEqual(['Cambios guardados']);
    });

    it('con el correo cambiado: cancelar no guarda y deja lo escrito', async () => {
      await openEdit();
      type('correo', 'laura.mora@correo.test');
      await submit();
      dialogButton('Cancelar').click();
      await settle();

      http().expectNone(`${API}/profesores/31`);
      expect(field('correo').value).toBe('laura.mora@correo.test');
      expect(url()).toBe('/profesores/31/editar');
      expect(button('Guardar cambios')?.disabled).toBe(false);
    });

    it('se puede editar un profesor inactivo', async () => {
      await openEdit(PROFESOR_INACTIVO);
      expect(field('fechaContratacion').value).toBe('');
      type('especialidad', 'Química');
      await submit();

      const request = http().expectOne(`${API}/profesores/32`);
      expect(request.request.body).toMatchObject({ fechaContratacion: null, especialidad: 'Química' });
      await respond(request, PROFESOR_INACTIVO);
    });

    it('404: "El profesor que busca no existe." con "Ir a Profesores"', async () => {
      await open('/profesores/999/editar');
      await respond(
        http().expectOne(`${API}/profesores/999`),
        { title: 'Not Found', status: 404, detail: 'El profesor no existe.', traceId: TRACE_ID },
        404,
      );

      expect(text('sm-content-state .title')).toBe('El profesor que busca no existe.');
      expect(page().querySelector('sm-content-state a')?.getAttribute('href')).toBe('/profesores');
      expect(page().querySelector('form')).toBeNull();
    });

    it('un id inválido muestra "no existe" sin llamar a la API', async () => {
      await open('/profesores/abc/editar');

      http().expectNone(() => true);
      expect(text('.state .title')).toBe('El profesor que busca no existe.');
      expect(page().querySelector('form')).toBeNull();
    });
  });
});

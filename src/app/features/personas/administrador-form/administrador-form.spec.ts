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
  ADMINISTRADOR_ACTIVO,
  ADMINISTRADOR_DEMO,
  ADMINISTRADOR_PROPIETARIO,
  administradorCreated,
} from '../../../../testing/personas';
import { TRACE_ID } from '../../../../testing/problem-details';
import { ADMINISTRADOR_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { AdministradorResponse } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY, SessionService } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { AdministradorForm, toAdministradorRequest } from './administrador-form';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Otra vista</h1>' })
class View {}

/** Otro administrador activo: no es el de la sesión. */
const OTRO: AdministradorResponse = {
  ...ADMINISTRADOR_ACTIVO,
  id: 3,
  usuarioId: 103,
  cedula: '1-0999-0876',
  nombre: 'Patricia',
  apellidos: 'Rojas Soto',
  telefono: '8634-1209',
  correo: 'patricia.rojas@correo.test',
};

describe('AdministradorForm (V-12, RFF-12, RFF-13, RFF-08)', () => {
  let harness: RouterTestingHarness;
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    // La sesión es la de ADMINISTRADOR_ACTIVO (usuarioId 101, administrador 1).
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ ...ADMINISTRADOR_TOKEN, nombre: 'Roberto Castillo Vega', usuarioId: 101, personaId: 1 }),
    );
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(
          [
            { path: 'mi-perfil', component: View },
            { path: 'administradores', component: View },
            { path: 'administradores/nuevo', component: AdministradorForm },
            { path: 'administradores/:id/editar', component: AdministradorForm },
            { path: 'administradores/:id', component: View },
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
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
  });

  afterEach(() => {
    TestBed.inject(OverlayContainer).ngOnDestroy();
    http().verify();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const component = () => harness.routeDebugElement!.componentInstance as AdministradorForm;
  const router = () => TestBed.inject(Router);
  const url = () => router().url;
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const field = (name: string) => page().querySelector<HTMLInputElement>(`[formcontrolname="${name}"]`)!;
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

  async function openEdit(administrador: AdministradorResponse) {
    await open(`/administradores/${administrador.id}/editar`);
    http().expectOne(`${API}/administradores/${administrador.id}`).flush(administrador);
    await settle();
  }

  function type(name: string, value: string) {
    field(name).value = value;
    field(name).dispatchEvent(new Event('input'));
    harness.detectChanges();
  }

  function fillValid() {
    type('cedula', '1-0999-0876');
    type('telefono', ' 8634-1209 ');
    type('nombre', ' Patricia ');
    type('apellidos', 'Rojas Soto');
    type('correo', 'patricia.rojas@correo.test');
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

  it('toAdministradorRequest(): recorta los cinco campos', () => {
    expect(
      toAdministradorRequest({
        cedula: ' 1-0999-0876 ',
        telefono: ' 8634-1209 ',
        nombre: ' Patricia ',
        apellidos: ' Rojas Soto ',
        correo: ' patricia.rojas@correo.test ',
      }),
    ).toEqual({
      cedula: '1-0999-0876',
      nombre: 'Patricia',
      apellidos: 'Rojas Soto',
      telefono: '8634-1209',
      correo: 'patricia.rojas@correo.test',
    });
  });

  describe('registro (/administradores/nuevo)', () => {
    it('el título, las migas, el aviso, "Todos los campos son obligatorios." y "Cancelar" al listado', async () => {
      await open('/administradores/nuevo');

      expect(text('h1')).toBe('Registrar administrador');
      expect(text('.breadcrumb')).toBe('AdministradoresRegistrar');
      expect(text('sm-banner')).toContain(
        'No necesita definir una contraseña: el sistema genera una contraseña temporal y la envía al correo del administrador, que deberá cambiarla al ingresar.',
      );
      expect([...page().querySelectorAll('legend')].map((l) => l.textContent?.trim())).toEqual(['Datos personales']);
      expect(text('.required-note')).toBe('Todos los campos son obligatorios.');
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/administradores');
      expect(button('Registrar administrador')).toBeDefined();
      expect(component().hasUnsavedChanges()).toBe(false);
    });

    it('con éxito: el cuerpo, "Administrador registrado" y el detalle; con correoEnviado: false, el estado del aviso', async () => {
      await open('/administradores/nuevo');
      fillValid();
      await submit();

      const request = http().expectOne(`${API}/administradores`);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        cedula: '1-0999-0876',
        nombre: 'Patricia',
        apellidos: 'Rojas Soto',
        telefono: '8634-1209',
        correo: 'patricia.rojas@correo.test',
      });
      await respond(request, { ...administradorCreated(false), administrador: OTRO }, 201);

      expect(notified).toEqual(['Administrador registrado']);
      expect(url()).toBe('/administradores/3');
      expect(router().lastSuccessfulNavigation()?.extras.state).toEqual({ correoNoEnviado: true });
    });

    it('sin datos no envía nada y marca los cinco obligatorios (RUI-06)', async () => {
      await open('/administradores/nuevo');
      await submit();

      http().expectNone(`${API}/administradores`);
      expect(fieldError('cedula')).toBe('Indique la cédula.');
      expect(fieldError('telefono')).toBe('Indique el teléfono.');
      expect(fieldError('nombre')).toBe('Indique el nombre.');
      expect(fieldError('apellidos')).toBe('Indique los apellidos.');
      expect(fieldError('correo')).toBe('Indique el correo.');
    });

    it('400: cada error en su campo (RUI-02)', async () => {
      await open('/administradores/nuevo');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/administradores`),
        { title: 'Bad Request', status: 400, traceId: TRACE_ID, errors: { Correo: ['El correo no es válido.'] } },
        400,
      );

      expect(fieldError('correo')).toBe('El correo no es válido.');
    });

    it('409 RN-13: el detail arriba, sin perder lo escrito', async () => {
      await open('/administradores/nuevo');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/administradores`),
        conflict('RN-13', 'Ya existe un administrador con esa cédula o ese correo.'),
        409,
      );

      expect(text('sm-action-error')).toContain('Ya existe un administrador con esa cédula o ese correo.');
      expect(page().querySelector('.note')).toBeNull();
      expect(component().hasUnsavedChanges()).toBe(true);
    });

    it('409 RN-39: "Reactivar administrador" reactiva por el usuarioId y abre V-11 filtrado por la cédula', async () => {
      await open('/administradores/nuevo');
      fillValid();
      await submit();
      await respond(
        http().expectOne(`${API}/administradores`),
        conflict('RN-39', 'Ya existe un administrador inactivo con esa cédula.', { usuarioId: 102 }),
        409,
      );

      expect(text('.note')).toBe(
        'Al reactivarlo se recuperan sus datos anteriores, no los de este formulario. Después puede editarlos.',
      );
      button('Reactivar administrador')!.click();
      await settle();
      const request = http().expectOne(`${API}/usuarios/102/reactivar`);
      expect(request.request.method).toBe('POST');
      await respond(request, null, 204);

      expect(notified).toEqual(['Administrador reactivado']);
      expect(url()).toBe('/administradores?search=1-0999-0876');
    });
  });

  describe('edición de otro administrador (/administradores/:id/editar)', () => {
    it('el título, la miga y la ayuda del correo; "Cancelar" al detalle', async () => {
      await openEdit(OTRO);

      expect(text('h1')).toBe('Editar administrador');
      expect(text('.breadcrumb')).toBe('AdministradoresEditar');
      expect(page().querySelector('sm-banner')).toBeNull();
      expect(field('cedula').value).toBe('1-0999-0876');
      expect(fieldHint('correo')).toBe('Es el correo con el que inicia sesión.');
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/administradores/3');
      expect(component().hasUnsavedChanges()).toBe(false);
    });

    it('con el correo cambiado: confirma y guarda; "Cambios guardados" y el detalle, sin tocar la sesión', async () => {
      await openEdit(OTRO);
      type('correo', 'patricia.soto@correo.test');
      await submit();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Cambiar el correo de Patricia Rojas Soto?');
      dialogButton('Cambiar correo y guardar').click();
      await settle();
      const request = http().expectOne(`${API}/administradores/3`);
      expect(request.request.method).toBe('PUT');
      await respond(request, { ...OTRO, correo: 'patricia.soto@correo.test' });

      expect(notified).toEqual(['Cambios guardados']);
      expect(url()).toBe('/administradores/3');
      expect(TestBed.inject(SessionService).nombre()).toBe('Roberto Castillo Vega');
    });

    it('404: "El administrador que busca no existe."', async () => {
      await open('/administradores/999/editar');
      await respond(
        http().expectOne(`${API}/administradores/999`),
        { title: 'Not Found', status: 404, detail: 'No existe.', traceId: TRACE_ID },
        404,
      );

      expect(text('sm-content-state .title')).toBe('El administrador que busca no existe.');
      expect(page().querySelector('form')).toBeNull();
    });

    it('un id inválido muestra "no existe" sin llamar a la API', async () => {
      await open('/administradores/abc/editar');

      http().expectNone(() => true);
      expect(text('.state .title')).toBe('El administrador que busca no existe.');
    });
  });

  describe('cuentas protegidas (RN-53, SPEC-20-modo-demo)', () => {
    it.each([
      ['de demostración', ADMINISTRADOR_DEMO, 'Esta es una cuenta de demostración: no se puede modificar.'],
      [
        'del propietario, vista por otro',
        ADMINISTRADOR_PROPIETARIO,
        'Esta es la cuenta del propietario del sistema: solo la puede modificar él mismo.',
      ],
    ])('una cuenta %s: el aviso con "Volver al detalle", sin el formulario', async (_case, administrador, note) => {
      await openEdit(administrador);

      expect(text('h1')).toBe('Editar administrador');
      expect(page().querySelector('form')).toBeNull();
      expect(text('sm-banner')).toContain(note);
      const back = page().querySelector('sm-banner a');
      expect(back?.textContent?.trim()).toBe('Volver al detalle');
      expect(back?.getAttribute('href')).toBe(`/administradores/${administrador.id}`);
      expect(component().hasUnsavedChanges()).toBe(false);
    });

    it('el propietario edita su propia cuenta: el formulario de siempre', async () => {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ ...ADMINISTRADOR_TOKEN, nombre: 'John Doe', usuarioId: 105, personaId: 5 }),
      );
      await openEdit(ADMINISTRADOR_PROPIETARIO);

      expect(text('h1')).toBe('Editar mis datos');
      expect(page().querySelector('form')).not.toBeNull();
      expect(page().querySelector('sm-banner')).toBeNull();
    });
  });

  describe('"Editar mis datos" (supuesto 2, RFF-08)', () => {
    it('con el registro propio: su título, la miga a Mi perfil, la ayuda del correo y "Cancelar" a Mi perfil', async () => {
      await openEdit(ADMINISTRADOR_ACTIVO);

      expect(text('h1')).toBe('Editar mis datos');
      expect(text('.breadcrumb')).toBe('Mi perfilEditar mis datos');
      expect(page().querySelector('.breadcrumb a')?.getAttribute('href')).toBe('/mi-perfil');
      expect(fieldHint('correo')).toBe(
        'Es el correo con el que inicia sesión. Si lo cambia, usará el nuevo la próxima vez.',
      );
      expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/mi-perfil');
    });

    it('con éxito: vuelve a Mi perfil con "Cambios guardados" y el nombre nuevo en la sesión', async () => {
      await openEdit(ADMINISTRADOR_ACTIVO);
      type('nombre', 'Roberto José');
      await submit();

      const request = http().expectOne(`${API}/administradores/1`);
      expect(request.request.body).toMatchObject({ nombre: 'Roberto José', apellidos: 'Castillo Vega' });
      await respond(request, { ...ADMINISTRADOR_ACTIVO, nombre: 'Roberto José' });

      expect(notified).toEqual(['Cambios guardados']);
      expect(url()).toBe('/mi-perfil');
      expect(TestBed.inject(SessionService).nombre()).toBe('Roberto José Castillo Vega');
    });
  });
});

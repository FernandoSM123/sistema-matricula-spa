import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TRACE_ID } from '../../../../testing/problem-details';
import { NOW } from '../../../../testing/session';
import { API_URL } from '../../../api/api-url';
import { provideMaterialDefaults } from '../../../core/config/material-defaults';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { NotificationService } from '../../../shared/ui/notification-service';
import { SignUp } from './sign-up';

const API = 'http://api.prueba/api/v1';
const MENSAJE = 'Su cuenta quedó creada. Ya puede iniciar sesión.';

/** Guarda lo que recibe el inicio de sesión en el estado de la navegación. */
@Component({ template: '' })
class LoginStub {
  readonly state = TestBed.inject(Router).currentNavigation()?.extras.state;
}

describe('SignUp (V-05, RFF-06)', () => {
  let harness: RouterTestingHarness;
  let success: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([
          { path: 'registro', component: SignUp },
          { path: 'iniciar-sesion', component: LoginStub },
        ]),
        provideMaterialDefaults(),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
    success = vi.spyOn(TestBed.inject(NotificationService), 'success').mockImplementation(() => undefined);
    harness = await RouterTestingHarness.create('/registro');
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const component = () => harness.routeDebugElement!.componentInstance as SignUp;

  function type(selector: string, value: string) {
    const element = page().querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
    element.value = value;
    element.dispatchEvent(new Event('input'));
  }

  function fill() {
    type('[formcontrolname="cedula"]', '1-1789-0345');
    type('[formcontrolname="nombre"]', 'María Fernanda');
    type('[formcontrolname="apellidos"]', 'Quesada Rojas');
    type('[formcontrolname="telefono"]', '8812-3456');
    type('[formcontrolname="correo"]', 'maria.quesada@correo.test');
    const [contrasena, confirmacion] = page().querySelectorAll<HTMLInputElement>('sm-password-field input');
    contrasena.value = confirmacion.value = 'Secreta2026';
    contrasena.dispatchEvent(new Event('input'));
    confirmacion.dispatchEvent(new Event('input'));
  }

  function submit() {
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();
  }

  async function respond(body: object, status = 201) {
    const request = http().expectOne(`${API}/estudiantes/registro`);
    request.flush(body, { status, statusText: status === 201 ? 'Created' : 'Error' });
    await harness.fixture.whenStable();
    harness.detectChanges();
    return request;
  }

  it('con 201: envía el cuerpo de toRequest(), avisa con el mensaje de la API y lleva al inicio de sesión con el correo', async () => {
    fill();
    submit();
    const request = await respond({ mensaje: MENSAJE });

    expect(request.request.body).toEqual({
      cedula: '1-1789-0345',
      nombre: 'María Fernanda',
      apellidos: 'Quesada Rojas',
      telefono: '8812-3456',
      correo: 'maria.quesada@correo.test',
      fechaNacimiento: null,
      direccion: null,
      contrasena: 'Secreta2026',
      confirmacion: 'Secreta2026',
    });
    expect(success).toHaveBeenCalledWith(MENSAJE);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/iniciar-sesion'));
    const login = harness.routeDebugElement!.componentInstance as LoginStub;
    expect(login.state).toEqual({ correo: 'maria.quesada@correo.test' });
  });

  it('409 RN-21: el mensaje de la API con los enlaces a iniciar sesión y a recuperar la contraseña (RUI-04)', async () => {
    fill();
    submit();
    const detail = 'Ya existe una cuenta con esa cédula o ese correo.';
    await respond({ title: 'Conflict', status: 409, detail, code: 'RN-21', traceId: TRACE_ID }, 409);

    const alert = page().querySelector('sm-action-error [role="alert"]')!;
    expect(alert.textContent).toContain(detail);
    expect(alert.querySelector('a[href="/iniciar-sesion"]')?.textContent).toContain('Iniciar sesión');
    expect(alert.querySelector('a[href="/olvido-contrasena"]')?.textContent).toContain('Recuperar contraseña');
    expect(TestBed.inject(Router).url).toBe('/registro');
  });

  it('400: el error de Cedula en su campo, y los que no tienen campo arriba (RUI-02)', async () => {
    fill();
    submit();
    await respond(
      {
        title: 'Bad Request',
        status: 400,
        traceId: TRACE_ID,
        errors: { Cedula: ['La cédula no es válida.'], Periodo: ['Sin campo.'] },
      },
      400,
    );

    expect(page().querySelector('mat-form-field:has([formcontrolname="cedula"]) mat-error')?.textContent).toContain(
      'La cédula no es válida.',
    );
    expect(page().querySelector('sm-form-errors')?.textContent).toContain('Sin campo.');
  });

  it('no envía un formulario inválido', () => {
    submit();
    http().expectNone(`${API}/estudiantes/registro`);
  });

  it('hasUnsavedChanges(): falso al abrir, verdadero al escribir', () => {
    expect(component().hasUnsavedChanges()).toBe(false);
    type('[formcontrolname="nombre"]', 'María');
    expect(component().hasUnsavedChanges()).toBe(true);
  });

  it('"Cancelar" lleva a la oferta', () => {
    expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/oferta');
  });
});

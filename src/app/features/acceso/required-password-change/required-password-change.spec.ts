import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TRACE_ID } from '../../../../testing/problem-details';
import { ESTUDIANTE_TOKEN, NOW, PASSWORD_CHANGE_TOKEN } from '../../../../testing/session';
import { API_URL } from '../../../api/api-url';
import { authGuard } from '../../../core/guards/auth-guard';
import { rolGuard } from '../../../core/guards/rol-guard';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY, SessionService } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { RequiredPasswordChange } from './required-password-change';

const API = 'http://api.prueba/api/v1';

@Component({ template: '' })
class View {}

const ROUTES: Routes = [
  { path: 'cambio-obligatorio', component: RequiredPasswordChange },
  { path: 'mi-perfil', canActivate: [authGuard], component: View },
  { path: 'mis-matriculas', canActivate: [rolGuard('Estudiante')], component: View },
];

describe('RequiredPasswordChange (V-03, RFF-02)', () => {
  let harness: RouterTestingHarness;
  let success: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...PASSWORD_CHANGE_TOKEN, nombre: null }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter(ROUTES),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
    success = vi.spyOn(TestBed.inject(NotificationService), 'success').mockImplementation(() => undefined);
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const passwordInputs = () => page().querySelectorAll<HTMLInputElement>('sm-password-field input');
  const url = () => TestBed.inject(Router).url;

  async function open(path = '/cambio-obligatorio') {
    harness = await RouterTestingHarness.create();
    await TestBed.inject(Router).navigateByUrl(path);
    harness.detectChanges();
  }

  function type(element: HTMLInputElement, value: string) {
    element.value = value;
    element.dispatchEvent(new Event('input'));
  }

  function submit(nueva = 'Definitiva2026', confirmacion = nueva) {
    const [nuevaInput, confirmacionInput] = passwordInputs();
    type(nuevaInput, nueva);
    type(confirmacionInput, confirmacion);
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();
  }

  async function respond(body: object, status = 200) {
    const request = http().expectOne(`${API}/auth/cambio-obligatorio`);
    request.flush(body, { status, statusText: status === 200 ? 'OK' : 'Error' });
    await harness.fixture.whenStable();
    harness.detectChanges();
    return request;
  }

  it('va en la card de acceso con degradado, con la llave y la nota en el pie (SPEC-14-apariencia, punto 13)', async () => {
    await open();

    const card = page().querySelector('sm-access-card')!;
    expect(card.classList).toContain('gradient');
    expect(card.querySelector('h1')?.textContent?.trim()).toBe('Defina su contraseña');
    expect(card.querySelector('.badge mat-icon')?.getAttribute('data-mat-icon-name')).toBe('key');
    expect(card.querySelector('.card-body form')).not.toBeNull();
    // Los dos campos con el candado al inicio (decisión 6, ampliada a V-03 por el usuario).
    expect(
      [...card.querySelectorAll('sm-field-icon')].map((f) => [
        f.querySelector('.addon mat-icon')?.getAttribute('data-mat-icon-name'),
        f.querySelector('sm-password-field') !== null,
      ]),
    ).toEqual([
      ['lock', true],
      ['lock', true],
    ]);
    expect(card.querySelector('.card-footer')?.textContent).toContain('Puede cerrar sesión desde el encabezado.');
  });

  it('muestra la política de contraseñas antes de escribir (RN-26)', async () => {
    await open();
    expect(page().textContent).toContain('al menos 8 caracteres, una letra mayúscula y un número');
  });

  it('con éxito: envía la nueva y la confirmación, reemplaza la sesión, avisa del correo y abre el inicio', async () => {
    await open();
    submit();
    const request = await respond(ESTUDIANTE_TOKEN);

    expect(request.request.body).toEqual({ nuevaContrasena: 'Definitiva2026', confirmacion: 'Definitiva2026' });
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${PASSWORD_CHANGE_TOKEN.accessToken}`);
    expect(TestBed.inject(SessionService).passwordChangePending()).toBe(false);
    expect(TestBed.inject(SessionService).token()).toBe(ESTUDIANTE_TOKEN.accessToken);
    expect(success).toHaveBeenCalledWith('Su contraseña quedó guardada. Le enviamos un aviso a su correo.');
    await vi.waitFor(() => expect(url()).toBe('/mis-matriculas'));
    http().expectOne(`${API}/me`);
  });

  it('con éxito y volver: abre la vista pedida', async () => {
    await open('/cambio-obligatorio?volver=%2Fmi-perfil');
    submit();
    await respond(ESTUDIANTE_TOKEN);

    await vi.waitFor(() => expect(url()).toBe('/mi-perfil'));
  });

  it('409 RN-25: el mensaje de la API en el campo de la nueva, no arriba (RUI-04)', async () => {
    await open();
    submit();
    const detail = 'La contraseña nueva debe ser diferente de la temporal y de la actual.';
    await respond({ title: 'Conflict', status: 409, detail, code: 'RN-25', traceId: TRACE_ID }, 409);

    expect(page().querySelector('mat-error')?.textContent).toContain(detail);
    expect(page().querySelector('sm-action-error [role="alert"]')).toBeNull();
    expect(url()).toBe('/cambio-obligatorio');
  });

  it('500: el error inesperado con el código, junto a la acción (RUI-03)', async () => {
    await open();
    submit();
    await respond({ title: 'Error', status: 500, detail: 'Error', traceId: TRACE_ID }, 500);

    expect(page().querySelector('sm-action-error [role="alert"]')?.textContent).toContain(TRACE_ID);
  });

  it('no envía si la confirmación no coincide (RN-25) o la nueva no cumple RN-26', async () => {
    await open();
    submit('Definitiva2026', 'Otra2026x');
    submit('corta', 'corta');

    http().expectNone(`${API}/auth/cambio-obligatorio`);
  });
});

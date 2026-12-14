import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TRACE_ID } from '../../../../testing/problem-details';
import { ESTUDIANTE_DEMO_PROFILE, ESTUDIANTE_PROFILE, ESTUDIANTE_TOKEN, NOW } from '../../../../testing/session';
import { API_URL } from '../../../api/api-url';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { ContactoForm } from './contacto-form';

const API = 'http://api.prueba/api/v1';
const PROFILE = {
  ...ESTUDIANTE_PROFILE,
  datosPersonales: { ...ESTUDIANTE_PROFILE.datosPersonales!, direccion: 'Barrio Escalante' },
};

@Component({ template: '' })
class View {}

describe('ContactoForm (V-08, RFF-10)', () => {
  let harness: RouterTestingHarness;
  let success: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, nombre: 'María Fernanda' }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([
          { path: 'mis-datos-contacto', component: ContactoForm },
          { path: 'mi-perfil', component: View },
        ]),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
    success = vi.spyOn(TestBed.inject(NotificationService), 'success').mockImplementation(() => undefined);
    harness = await RouterTestingHarness.create('/mis-datos-contacto');
    TestBed.inject(HttpTestingController).expectOne(`${API}/me`).flush(PROFILE);
    await harness.fixture.whenStable();
    harness.detectChanges();
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const component = () => harness.routeDebugElement!.componentInstance as ContactoForm;
  const field = (name: string) =>
    page().querySelector<HTMLInputElement | HTMLTextAreaElement>(`[formcontrolname="${name}"]`)!;

  function type(name: string, value: string) {
    field(name).value = value;
    field(name).dispatchEvent(new Event('input'));
  }

  function submit() {
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();
  }

  async function respond(body: object, status = 200) {
    const request = http().expectOne(`${API}/me/datos-contacto`);
    request.flush(body, { status, statusText: status === 200 ? 'OK' : 'Error' });
    await harness.fixture.whenStable();
    harness.detectChanges();
    return request;
  }

  it('llena el formulario con el perfil, sin cambios pendientes', () => {
    expect(field('telefono').value).toBe('8888-8888');
    expect(field('direccion').value).toBe('Barrio Escalante');
    expect(component().hasUnsavedChanges()).toBe(false);
  });

  it('con éxito: envía toRequest(), avisa y vuelve a Mi perfil', async () => {
    type('telefono', ' 8812-3456 ');
    type('direccion', '');
    expect(component().hasUnsavedChanges()).toBe(true);
    submit();
    const request = await respond(PROFILE);

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ telefono: '8812-3456', direccion: null });
    expect(component().hasUnsavedChanges()).toBe(false);
    expect(success).toHaveBeenCalledWith('Datos de contacto actualizados');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/mi-perfil'));
  });

  it('400: el error de Telefono en su campo (RUI-02)', async () => {
    type('telefono', '8812-3456');
    submit();
    await respond(
      { title: 'Bad Request', status: 400, traceId: TRACE_ID, errors: { Telefono: ['El teléfono no es válido.'] } },
      400,
    );

    expect(page().querySelector('mat-form-field:has([formcontrolname="telefono"]) mat-error')?.textContent).toContain(
      'El teléfono no es válido.',
    );
    expect(TestBed.inject(Router).url).toBe('/mis-datos-contacto');
  });

  it('no envía un teléfono inválido', () => {
    type('telefono', '12');
    submit();
    http().expectNone(`${API}/me/datos-contacto`);
  });

  it('"Cancelar" lleva a Mi perfil', () => {
    expect(page().querySelector('.actions a')?.getAttribute('href')).toBe('/mi-perfil');
  });
});

describe('ContactoForm con una cuenta de demostración (RN-53, SPEC-20-modo-demo)', () => {
  it('el aviso con "Volver a Mi perfil", sin el formulario', async () => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, nombre: 'Elena Demo' }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'mis-datos-contacto', component: ContactoForm }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
    const harness = await RouterTestingHarness.create('/mis-datos-contacto');
    TestBed.inject(HttpTestingController).expectOne(`${API}/me`).flush(ESTUDIANTE_DEMO_PROFILE);
    await harness.fixture.whenStable();
    harness.detectChanges();
    const page = harness.routeNativeElement as HTMLElement;
    const component = harness.routeDebugElement!.componentInstance as ContactoForm;

    expect(page.querySelector('form')).toBeNull();
    expect(page.querySelector('sm-banner')?.textContent).toContain(
      'Esta es una cuenta de demostración: no se puede modificar.',
    );
    expect(page.querySelector('sm-banner a')?.getAttribute('href')).toBe('/mi-perfil');
    expect(component.hasUnsavedChanges()).toBe(false);
  });
});

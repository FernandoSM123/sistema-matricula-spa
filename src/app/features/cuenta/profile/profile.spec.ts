import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  ADMINISTRADOR_PROFILE,
  ESTUDIANTE_DEMO_PROFILE,
  ESTUDIANTE_PROFILE,
  ESTUDIANTE_TOKEN,
  NOW,
  PROFESOR_PROFILE,
} from '../../../../testing/session';
import { API_URL } from '../../../api/api-url';
import type { ProfileResponse } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { Profile } from './profile';

const API = 'http://api.prueba/api/v1';

describe('Profile (V-06, RFF-08)', () => {
  let harness: RouterTestingHarness;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...ESTUDIANTE_TOKEN, nombre: 'María Fernanda' }));
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideRouter([{ path: 'mi-perfil', component: Profile }]),
        provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
  });

  const http = () => TestBed.inject(HttpTestingController);
  const page = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const actions = () => [...page().querySelectorAll('header .actions a')].map((a) => a.textContent?.trim());

  /** Los pares término–valor de una sección, por su título. */
  function data(heading: string): Record<string, string> {
    const section = [...page().querySelectorAll('section')].find((s) => s.querySelector('h2')?.textContent === heading);
    if (!section) return {};
    return Object.fromEntries(
      [...section.querySelectorAll('dl > div')].map((row) => [
        row.querySelector('dt')!.textContent!.trim(),
        row.querySelector('dd')!.textContent!.trim(),
      ]),
    );
  }

  async function open(profile: ProfileResponse) {
    harness = await RouterTestingHarness.create('/mi-perfil');
    http().expectOne(`${API}/me`).flush(profile);
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  it('estudiante: la cuenta, sus datos personales con "—" en los nulos, y sus dos acciones', async () => {
    await open(ESTUDIANTE_PROFILE);

    expect(data('Cuenta')).toEqual({
      Correo: 'estudiante1@prueba.test',
      Rol: 'Estudiante',
      'Cuenta creada': '10/01/2026 9:00 a. m.',
      'Último ingreso': '05/03/2026 11:59 a. m.',
      'Último cambio de contraseña': '—',
    });
    expect(data('Datos personales')).toEqual({
      Cédula: '1-1111-1111',
      Nombre: 'María Fernanda',
      Apellidos: 'Quesada Rojas',
      Teléfono: '8888-8888',
      'Fecha de nacimiento': '—',
      Dirección: '—',
      'Fecha de registro': '10/01/2026',
    });
    expect(actions()).toEqual(['Cambiar contraseña', 'Editar mis datos de contacto']);
    expect(page().querySelector('header .actions a')?.getAttribute('href')).toBe('/cambiar-contrasena');
    expect(page().querySelector('header .actions a + a')?.getAttribute('href')).toBe('/mis-datos-contacto');
    expect(page().textContent).toContain('Solo puede cambiar su teléfono y su dirección.');
  });

  it('profesor: especialidad y fecha de contratación; solo "Cambiar contraseña"', async () => {
    await open(PROFESOR_PROFILE);

    expect(data('Datos personales')).toEqual({
      Cédula: '2-2222-2222',
      Nombre: 'Andrés',
      Apellidos: 'Solano Vargas',
      Teléfono: '8777-7777',
      Especialidad: 'Programación',
      'Fecha de contratación': '01/12/2025',
    });
    expect(actions()).toEqual(['Cambiar contraseña']);
    expect(page().textContent).toContain('Sus datos los actualiza la administración del instituto.');
  });

  it('administrador: solo los datos comunes, "Cambiar contraseña" y "Editar mis datos" (decisión 1)', async () => {
    await open(ADMINISTRADOR_PROFILE);

    expect(Object.keys(data('Datos personales'))).toEqual(['Cédula', 'Nombre', 'Apellidos', 'Teléfono']);
    expect(data('Cuenta')['Último ingreso']).toBe('—');
    expect(actions()).toEqual(['Cambiar contraseña', 'Editar mis datos']);
    expect(page().querySelector('header .actions a + a')?.getAttribute('href')).toBe('/administradores/1/editar');
    expect(page().textContent).not.toContain('administración del instituto');
  });

  it('administrador sin personaId: sin "Editar mis datos" (SPEC-12-personas, alcance 6)', async () => {
    await open({ ...ADMINISTRADOR_PROFILE, personaId: null });

    expect(actions()).toEqual(['Cambiar contraseña']);
  });

  it('sin datos personales: solo la cuenta', async () => {
    await open({ ...ADMINISTRADOR_PROFILE, personaId: null, datosPersonales: null });

    expect(data('Cuenta')['Correo']).toBe('admin@prueba.test');
    expect(data('Datos personales')).toEqual({});
  });

  describe('cuentas protegidas (RN-53, SPEC-20-modo-demo)', () => {
    const note = 'Esta es una cuenta de demostración: no se puede modificar.';

    it('el estudiante de demostración: sin acciones, con la nota', async () => {
      await open(ESTUDIANTE_DEMO_PROFILE);

      expect(actions()).toEqual([]);
      expect(page().querySelector('sm-banner')?.textContent).toContain(note);
      expect(data('Cuenta')['Correo']).toBe('estudiante.demo@demo.local');
    });

    it('el administrador de demostración: sin "Cambiar contraseña" ni "Editar mis datos"', async () => {
      await open({ ...ADMINISTRADOR_PROFILE, proteccion: 'Demo' });

      expect(actions()).toEqual([]);
      expect(page().querySelector('sm-banner')?.textContent).toContain(note);
    });

    it('el propietario: como cualquier administrador, sin nota', async () => {
      await open({ ...ADMINISTRADOR_PROFILE, proteccion: 'Propietario' });

      expect(actions()).toEqual(['Cambiar contraseña', 'Editar mis datos']);
      expect(page().querySelector('sm-banner')).toBeNull();
    });
  });
});

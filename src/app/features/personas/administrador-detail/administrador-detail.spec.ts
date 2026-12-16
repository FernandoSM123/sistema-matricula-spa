import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  ADMINISTRADOR_ACTIVO,
  ADMINISTRADOR_DEMO,
  ADMINISTRADOR_INACTIVO,
  ADMINISTRADOR_PROPIETARIO,
} from '../../../../testing/personas';
import { ADMINISTRADOR_TOKEN, NOW } from '../../../../testing/session';
import { normalizeWhitespace } from '../../../../testing/whitespace';
import { API_URL } from '../../../api/api-url';
import type { AdministradorResponse } from '../../../api/models';
import { errorInterceptor } from '../../../core/http/error-interceptor';
import { tokenInterceptor } from '../../../core/http/token-interceptor';
import { CLOCK } from '../../../core/session/clock';
import { SESSION_KEY } from '../../../core/session/session-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { AdministradorDetail } from './administrador-detail';

const API = 'http://api.prueba/api/v1';

@Component({ template: '<h1>Otra vista</h1>' })
class View {}

/** Otro administrador activo: no es el de la sesión. */
const OTRO: AdministradorResponse = {
  ...ADMINISTRADOR_ACTIVO,
  id: 3,
  usuarioId: 103,
  nombre: 'Patricia',
  apellidos: 'Rojas Soto',
};

describe('AdministradorDetail (V-13, RFF-14 a RFF-16)', () => {
  let harness: RouterTestingHarness;
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    sessionStorage.clear();
    // La sesión es la de ADMINISTRADOR_ACTIVO (usuarioId 101).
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
            { path: 'origen', component: View },
            { path: 'iniciar-sesion', component: View },
            { path: 'administradores', component: View },
            { path: 'administradores/:id', component: AdministradorDetail },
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
  const text = (selector: string) => normalizeWhitespace(page().querySelector(selector)?.textContent ?? '').trim();
  const badges = () =>
    [...page().querySelectorAll('sm-detail-header sm-status-badge')].map((b) => b.textContent?.trim());
  const actions = () =>
    [...page().querySelectorAll('sm-detail-header .actions a, sm-detail-header .actions button')].map((b) =>
      b.textContent?.trim(),
    );
  const pageButton = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label)!;
  const banner = () => page().querySelector<HTMLElement>('sm-banner');
  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((b) => b.textContent?.trim() === label)!;

  function section(heading: string): string[][] {
    const box = [...page().querySelectorAll('section')].find((s) => s.querySelector('h2')?.textContent === heading);
    return [...(box?.querySelectorAll('dl > div') ?? [])].map((d) => [
      d.querySelector('dt')?.textContent?.trim() ?? '',
      normalizeWhitespace(d.querySelector('dd')?.textContent ?? '').trim(),
    ]);
  }

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.detectChanges();
  }

  async function open(administrador: AdministradorResponse = ADMINISTRADOR_ACTIVO) {
    harness = await RouterTestingHarness.create(`/administradores/${administrador.id}`);
    http().expectOne(`${API}/administradores/${administrador.id}`).flush(administrador);
    await settle();
  }

  const noContent = { status: 204, statusText: 'No Content' };

  it('el propio: el nombre, la miga, "Usted" y el estado', async () => {
    await open();

    expect(text('h1')).toBe('Roberto Castillo Vega');
    expect(page().querySelector('sm-detail-header nav a')?.getAttribute('href')).toBe('/administradores');
    expect(badges()).toEqual(['Usted', 'Activo']);
  });

  it('otro: sin "Usted"', async () => {
    await open(OTRO);
    expect(badges()).toEqual(['Activo']);
  });

  it('"Datos personales" y "Cuenta", sin fecha de registro ni pestañas', async () => {
    await open();

    expect(section('Datos personales')).toEqual([
      ['Cédula', '2-0645-0321'],
      ['Nombre', 'Roberto'],
      ['Apellidos', 'Castillo Vega'],
      ['Teléfono', '8712-9087'],
    ]);
    expect(section('Cuenta')).toEqual([
      ['Correo', 'roberto.castillo@correo.test'],
      ['Estado', 'Activo'],
      ['Cuenta creada', '10/03/2023 2:05 p. m.'],
      ['Último ingreso', '19/11/2026 7:58 a. m.'],
    ]);
    expect(page().querySelector('[role="tablist"]')).toBeNull();
  });

  it('inactivo: "Nunca ha ingresado"; Editar y Reactivar, sin Eliminar', async () => {
    await open(ADMINISTRADOR_INACTIVO);

    expect(section('Cuenta')).toContainEqual(['Último ingreso', 'Nunca ha ingresado']);
    expect(actions()).toEqual(['Editar', 'Reactivar', 'Ver historial de cambios', 'Ver historial de la cuenta']);
  });

  it('activo: Editar, Reenviar temporal y Desactivar, sin Eliminar (RN-35)', async () => {
    await open(OTRO);

    expect(actions()).toEqual([
      'Editar',
      'Reenviar temporal',
      'Desactivar',
      'Ver historial de cambios',
      'Ver historial de la cuenta',
    ]);
    expect(page().querySelector('sm-detail-header a[href="/administradores/3/editar"]')).not.toBeNull();
  });

  describe('cuentas protegidas (RN-53, decisión 2 de SPEC-20-modo-demo)', () => {
    it('una cuenta de demostración: la marca, la nota y solo los historiales', async () => {
      await open(ADMINISTRADOR_DEMO);

      expect(badges()).toEqual(['Demo', 'Activo']);
      expect(actions()).toEqual(['Ver historial de cambios', 'Ver historial de la cuenta']);
      expect(normalizeWhitespace(banner()?.textContent ?? '')).toContain(
        'Esta es una cuenta de demostración: no se puede modificar.',
      );
    });

    it('el propietario visto por otro administrador: la marca, la nota y solo los historiales', async () => {
      await open(ADMINISTRADOR_PROPIETARIO);

      expect(badges()).toEqual(['Propietario', 'Activo']);
      expect(actions()).toEqual(['Ver historial de cambios', 'Ver historial de la cuenta']);
      expect(normalizeWhitespace(banner()?.textContent ?? '')).toContain(
        'Esta es la cuenta del propietario del sistema: solo la puede modificar él mismo.',
      );
    });

    it('el propietario en su propia cuenta: "Usted", "Propietario" y todas las acciones, sin nota', async () => {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ ...ADMINISTRADOR_TOKEN, nombre: 'John Doe', usuarioId: 105, personaId: 5 }),
      );
      await open(ADMINISTRADOR_PROPIETARIO);

      expect(badges()).toEqual(['Usted', 'Propietario', 'Activo']);
      expect(actions()).toEqual([
        'Editar',
        'Reenviar temporal',
        'Desactivar',
        'Ver historial de cambios',
        'Ver historial de la cuenta',
      ]);
      expect(banner()).toBeNull();
    });
  });

  it('Desactivar a otro: el aviso y la recarga', async () => {
    await open(OTRO);
    pageButton('Desactivar').click();
    await settle();
    dialogButton('Desactivar administrador').click();
    http().expectOne(`${API}/usuarios/103/desactivar`).flush(null, noContent);
    await settle();

    expect(notified).toEqual(['Administrador desactivado']);
    http()
      .expectOne(`${API}/administradores/3`)
      .flush({ ...OTRO, activo: false });
    await settle();
    expect(actions()).toEqual(['Editar', 'Reactivar', 'Ver historial de cambios', 'Ver historial de la cuenta']);
  });

  it('Desactivar la propia cuenta: la sesión termina y abre V-02 con el aviso, sin recargar', async () => {
    await open();
    pageButton('Desactivar').click();
    await settle();

    expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar su propia cuenta?');
    dialogButton('Desactivar mi cuenta').click();
    http().expectOne(`${API}/usuarios/101/desactivar`).flush(null, noContent);
    await settle();

    expect(TestBed.inject(Router).url).toBe('/iniciar-sesion?aviso=sesion-terminada');
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    http().expectNone(`${API}/administradores/1`);
  });

  it('Reactivar: el aviso y la recarga', async () => {
    await open(ADMINISTRADOR_INACTIVO);
    pageButton('Reactivar').click();
    await settle();
    dialogButton('Reactivar administrador').click();
    http().expectOne(`${API}/usuarios/102/reactivar`).flush(null, noContent);
    await settle();

    expect(notified).toEqual(['Administrador reactivado']);
    http().expectOne(`${API}/administradores/2`).flush(ADMINISTRADOR_INACTIVO);
    await settle();
  });

  it('el aviso fijo de correoEnviado: false, con el estado de la navegación', async () => {
    harness = await RouterTestingHarness.create('/origen');
    await TestBed.inject(Router).navigate(['/administradores', 3], { state: { correoNoEnviado: true } });
    TestBed.tick();
    http().expectOne(`${API}/administradores/3`).flush(OTRO);
    await settle();

    expect(normalizeWhitespace(banner()?.textContent ?? '')).toContain(
      'La cuenta se creó, pero no se pudo enviar la contraseña temporal.',
    );
  });

  it('con el tope de correos (RN-54), el aviso del tope solo con "Cerrar" (COR-SPA-04 C-02)', async () => {
    harness = await RouterTestingHarness.create('/origen');
    await TestBed.inject(Router).navigate(['/administradores', 3], {
      state: { correoNoEnviado: true, topeCorreoAlcanzado: true },
    });
    TestBed.tick();
    http().expectOne(`${API}/administradores/3`).flush(OTRO);
    await settle();

    expect(normalizeWhitespace(banner()?.textContent ?? '')).toContain(
      'La cuenta se creó, pero no se envió la contraseña temporal.',
    );
    expect(normalizeWhitespace(banner()?.textContent ?? '')).toContain(
      'Se alcanzó el límite diario de correos para este destinatario. Reenvíela mañana desde «Reenviar temporal».',
    );
    expect([...banner()!.querySelectorAll('button')].map((b) => b.textContent?.trim())).toEqual(['Cerrar']);
  });

  describe('no existe (RUI-03)', () => {
    it('404: "El administrador que busca no existe." con "Ir a Administradores"', async () => {
      harness = await RouterTestingHarness.create('/administradores/999');
      http()
        .expectOne(`${API}/administradores/999`)
        .flush({ status: 404, detail: 'No existe.' }, { status: 404, statusText: 'Not Found' });
      await settle();

      expect(text('.not-found .title')).toBe('El administrador que busca no existe.');
      expect(page().querySelector('.not-found a')?.getAttribute('href')).toBe('/administradores');
    });

    it('un id inválido, sin pedir nada a la API', async () => {
      harness = await RouterTestingHarness.create('/administradores/abc');
      await settle();

      expect(text('.state .title')).toBe('El administrador que busca no existe.');
    });
  });
  describe('el historial de cambios (RFF-40)', () => {
    const links = () =>
      [...page().querySelectorAll<HTMLAnchorElement>('sm-detail-header .actions a')].filter((a) =>
        a.getAttribute('href')?.startsWith('/auditoria'),
      );

    it('"Ver historial de cambios" y "Ver historial de la cuenta" abren V-36 con el nombre en el estado', async () => {
      await open();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

      expect(links().map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
        ['Ver historial de cambios', '/auditoria?entidad=Administrador&entidadId=1'],
        ['Ver historial de la cuenta', '/auditoria?entidad=Usuario&entidadId=101'],
      ]);
      links()[0].click();
      expect(navigate.mock.calls[0][1]?.state).toEqual({
        auditRecord: { entidad: 'Administrador', entidadId: 1, name: 'Roberto Castillo Vega' },
      });
      links()[1].click();
      expect(navigate.mock.calls[1][1]?.state).toEqual({
        auditRecord: { entidad: 'Usuario', entidadId: 101, name: 'Roberto Castillo Vega' },
      });
    });
  });
});

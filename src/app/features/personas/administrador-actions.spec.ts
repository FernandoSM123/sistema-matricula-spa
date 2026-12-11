import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { provideRouter, Router } from '@angular/router';
import { ADMINISTRADOR_ACTIVO, ADMINISTRADOR_INACTIVO } from '../../../testing/personas';
import { ADMINISTRADOR_TOKEN, NOW } from '../../../testing/session';
import { normalizeWhitespace } from '../../../testing/whitespace';
import { API_URL } from '../../api/api-url';
import { errorInterceptor } from '../../core/http/error-interceptor';
import { CLOCK } from '../../core/session/clock';
import { SESSION_KEY, SessionService } from '../../core/session/session-service';
import { NotificationService } from '../../shared/ui/notification-service';
import { AdministradorActions } from './administrador-actions';

const API = 'http://api.prueba/api/v1';
const NO_CONTENT = { status: 204, statusText: 'No Content' };
const conflict = (code: string, detail: string) =>
  [
    { status: 409, code, detail },
    { status: 409, statusText: 'Conflict' },
  ] as const;

/** Otro administrador activo: no es el de la sesión. */
const OTRO = { ...ADMINISTRADOR_ACTIVO, id: 3, usuarioId: 103, nombre: 'Patricia', apellidos: 'Rojas Soto' };

@Component({ template: '<h1>Vista</h1>' })
class View {}

describe('AdministradorActions (RFF-14 a RFF-16)', () => {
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
        provideRouter([
          { path: 'administradores/:id', component: View },
          { path: 'iniciar-sesion', component: View },
        ]),
        provideHttpClient(withInterceptors([errorInterceptor])),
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
  const actions = () => TestBed.inject(AdministradorActions);
  const dialog = () => overlay.querySelector<HTMLElement>('sm-confirm-dialog');
  const dialogText = () => normalizeWhitespace(dialog()?.textContent ?? '');
  const dialogButtons = () =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button:not(.close)') ?? [])].map((b) => b.textContent?.trim());
  const dialogButton = (label: string) =>
    [...(dialog()?.querySelectorAll<HTMLButtonElement>('button:not(.close)') ?? [])].find(
      (b) => b.textContent?.trim() === label,
    )!;

  async function settle() {
    for (let i = 0; i < 3; i++) {
      TestBed.tick();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  it('Reenviar temporal: con el usuarioId y "el administrador"', async () => {
    const result = actions().resendTemporaryPassword(OTRO);
    await settle();

    expect(dialogText()).toContain('Antes de reenviar, confirme que el administrador todavía usa ese correo.');
    dialogButton('Reenviar temporal').click();
    http().expectOne(`${API}/usuarios/103/reenviar-temporal`).flush({ correoEnviado: true });
    await settle();

    await expect(result).resolves.toBe('changed');
    expect(notified).toEqual(['Contraseña temporal enviada']);
  });

  describe('Desactivar a otro administrador (RFF-16)', () => {
    it('la ventana común; con éxito, por el usuarioId, "Administrador desactivado"', async () => {
      const result = actions().deactivate(OTRO);
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar a Patricia Rojas Soto?');
      expect(dialogText()).toContain(
        'No podrá iniciar sesión, y sus sesiones abiertas se cerrarán. Su historial se conserva. Puede reactivar su cuenta después.',
      );
      dialogButton('Desactivar administrador').click();
      const request = http().expectOne(`${API}/usuarios/103/desactivar`);
      expect(request.request.method).toBe('POST');
      request.flush(null, NO_CONTENT);
      await settle();

      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual(['Administrador desactivado']);
    });

    it('409 RN-30: solo el mensaje', async () => {
      const result = actions().deactivate(OTRO);
      await settle();
      dialogButton('Desactivar administrador').click();
      http()
        .expectOne(`${API}/usuarios/103/desactivar`)
        .flush(...conflict('RN-30', 'No se puede desactivar al último administrador activo.'));
      await settle();

      expect(dialogText()).toContain('No se puede desactivar al último administrador activo.');
      expect(dialogButtons()).toEqual(['Cerrar']);
      dialogButton('Cerrar').click();
      await settle();
      await expect(result).resolves.toBeNull();
    });
  });

  describe('Desactivar la propia cuenta (RFF-16, RFF-03)', () => {
    it('la ventana propia; con éxito, la sesión termina y abre V-02 con el aviso, sin volver', async () => {
      const router = TestBed.inject(Router);
      await router.navigateByUrl('/administradores/1');
      const result = actions().deactivate(ADMINISTRADOR_ACTIVO);
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar su propia cuenta?');
      expect(dialogText()).toContain(
        'Su sesión terminará en cuanto confirme y no podrá volver a iniciar sesión hasta que otro administrador la reactive. Sus sesiones abiertas en otros dispositivos también se cerrarán. Su historial se conserva.',
      );
      dialogButton('Desactivar mi cuenta').click();
      http().expectOne(`${API}/usuarios/101/desactivar`).flush(null, NO_CONTENT);
      await settle();

      await expect(result).resolves.toBe('signedOut');
      expect(TestBed.inject(SessionService).token()).toBeNull();
      expect(router.url).toBe('/iniciar-sesion?aviso=sesion-terminada');
      expect(notified).toEqual([]);
    });

    it('409 RN-30: el mensaje, y la sesión sigue', async () => {
      const result = actions().deactivate(ADMINISTRADOR_ACTIVO);
      await settle();
      dialogButton('Desactivar mi cuenta').click();
      http()
        .expectOne(`${API}/usuarios/101/desactivar`)
        .flush(...conflict('RN-30', 'No se puede desactivar al último administrador activo.'));
      await settle();

      expect(dialogText()).toContain('No se puede desactivar al último administrador activo.');
      dialogButton('Cerrar').click();
      await settle();
      await expect(result).resolves.toBeNull();
      expect(TestBed.inject(SessionService).token()).not.toBeNull();
    });
  });

  it('Reactivar: por el usuarioId, "Administrador reactivado"', async () => {
    const result = actions().reactivate(ADMINISTRADOR_INACTIVO);
    await settle();

    expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Reactivar a Sofía Méndez Arias?');
    expect(dialogText()).toContain(
      'Podrá iniciar sesión de nuevo con su contraseña y volverá a aparecer en los listados.',
    );
    dialogButton('Reactivar administrador').click();
    http().expectOne(`${API}/usuarios/102/reactivar`).flush(null, NO_CONTENT);
    await settle();

    await expect(result).resolves.toBe('changed');
    expect(notified).toEqual(['Administrador reactivado']);
  });
});

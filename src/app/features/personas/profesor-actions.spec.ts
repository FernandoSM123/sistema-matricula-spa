import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { PROFESOR_ACTIVO, PROFESOR_INACTIVO } from '../../../testing/personas';
import { normalizeWhitespace } from '../../../testing/whitespace';
import { API_URL } from '../../api/api-url';
import { errorInterceptor } from '../../core/http/error-interceptor';
import { NotificationService } from '../../shared/ui/notification-service';
import { ProfesorActions } from './profesor-actions';

const API = 'http://api.prueba/api/v1';
const NO_CONTENT = { status: 204, statusText: 'No Content' };
const conflict = (code: string, detail: string) =>
  [
    { status: 409, code, detail },
    { status: 409, statusText: 'Conflict' },
  ] as const;

describe('ProfesorActions (RFF-14 a RFF-17)', () => {
  let overlay: HTMLElement;
  let notified: string[];

  beforeEach(() => {
    notified = [];
    TestBed.configureTestingModule({
      imports: [MatIconTestingModule],
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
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
  const actions = () => TestBed.inject(ProfesorActions);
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

  describe('Reenviar temporal (RFF-15)', () => {
    it('la ventana nombra el correo; con correoEnviado: true, "Contraseña temporal enviada" y changed', async () => {
      const result = actions().resendTemporaryPassword(PROFESOR_ACTIVO);
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Reenviar la contraseña temporal?');
      expect(dialogText()).toContain(
        'Se enviará una contraseña temporal nueva a laura.jimenez@correo.test. Vence en 72 horas y reemplaza a cualquier otra pendiente.',
      );
      expect(dialogText()).toContain('Antes de reenviar, confirme que el profesor todavía usa ese correo.');
      dialogButton('Reenviar temporal').click();
      const request = http().expectOne(`${API}/usuarios/331/reenviar-temporal`);
      expect(request.request.method).toBe('POST');
      request.flush({ correoEnviado: true });
      await settle();

      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual(['Contraseña temporal enviada']);
    });

    it('con correoEnviado: false, queda abierta con "Intentar de nuevo" y reintenta (decisión 2)', async () => {
      const result = actions().resendTemporaryPassword(PROFESOR_ACTIVO);
      await settle();
      dialogButton('Reenviar temporal').click();
      http().expectOne(`${API}/usuarios/331/reenviar-temporal`).flush({ correoEnviado: false });
      await settle();

      expect(dialogText()).toContain('No se pudo enviar el correo con la contraseña temporal. Intente de nuevo.');
      expect(dialogButtons()).toEqual(['Cancelar', 'Intentar de nuevo']);
      expect(notified).toEqual([]);

      dialogButton('Intentar de nuevo').click();
      http().expectOne(`${API}/usuarios/331/reenviar-temporal`).flush({ correoEnviado: true });
      await settle();
      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual(['Contraseña temporal enviada']);
    });

    it('409 RN-29: el detail, sin alternativa; cerrar da null', async () => {
      const result = actions().resendTemporaryPassword(PROFESOR_ACTIVO);
      await settle();
      dialogButton('Reenviar temporal').click();
      http()
        .expectOne(`${API}/usuarios/331/reenviar-temporal`)
        .flush(...conflict('RN-29', 'La cuenta está desactivada y no puede recibir contraseñas temporales.'));
      await settle();

      expect(dialogText()).toContain('La cuenta está desactivada y no puede recibir contraseñas temporales.');
      expect(dialogButtons()).toEqual(['Cerrar']);
      dialogButton('Cerrar').click();
      await settle();
      await expect(result).resolves.toBeNull();
    });
  });

  describe('Desactivar (RFF-16)', () => {
    it('las consecuencias sin género (supuesto 3); con éxito, "Profesor desactivado"', async () => {
      const result = actions().deactivate(PROFESOR_ACTIVO);
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar a Laura Jiménez Mora?');
      expect(dialogText()).toContain('No podrá iniciar sesión, y sus sesiones abiertas se cerrarán.');
      expect(dialogText()).toContain('Su historial de grupos se conserva.');
      expect(dialogText()).toContain('Puede reactivar su cuenta después.');
      dialogButton('Desactivar profesor').click();
      const request = http().expectOne(`${API}/profesores/31/desactivar`);
      expect(request.request.method).toBe('POST');
      request.flush(null, NO_CONTENT);
      await settle();

      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual(['Profesor desactivado']);
    });

    it('409 RN-37, "Ver sus grupos": cierra la ventana y devuelve showGrupos', async () => {
      const result = actions().deactivate(PROFESOR_ACTIVO);
      await settle();
      dialogButton('Desactivar profesor').click();
      http()
        .expectOne(`${API}/profesores/31/desactivar`)
        .flush(...conflict('RN-37', 'No se puede desactivar al profesor porque tiene grupos vigentes asignados.'));
      await settle();
      dialogButton('Ver sus grupos').click();
      await settle();

      expect(dialog()).toBeNull();
      await expect(result).resolves.toBe('showGrupos');
      expect(notified).toEqual([]);
    });

    it('409 RN-37, "Cerrar": nada que hacer', async () => {
      const result = actions().deactivate(PROFESOR_ACTIVO);
      await settle();
      dialogButton('Desactivar profesor').click();
      http()
        .expectOne(`${API}/profesores/31/desactivar`)
        .flush(...conflict('RN-37', 'No se puede desactivar al profesor porque tiene grupos vigentes asignados.'));
      await settle();

      expect(dialogText()).toContain('No se puede desactivar al profesor porque tiene grupos vigentes asignados.');
      expect(dialogButtons()).toEqual(['Ver sus grupos', 'Cerrar']);
      dialogButton('Cerrar').click();
      await settle();
      await expect(result).resolves.toBeNull();
    });
  });

  it('Reactivar: el texto del wireframe; con éxito, "Profesor reactivado"', async () => {
    const result = actions().reactivate(PROFESOR_INACTIVO);
    await settle();

    expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Reactivar a Carlos Vargas Solís?');
    expect(dialogText()).toContain(
      'Podrá iniciar sesión de nuevo con su contraseña, volverá a aparecer en los listados y se le podrán asignar grupos.',
    );
    dialogButton('Reactivar profesor').click();
    http().expectOne(`${API}/profesores/32/reactivar`).flush(null, NO_CONTENT);
    await settle();

    await expect(result).resolves.toBe('changed');
    expect(notified).toEqual(['Profesor reactivado']);
  });

  describe('Eliminar (RFF-17)', () => {
    it('la reforzada; con éxito, "Profesor eliminado" y removed', async () => {
      const result = actions().remove(PROFESOR_ACTIVO);
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Eliminar a Laura Jiménez Mora?');
      expect(dialogText()).toContain('Esta acción no se puede deshacer.');
      expect(dialogText()).toContain('También se elimina su cuenta.');
      expect(dialogText()).toContain(
        'Solo es posible si el profesor nunca tuvo grupos asignados, por ejemplo si se registró por error. Para dar de baja a un profesor, desactívelo.',
      );
      dialogButton('Eliminar profesor').click();
      const request = http().expectOne(`${API}/profesores/31`);
      expect(request.request.method).toBe('DELETE');
      request.flush(null, NO_CONTENT);
      await settle();

      await expect(result).resolves.toBe('removed');
      expect(notified).toEqual(['Profesor eliminado']);
    });

    it('409 RN-34: "Desactivar en su lugar" desactiva en la misma ventana', async () => {
      const result = actions().remove(PROFESOR_ACTIVO);
      await settle();
      dialogButton('Eliminar profesor').click();
      http()
        .expectOne(`${API}/profesores/31`)
        .flush(...conflict('RN-34', 'No se puede eliminar al profesor porque tiene grupos registrados.'));
      await settle();

      expect(dialogText()).toContain('No se puede eliminar al profesor porque tiene grupos registrados.');
      dialogButton('Desactivar en su lugar').click();
      http().expectOne(`${API}/profesores/31/desactivar`).flush(null, NO_CONTENT);
      await settle();

      expect(dialog()).toBeNull();
      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual(['Profesor desactivado']);
    });

    it('409 RN-34 y luego RN-37 al desactivar en su lugar: el segundo mensaje en la misma ventana', async () => {
      const result = actions().remove(PROFESOR_ACTIVO);
      await settle();
      dialogButton('Eliminar profesor').click();
      http()
        .expectOne(`${API}/profesores/31`)
        .flush(...conflict('RN-34', 'No se puede eliminar al profesor porque tiene grupos registrados.'));
      await settle();
      dialogButton('Desactivar en su lugar').click();
      http()
        .expectOne(`${API}/profesores/31/desactivar`)
        .flush(...conflict('RN-37', 'No se puede desactivar al profesor porque tiene grupos vigentes asignados.'));
      await settle();

      expect(dialogText()).toContain('No se puede desactivar al profesor porque tiene grupos vigentes asignados.');
      dialogButton('Cerrar').click();
      await settle();
      await expect(result).resolves.toBeNull();
      expect(notified).toEqual([]);
    });
  });
});

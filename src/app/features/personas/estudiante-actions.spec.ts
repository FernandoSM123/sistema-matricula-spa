import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { ESTUDIANTE_ACTIVO, ESTUDIANTE_INACTIVO } from '../../../testing/personas';
import { normalizeWhitespace } from '../../../testing/whitespace';
import { API_URL } from '../../api/api-url';
import { errorInterceptor } from '../../core/http/error-interceptor';
import { NotificationService } from '../../shared/ui/notification-service';
import { EstudianteActions } from './estudiante-actions';

const API = 'http://api.prueba/api/v1';
const NO_CONTENT = { status: 204, statusText: 'No Content' };
const conflict = (code: string, detail: string) =>
  [
    { status: 409, code, detail },
    { status: 409, statusText: 'Conflict' },
  ] as const;

describe('EstudianteActions (RFF-14 a RFF-17)', () => {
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
  const actions = () => TestBed.inject(EstudianteActions);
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
      const result = actions().resendTemporaryPassword(ESTUDIANTE_ACTIVO);
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Reenviar la contraseña temporal?');
      expect(dialogText()).toContain(
        'Se enviará una contraseña temporal nueva a maria.quesada@correo.test. Vence en 72 horas y reemplaza a cualquier otra pendiente.',
      );
      expect(dialogText()).toContain('Antes de reenviar, confirme que el estudiante todavía usa ese correo.');
      dialogButton('Reenviar temporal').click();
      const request = http().expectOne(`${API}/usuarios/221/reenviar-temporal`);
      expect(request.request.method).toBe('POST');
      request.flush({ correoEnviado: true });
      await settle();

      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual(['Contraseña temporal enviada']);
    });

    it('con correoEnviado: false, queda abierta con "Intentar de nuevo" y reintenta (decisión 2)', async () => {
      const result = actions().resendTemporaryPassword(ESTUDIANTE_ACTIVO);
      await settle();
      dialogButton('Reenviar temporal').click();
      http().expectOne(`${API}/usuarios/221/reenviar-temporal`).flush({ correoEnviado: false });
      await settle();

      expect(dialogText()).toContain('No se pudo enviar el correo con la contraseña temporal. Intente de nuevo.');
      expect(dialogButtons()).toEqual(['Cancelar', 'Intentar de nuevo']);
      expect(notified).toEqual([]);

      dialogButton('Intentar de nuevo').click();
      http().expectOne(`${API}/usuarios/221/reenviar-temporal`).flush({ correoEnviado: true });
      await settle();
      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual(['Contraseña temporal enviada']);
    });

    it('con topeCorreoAlcanzado: true, el texto del tope solo con "Cerrar" (RN-54, COR-SPA-04 C-01)', async () => {
      const result = actions().resendTemporaryPassword(ESTUDIANTE_ACTIVO);
      await settle();
      dialogButton('Reenviar temporal').click();
      http()
        .expectOne(`${API}/usuarios/221/reenviar-temporal`)
        .flush({ correoEnviado: false, topeCorreoAlcanzado: true });
      await settle();

      expect(dialogText()).toContain('Se alcanzó el límite diario de correos para este destinatario. Intente mañana.');
      expect(dialogButtons()).toEqual(['Cerrar']);

      dialogButton('Cerrar').click();
      await settle();
      await expect(result).resolves.toBeNull();
      expect(notified).toEqual([]);
    });

    it('409 RN-29: el detail, sin alternativa; cerrar da null', async () => {
      const result = actions().resendTemporaryPassword(ESTUDIANTE_ACTIVO);
      await settle();
      dialogButton('Reenviar temporal').click();
      http()
        .expectOne(`${API}/usuarios/221/reenviar-temporal`)
        .flush(...conflict('RN-29', 'La cuenta está desactivada y no puede recibir contraseñas temporales.'));
      await settle();

      expect(dialogText()).toContain('La cuenta está desactivada y no puede recibir contraseñas temporales.');
      expect(dialogButtons()).toContain('Cerrar');
      dialogButton('Cerrar').click();
      await settle();
      await expect(result).resolves.toBeNull();
    });
  });

  describe('Desactivar (RFF-16)', () => {
    it('las consecuencias sin género (supuesto 3); con éxito, "Estudiante desactivado"', async () => {
      const result = actions().deactivate(ESTUDIANTE_ACTIVO);
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Desactivar a María Fernanda Quesada Rojas?');
      expect(dialogText()).toContain('No podrá iniciar sesión, y sus sesiones abiertas se cerrarán.');
      expect(dialogText()).toContain('Su historial de matrículas se conserva.');
      expect(dialogText()).toContain('Puede reactivar su cuenta después.');
      dialogButton('Desactivar estudiante').click();
      const request = http().expectOne(`${API}/estudiantes/21/desactivar`);
      expect(request.request.method).toBe('POST');
      request.flush(null, NO_CONTENT);
      await settle();

      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual(['Estudiante desactivado']);
    });

    it('409 RN-36: el mensaje y "Ver sus matrículas", que cierra la ventana con showMatriculas', async () => {
      const result = actions().deactivate(ESTUDIANTE_ACTIVO);
      await settle();
      dialogButton('Desactivar estudiante').click();
      http()
        .expectOne(`${API}/estudiantes/21/desactivar`)
        .flush(...conflict('RN-36', 'No se puede desactivar al estudiante porque tiene matrículas activas.'));
      await settle();

      expect(dialogText()).toContain('No se puede desactivar al estudiante porque tiene matrículas activas.');
      dialogButton('Ver sus matrículas').click();
      await settle();
      await expect(result).resolves.toBe('showMatriculas');
      expect(dialog()).toBeNull();
    });

    it('409 RN-36, "Cerrar": nada que hacer', async () => {
      const result = actions().deactivate(ESTUDIANTE_ACTIVO);
      await settle();
      dialogButton('Desactivar estudiante').click();
      http()
        .expectOne(`${API}/estudiantes/21/desactivar`)
        .flush(...conflict('RN-36', 'No se puede desactivar al estudiante porque tiene matrículas activas.'));
      await settle();

      expect(dialogText()).toContain('No se puede desactivar al estudiante porque tiene matrículas activas.');
      expect(dialogButtons()).toEqual(['Ver sus matrículas', 'Cerrar']);
      dialogButton('Cerrar').click();
      await settle();
      await expect(result).resolves.toBeNull();
    });
  });

  it('Reactivar: el texto del wireframe; con éxito, "Estudiante reactivado"', async () => {
    const result = actions().reactivate(ESTUDIANTE_INACTIVO);
    await settle();

    expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Reactivar a Daniela Campos Herrera?');
    expect(dialogText()).toContain(
      'Podrá iniciar sesión de nuevo con su contraseña y volverá a aparecer en los listados.',
    );
    dialogButton('Reactivar estudiante').click();
    http().expectOne(`${API}/estudiantes/22/reactivar`).flush(null, NO_CONTENT);
    await settle();

    await expect(result).resolves.toBe('changed');
    expect(notified).toEqual(['Estudiante reactivado']);
  });

  describe('Eliminar (RFF-17)', () => {
    it('la reforzada; con éxito, "Estudiante eliminado" y removed', async () => {
      const result = actions().remove(ESTUDIANTE_ACTIVO);
      await settle();

      expect(dialog()?.querySelector('h2')?.textContent).toBe('¿Eliminar a María Fernanda Quesada Rojas?');
      expect(dialogText()).toContain('Esta acción no se puede deshacer.');
      expect(dialogText()).toContain('También se elimina su cuenta.');
      expect(dialogText()).toContain(
        'Solo es posible si el estudiante nunca tuvo matrículas, por ejemplo si se registró por error. Para dar de baja a un estudiante, desactívelo.',
      );
      dialogButton('Eliminar estudiante').click();
      const request = http().expectOne(`${API}/estudiantes/21`);
      expect(request.request.method).toBe('DELETE');
      request.flush(null, NO_CONTENT);
      await settle();

      await expect(result).resolves.toBe('removed');
      expect(notified).toEqual(['Estudiante eliminado']);
    });

    it('409 RN-34: "Desactivar en su lugar" desactiva en la misma ventana', async () => {
      const result = actions().remove(ESTUDIANTE_ACTIVO);
      await settle();
      dialogButton('Eliminar estudiante').click();
      http()
        .expectOne(`${API}/estudiantes/21`)
        .flush(...conflict('RN-34', 'No se puede eliminar al estudiante porque tiene matrículas registradas.'));
      await settle();

      expect(dialogText()).toContain('No se puede eliminar al estudiante porque tiene matrículas registradas.');
      dialogButton('Desactivar en su lugar').click();
      http().expectOne(`${API}/estudiantes/21/desactivar`).flush(null, NO_CONTENT);
      await settle();

      expect(dialog()).toBeNull();
      await expect(result).resolves.toBe('changed');
      expect(notified).toEqual(['Estudiante desactivado']);
    });

    it('409 RN-34 y luego RN-36 al desactivar en su lugar: el segundo mensaje en la misma ventana', async () => {
      const result = actions().remove(ESTUDIANTE_ACTIVO);
      await settle();
      dialogButton('Eliminar estudiante').click();
      http()
        .expectOne(`${API}/estudiantes/21`)
        .flush(...conflict('RN-34', 'No se puede eliminar al estudiante porque tiene matrículas registradas.'));
      await settle();
      dialogButton('Desactivar en su lugar').click();
      http()
        .expectOne(`${API}/estudiantes/21/desactivar`)
        .flush(...conflict('RN-36', 'No se puede desactivar al estudiante porque tiene matrículas activas.'));
      await settle();

      expect(dialogText()).toContain('No se puede desactivar al estudiante porque tiene matrículas activas.');
      dialogButton('Cerrar').click();
      await settle();
      await expect(result).resolves.toBeNull();
      expect(notified).toEqual([]);
    });
  });
});

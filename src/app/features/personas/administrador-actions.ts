import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { AdministradorResponse } from '../../api/models';
import { UsuariosApi } from '../../api/usuarios-api';
import { endSession } from '../../core/session/end-session';
import { SessionService } from '../../core/session/session-service';
import { ConfirmService } from '../../shared/ui/confirm-service';
import { NotificationService } from '../../shared/ui/notification-service';
import { nombreCompleto } from './persona-name';
import { TemporaryPassword } from './temporary-password';

/**
 * Cómo terminó una acción sobre un administrador: `changed` (se reenvió la temporal, se desactivó o
 * se reactivó), `signedOut` (se desactivó a sí mismo y la sesión terminó: la vista ya no hace nada)
 * o `null` (se canceló o falló, y la ventana mostró el error). Sin `removed`: los administradores no
 * se eliminan (RN-35).
 */
export type AdministradorActionResult = 'changed' | 'signedOut' | null;

/**
 * Las acciones del administrador sobre otro administrador o sobre sí mismo (RFF-14 a RFF-16,
 * RUI-07), para el detalle (`V-13`) y las filas del listado (`V-11`). Van por la cuenta
 * (`/usuarios/{usuarioId}`): la API no tiene acciones por `/administradores/{id}`. `409 RN-30` (el
 * último administrador activo) solo muestra el mensaje.
 */
@Injectable({ providedIn: 'root' })
export class AdministradorActions {
  private readonly usuariosApi = inject(UsuariosApi);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly temporaryPassword = inject(TemporaryPassword);

  resendTemporaryPassword(administrador: AdministradorResponse): Promise<'changed' | null> {
    return this.temporaryPassword.resend(administrador, 'el administrador');
  }

  /**
   * Desactivar a otro administrador, o la propia cuenta con su ventana: al confirmarla, la sesión
   * termina como en RFF-03, sin esperar al siguiente `401`, y `V-02` abre sin vuelta, porque la
   * cuenta ya no puede iniciar sesión.
   */
  async deactivate(administrador: AdministradorResponse): Promise<AdministradorActionResult> {
    const self = this.session.isSelf(administrador.usuarioId);
    const run = () => firstValueFrom(this.usuariosApi.deactivate(administrador.usuarioId), { defaultValue: undefined });
    const done = await this.confirmService.confirm(
      self
        ? {
            title: '¿Desactivar su propia cuenta?',
            message:
              'Su sesión terminará en cuanto confirme y no podrá volver a iniciar sesión hasta que otro ' +
              'administrador la reactive. Sus sesiones abiertas en otros dispositivos también se cerrarán. ' +
              'Su historial se conserva.',
            action: 'Desactivar mi cuenta',
            running: 'Desactivando…',
            run,
          }
        : {
            title: `¿Desactivar a ${nombreCompleto(administrador)}?`,
            message:
              'No podrá iniciar sesión, y sus sesiones abiertas se cerrarán. Su historial se conserva. ' +
              'Puede reactivar su cuenta después.',
            action: 'Desactivar administrador',
            running: 'Desactivando…',
            run,
          },
    );
    if (!done) return null;
    if (self) {
      endSession(this.session, this.router, null);
      return 'signedOut';
    }
    this.notifications.success('Administrador desactivado');
    return 'changed';
  }

  async reactivate(administrador: AdministradorResponse): Promise<'changed' | null> {
    const done = await this.confirmService.confirm({
      title: `¿Reactivar a ${nombreCompleto(administrador)}?`,
      message: 'Podrá iniciar sesión de nuevo con su contraseña y volverá a aparecer en los listados.',
      action: 'Reactivar administrador',
      running: 'Reactivando…',
      run: () => firstValueFrom(this.usuariosApi.reactivate(administrador.usuarioId), { defaultValue: undefined }),
    });
    if (!done) return null;
    this.notifications.success('Administrador reactivado');
    return 'changed';
  }
}

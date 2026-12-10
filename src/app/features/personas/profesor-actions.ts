import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ProfesoresApi } from '../../api/profesores-api';
import type { ProfesorResponse } from '../../api/models';
import { ConfirmService } from '../../shared/ui/confirm-service';
import { NotificationService } from '../../shared/ui/notification-service';
import { nombreCompleto } from './persona-name';
import { TemporaryPassword } from './temporary-password';

/**
 * Cómo terminó una acción sobre un profesor: `changed` (se reenvió la temporal, se desactivó o se
 * reactivó), `removed` o `null` (se canceló o falló, y la ventana mostró el error).
 */
export type ProfesorActionResult = 'changed' | 'removed' | 'showGrupos' | null;

/**
 * Las acciones del administrador sobre un profesor (RFF-14 a RFF-17, RUI-07), con su confirmación
 * y su aviso, para el detalle (`V-19`) y las filas del listado (`V-17`). Los textos no suponen el
 * género de la persona (supuesto 3). Con `409 RN-37` al desactivar, "Ver sus grupos" cierra
 * la ventana y devuelve `showGrupos`: quien llama abre la pestaña "Grupos" de `V-19` (SPEC-15-matricula).
 */
@Injectable({ providedIn: 'root' })
export class ProfesorActions {
  private readonly profesoresApi = inject(ProfesoresApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly temporaryPassword = inject(TemporaryPassword);

  resendTemporaryPassword(profesor: ProfesorResponse): Promise<'changed' | null> {
    return this.temporaryPassword.resend(profesor, 'el profesor');
  }

  async deactivate(profesor: ProfesorResponse): Promise<'changed' | 'showGrupos' | null> {
    let showGrupos = false;
    const done = await this.confirmService.confirm({
      title: `¿Desactivar a ${nombreCompleto(profesor)}?`,
      message:
        'No podrá iniciar sesión, y sus sesiones abiertas se cerrarán. Su historial de grupos se conserva. ' +
        'Puede reactivar su cuenta después.',
      action: 'Desactivar profesor',
      running: 'Desactivando…',
      run: () => this.callDeactivate(profesor),
      // RN-37: tiene grupos vigentes; la pestaña "Grupos" de V-19 los muestra.
      alternative: { code: 'RN-37', label: 'Ver sus grupos', run: async () => (showGrupos = true) },
    });
    if (done) return this.deactivated();
    return showGrupos ? 'showGrupos' : null;
  }

  async reactivate(profesor: ProfesorResponse): Promise<'changed' | null> {
    const done = await this.confirmService.confirm({
      title: `¿Reactivar a ${nombreCompleto(profesor)}?`,
      message:
        'Podrá iniciar sesión de nuevo con su contraseña, volverá a aparecer en los listados y se le podrán ' +
        'asignar grupos.',
      action: 'Reactivar profesor',
      running: 'Reactivando…',
      run: () => firstValueFrom(this.profesoresApi.reactivate(profesor.id), { defaultValue: undefined }),
    });
    if (!done) return null;
    this.notifications.success('Profesor reactivado');
    return 'changed';
  }

  /**
   * La reforzada. Con `409 RN-34`, "Desactivar en su lugar" desactiva en la misma ventana, que
   * muestra un rechazo de la desactivación (`RN-37`) como cualquier otro.
   */
  async remove(profesor: ProfesorResponse): Promise<ProfesorActionResult> {
    let deactivatedInstead = false;
    const done = await this.confirmService.confirm({
      title: `¿Eliminar a ${nombreCompleto(profesor)}?`,
      message:
        'También se elimina su cuenta. Solo es posible si el profesor nunca tuvo grupos asignados, por ejemplo si se ' +
        'registró por error. Para dar de baja a un profesor, desactívelo.',
      action: 'Eliminar profesor',
      running: 'Eliminando…',
      irreversible: true,
      run: () => firstValueFrom(this.profesoresApi.delete(profesor.id), { defaultValue: undefined }),
      alternative: {
        code: 'RN-34',
        label: 'Desactivar en su lugar',
        run: async () => {
          await this.callDeactivate(profesor);
          deactivatedInstead = true;
        },
      },
    });
    if (done) {
      this.notifications.success('Profesor eliminado');
      return 'removed';
    }
    return deactivatedInstead ? this.deactivated() : null;
  }

  private callDeactivate(profesor: ProfesorResponse): Promise<void> {
    return firstValueFrom(this.profesoresApi.deactivate(profesor.id), { defaultValue: undefined });
  }

  private deactivated(): 'changed' {
    this.notifications.success('Profesor desactivado');
    return 'changed';
  }
}

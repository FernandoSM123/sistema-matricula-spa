import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { EstudiantesApi } from '../../api/estudiantes-api';
import type { EstudianteResponse } from '../../api/models';
import { ConfirmService } from '../../shared/ui/confirm-service';
import { NotificationService } from '../../shared/ui/notification-service';
import { nombreCompleto } from './persona-name';
import { TemporaryPassword } from './temporary-password';

/**
 * Cómo terminó una acción sobre un estudiante: `changed` (se reenvió la temporal, se desactivó o se
 * reactivó), `removed` o `null` (se canceló o falló, y la ventana mostró el error).
 */
export type EstudianteActionResult = 'changed' | 'removed' | 'showMatriculas' | null;

/**
 * Las acciones del administrador sobre un estudiante (RFF-14 a RFF-17, RUI-07), con su confirmación
 * y su aviso, para el detalle (`V-16`) y las filas del listado (`V-14`). Los textos no suponen el
 * género de la persona (supuesto 3). Con `409 RN-36` al desactivar, "Ver sus matrículas" cierra la
 * ventana y devuelve `showMatriculas`: quien llama abre la pestaña "Matrículas" de `V-16`
 * (SPEC-15-matricula).
 */
@Injectable({ providedIn: 'root' })
export class EstudianteActions {
  private readonly estudiantesApi = inject(EstudiantesApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly temporaryPassword = inject(TemporaryPassword);

  resendTemporaryPassword(estudiante: EstudianteResponse): Promise<'changed' | null> {
    return this.temporaryPassword.resend(estudiante, 'el estudiante');
  }

  async deactivate(estudiante: EstudianteResponse): Promise<'changed' | 'showMatriculas' | null> {
    let showMatriculas = false;
    const done = await this.confirmService.confirm({
      title: `¿Desactivar a ${nombreCompleto(estudiante)}?`,
      message:
        'No podrá iniciar sesión, y sus sesiones abiertas se cerrarán. Su historial de matrículas se conserva. ' +
        'Puede reactivar su cuenta después.',
      action: 'Desactivar estudiante',
      running: 'Desactivando…',
      run: () => this.callDeactivate(estudiante),
      // RN-36: tiene matrículas activas; la pestaña "Matrículas" de V-16 las muestra.
      alternative: { code: 'RN-36', label: 'Ver sus matrículas', run: async () => (showMatriculas = true) },
    });
    if (done) return this.deactivated();
    return showMatriculas ? 'showMatriculas' : null;
  }

  async reactivate(estudiante: EstudianteResponse): Promise<'changed' | null> {
    const done = await this.confirmService.confirm({
      title: `¿Reactivar a ${nombreCompleto(estudiante)}?`,
      message: 'Podrá iniciar sesión de nuevo con su contraseña y volverá a aparecer en los listados.',
      action: 'Reactivar estudiante',
      running: 'Reactivando…',
      run: () => firstValueFrom(this.estudiantesApi.reactivate(estudiante.id), { defaultValue: undefined }),
    });
    if (!done) return null;
    this.notifications.success('Estudiante reactivado');
    return 'changed';
  }

  /**
   * La reforzada. Con `409 RN-34`, "Desactivar en su lugar" desactiva en la misma ventana, que
   * muestra un rechazo de la desactivación (`RN-36`) como cualquier otro.
   */
  async remove(estudiante: EstudianteResponse): Promise<EstudianteActionResult> {
    let deactivatedInstead = false;
    const done = await this.confirmService.confirm({
      title: `¿Eliminar a ${nombreCompleto(estudiante)}?`,
      message:
        'También se elimina su cuenta. Solo es posible si el estudiante nunca tuvo matrículas, por ejemplo si se ' +
        'registró por error. Para dar de baja a un estudiante, desactívelo.',
      action: 'Eliminar estudiante',
      running: 'Eliminando…',
      irreversible: true,
      run: () => firstValueFrom(this.estudiantesApi.delete(estudiante.id), { defaultValue: undefined }),
      alternative: {
        code: 'RN-34',
        label: 'Desactivar en su lugar',
        run: async () => {
          await this.callDeactivate(estudiante);
          deactivatedInstead = true;
        },
      },
    });
    if (done) {
      this.notifications.success('Estudiante eliminado');
      return 'removed';
    }
    return deactivatedInstead ? this.deactivated() : null;
  }

  private callDeactivate(estudiante: EstudianteResponse): Promise<void> {
    return firstValueFrom(this.estudiantesApi.deactivate(estudiante.id), { defaultValue: undefined });
  }

  private deactivated(): 'changed' {
    this.notifications.success('Estudiante desactivado');
    return 'changed';
  }
}

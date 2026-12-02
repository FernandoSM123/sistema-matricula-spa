import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AulasApi } from '../../api/aulas-api';
import type { AulaResponse } from '../../api/models';
import { ConfirmService } from '../../shared/ui/confirm-service';
import { NotificationService } from '../../shared/ui/notification-service';

/**
 * Cómo terminó una acción sobre un aula: `changed` (se desactivó o reactivó), `removed` o `null` (se
 * canceló o falló, y la ventana mostró el error).
 */
export type AulaActionResult = 'changed' | 'removed' | null;

/**
 * Las acciones del administrador sobre un aula (RUI-07), con su confirmación y su aviso, para el
 * detalle (`V-27`) y las filas del listado (`V-25`). `409 RN-37` al desactivar solo muestra el
 * mensaje: el aula no tiene una sección de grupos (supuesto 8).
 */
@Injectable({ providedIn: 'root' })
export class AulaActions {
  private readonly aulasApi = inject(AulasApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);

  async deactivate(aula: AulaResponse): Promise<'changed' | null> {
    const done = await this.confirmService.confirm({
      title: `¿Desactivar el aula ${aula.codigo}?`,
      message: 'No se podrá asignar a grupos nuevos. Sus grupos anteriores se conservan. Puede reactivarla después.',
      action: 'Desactivar aula',
      running: 'Desactivando…',
      run: () => firstValueFrom(this.aulasApi.deactivate(aula.id), { defaultValue: undefined }),
    });
    if (!done) return null;
    this.notifications.success('Aula desactivada');
    return 'changed';
  }

  async reactivate(aula: AulaResponse): Promise<'changed' | null> {
    const done = await this.confirmService.confirm({
      title: `¿Reactivar el aula ${aula.codigo}?`,
      message: 'Volverá a aparecer en los listados y se podrá asignar a grupos nuevos.',
      action: 'Reactivar aula',
      running: 'Reactivando…',
      run: () => firstValueFrom(this.aulasApi.reactivate(aula.id), { defaultValue: undefined }),
    });
    if (!done) return null;
    this.notifications.success('Aula reactivada');
    return 'changed';
  }

  /** Con `409 RN-34`, "Desactivar en su lugar" abre la confirmación de desactivar (wireframe). */
  async remove(aula: AulaResponse): Promise<AulaActionResult> {
    let deactivateInstead = false;
    const done = await this.confirmService.confirm({
      title: `¿Eliminar el aula ${aula.codigo}?`,
      message:
        'Solo es posible si el aula nunca se asignó a un grupo, por ejemplo si se registró por error. Para dejar ' +
        'de usarla, desactívela.',
      action: 'Eliminar aula',
      running: 'Eliminando…',
      irreversible: true,
      run: () => firstValueFrom(this.aulasApi.delete(aula.id), { defaultValue: undefined }),
      alternative: { code: 'RN-34', label: 'Desactivar en su lugar', run: async () => (deactivateInstead = true) },
    });
    if (done) {
      this.notifications.success('Aula eliminada');
      return 'removed';
    }
    return deactivateInstead ? this.deactivate(aula) : null;
  }
}

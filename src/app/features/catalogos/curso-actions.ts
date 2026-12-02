import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CursosApi } from '../../api/cursos-api';
import type { CursoResponse } from '../../api/models';
import { ConfirmService } from '../../shared/ui/confirm-service';
import { NotificationService } from '../../shared/ui/notification-service';

/**
 * Cómo terminó una acción sobre un curso: `changed` (se desactivó o reactivó), `removed`, `showGroups`
 * ("Ver sus grupos" de `409 RN-37`) o `null` (se canceló o falló, y la ventana mostró el error).
 */
export type CursoActionResult = 'changed' | 'removed' | 'showGroups' | null;

/**
 * Las acciones del administrador sobre un curso (RUI-07), con su confirmación y su aviso, para el
 * detalle (`V-22`) y las filas del listado (`V-20`). Quien llama decide qué hacer después: recargar,
 * volver al listado o llevar a los grupos.
 */
@Injectable({ providedIn: 'root' })
export class CursoActions {
  private readonly cursosApi = inject(CursosApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);

  async deactivate(curso: CursoResponse): Promise<'changed' | 'showGroups' | null> {
    let showGroups = false;
    const done = await this.confirmService.confirm({
      title: `¿Desactivar el curso ${curso.codigo}?`,
      message:
        'No se podrán crear grupos nuevos de este curso, y deja de aparecer en el listado para estudiantes y ' +
        'profesores. Sus grupos anteriores se conservan. Puede reactivarlo después.',
      action: 'Desactivar curso',
      running: 'Desactivando…',
      run: () => firstValueFrom(this.cursosApi.deactivate(curso.id), { defaultValue: undefined }),
      // RN-37: la sección "Grupos" del detalle muestra los vigentes (RFF-20).
      alternative: { code: 'RN-37', label: 'Ver sus grupos', run: async () => (showGroups = true) },
    });
    if (done) {
      this.notifications.success('Curso desactivado');
      return 'changed';
    }
    return showGroups ? 'showGroups' : null;
  }

  async reactivate(curso: CursoResponse): Promise<'changed' | null> {
    const done = await this.confirmService.confirm({
      title: `¿Reactivar el curso ${curso.codigo}?`,
      message: 'Volverá a aparecer en los listados y se podrán crear grupos nuevos.',
      action: 'Reactivar curso',
      running: 'Reactivando…',
      run: () => firstValueFrom(this.cursosApi.reactivate(curso.id), { defaultValue: undefined }),
    });
    if (!done) return null;
    this.notifications.success('Curso reactivado');
    return 'changed';
  }

  /** Con `409 RN-34`, "Desactivar en su lugar" abre la confirmación de desactivar (wireframe). */
  async remove(curso: CursoResponse): Promise<CursoActionResult> {
    let deactivateInstead = false;
    const done = await this.confirmService.confirm({
      title: `¿Eliminar el curso ${curso.codigo}?`,
      message:
        'Solo es posible si el curso nunca tuvo grupos, por ejemplo si se registró por error. Para dejar de ' +
        'ofrecerlo, desactívelo.',
      action: 'Eliminar curso',
      running: 'Eliminando…',
      irreversible: true,
      run: () => firstValueFrom(this.cursosApi.delete(curso.id), { defaultValue: undefined }),
      alternative: { code: 'RN-34', label: 'Desactivar en su lugar', run: async () => (deactivateInstead = true) },
    });
    if (done) {
      this.notifications.success('Curso eliminado');
      return 'removed';
    }
    return deactivateInstead ? this.deactivate(curso) : null;
  }
}

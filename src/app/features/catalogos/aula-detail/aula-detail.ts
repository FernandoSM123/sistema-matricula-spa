import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AulasApi } from '../../../api/aulas-api';
import type { AulaResponse } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { SmNumberPipe } from '../../../shared/formatting/number-pipe';
import { ConfirmService } from '../../../shared/ui/confirm-service';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { NotificationService } from '../../../shared/ui/notification-service';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { toId } from '../route-id';

/**
 * `V-27` Detalle de aula (RFF-22), para el administrador y el profesor. El administrador ve además
 * la etiqueta de estado y las acciones: Editar, Desactivar o Reactivar, y Eliminar (RUI-07). Con
 * `409 RN-37` solo se muestra el mensaje: "Ver la ocupación" llega con `grupos`, junto con la
 * sección "Ocupación" (supuesto 8 de SPEC-catalogos). "Ver historial de cambios", con `sistema`.
 */
@Component({
  selector: 'sm-aula-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ContentState, ContentTemplate, DetailHeader, MatAnchor, MatButton, RouterLink, SmNumberPipe, StatusBadge],
  templateUrl: './aula-detail.html',
  styleUrl: './aula-detail.scss',
})
export class AulaDetail {
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly aulasApi = inject(AulasApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();

  protected readonly aulaId = computed(() => toId(this.id()));
  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');
  protected readonly aula = this.aulasApi.getResource(this.aulaId);

  protected async deactivate(aula: AulaResponse): Promise<void> {
    const done = await this.confirmService.confirm({
      title: `¿Desactivar el aula ${aula.codigo}?`,
      message: 'No se podrá asignar a grupos nuevos. Sus grupos anteriores se conservan. Puede reactivarla después.',
      action: 'Desactivar aula',
      running: 'Desactivando…',
      run: () => firstValueFrom(this.aulasApi.deactivate(aula.id), { defaultValue: undefined }),
    });
    if (done) this.afterChange('Aula desactivada');
  }

  protected async reactivate(aula: AulaResponse): Promise<void> {
    const done = await this.confirmService.confirm({
      title: `¿Reactivar el aula ${aula.codigo}?`,
      message: 'Volverá a aparecer en los listados y se podrá asignar a grupos nuevos.',
      action: 'Reactivar aula',
      running: 'Reactivando…',
      run: () => firstValueFrom(this.aulasApi.reactivate(aula.id), { defaultValue: undefined }),
    });
    if (done) this.afterChange('Aula reactivada');
  }

  protected async remove(aula: AulaResponse): Promise<void> {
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
      // RN-34: desactivar en su lugar, con su propia confirmación (RUI-07, wireframe).
      alternative: { code: 'RN-34', label: 'Desactivar en su lugar', run: async () => (deactivateInstead = true) },
    });
    if (done) {
      this.notifications.success('Aula eliminada');
      void this.router.navigate(['/aulas']);
    } else if (deactivateInstead) {
      await this.deactivate(aula);
    }
  }

  private afterChange(message: string): void {
    this.notifications.success(message);
    this.aula.reload();
  }
}

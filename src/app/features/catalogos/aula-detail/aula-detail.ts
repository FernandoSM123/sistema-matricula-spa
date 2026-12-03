import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { AulasApi } from '../../../api/aulas-api';
import type { AulaResponse } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { SmNumberPipe } from '../../../shared/formatting/number-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { AulaActionResult, AulaActions } from '../aula-actions';
import { toId } from '../../route-id';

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
  private readonly actions = inject(AulaActions);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();

  protected readonly aulaId = computed(() => toId(this.id()));
  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');
  protected readonly aula = this.aulasApi.getResource(this.aulaId);

  protected async deactivate(aula: AulaResponse): Promise<void> {
    await this.after(await this.actions.deactivate(aula));
  }

  protected async reactivate(aula: AulaResponse): Promise<void> {
    await this.after(await this.actions.reactivate(aula));
  }

  protected async remove(aula: AulaResponse): Promise<void> {
    await this.after(await this.actions.remove(aula));
  }

  /** Después de una acción: recarga el aula, o vuelve al listado si se eliminó. */
  private async after(result: AulaActionResult): Promise<void> {
    if (result === 'changed') this.aula.reload();
    else if (result === 'removed') await this.router.navigate(['/aulas']);
  }
}

import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { ProfesoresApi } from '../../../api/profesores-api';
import type { ProfesorResponse } from '../../../api/models';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { SmDateTimePipe } from '../../../shared/formatting/date-time-pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { toId } from '../../route-id';
import { ProfesorActionResult, ProfesorActions } from '../profesor-actions';
import { PersonaDetailState } from '../persona-detail-state';
import { nombreCompleto } from '../persona-name';

/**
 * `V-19` Detalle de profesor (RFF-14 a RFF-17), para el administrador: los datos y las acciones
 * según el estado. Sin pestañas: "Grupos" y "Horario" las agrega `matricula` (decisión 2 del mapa). Al llegar del registro con `correoEnviado: false`, el aviso fijo de RFF-12, que viaja en el
 * estado de la navegación y no vuelve al recargar (supuesto 4).
 */
@Component({
  selector: 'sm-profesor-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Banner,
    ContentState,
    ContentTemplate,
    DetailHeader,
    MatAnchor,
    MatButton,
    RouterLink,
    SmDatePipe,
    SmDateTimePipe,
    StatusBadge,
  ],
  templateUrl: './profesor-detail.html',
  styleUrl: './profesor-detail.scss',
})
export class ProfesorDetail {
  private readonly router = inject(Router);
  private readonly actions = inject(ProfesorActions);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();

  protected readonly nombreCompleto = nombreCompleto;
  protected readonly profesorId = computed(() => toId(this.id()));
  protected readonly profesor = inject(ProfesoresApi).getResource(this.profesorId);

  /** El aviso de `correoEnviado: false`, solo si se llegó desde el registro con él. */
  protected readonly correoNoEnviado = signal(
    (this.router.currentNavigation()?.extras.state as PersonaDetailState | undefined)?.correoNoEnviado === true,
  );

  /** Reenviar con éxito resuelve el aviso fijo (RUI-21). */
  protected async resend(profesor: ProfesorResponse): Promise<void> {
    const result = await this.actions.resendTemporaryPassword(profesor);
    if (result !== null) this.correoNoEnviado.set(false);
    await this.after(result);
  }

  protected async deactivate(profesor: ProfesorResponse): Promise<void> {
    await this.after(await this.actions.deactivate(profesor));
  }

  protected async reactivate(profesor: ProfesorResponse): Promise<void> {
    await this.after(await this.actions.reactivate(profesor));
  }

  protected async remove(profesor: ProfesorResponse): Promise<void> {
    await this.after(await this.actions.remove(profesor));
  }

  /** Después de una acción: recarga el profesor, o vuelve al listado si se eliminó. */
  private async after(result: ProfesorActionResult): Promise<void> {
    if (result === 'changed') this.profesor.reload();
    else if (result === 'removed') await this.router.navigate(['/profesores']);
  }
}

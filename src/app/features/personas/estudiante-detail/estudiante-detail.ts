import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { EstudiantesApi } from '../../../api/estudiantes-api';
import type { EstudianteResponse } from '../../../api/models';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { SmDateTimePipe } from '../../../shared/formatting/date-time-pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { toId } from '../../route-id';
import { EstudianteActionResult, EstudianteActions } from '../estudiante-actions';
import { PersonaDetailState } from '../persona-detail-state';
import { nombreCompleto } from '../persona-name';

/**
 * `V-16` Detalle de estudiante (RFF-14 a RFF-17), para el administrador: los datos y las acciones
 * según el estado. Sin pestañas: "Matrículas" y "Horario" las agrega `matricula` (decisión 2 del
 * mapa). Al llegar del registro con `correoEnviado: false`, el aviso fijo de RFF-12, que viaja en el
 * estado de la navegación y no vuelve al recargar (supuesto 4).
 */
@Component({
  selector: 'sm-estudiante-detail',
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
  templateUrl: './estudiante-detail.html',
  styleUrl: './estudiante-detail.scss',
})
export class EstudianteDetail {
  private readonly router = inject(Router);
  private readonly actions = inject(EstudianteActions);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();

  protected readonly nombreCompleto = nombreCompleto;
  protected readonly estudianteId = computed(() => toId(this.id()));
  protected readonly estudiante = inject(EstudiantesApi).getResource(this.estudianteId);

  /** El aviso de `correoEnviado: false`, solo si se llegó desde el registro con él. */
  protected readonly correoNoEnviado = signal(
    (this.router.currentNavigation()?.extras.state as PersonaDetailState | undefined)?.correoNoEnviado === true,
  );

  /** Reenviar con éxito resuelve el aviso fijo (RUI-21). */
  protected async resend(estudiante: EstudianteResponse): Promise<void> {
    const result = await this.actions.resendTemporaryPassword(estudiante);
    if (result !== null) this.correoNoEnviado.set(false);
    await this.after(result);
  }

  protected async deactivate(estudiante: EstudianteResponse): Promise<void> {
    await this.after(await this.actions.deactivate(estudiante));
  }

  protected async reactivate(estudiante: EstudianteResponse): Promise<void> {
    await this.after(await this.actions.reactivate(estudiante));
  }

  protected async remove(estudiante: EstudianteResponse): Promise<void> {
    await this.after(await this.actions.remove(estudiante));
  }

  /** Después de una acción: recarga el estudiante, o vuelve al listado si se eliminó. */
  private async after(result: EstudianteActionResult): Promise<void> {
    if (result === 'changed') this.estudiante.reload();
    else if (result === 'removed') await this.router.navigate(['/estudiantes']);
  }
}

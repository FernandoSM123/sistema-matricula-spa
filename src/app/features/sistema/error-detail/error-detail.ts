import { Clipboard } from '@angular/cdk/clipboard';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ErroresApi } from '../../../api/errores-api';
import { SmDateTimePipe } from '../../../shared/formatting/date-time-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { NotificationService } from '../../../shared/ui/notification-service';
import { toId } from '../../route-id';

/**
 * `V-38` Detalle de error (RFF-41): los datos del error, su código con "Copiar código" y el detalle
 * técnico, la única vista que lo muestra (RUI-05). El detalle va como texto en un `<pre>` con su
 * propio desplazamiento, nunca como HTML. "Ver cambios de esta operación" abre `V-36` filtrado por
 * el mismo código, que es el `operacionId` de la auditoría. Un error que no existe o ya se depuró
 * (RN-49) responde `404`.
 */
@Component({
  selector: 'sm-error-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ContentState,
    ContentTemplate,
    DetailHeader,
    MatAnchor,
    MatButton,
    MatIcon,
    RouterLink,
    SmDateTimePipe,
    SmLabelPipe,
  ],
  templateUrl: './error-detail.html',
  styleUrl: './error-detail.scss',
})
export class ErrorDetail {
  private readonly clipboard = inject(Clipboard);
  private readonly notifications = inject(NotificationService);

  /** El `:id` de la ruta (withComponentInputBinding). */
  readonly id = input<string>();

  protected readonly errorId = computed(() => toId(this.id()));
  protected readonly error = inject(ErroresApi).getResource(this.errorId);

  protected copyTraceId(traceId: string): void {
    this.copy(traceId, 'Código copiado');
  }

  protected copyDetalle(detalle: string): void {
    this.copy(detalle, 'Detalle copiado');
  }

  /** Copia con `Clipboard` del CDK y avisa (RUI-21); si el navegador no lo permite, también avisa. */
  private copy(text: string, done: string): void {
    this.notifications.success(this.clipboard.copy(text) ? done : 'No se pudo copiar.');
  }
}

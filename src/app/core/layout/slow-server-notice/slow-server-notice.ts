import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { SlowRequests } from '../../http/slow-requests';

/**
 * El texto del aviso, también para las pruebas. Sirve para el arranque en frío y para cualquier acción
 * lenta, como el registro de una persona mientras sale el correo (usuario, 2026-12-16, T3).
 */
export const SLOW_SERVER_TEXT =
  'El servidor está tardando en responder. Si estuvo inactivo, puede tardar hasta un minuto.';

/**
 * El aviso del arranque en frío de la API (SPEC-21-despliegue, punto 3): aparece mientras una
 * petición a la API lleva más de 5 s sin respuesta (`SlowRequests`) y se va sola. No bloquea la
 * vista. Va arriba del contenido, en todas las vistas (`Layout`), y queda pegado arriba si la vista
 * se desplaza.
 *
 * El host es la región `role="status"` siempre, también vacío, para que los lectores de pantalla
 * anuncien el texto al aparecer. Con su propio marcado, sin `Banner`, para no sumar a la carga
 * inicial (§8.3); los colores son los del tono de información (§6.6).
 */
@Component({
  selector: 'sm-slow-server-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon],
  template: `
    @if (slowRequests.waiting()) {
      <div class="notice">
        <mat-icon class="icon" svgIcon="info" aria-hidden="true" />
        <p>{{ text }}</p>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      position: sticky;
      top: 0;
      z-index: 2;
    }
    .notice {
      display: flex;
      align-items: flex-start;
      gap: var(--sm-space-2);
      margin-block-end: var(--sm-space-3);
      padding: var(--sm-space-3);
      color: var(--sm-info-text);
      background: var(--sm-info-bg);
      border: 1px solid var(--sm-info-border);
      border-inline-start-width: 4px;
      border-radius: var(--sm-space-1);
    }
    .icon {
      flex: none;
    }
    p {
      margin: 0;
      align-self: center;
    }
  `,
  host: { role: 'status' },
})
export class SlowServerNotice {
  protected readonly slowRequests = inject(SlowRequests);
  protected readonly text = SLOW_SERVER_TEXT;
}

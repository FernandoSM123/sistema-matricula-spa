import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

/**
 * El botón de envío de un formulario (RUI-08, §5.4): la acción principal de la vista. Mientras
 * `submitting`, se deshabilita y muestra que está trabajando ("Registrando…"); durante la espera de
 * un `429` (`waitSeconds`), se deshabilita (RUI-03). El texto normal va como contenido:
 *
 * ```html
 * <sm-submit-button [submitting]="submitting()" working="Registrando…">Registrar estudiante</sm-submit-button>
 * ```
 */
@Component({
  selector: 'sm-submit-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButton, MatProgressSpinner],
  host: { '[class.full-width]': 'fullWidth()' },
  template: `
    <button mat-flat-button type="submit" [disabled]="inactive()">
      @if (submitting()) {
        <mat-progress-spinner class="spinner" mode="indeterminate" diameter="18" aria-hidden="true" />
        {{ working() }}
      } @else {
        <ng-content />
      }
    </button>
  `,
  styles: `
    // A todo el ancho de su contenedor, con el alto normal (densidad -1, §6.1): la card de acceso.
    :host(.full-width) {
      display: block;
    }

    :host(.full-width) button {
      width: 100%;
    }

    .spinner {
      display: inline-block;
      margin-inline-end: var(--sm-space-2);
      vertical-align: middle;
      --mat-progress-spinner-active-indicator-color: currentColor;
    }
  `,
})
export class SubmitButton {
  readonly submitting = input(false);
  /** El texto mientras se envía. */
  readonly working = input('Enviando…');
  /** Segundos que faltan de la espera de un `429` (de `retryCountdown`, T6). */
  readonly waitSeconds = input(0);
  /** Ocupa todo el ancho de su contenedor (las vistas de acceso, SPEC-14-apariencia). */
  readonly fullWidth = input(false, { transform: booleanAttribute });

  /** Deshabilitado por la vista, como "Cambiar" sin un destino elegido (`V-33`). */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly inactive = computed(() => this.disabled() || this.submitting() || this.waitSeconds() > 0);
}

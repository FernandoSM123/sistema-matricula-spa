import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';

/**
 * Un ícono decorativo al inicio de un campo de las vistas de acceso (SPEC-14-apariencia, decisión 6):
 * fuera del campo y pegado a su borde izquierdo, como la lupa de FilterBar al otro lado. Es del alto
 * del campo, con solo las esquinas izquierdas redondeadas, y se monta 4 px sobre las esquinas del
 * campo para que se vean como una pieza sin tocar las clases internas de Material (§10). El error del
 * campo queda debajo, sin mover el ícono.
 *
 * ```html
 * <sm-field-icon icon="mail">
 *   <mat-form-field>…</mat-form-field>
 * </sm-field-icon>
 * ```
 */
@Component({
  selector: 'sm-field-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon],
  template: `
    <span class="addon" aria-hidden="true"><mat-icon [svgIcon]="icon()" /></span>
    <div class="field"><ng-content /></div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: flex-start;
    }

    .addon {
      position: relative;
      z-index: 1;
      display: grid;
      flex: none;
      place-items: center;
      box-sizing: border-box;
      width: var(--mat-form-field-container-height, 52px);
      height: var(--mat-form-field-container-height, 52px);
      margin-inline-end: -4px;
      border: 1px solid var(--sm-control-border);
      border-radius: 4px 0 0 4px;
      background: var(--sm-secondary-soft);
      color: var(--sm-text-secondary);

      mat-icon {
        width: 24px;
        height: 24px;
      }
    }

    // Una grilla, para que el campo ocupe todo el ancho que queda.
    .field {
      display: grid;
      flex: 1;
      min-width: 0;
    }
  `,
})
export class FieldIcon {
  /** El ícono, de los registrados en `core/config/icons.ts`. */
  readonly icon = input.required<string>();
}

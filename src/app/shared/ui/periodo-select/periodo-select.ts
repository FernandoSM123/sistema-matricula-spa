import { booleanAttribute, ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import type { PeriodoResponse } from '../../../api/models';

/** El valor de "Todos los periodos", el mismo que va en la URL (`periodoId=todos`). */
export const TODOS_PERIODOS = 'todos';

/** Un periodo, todos (`'todos'`) o ninguno elegido (`null`). */
export type PeriodoValue = number | typeof TODOS_PERIODOS | null;

/**
 * El selector de periodo de la grilla semanal y de los listados de grupos (RFF-29,
 * docs/arquitectura.md §6.3): un `mat-select` con los periodos que le pasa la vista, en su orden, y
 * el vigente marcado "(vigente)". No pide nada a la API: la vista los pide y decide el valor (el
 * vigente por defecto, o "Elija un periodo" sin vigente). Con `allowAll`, ofrece primero "Todos los
 * periodos" (`V-28`, la sección "Grupos" de `V-22`).
 */
@Component({
  selector: 'sm-periodo-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatFormField, MatLabel, MatOption, MatSelect],
  template: `
    <mat-form-field>
      <mat-label>Periodo</mat-label>
      <mat-select [value]="value()" placeholder="Elija un periodo" (selectionChange)="valueChange.emit($event.value)">
        @if (allowAll()) {
          <mat-option [value]="todos">Todos los periodos</mat-option>
        }
        @for (periodo of periodos(); track periodo.id) {
          <mat-option [value]="periodo.id"
            >{{ periodo.nombre }}{{ periodo.id === vigenteId() ? ' (vigente)' : '' }}</mat-option
          >
        }
      </mat-select>
    </mat-form-field>
  `,
  styles: `
    :host {
      display: block;
    }

    mat-form-field {
      width: 100%;
    }
  `,
})
export class PeriodoSelect {
  readonly periodos = input.required<readonly PeriodoResponse[]>();
  /** El id del periodo vigente; `null` si no hay. */
  readonly vigenteId = input<number | null>(null);
  readonly value = input<PeriodoValue>(null);
  readonly allowAll = input(false, { transform: booleanAttribute });
  readonly valueChange = output<Exclude<PeriodoValue, null>>();

  protected readonly todos = TODOS_PERIODOS;
}

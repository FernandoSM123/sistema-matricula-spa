import { booleanAttribute, ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatDialogClose, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';

/**
 * El título de una ventana emergente, con la X que la cierra arriba a la derecha (COR-SPA-02 C-07).
 *
 * ```html
 * <sm-dialog-title [disabled]="submitting()">Agregar horario al grupo {{ grupo.nrc }}</sm-dialog-title>
 * ```
 *
 * - El título es el `h2` con `mat-dialog-title`: `MatDialog` lo usa para nombrar la ventana.
 * - La X ("Cerrar") cierra sin resultado, como "Cancelar". Con `disabled`, mientras la ventana trabaja,
 *   queda deshabilitada como "Cancelar".
 * - Pone `disableClose` en la ventana: solo la X y "Cancelar" (o "Cerrar") la cierran, ni Escape ni un
 *   clic fuera, para no perder lo escrito (decisión del usuario, 2026-12-11).
 */
@Component({
  selector: 'sm-dialog-title',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogClose, MatDialogTitle, MatIcon, MatIconButton, MatTooltip],
  template: `
    <h2 mat-dialog-title class="title"><ng-content /></h2>
    <button
      matIconButton
      type="button"
      class="close"
      matTooltip="Cerrar"
      aria-label="Cerrar"
      [mat-dialog-close]="undefined"
      [disabled]="disabled()"
    >
      <mat-icon svgIcon="close" aria-hidden="true" />
    </button>
  `,
  styleUrl: './dialog-title.scss',
})
export class DialogTitle {
  /** Mientras la ventana trabaja: la X no la cierra. */
  readonly disabled = input(false, { transform: booleanAttribute });

  constructor() {
    inject(MatDialogRef).disableClose = true;
  }
}

import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { MatriculaResponse } from '../../../api/models';
import { NotificationService } from '../../../shared/ui/notification-service';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { ChangeGrupoAction } from '../change-grupo-action';
import { EnrollDialog, EnrollDialogData, EnrollDialogResult } from '../enroll-dialog/enroll-dialog';
import type { MyMatriculasState } from '../my-matriculas/my-matriculas';
import { EnrollGrupo, enrollState } from './enroll-state';

/**
 * "Matricular" de un grupo para el estudiante (RFF-30), en `V-01`, `V-22` y `V-30` (decisión 1 de
 * SPEC-15-matricula): el botón, la etiqueta "Ya matriculado" o "—", según `enrollState`. El botón abre
 * `EnrollDialog`; con éxito, avisa "Matrícula registrada en el grupo 1007" (RUI-21) y abre `V-31` con
 * la matrícula nueva en el estado de la navegación, para su marca "Nueva" (supuesto 5).
 */
@Component({
  selector: 'sm-enroll-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButton, StatusBadge],
  template: `
    @switch (state()) {
      @case ('enroll') {
        @if (variant() === 'header') {
          <button mat-flat-button type="button" (click)="enroll()">Matricular</button>
        } @else {
          <button mat-stroked-button type="button" class="small" (click)="enroll()">Matricular</button>
        }
      }
      @case ('enrolled') {
        <sm-status-badge kind="marca" value="yaMatriculado" />
      }
      @default {
        @if (variant() === 'row') {
          <span>—</span>
        }
      }
    }
  `,
  styles: `
    :host {
      display: contents;
    }
    .small {
      white-space: nowrap;
    }
  `,
})
export class EnrollButton {
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly changeGrupoAction = inject(ChangeGrupoAction);

  readonly grupo = input.required<EnrollGrupo>();
  /**
   * Las matrículas activas del estudiante (de su periodo); `null` mientras no se saben. Dan "Ya
   * matriculado" y, ante el `409 RN-05`, la matrícula que se cambia de grupo (decisión 3).
   */
  readonly activas = input.required<readonly MatriculaResponse[] | null>();
  /**
   * `'row'`: en la columna "Acciones" de un listado, con "—" si no hay nada que ofrecer. `'header'`:
   * en el encabezado de `V-30`, como acción principal y sin nada si no hay que ofrecer.
   */
  readonly variant = input<'row' | 'header'>('row');

  private readonly activos = computed(() => {
    const activas = this.activas();
    return activas === null ? null : new Set(activas.map((m) => m.grupoId));
  });

  protected readonly state = computed(() => enrollState(this.grupo(), this.activos()));

  protected async enroll(): Promise<void> {
    const grupo = this.grupo();
    const ref = this.dialog.open<EnrollDialog, EnrollDialogData, EnrollDialogResult>(EnrollDialog, {
      data: { grupoId: grupo.grupoId, activas: this.activas() ?? [] },
      // "Cancelar": el grupo todavía no llegó, y la X de arriba no es el primer paso (COR-SPA-02 C-07).
      autoFocus: '.cancel',
      restoreFocus: true,
      maxWidth: '32rem',
      width: 'calc(100vw - 32px)',
    });
    const result = await firstValueFrom(ref.afterClosed());
    if (!result) return;
    let nueva: MatriculaResponse | null;
    if ('changeFrom' in result) {
      // `RN-05`: `V-33` sobre la matrícula del mismo curso, con este grupo como destino (decisión 3).
      nueva = await this.changeGrupoAction.change(result.changeFrom, result.destinoId);
    } else {
      nueva = result.matricula;
      this.notifications.success(`Matrícula registrada en el grupo ${nueva.nrc}`);
    }
    if (!nueva) return;
    const state: MyMatriculasState = { nueva: nueva.id };
    await this.router.navigate(['/mis-matriculas'], { state });
  }
}

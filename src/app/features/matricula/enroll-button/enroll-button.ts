import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { MatriculaResponse } from '../../../api/models';
import { NotificationService } from '../../../shared/ui/notification-service';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { EnrollDialog, EnrollDialogData } from '../enroll-dialog/enroll-dialog';
import type { MyMatriculasState } from '../my-matriculas/my-matriculas';
import { EnrollGrupo, enrollState } from './enroll-state';

/**
 * "Matricular" de un grupo para el estudiante (RFF-30), en `V-01`, `V-22` y `V-30` (decisión 1 de
 * SPEC-matricula): el botón, la etiqueta "Ya matriculado" o "—", según `enrollState`. El botón abre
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

  readonly grupo = input.required<EnrollGrupo>();
  /** Los ids de los grupos con matrícula activa del estudiante; `null` mientras no se saben. */
  readonly activos = input.required<ReadonlySet<number> | null>();
  /**
   * `'row'`: en la columna "Acciones" de un listado, con "—" si no hay nada que ofrecer. `'header'`:
   * en el encabezado de `V-30`, como acción principal y sin nada si no hay que ofrecer.
   */
  readonly variant = input<'row' | 'header'>('row');

  protected readonly state = computed(() => enrollState(this.grupo(), this.activos()));

  protected async enroll(): Promise<void> {
    const grupo = this.grupo();
    const ref = this.dialog.open<EnrollDialog, EnrollDialogData, MatriculaResponse>(EnrollDialog, {
      data: { grupoId: grupo.grupoId },
      autoFocus: 'first-tabbable',
      restoreFocus: true,
      maxWidth: '32rem',
      width: 'calc(100vw - 32px)',
    });
    const matricula = await firstValueFrom(ref.afterClosed());
    if (!matricula) return;
    this.notifications.success(`Matrícula registrada en el grupo ${matricula.nrc}`);
    const state: MyMatriculasState = { nueva: matricula.id };
    await this.router.navigate(['/mis-matriculas'], { state });
  }
}

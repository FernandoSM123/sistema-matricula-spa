import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { GruposApi } from '../../../api/grupos-api';
import { MeApi } from '../../../api/me-api';
import type { MatriculaResponse } from '../../../api/models';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { SmSchedulePipe } from '../../../shared/formatting/schedule-pipe';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { asApiError } from '../../../shared/ui/as-api-error';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { matriculaErrorHeading } from '../matricula-error';

/** Lo que recibe la ventana del estudiante: el grupo en que se matricula. */
export interface EnrollDialogData {
  grupoId: number;
  /**
   * Sus matrículas activas, las de "Ya matriculado": ante el `409 RN-05`, la del mismo curso y periodo
   * se ofrece para "Cambiar de grupo" (decisión 3 de SPEC-matricula).
   */
  activas?: readonly MatriculaResponse[];
}

/**
 * Con qué se cierra: la matrícula nueva, o la matrícula activa del mismo curso que se quiere cambiar
 * a este grupo (`RN-05`, decisión 3). Sin valor, se canceló.
 */
export type EnrollDialogResult = { matricula: MatriculaResponse } | { changeFrom: MatriculaResponse };

/** Rechazos de una regla o de un permiso: repetir daría lo mismo, así que "Matricular" desaparece. */
const FINAL_STATUSES = new Set([403, 404, 409]);

/**
 * `V-32` Matricular en un grupo (RFF-30), del estudiante, sobre `V-01`, `V-22` o `V-30`. Pide el grupo
 * (`GET /grupos/{id}`, supuesto 2 de SPEC-matricula) y muestra su resumen; la ventana es la
 * confirmación simple (RUI-07). "Matricular" envía `POST /me/matriculas` (la API toma al estudiante
 * de la sesión, RN-18). Los rechazos van arriba del resumen, con su título según el `code` (RUI-04);
 * con `CONCURRENCIA`, "Intentar de nuevo" vuelve a pedir el grupo. Con `RN-05`, "Cambiar de grupo" si
 * encuentra la matrícula activa del mismo curso y periodo (decisión 3). Con `201`, se cierra con la
 * matrícula nueva.
 */
@Component({
  selector: 'sm-enroll-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActionError,
    ContentState,
    ContentTemplate,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    SmLabelPipe,
    SmSchedulePipe,
    SubmitButton,
  ],
  templateUrl: './enroll-dialog.html',
  styleUrl: './enroll-dialog.scss',
})
export class EnrollDialog {
  private readonly meApi = inject(MeApi);
  private readonly dialogRef = inject<MatDialogRef<EnrollDialog, EnrollDialogResult>>(MatDialogRef);
  private readonly data = inject<EnrollDialogData>(MAT_DIALOG_DATA);

  protected readonly grupo = inject(GruposApi).getResource(() => this.data.grupoId);

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly waitSeconds = retryCountdown(this.error);
  protected readonly heading = computed(() => matriculaErrorHeading(this.error()));

  /** Después de un rechazo de una regla, solo queda cerrar (o "Intentar de nuevo" con `CONCURRENCIA`). */
  protected readonly rejected = computed(() => {
    const status = this.error()?.status;
    return status !== undefined && FINAL_STATUSES.has(status);
  });

  /**
   * Ante el `409 RN-05`, la matrícula activa del mismo curso y periodo, para "Cambiar de grupo"; si no
   * está (por ejemplo, se retiró mientras tanto), `null` y el botón no aparece.
   */
  protected readonly changeFrom = computed(() => {
    if (this.error()?.code !== 'RN-05' || !this.grupo.hasValue()) return null;
    const grupo = this.grupo.value();
    return (
      this.data.activas?.find(
        (m) => m.cursoId === grupo.cursoId && m.periodoId === grupo.periodoId && m.grupoId !== grupo.id,
      ) ?? null
    );
  });

  /** Cierra `V-32` para abrir `V-33` con este grupo como destino (decisión 3). */
  protected changeGrupo(matricula: MatriculaResponse): void {
    this.dialogRef.close({ changeFrom: matricula });
  }

  protected async submit(): Promise<void> {
    if (this.submitting() || !this.grupo.hasValue()) return;
    this.submitting.set(true);
    this.error.set(null);
    // Mientras se envía no se cierra con Escape ni con un clic fuera: la matrícula ya salió.
    this.dialogRef.disableClose = true;
    try {
      const matricula = await firstValueFrom(this.meApi.enroll(this.data.grupoId));
      this.dialogRef.close({ matricula });
    } catch (e) {
      this.error.set(asApiError(e));
    } finally {
      this.submitting.set(false);
      this.dialogRef.disableClose = false;
    }
  }

  /** `CONCURRENCIA`: vuelve a pedir el grupo para ver sus cupos actuales, con "Matricular" otra vez. */
  protected reloadGrupo(): void {
    this.error.set(null);
    this.grupo.reload();
  }
}

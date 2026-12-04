import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTimepicker, MatTimepickerInput, MatTimepickerToggle } from '@angular/material/timepicker';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { GruposApi } from '../../../api/grupos-api';
import type { DiaSemana, GrupoDetailResponse } from '../../../api/models';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { groupErrorMatcher } from '../../../shared/forms/group-error-matcher';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { endAfterStart } from '../../../shared/forms/validators';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { toApiTime } from './horario-time';

/** Los días de la semana, de lunes a domingo, como los nombra la API. */
export const DIAS: readonly DiaSemana[] = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo'];

/** Lo que recibe la ventana: el grupo al que se agrega el bloque. */
export interface HorarioDialogData {
  grupo: GrupoDetailResponse;
}

/**
 * "Agregar horario" de `V-30` (RFF-27, RF-48), del administrador: día, hora de inicio y hora de fin
 * (`mat-timepicker` cada 15 minutos, §7). RN-15 la marca en la hora de fin el validador compartido
 * `endAfterStart`. Los `409` (`RN-14`, `RN-07`, `RN-08`, `RN-06`) se muestran dentro de la ventana,
 * sin cerrarla ni perder lo elegido; un `400`, por campo. Con `201` se cierra con el detalle del
 * grupo de la respuesta, que la vista usa sin otra petición.
 */
@Component({
  selector: 'sm-horario-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActionError,
    FieldError,
    FormErrors,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    MatSuffix,
    MatTimepicker,
    MatTimepickerInput,
    MatTimepickerToggle,
    ReactiveFormsModule,
    SmLabelPipe,
    SubmitButton,
  ],
  templateUrl: './horario-dialog.html',
  styleUrl: './horario-dialog.scss',
})
export class HorarioDialog {
  private readonly gruposApi = inject(GruposApi);
  private readonly dialogRef = inject<MatDialogRef<HorarioDialog, GrupoDetailResponse>>(MatDialogRef);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly grupo = inject<HorarioDialogData>(MAT_DIALOG_DATA).grupo;

  protected readonly dias = DIAS;

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      dia: [null as DiaSemana | null, Validators.required],
      horaInicio: [null as Date | null, Validators.required],
      horaFin: [null as Date | null, Validators.required],
    },
    { validators: endAfterStart('horaInicio', 'horaFin') },
  );
  protected readonly endMatcher = groupErrorMatcher('endAfterStart');

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formErrors = signal<string[]>([]);
  protected readonly waitSeconds = retryCountdown(this.error);

  protected async submit(): Promise<void> {
    if (this.submitting()) return;
    this.formErrors.set([]);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstError(this.element);
      return;
    }
    const { dia, horaInicio, horaFin } = this.form.getRawValue();
    this.submitting.set(true);
    this.error.set(null);
    this.dialogRef.disableClose = true;
    try {
      const grupo = await firstValueFrom(
        this.gruposApi.addHorario(this.grupo.id, {
          dia,
          horaInicio: horaInicio && toApiTime(horaInicio),
          horaFin: horaFin && toApiTime(horaFin),
        }),
      );
      this.dialogRef.close(grupo);
    } catch (e) {
      // El choque nombra el NRC con que choca: se muestra arriba, sin perder lo elegido.
      const error = e as ApiError;
      this.error.set(error);
      this.formErrors.set(applyServerErrors(this.form, error));
      focusFirstError(this.element);
    } finally {
      this.submitting.set(false);
      this.dialogRef.disableClose = false;
    }
  }
}

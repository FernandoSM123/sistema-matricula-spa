import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatError, MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { AuthApi } from '../../../api/auth-api';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { Banner } from '../../../shared/ui/banner/banner';
import { ClearButton } from '../../../shared/ui/clear-button/clear-button';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { AccessCard } from '../access-card/access-card';
import { FieldIcon } from '../access-card/field-icon';

/**
 * `V-04` Olvido de contraseña (RFF-05). Con la respuesta, el formulario se reemplaza por el mensaje
 * de la API, que es siempre el mismo exista o no el correo (RN-28), y lo que el frontend agrega
 * sobre la temporal (RF-11, RN-32).
 */
@Component({
  selector: 'sm-forgot-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AccessCard,
    ActionError,
    Banner,
    ClearButton,
    FieldError,
    FieldIcon,
    FormErrors,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    MatSuffix,
    ReactiveFormsModule,
    RouterLink,
    SubmitButton,
  ],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.scss',
})
export class ForgotPassword {
  private readonly authApi = inject(AuthApi);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  protected readonly form = inject(NonNullableFormBuilder).group({
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(LIMITS.persona.correo)]],
  });

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formErrors = signal<string[]>([]);
  protected readonly waitSeconds = retryCountdown(this.error);
  /** El mensaje de la API, que reemplaza al formulario. */
  protected readonly sent = signal<string | null>(null);

  protected async submit(): Promise<void> {
    if (this.submitting()) return;
    this.formErrors.set([]);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstError(this.element);
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    try {
      const response = await firstValueFrom(this.authApi.forgotPassword(this.form.getRawValue()));
      this.sent.set(response.mensaje);
    } catch (e) {
      const error = e as ApiError;
      this.error.set(error);
      this.formErrors.set(applyServerErrors(this.form, error));
    } finally {
      this.submitting.set(false);
    }
  }
}

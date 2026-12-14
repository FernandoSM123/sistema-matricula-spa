import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAnchor } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { AuthApi } from '../../../api/auth-api';
import { SessionService } from '../../../core/session/session-service';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { fieldsMatch, passwordPolicy } from '../../../shared/forms/validators';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { Banner } from '../../../shared/ui/banner/banner';
import { PasswordField } from '../../../shared/ui/password-field/password-field';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { DEMO_NOTE } from '../demo-note';

/** Los `409` que van a un campo (RUI-04): la actual incorrecta y la nueva igual a la actual. */
const CODE_FIELDS = { 'RF-09': 'contrasenaActual', 'RN-25': 'nuevaContrasena' } as const;

/**
 * `V-07` Cambiar contraseña (RFF-09, RF-09): con la actual, quien inició sesión define una nueva. La
 * API cierra las otras sesiones de la cuenta y devuelve un par nuevo, con el que sigue esta sesión.
 * Con éxito, el formulario se reemplaza por el aviso fijo del wireframe (RN-33). Una cuenta de
 * demostración no puede cambiarla: en lugar del formulario, el aviso (RN-53, SPEC-20-modo-demo).
 */
@Component({
  selector: 'sm-change-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ActionError, Banner, FormErrors, MatAnchor, PasswordField, ReactiveFormsModule, RouterLink, SubmitButton],
  templateUrl: './change-password.html',
  styleUrl: './change-password.scss',
})
export class ChangePassword {
  private readonly authApi = inject(AuthApi);
  private readonly session = inject(SessionService);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  /** La cuenta de la sesión es de demostración (`GET /me`): la API rechazaría el cambio (RN-53). */
  protected readonly demo = computed(() => this.session.proteccion() === 'Demo');
  protected readonly demoNote = DEMO_NOTE;

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      contrasenaActual: ['', Validators.required],
      nuevaContrasena: ['', [Validators.required, Validators.maxLength(LIMITS.password.max), passwordPolicy]],
      confirmacion: ['', Validators.required],
    },
    { validators: fieldsMatch('nuevaContrasena', 'confirmacion') },
  );

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formErrors = signal<string[]>([]);
  protected readonly waitSeconds = retryCountdown(this.error);
  protected readonly changed = signal(false);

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
      const token = await firstValueFrom(this.authApi.changePassword(this.form.getRawValue()));
      void this.session.start(token);
      this.form.reset(); // §4.5: las contraseñas no quedan en el formulario.
      this.changed.set(true);
    } catch (e) {
      const error = e as ApiError;
      const inField = error.status === 409 && error.code !== undefined && error.code in CODE_FIELDS;
      this.formErrors.set(applyServerErrors(this.form, error, CODE_FIELDS));
      // Los 409 con campo ya se muestran en él; lo demás, junto a la acción (§3.5).
      this.error.set(inField ? null : error);
      focusFirstError(this.element);
    } finally {
      this.submitting.set(false);
    }
  }
}

import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { AuthApi } from '../../../api/auth-api';
import { safeReturnUrl } from '../../../core/guards/return-url';
import { SessionService } from '../../../core/session/session-service';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { fieldsMatch, passwordPolicy } from '../../../shared/forms/validators';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { Banner } from '../../../shared/ui/banner/banner';
import { NotificationService } from '../../../shared/ui/notification-service';
import { PasswordField } from '../../../shared/ui/password-field/password-field';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { navigateAfterLogin } from '../after-login-navigation';
import { AccessCard } from '../access-card/access-card';
import { FieldIcon } from '../access-card/field-icon';

/** Los `409` que van a un campo (RUI-04): la nueva igual a la temporal o a la actual. */
const CODE_FIELDS = { 'RN-25': 'nuevaContrasena' } as const;

/**
 * `V-03` Cambio obligatorio de contraseña (RFF-02, RN-24): quien ingresó con una temporal define su
 * contraseña. Con éxito, la sesión sigue con el par nuevo y abre la vista pedida o el inicio del rol,
 * como el inicio de sesión. "Cerrar sesión" está en el encabezado del marco mínimo (wireframe).
 */
@Component({
  selector: 'sm-required-password-change',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AccessCard, ActionError, Banner, FieldIcon, FormErrors, PasswordField, ReactiveFormsModule, SubmitButton],
  templateUrl: './required-password-change.html',
  styleUrl: './required-password-change.scss',
})
export class RequiredPasswordChange {
  private readonly authApi = inject(AuthApi);
  private readonly session = inject(SessionService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  private readonly volver = safeReturnUrl(inject(ActivatedRoute).snapshot.queryParamMap.get('volver'));

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      nuevaContrasena: ['', [Validators.required, Validators.maxLength(LIMITS.password.max), passwordPolicy]],
      confirmacion: ['', Validators.required],
    },
    { validators: fieldsMatch('nuevaContrasena', 'confirmacion') },
  );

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
    this.submitting.set(true);
    this.error.set(null);
    try {
      const token = await firstValueFrom(this.authApi.changeRequiredPassword(this.form.getRawValue()));
      void this.session.start(token);
      this.form.reset(); // §4.5: las contraseñas no quedan en el formulario.
      this.notifications.success('Su contraseña quedó guardada. Le enviamos un aviso a su correo.');
      await navigateAfterLogin(this.router, this.session, this.volver);
    } catch (e) {
      const error = e as ApiError;
      const inField = error.status === 409 && error.code !== undefined && error.code in CODE_FIELDS;
      this.formErrors.set(applyServerErrors(this.form, error, CODE_FIELDS));
      // El 409 RN-25 ya se muestra en su campo; lo demás, junto a la acción (§3.5).
      this.error.set(inField ? null : error);
      focusFirstError(this.element);
    } finally {
      this.submitting.set(false);
    }
  }
}

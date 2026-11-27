import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { AuthApi } from '../../../api/auth-api';
import { AFTER_LOGIN_STATE } from '../../../core/guards/after-login';
import { safeReturnUrl } from '../../../core/guards/return-url';
import { APP_PATHS, homeRoute } from '../../../core/session/home-route';
import { SessionService } from '../../../core/session/session-service';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { Banner } from '../../../shared/ui/banner/banner';
import { PasswordField } from '../../../shared/ui/password-field/password-field';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';

/** Lo que `V-05` deja en el estado de la navegación después del registro (supuesto 3 de SPEC-acceso). */
export interface LoginState {
  correo?: string;
}

/**
 * `V-02` Inicio de sesión (RFF-01). Con éxito guarda la sesión y abre el cambio obligatorio, la
 * vista pedida (`volver`, si el rol puede usarla) o la página de inicio del rol. Los errores van
 * arriba del formulario, no en un campo: el `401` no dice si el correo existe (wireframe).
 */
@Component({
  selector: 'sm-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActionError,
    Banner,
    FieldError,
    FormErrors,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    PasswordField,
    ReactiveFormsModule,
    RouterLink,
    SubmitButton,
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private readonly authApi = inject(AuthApi);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;
  /** La ruta de vuelta (§4.2): solo si es interna. */
  private readonly volver = safeReturnUrl(this.params.get('volver'));
  /** RFF-03: llegó porque la sesión terminó mientras usaba la aplicación. */
  protected readonly sessionEnded = this.params.get('aviso') === 'sesion-terminada';
  protected readonly returnsToView = this.volver !== null;

  /** El correo que deja el registro (`V-05`). Solo vive en esta navegación: al recargar se pierde. */
  private readonly state = this.router.currentNavigation()?.extras.state as LoginState | undefined;

  protected readonly form = inject(NonNullableFormBuilder).group({
    correo: [
      this.state?.correo ?? '',
      [Validators.required, Validators.email, Validators.maxLength(LIMITS.persona.correo)],
    ],
    contrasena: ['', Validators.required],
  });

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
      const token = await firstValueFrom(this.authApi.login(this.form.getRawValue()));
      // Guarda la sesión al instante; el nombre del menú llega después con GET /me.
      void this.session.start(token);
      this.form.reset();
      await this.navigateAfterLogin(token.debeCambiarContrasena);
    } catch (e) {
      const error = e as ApiError;
      this.error.set(error);
      this.formErrors.set(applyServerErrors(this.form, error));
      // La contraseña no se conserva después de un error (§4.5); el correo sí (RUI-01).
      this.form.controls.contrasena.reset();
    } finally {
      this.submitting.set(false);
    }
  }

  /** RFF-01: el cambio obligatorio, la vista pedida si el rol puede usarla, o el inicio del rol. */
  private async navigateAfterLogin(passwordChangePending: boolean): Promise<void> {
    if (passwordChangePending) {
      await this.router.navigate([APP_PATHS.passwordChange], {
        queryParams: this.volver ? { volver: this.volver } : {},
      });
    } else if (this.volver) {
      // Si el rol no puede abrirla, rolGuard lleva al inicio del rol (AFTER_LOGIN_STATE).
      await this.router.navigateByUrl(this.volver, { state: AFTER_LOGIN_STATE });
    } else {
      await this.router.navigateByUrl(homeRoute(this.session));
    }
  }
}

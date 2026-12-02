import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatDatepicker, MatDatepickerInput, MatDatepickerToggle } from '@angular/material/datepicker';
import { MatError, MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { EstudiantesApi } from '../../../api/estudiantes-api';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes-guard';
import { APP_PATHS } from '../../../core/session/home-route';
import { warnBeforeUnload } from '../../../shared/forms/before-unload';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import {
  cedula,
  fieldsMatch,
  minDate,
  notFutureDate,
  passwordPolicy,
  telefono,
} from '../../../shared/forms/validators';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { ClearButton } from '../../../shared/ui/clear-button/clear-button';
import { NotificationService } from '../../../shared/ui/notification-service';
import { PasswordField } from '../../../shared/ui/password-field/password-field';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import type { LoginState } from '../login/login';
import { toRequest } from './sign-up-request';

/**
 * `V-05` Registro de estudiante (RFF-06, RF-01): el visitante crea su cuenta, siempre con el rol
 * Estudiante, que pone la API (RN-19). Con éxito, el mensaje de la API como aviso temporal y el
 * inicio de sesión con el correo escrito (supuesto 3). Con datos sin guardar, pregunta antes de salir
 * (RUI-09).
 */
@Component({
  selector: 'sm-sign-up',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActionError,
    ClearButton,
    FieldError,
    FormErrors,
    MatButton,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    MatSuffix,
    PasswordField,
    ReactiveFormsModule,
    RouterLink,
    SubmitButton,
  ],
  templateUrl: './sign-up.html',
  styleUrl: './sign-up.scss',
})
export class SignUp implements HasUnsavedChanges {
  private readonly estudiantesApi = inject(EstudiantesApi);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  protected readonly paths = APP_PATHS;

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      cedula: ['', [Validators.required, Validators.maxLength(LIMITS.persona.cedula), cedula]],
      fechaNacimiento: [null as Date | null, [notFutureDate, minDate(LIMITS.persona.fechaMinima)]],
      nombre: ['', [Validators.required, Validators.maxLength(LIMITS.persona.nombre)]],
      apellidos: ['', [Validators.required, Validators.maxLength(LIMITS.persona.nombre)]],
      telefono: ['', [Validators.required, telefono]],
      correo: ['', [Validators.required, Validators.email, Validators.maxLength(LIMITS.persona.correo)]],
      direccion: ['', Validators.maxLength(LIMITS.persona.direccion)],
      contrasena: ['', [Validators.required, Validators.maxLength(LIMITS.password.max), passwordPolicy]],
      confirmacion: ['', Validators.required],
    },
    { validators: fieldsMatch('contrasena', 'confirmacion') },
  );

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formErrors = signal<string[]>([]);
  protected readonly waitSeconds = retryCountdown(this.error);
  /** `409 RN-21`: la cuenta ya existe; se ofrecen el inicio de sesión y la recuperación (RUI-04). */
  protected readonly accountExists = computed(() => {
    const error = this.error();
    return error?.status === 409 && error.code === 'RN-21';
  });

  constructor() {
    warnBeforeUnload(() => this.hasUnsavedChanges());
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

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
    const request = toRequest(this.form.getRawValue());
    try {
      const response = await firstValueFrom(this.estudiantesApi.signUp(request));
      // Sin cambios pendientes, para que `unsavedChangesGuard` no pregunte al salir. Las contraseñas
      // no quedan en el formulario (§4.5).
      this.form.reset();
      this.notifications.success(response.mensaje);
      const state: LoginState = { correo: request.correo };
      await this.router.navigateByUrl(APP_PATHS.login, { state });
    } catch (e) {
      const error = e as ApiError;
      this.error.set(error);
      this.formErrors.set(applyServerErrors(this.form, error));
      focusFirstError(this.element);
    } finally {
      this.submitting.set(false);
    }
  }
}

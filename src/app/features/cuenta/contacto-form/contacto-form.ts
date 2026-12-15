import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAnchor } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { MeApi } from '../../../api/me-api';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes-guard';
import { warnBeforeUnload } from '../../../shared/forms/before-unload';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { telefono } from '../../../shared/forms/validators';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { Banner } from '../../../shared/ui/banner/banner';
import { ClearButton } from '../../../shared/ui/clear-button/clear-button';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { NotificationService } from '../../../shared/ui/notification-service';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { DEMO_NOTE } from '../demo-note';
import { toForm, toRequest } from './contacto-mapping';

/**
 * `V-08` Datos de contacto (RFF-10, RF-17): el estudiante cambia su teléfono y su dirección. El
 * formulario se llena con `GET /me`; con éxito vuelve a `V-06`, que pide el perfil de nuevo
 * (decisión 2). Con cambios sin guardar, pregunta antes de salir (RUI-09). Con una cuenta de
 * demostración, el aviso en lugar del formulario (RN-53, SPEC-20-modo-demo).
 */
@Component({
  selector: 'sm-contacto-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActionError,
    Banner,
    ClearButton,
    ContentState,
    ContentTemplate,
    FieldError,
    FormErrors,
    MatAnchor,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatSuffix,
    ReactiveFormsModule,
    RouterLink,
    SubmitButton,
  ],
  templateUrl: './contacto-form.html',
  styleUrl: './contacto-form.scss',
})
export class ContactoForm implements HasUnsavedChanges {
  private readonly meApi = inject(MeApi);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  protected readonly profile = this.meApi.profileResource();
  protected readonly demoNote = DEMO_NOTE;
  protected readonly limits = LIMITS.persona;

  protected readonly form = inject(NonNullableFormBuilder).group({
    telefono: ['', [Validators.required, telefono]],
    direccion: ['', Validators.maxLength(LIMITS.persona.direccion)],
  });

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formErrors = signal<string[]>([]);
  protected readonly waitSeconds = retryCountdown(this.error);

  constructor() {
    warnBeforeUnload(() => this.hasUnsavedChanges());
    // Llena el formulario cuando llega el perfil, sin pisar lo que el usuario ya cambió.
    effect(() => {
      if (!this.profile.hasValue()) return;
      const value = toForm(this.profile.value());
      untracked(() => {
        if (this.form.pristine) this.form.reset(value);
      });
    });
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
    try {
      await firstValueFrom(this.meApi.updateContacto(toRequest(this.form.getRawValue())));
      this.form.markAsPristine();
      this.notifications.success('Datos de contacto actualizados');
      await this.router.navigateByUrl('/mi-perfil');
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

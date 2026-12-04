import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { AulasApi } from '../../../api/aulas-api';
import type { AulaResponse, CreateAulaRequest } from '../../../api/models';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes-guard';
import { warnBeforeUnload } from '../../../shared/forms/before-unload';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { greaterThan, integer } from '../../../shared/forms/validators';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { ClearButton } from '../../../shared/ui/clear-button/clear-button';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { NotificationService } from '../../../shared/ui/notification-service';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { toId } from '../../route-id';
import { uppercase } from '../../uppercase';

/** Los valores del formulario. La capacidad queda `null` mientras el campo está vacío. */
export interface AulaFormValue {
  codigo: string;
  capacidad: number | null;
  ubicacion: string;
}

/** Del aula al formulario de edición. */
export function toAulaForm(aula: AulaResponse): AulaFormValue {
  return { codigo: aula.codigo, capacidad: aula.capacidad, ubicacion: aula.ubicacion ?? '' };
}

/**
 * Del formulario (ya válido) al cuerpo de `POST` y `PUT /aulas`: sin espacios en los extremos, el
 * código en mayúsculas y la ubicación vacía como `null`.
 */
export function toAulaRequest(value: AulaFormValue): CreateAulaRequest {
  return {
    codigo: value.codigo.trim().toLocaleUpperCase('es-CR'),
    capacidad: Number(value.capacidad),
    ubicacion: value.ubicacion.trim() || null,
  };
}

/**
 * `V-26` Formulario de aula (RFF-21), del administrador: registrar (`/aulas/nueva`) y editar
 * (`/aulas/:id/editar`). Con éxito abre el detalle (`V-27`) con su aviso. Con `409 RN-39` (el
 * código es de un aula inactiva) ofrece reactivarla; con `409 RN-09` (la capacidad es menor que el
 * cupo de un grupo del aula) muestra el mensaje. Con cambios sin guardar, pregunta antes de salir
 * (RUI-09).
 */
@Component({
  selector: 'sm-aula-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActionError,
    ClearButton,
    ContentState,
    ContentTemplate,
    FieldError,
    FormErrors,
    MatAnchor,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatSuffix,
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    SubmitButton,
  ],
  templateUrl: './aula-form.html',
  styleUrl: './aula-form.scss',
})
export class AulaForm implements HasUnsavedChanges {
  private readonly aulasApi = inject(AulasApi);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  /** El `:id` de `/aulas/:id/editar`; sin él, registro. */
  readonly id = input<string>();

  protected readonly editing = computed(() => this.id() !== undefined);
  protected readonly aulaId = computed(() => toId(this.id()));
  protected readonly aula = this.aulasApi.getResource(() => (this.editing() ? this.aulaId() : null));

  protected readonly limits = LIMITS.aula;
  protected readonly uppercase = uppercase;

  protected readonly form = inject(NonNullableFormBuilder).group({
    codigo: ['', [Validators.required, Validators.maxLength(LIMITS.aula.codigo)]],
    capacidad: [null as number | null, [Validators.required, integer, greaterThan(0)]],
    ubicacion: ['', Validators.maxLength(LIMITS.aula.ubicacion)],
  });

  protected readonly submitting = signal(false);
  protected readonly reactivating = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formErrors = signal<string[]>([]);
  protected readonly waitSeconds = retryCountdown(this.error);

  /** El id del aula inactiva de `409 RN-39` (RUI-04), para "Reactivar aula". */
  protected readonly inactiveId = computed(() => {
    const error = this.error();
    const id = error?.code === 'RN-39' ? error.data['aulaId'] : undefined;
    return typeof id === 'number' ? id : null;
  });

  /** "Cancelar": al detalle si se edita, al listado si se registra. */
  protected readonly cancelLink = computed(() => (this.editing() ? ['/aulas', this.id()] : ['/aulas']));

  constructor() {
    warnBeforeUnload(() => this.hasUnsavedChanges());
    // Llena el formulario cuando llega el aula, sin pisar lo que el usuario ya cambió.
    effect(() => {
      if (!this.aula.hasValue()) return;
      const value = toAulaForm(this.aula.value());
      untracked(() => {
        if (this.form.pristine) this.form.reset(value);
      });
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected async submit(): Promise<void> {
    if (this.submitting() || this.reactivating()) return;
    this.formErrors.set([]);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstError(this.element);
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    const body = toAulaRequest(this.form.getRawValue());
    const id = this.aulaId();
    try {
      const aula = await firstValueFrom(
        this.editing() && id !== null ? this.aulasApi.update(id, body) : this.aulasApi.create(body),
      );
      await this.leave(aula.id, this.editing() ? 'Cambios guardados' : 'Aula registrada');
    } catch (e) {
      const error = e as ApiError;
      this.error.set(error);
      this.formErrors.set(applyServerErrors(this.form, error));
      focusFirstError(this.element);
    } finally {
      this.submitting.set(false);
    }
  }

  /** "Reactivar aula" de `409 RN-39`: reactiva la inactiva, con sus datos anteriores (RUI-04). */
  protected async reactivate(id: number): Promise<void> {
    if (this.reactivating()) return;
    this.reactivating.set(true);
    try {
      await firstValueFrom(this.aulasApi.reactivate(id), { defaultValue: undefined });
      await this.leave(id, 'Aula reactivada');
    } catch (e) {
      this.error.set(e as ApiError);
    } finally {
      this.reactivating.set(false);
    }
  }

  /** Abre el detalle con el aviso, sin preguntar por los cambios: ya se guardaron o se descartan. */
  private async leave(id: number, message: string): Promise<void> {
    this.form.markAsPristine();
    this.notifications.success(message);
    await this.router.navigate(['/aulas', id]);
  }
}

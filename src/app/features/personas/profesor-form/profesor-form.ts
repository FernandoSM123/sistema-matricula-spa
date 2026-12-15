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
import { MatDatepicker, MatDatepickerInput, MatDatepickerToggle } from '@angular/material/datepicker';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { format, parse } from 'date-fns';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { ProfesoresApi } from '../../../api/profesores-api';
import type { CreateProfesorRequest, ProfesorResponse } from '../../../api/models';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes-guard';
import { SessionService } from '../../../core/session/session-service';
import { warnBeforeUnload } from '../../../shared/forms/before-unload';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { cedula, minDate, telefono } from '../../../shared/forms/validators';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { Banner } from '../../../shared/ui/banner/banner';
import { ClearButton } from '../../../shared/ui/clear-button/clear-button';
import { ConfirmService } from '../../../shared/ui/confirm-service';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { NotificationService } from '../../../shared/ui/notification-service';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { toId } from '../../route-id';
import { confirmCorreoChange, correoChanged } from '../correo-change';
import type { PersonaDetailState } from '../persona-detail-state';
import { nombreCompleto } from '../persona-name';
import { protectedNote } from '../protected-note';

/** Los valores del formulario: la fecha es el `Date` del selector (medianoche local), o `null`. */
export interface ProfesorFormValue {
  cedula: string;
  nombre: string;
  apellidos: string;
  telefono: string;
  correo: string;
  especialidad: string;
  fechaContratacion: Date | null;
}

const DATE_ONLY = 'yyyy-MM-dd';

/**
 * Del profesor al formulario de edición. La fecha `'yyyy-MM-dd'` se lee con sus partes, a
 * medianoche local, nunca con `new Date('yyyy-MM-dd')`, que la toma como UTC (§7.2).
 */
export function toProfesorForm(profesor: ProfesorResponse): ProfesorFormValue {
  return {
    cedula: profesor.cedula,
    nombre: profesor.nombre,
    apellidos: profesor.apellidos,
    telefono: profesor.telefono,
    correo: profesor.correo,
    especialidad: profesor.especialidad ?? '',
    fechaContratacion: profesor.fechaContratacion
      ? parse(profesor.fechaContratacion, DATE_ONLY, new Date(2000, 0, 1))
      : null,
  };
}

/**
 * Del formulario (ya válido) al cuerpo de `POST` y `PUT /profesores` (§5.1): sin espacios en los
 * extremos, los opcionales vacíos como `null` y la fecha como `'yyyy-MM-dd'` con sus campos locales,
 * sin pasar por UTC (§7.2).
 */
export function toProfesorRequest(value: ProfesorFormValue): CreateProfesorRequest {
  const especialidad = value.especialidad.trim();
  return {
    cedula: value.cedula.trim(),
    nombre: value.nombre.trim(),
    apellidos: value.apellidos.trim(),
    telefono: value.telefono.trim(),
    correo: value.correo.trim(),
    especialidad: especialidad === '' ? null : especialidad,
    fechaContratacion: value.fechaContratacion ? format(value.fechaContratacion, DATE_ONLY) : null,
  };
}

/**
 * `V-18` Formulario de profesor (RFF-12, RFF-13), del administrador: registrar
 * (`/profesores/nuevo`) y editar (`/profesores/:id/editar`). Al registrar, la API genera la
 * contraseña temporal y la envía; si no pudo enviarla, el detalle muestra el aviso fijo (supuesto 4).
 * Al editar, un cambio de correo se confirma antes de guardar. Como `V-15`, con la especialidad y la
 * fecha de contratación, que puede ser futura (supuesto 7). Con cambios sin guardar, pregunta
 * antes de salir (RUI-09).
 */
@Component({
  selector: 'sm-profesor-form',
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
    MatButton,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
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
  templateUrl: './profesor-form.html',
  styleUrl: './profesor-form.scss',
})
export class ProfesorForm implements HasUnsavedChanges {
  private readonly profesoresApi = inject(ProfesoresApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  /** El `:id` de `/profesores/:id/editar`; sin él, registro. */
  readonly id = input<string>();

  protected readonly editing = computed(() => this.id() !== undefined);
  protected readonly profesorId = computed(() => toId(this.id()));
  protected readonly profesor = this.profesoresApi.getResource(() => (this.editing() ? this.profesorId() : null));

  /**
   * La nota de una cuenta protegida (RN-53, SPEC-20-modo-demo): en su lugar no se muestra el formulario,
   * que la API rechazaría con `409 RN-53`. `null` en el registro.
   */
  protected readonly protectedNote = computed(() => {
    if (!this.editing() || !this.profesor.hasValue()) return null;
    const profesor = this.profesor.value();
    return this.session.canChange(profesor) ? null : protectedNote(profesor.proteccion);
  });

  protected readonly form = inject(NonNullableFormBuilder).group({
    cedula: ['', [Validators.required, Validators.maxLength(LIMITS.persona.cedula), cedula]],
    telefono: ['', [Validators.required, telefono]],
    nombre: ['', [Validators.required, Validators.maxLength(LIMITS.persona.nombre)]],
    apellidos: ['', [Validators.required, Validators.maxLength(LIMITS.persona.nombre)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(LIMITS.persona.correo)]],
    especialidad: ['', Validators.maxLength(LIMITS.persona.especialidad)],
    // Puede ser futura: un profesor contratado que todavía no empieza (supuesto 7).
    fechaContratacion: [null as Date | null, minDate(LIMITS.persona.fechaMinima)],
  });

  protected readonly submitting = signal(false);
  protected readonly reactivating = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formErrors = signal<string[]>([]);
  protected readonly waitSeconds = retryCountdown(this.error);

  /** El id del profesor inactivo de `409 RN-39` (RUI-04), para "Reactivar profesor". */
  protected readonly inactiveId = computed(() => {
    const error = this.error();
    const id = error?.code === 'RN-39' ? error.data['profesorId'] : undefined;
    return typeof id === 'number' ? id : null;
  });

  /** "Cancelar": al detalle si se edita, al listado si se registra. */
  protected readonly cancelLink = computed(() => (this.editing() ? ['/profesores', this.id()] : ['/profesores']));

  constructor() {
    warnBeforeUnload(() => this.hasUnsavedChanges());
    // Llena el formulario cuando llega el profesor, sin pisar lo que el usuario ya cambió.
    effect(() => {
      if (!this.profesor.hasValue()) return;
      const value = toProfesorForm(this.profesor.value());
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
    const body = toProfesorRequest(this.form.getRawValue());
    const id = this.profesorId();
    const saved = this.editing() && this.profesor.hasValue() ? this.profesor.value() : null;
    this.submitting.set(true);
    this.error.set(null);
    try {
      if (saved !== null && id !== null) {
        // RFF-13: el correo es con el que inicia sesión; cambiarlo se confirma antes.
        if (
          correoChanged(saved.correo, body.correo) &&
          !(await confirmCorreoChange(this.confirmService, nombreCompleto(saved), saved.correo, body.correo))
        ) {
          return;
        }
        await firstValueFrom(this.profesoresApi.update(id, body));
        await this.leave(id, 'Cambios guardados');
      } else {
        const { profesor, correoEnviado } = await firstValueFrom(this.profesoresApi.create(body));
        await this.leave(profesor.id, 'Profesor registrado', correoEnviado ? undefined : { correoNoEnviado: true });
      }
    } catch (e) {
      const error = e as ApiError;
      this.error.set(error);
      this.formErrors.set(applyServerErrors(this.form, error));
      focusFirstError(this.element);
    } finally {
      this.submitting.set(false);
    }
  }

  /** "Reactivar profesor" de `409 RN-39`: reactiva el inactivo, con sus datos anteriores (RUI-04). */
  protected async reactivate(id: number): Promise<void> {
    if (this.reactivating()) return;
    this.reactivating.set(true);
    try {
      await firstValueFrom(this.profesoresApi.reactivate(id), { defaultValue: undefined });
      await this.leave(id, 'Profesor reactivado');
    } catch (e) {
      this.error.set(e as ApiError);
    } finally {
      this.reactivating.set(false);
    }
  }

  /** Abre el detalle con el aviso, sin preguntar por los cambios: ya se guardaron o se descartan. */
  private async leave(id: number, message: string, state?: PersonaDetailState): Promise<void> {
    this.form.markAsPristine();
    this.notifications.success(message);
    await this.router.navigate(['/profesores', id], { state });
  }
}

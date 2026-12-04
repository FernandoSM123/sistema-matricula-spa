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
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatDatepicker, MatDatepickerInput, MatDatepickerToggle } from '@angular/material/datepicker';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { format, parse } from 'date-fns';
import { firstValueFrom, map } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import type { CreatePeriodoRequest, PeriodoResponse } from '../../../api/models';
import { PeriodosApi } from '../../../api/periodos-api';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes-guard';
import { warnBeforeUnload } from '../../../shared/forms/before-unload';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { errorMessage } from '../../../shared/forms/messages';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { ClearButton } from '../../../shared/ui/clear-button/clear-button';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { NotificationService } from '../../../shared/ui/notification-service';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import type { PeriodoListState } from '../periodo-list/periodo-list';
import { toId } from '../../route-id';
import { uppercase } from '../../uppercase';
import { periodoDateError, periodoDates, periodoDatesMatcher } from './periodo-dates';

/** Los valores del formulario: las fechas son el `Date` del selector (medianoche local), o `null`. */
export interface PeriodoFormValue {
  nombre: string;
  inicioMatricula: Date | null;
  finMatricula: Date | null;
  inicioClases: Date | null;
  finClases: Date | null;
  fechaLimiteRetiro: Date | null;
}

const DATE_ONLY = 'yyyy-MM-dd';

/** Los campos en el orden del formulario, para llevar el foco al primero con error (§5.4). */
const FIELDS = ['nombre', 'inicioMatricula', 'finMatricula', 'inicioClases', 'finClases', 'fechaLimiteRetiro'] as const;

/**
 * Del periodo al formulario de edición. Cada `'yyyy-MM-dd'` se lee con sus partes, a medianoche
 * local, nunca con `new Date('yyyy-MM-dd')`, que la toma como UTC y en Costa Rica da el día anterior
 * (§7.2).
 */
export function toPeriodoForm(periodo: PeriodoResponse): PeriodoFormValue {
  const date = (value: string) => parse(value, DATE_ONLY, new Date(2000, 0, 1));
  return {
    nombre: periodo.nombre,
    inicioMatricula: date(periodo.inicioMatricula),
    finMatricula: date(periodo.finMatricula),
    inicioClases: date(periodo.inicioClases),
    finClases: date(periodo.finClases),
    fechaLimiteRetiro: date(periodo.fechaLimiteRetiro),
  };
}

/**
 * Del formulario (ya válido) al cuerpo de `POST` y `PUT /periodos`: el nombre sin espacios en los
 * extremos y en mayúsculas, y cada fecha como `'yyyy-MM-dd'` con sus campos locales, sin pasar por
 * UTC (§7.2).
 */
export function toPeriodoRequest(value: PeriodoFormValue): CreatePeriodoRequest {
  const date = (value: Date | null) => (value ? format(value, DATE_ONLY) : null);
  return {
    nombre: value.nombre.trim().toLocaleUpperCase('es-CR'),
    inicioMatricula: date(value.inicioMatricula),
    finMatricula: date(value.finMatricula),
    inicioClases: date(value.inicioClases),
    finClases: date(value.finClases),
    fechaLimiteRetiro: date(value.fechaLimiteRetiro),
  };
}

/**
 * `V-24` Formulario de periodo (RFF-21), del administrador: registrar (`/periodos/nuevo`) y editar
 * (`/periodos/:id/editar`). Las cinco fechas, agrupadas en matrícula, clases y retiro, con las
 * condiciones de RN-16 (`periodoDates`). Con éxito vuelve a `V-23`, que no tiene detalle: al
 * registrar, con "Nuevo" en el periodo (supuesto 7). Con cambios sin guardar, pregunta antes de
 * salir (RUI-09).
 */
@Component({
  selector: 'sm-periodo-form',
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
  templateUrl: './periodo-form.html',
  styleUrl: './periodo-form.scss',
})
export class PeriodoForm implements HasUnsavedChanges {
  private readonly periodosApi = inject(PeriodosApi);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  /** El `:id` de `/periodos/:id/editar`; sin él, registro. */
  readonly id = input<string>();

  protected readonly editing = computed(() => this.id() !== undefined);
  protected readonly periodoId = computed(() => toId(this.id()));
  protected readonly periodo = this.periodosApi.getResource(() => (this.editing() ? this.periodoId() : null));

  /** "Editar periodo 2026-III", con el nombre guardado, no el que se está escribiendo. */
  protected readonly heading = computed(() => {
    if (!this.editing()) return 'Registrar periodo';
    return this.periodo.hasValue() ? `Editar periodo ${this.periodo.value().nombre}` : 'Editar periodo';
  });

  protected readonly uppercase = uppercase;

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      nombre: ['', [Validators.required, Validators.maxLength(LIMITS.periodo.nombre)]],
      inicioMatricula: [null as Date | null, Validators.required],
      finMatricula: [null as Date | null, Validators.required],
      inicioClases: [null as Date | null, Validators.required],
      finClases: [null as Date | null, Validators.required],
      fechaLimiteRetiro: [null as Date | null, Validators.required],
    },
    { validators: periodoDates },
  );

  protected readonly matchers = {
    inicioMatricula: periodoDatesMatcher('inicioMatricula'),
    finMatricula: periodoDatesMatcher('finMatricula'),
    inicioClases: periodoDatesMatcher('inicioClases'),
    finClases: periodoDatesMatcher('finClases'),
    fechaLimiteRetiro: periodoDatesMatcher('fechaLimiteRetiro'),
  };

  /** Cambia con cada evento del formulario, también los del calendario, que no pasan por esta vista. */
  private readonly formChanges = toSignal(this.form.events.pipe(map(() => ({}))), { initialValue: {} });

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formErrors = signal<string[]>([]);
  protected readonly waitSeconds = retryCountdown(this.error);

  constructor() {
    warnBeforeUnload(() => this.hasUnsavedChanges());
    // Llena el formulario cuando llega el periodo, sin pisar lo que el usuario ya cambió.
    effect(() => {
      if (!this.periodo.hasValue()) return;
      const value = toPeriodoForm(this.periodo.value());
      untracked(() => {
        if (this.form.pristine) this.form.reset(value);
      });
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  /**
   * El mensaje de una fecha que no muestra `FieldError`: la que no se pudo leer (con `required`
   * delante, diría "Indique…" aunque haya texto) y la que marca RN-16, si no tiene un error propio.
   */
  protected dateError(field: keyof typeof this.matchers): string | null {
    this.formChanges();
    const control = this.form.controls[field];
    if (control.hasError('matDatepickerParse')) {
      return errorMessage({ matDatepickerParse: control.getError('matDatepickerParse') });
    }
    if (control.errors !== null) return null;
    return periodoDateError(this.form, field);
  }

  protected async submit(): Promise<void> {
    if (this.submitting()) return;
    this.formErrors.set([]);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstError();
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    const body = toPeriodoRequest(this.form.getRawValue());
    const id = this.periodoId();
    try {
      if (this.editing() && id !== null) {
        await firstValueFrom(this.periodosApi.update(id, body));
        await this.leave('Cambios guardados');
      } else {
        const periodo = await firstValueFrom(this.periodosApi.create(body));
        await this.leave('Periodo registrado', { nuevo: periodo.id });
      }
    } catch (e) {
      const error = e as ApiError;
      this.error.set(error);
      this.formErrors.set(applyServerErrors(this.form, error));
      this.focusFirstError();
    } finally {
      this.submitting.set(false);
    }
  }

  /**
   * Lleva el foco al primer campo con error, como `focusFirstError` (§5.4), contando las fechas que
   * marca RN-16: su error está en el grupo, y el campo no lleva `ng-invalid`.
   */
  private focusFirstError(): void {
    const first = FIELDS.find((name) => this.form.controls[name].invalid || periodoDateError(this.form, name) !== null);
    if (first === undefined) return;
    this.element.querySelector<HTMLElement>(`[formcontrolname="${first}"]`)?.focus();
  }

  /** Vuelve al listado con el aviso, sin preguntar por los cambios: ya se guardaron. */
  private async leave(message: string, state?: PeriodoListState): Promise<void> {
    this.form.markAsPristine();
    this.notifications.success(message);
    await this.router.navigate(['/periodos'], { state });
  }
}

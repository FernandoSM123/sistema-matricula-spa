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
import { MatError, MatFormField, MatHint, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { CursosApi } from '../../../api/cursos-api';
import type { CreateCursoRequest, CursoResponse, NivelCurso } from '../../../api/models';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes-guard';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { warnBeforeUnload } from '../../../shared/forms/before-unload';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { decimalDigits, greaterThan, integer } from '../../../shared/forms/validators';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { ClearButton } from '../../../shared/ui/clear-button/clear-button';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { NotificationService } from '../../../shared/ui/notification-service';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { NIVELES } from '../curso-list/curso-params';
import { toId } from '../../route-id';
import { uppercase } from '../../uppercase';

/** El costo: un `decimal(10, 2)` del backend (`CursoRules.Costo`). */
const COSTO_DIGITS = { integers: 8, decimals: 2 } as const;

/** Los valores del formulario. Los números quedan `null` mientras el campo está vacío. */
export interface CursoFormValue {
  codigo: string;
  nivel: NivelCurso | null;
  nombre: string;
  duracionHoras: number | null;
  costo: number | null;
  descripcion: string;
}

/** Del curso al formulario de edición. */
export function toCursoForm(curso: CursoResponse): CursoFormValue {
  return {
    codigo: curso.codigo,
    nivel: curso.nivel,
    nombre: curso.nombre,
    duracionHoras: curso.duracionHoras,
    costo: curso.costo,
    descripcion: curso.descripcion ?? '',
  };
}

/**
 * Del formulario (ya válido) al cuerpo de `POST` y `PUT /cursos`: sin espacios en los extremos, el
 * código en mayúsculas y la descripción vacía como `null`.
 */
export function toCursoRequest(value: CursoFormValue): CreateCursoRequest {
  return {
    codigo: value.codigo.trim().toLocaleUpperCase('es-CR'),
    nombre: value.nombre.trim(),
    descripcion: value.descripcion.trim() || null,
    duracionHoras: Number(value.duracionHoras),
    costo: value.costo,
    nivel: value.nivel,
  };
}

/**
 * `V-21` Formulario de curso (RFF-19), del administrador: registrar (`/cursos/nuevo`) y editar
 * (`/cursos/:id/editar`). Con éxito abre el detalle (`V-22`) con su aviso. Con `409 RN-39` (el
 * código es de un curso inactivo) ofrece reactivarlo. Con cambios sin guardar, pregunta antes de
 * salir (RUI-09).
 */
@Component({
  selector: 'sm-curso-form',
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
    MatOption,
    MatPrefix,
    MatSelect,
    MatSuffix,
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    SmLabelPipe,
    SubmitButton,
  ],
  templateUrl: './curso-form.html',
  styleUrl: './curso-form.scss',
})
export class CursoForm implements HasUnsavedChanges {
  private readonly cursosApi = inject(CursosApi);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  /** El `:id` de `/cursos/:id/editar`; sin él, registro. */
  readonly id = input<string>();

  protected readonly editing = computed(() => this.id() !== undefined);
  protected readonly cursoId = computed(() => toId(this.id()));
  protected readonly curso = this.cursosApi.getResource(() => (this.editing() ? this.cursoId() : null));

  protected readonly niveles = NIVELES;
  protected readonly limits = LIMITS.curso;
  protected readonly uppercase = uppercase;

  protected readonly form = inject(NonNullableFormBuilder).group({
    codigo: ['', [Validators.required, Validators.maxLength(LIMITS.curso.codigo)]],
    nivel: [null as NivelCurso | null, Validators.required],
    nombre: ['', [Validators.required, Validators.maxLength(LIMITS.curso.nombre)]],
    duracionHoras: [null as number | null, [Validators.required, integer, greaterThan(0)]],
    costo: [
      null as number | null,
      [Validators.required, Validators.min(0), decimalDigits(COSTO_DIGITS.integers, COSTO_DIGITS.decimals)],
    ],
    descripcion: ['', Validators.maxLength(LIMITS.curso.descripcion)],
  });

  protected readonly submitting = signal(false);
  protected readonly reactivating = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formErrors = signal<string[]>([]);
  protected readonly waitSeconds = retryCountdown(this.error);

  /** El id del curso inactivo de `409 RN-39` (RUI-04), para "Reactivar curso". */
  protected readonly inactiveId = computed(() => {
    const error = this.error();
    const id = error?.code === 'RN-39' ? error.data['cursoId'] : undefined;
    return typeof id === 'number' ? id : null;
  });

  /** "Cancelar": al detalle si se edita, al listado si se registra. */
  protected readonly cancelLink = computed(() => (this.editing() ? ['/cursos', this.id()] : ['/cursos']));

  constructor() {
    warnBeforeUnload(() => this.hasUnsavedChanges());
    // Llena el formulario cuando llega el curso, sin pisar lo que el usuario ya cambió.
    effect(() => {
      if (!this.curso.hasValue()) return;
      const value = toCursoForm(this.curso.value());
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
    const body = toCursoRequest(this.form.getRawValue());
    const id = this.cursoId();
    try {
      const curso = await firstValueFrom(
        this.editing() && id !== null ? this.cursosApi.update(id, body) : this.cursosApi.create(body),
      );
      await this.leave(curso.id, this.editing() ? 'Cambios guardados' : 'Curso registrado');
    } catch (e) {
      const error = e as ApiError;
      this.error.set(error);
      this.formErrors.set(applyServerErrors(this.form, error));
      focusFirstError(this.element);
    } finally {
      this.submitting.set(false);
    }
  }

  /** "Reactivar curso" de `409 RN-39`: reactiva el inactivo, con sus datos anteriores (RUI-04). */
  protected async reactivate(id: number): Promise<void> {
    if (this.reactivating()) return;
    this.reactivating.set(true);
    try {
      await firstValueFrom(this.cursosApi.reactivate(id), { defaultValue: undefined });
      await this.leave(id, 'Curso reactivado');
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
    await this.router.navigate(['/cursos', id]);
  }
}

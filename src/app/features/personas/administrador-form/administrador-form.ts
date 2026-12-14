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
import { AdministradoresApi } from '../../../api/administradores-api';
import type { ApiError } from '../../../api/api-error';
import type { AdministradorResponse, CreateAdministradorRequest } from '../../../api/models';
import { UsuariosApi } from '../../../api/usuarios-api';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes-guard';
import { SessionService } from '../../../core/session/session-service';
import { warnBeforeUnload } from '../../../shared/forms/before-unload';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { cedula, telefono } from '../../../shared/forms/validators';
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

/** Los valores del formulario: los cinco campos comunes, todos obligatorios. */
export interface AdministradorFormValue {
  cedula: string;
  nombre: string;
  apellidos: string;
  telefono: string;
  correo: string;
}

/** Del administrador al formulario de edición. */
export function toAdministradorForm(administrador: AdministradorResponse): AdministradorFormValue {
  return {
    cedula: administrador.cedula,
    nombre: administrador.nombre,
    apellidos: administrador.apellidos,
    telefono: administrador.telefono,
    correo: administrador.correo,
  };
}

/** Del formulario (ya válido) al cuerpo de `POST` y `PUT /administradores` (§5.1): sin espacios en los extremos. */
export function toAdministradorRequest(value: AdministradorFormValue): CreateAdministradorRequest {
  return {
    cedula: value.cedula.trim(),
    nombre: value.nombre.trim(),
    apellidos: value.apellidos.trim(),
    telefono: value.telefono.trim(),
    correo: value.correo.trim(),
  };
}

/**
 * `V-12` Formulario de administrador (RFF-12, RFF-13), del administrador: registrar
 * (`/administradores/nuevo`) y editar (`/administradores/:id/editar`). Con el registro propio es
 * "Editar mis datos" (RFF-08, supuesto 2): las migas, "Cancelar" y "Guardar cambios" vuelven a Mi
 * perfil (`V-06`), y el nombre nuevo pasa al menú de la cuenta. `409 RN-39` reactiva por la cuenta
 * (`usuarioId`) y abre `V-11` filtrado por la cédula, porque la respuesta no trae el id del
 * administrador. Con cambios sin guardar, pregunta antes de salir (RUI-09).
 */
@Component({
  selector: 'sm-administrador-form',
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
  templateUrl: './administrador-form.html',
  styleUrl: './administrador-form.scss',
})
export class AdministradorForm implements HasUnsavedChanges {
  private readonly administradoresApi = inject(AdministradoresApi);
  private readonly usuariosApi = inject(UsuariosApi);
  private readonly session = inject(SessionService);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  /** El `:id` de `/administradores/:id/editar`; sin él, registro. */
  readonly id = input<string>();

  protected readonly editing = computed(() => this.id() !== undefined);
  protected readonly administradorId = computed(() => toId(this.id()));
  protected readonly administrador = this.administradoresApi.getResource(() =>
    this.editing() ? this.administradorId() : null,
  );

  /** "Editar mis datos": el registro es el de la sesión (por su `personaId`, desde antes de cargarlo). */
  protected readonly self = computed(() => {
    const id = this.administradorId();
    return this.editing() && id !== null && id === this.session.personaId();
  });

  /**
   * La nota de una cuenta protegida que la sesión no puede cambiar (RN-53, SPEC-20-modo-demo): en su
   * lugar no se muestra el formulario, que la API rechazaría con `409 RN-53`. `null` en el registro.
   */
  protected readonly protectedNote = computed(() => {
    if (!this.editing() || !this.administrador.hasValue()) return null;
    const administrador = this.administrador.value();
    return this.session.canChange(administrador) ? null : protectedNote(administrador.proteccion);
  });

  protected readonly form = inject(NonNullableFormBuilder).group({
    cedula: ['', [Validators.required, Validators.maxLength(LIMITS.persona.cedula), cedula]],
    telefono: ['', [Validators.required, telefono]],
    nombre: ['', [Validators.required, Validators.maxLength(LIMITS.persona.nombre)]],
    apellidos: ['', [Validators.required, Validators.maxLength(LIMITS.persona.nombre)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(LIMITS.persona.correo)]],
  });

  protected readonly submitting = signal(false);
  protected readonly reactivating = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formErrors = signal<string[]>([]);
  protected readonly waitSeconds = retryCountdown(this.error);

  /** La cuenta del administrador inactivo de `409 RN-39` (RUI-04), para "Reactivar administrador". */
  protected readonly inactiveUsuarioId = computed(() => {
    const error = this.error();
    const id = error?.code === 'RN-39' ? error.data['usuarioId'] : undefined;
    return typeof id === 'number' ? id : null;
  });

  /** A dónde vuelven "Cancelar" y "Guardar cambios": Mi perfil, el detalle o el listado. */
  protected readonly backLink = computed(() =>
    this.self() ? ['/mi-perfil'] : this.editing() ? ['/administradores', this.id()] : ['/administradores'],
  );

  constructor() {
    warnBeforeUnload(() => this.hasUnsavedChanges());
    // Llena el formulario cuando llega el administrador, sin pisar lo que el usuario ya cambió.
    effect(() => {
      if (!this.administrador.hasValue()) return;
      const value = toAdministradorForm(this.administrador.value());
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
    const body = toAdministradorRequest(this.form.getRawValue());
    const id = this.administradorId();
    const saved = this.editing() && this.administrador.hasValue() ? this.administrador.value() : null;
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
        const updated = await firstValueFrom(this.administradoresApi.update(id, body));
        // RFF-08: el menú de la cuenta muestra el nombre nuevo.
        if (this.self()) this.session.updateNombre(nombreCompleto(updated));
        await this.leave(this.backLink(), 'Cambios guardados');
      } else {
        const { administrador, correoEnviado } = await firstValueFrom(this.administradoresApi.create(body));
        await this.leave(
          ['/administradores', administrador.id],
          'Administrador registrado',
          correoEnviado ? undefined : { correoNoEnviado: true },
        );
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

  /**
   * "Reactivar administrador" de `409 RN-39`: reactiva la cuenta, con sus datos anteriores (RUI-04),
   * y abre `V-11` filtrado por la cédula, porque la respuesta solo trae el `usuarioId`.
   */
  protected async reactivate(usuarioId: number): Promise<void> {
    if (this.reactivating()) return;
    const search = this.form.controls.cedula.value.trim();
    this.reactivating.set(true);
    try {
      await firstValueFrom(this.usuariosApi.reactivate(usuarioId), { defaultValue: undefined });
      this.form.markAsPristine();
      this.notifications.success('Administrador reactivado');
      await this.router.navigate(['/administradores'], { queryParams: { search } });
    } catch (e) {
      this.error.set(e as ApiError);
    } finally {
      this.reactivating.set(false);
    }
  }

  /** Sale con el aviso, sin preguntar por los cambios: ya se guardaron o se descartan. */
  private async leave(commands: unknown[], message: string, state?: PersonaDetailState): Promise<void> {
    this.form.markAsPristine();
    this.notifications.success(message);
    await this.router.navigate(commands, { state });
  }
}

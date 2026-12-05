import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { LIMITS } from '../../../shared/forms/limits';
import { ClearButton } from '../../../shared/ui/clear-button/clear-button';
import { PasswordField } from '../../../shared/ui/password-field/password-field';
import { allowThemeModes } from '../../theme/allow-theme-modes';

/**
 * Vista previa del rediseño de `V-02` (decisión del usuario, 2026-12-04): una card centrada sobre el
 * fondo de siempre, con el encabezado y el pie de la marca, el ícono sobre el borde entre el
 * encabezado y el cuerpo, y los enlaces en el pie. No llama a la API ni pide sesión, y ningún enlace
 * de la aplicación lleva aquí: solo se abre escribiendo `/vista-previa/login`.
 */
@Component({
  selector: 'sm-login-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ClearButton,
    FieldError,
    MatButton,
    MatError,
    MatFormField,
    MatIcon,
    MatInput,
    MatLabel,
    MatSuffix,
    PasswordField,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './login-preview.html',
  styleUrl: './login-preview.scss',
})
export class LoginPreview {
  protected readonly form = inject(NonNullableFormBuilder).group({
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(LIMITS.persona.correo)]],
    contrasena: ['', Validators.required],
  });

  /** Se muestra al enviar un formulario válido: la vista previa no inicia sesión. */
  protected readonly submitted = signal(false);

  constructor() {
    // El botón del modo aparece en la barra mientras esta página está abierta (fase 1 de
    // SPEC-apariencia). Los colores son los de la paleta global, en los dos modos.
    allowThemeModes();
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    this.submitted.set(this.form.valid);
  }
}

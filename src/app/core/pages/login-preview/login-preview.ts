import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal } from '@angular/core';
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
import { ThemePreviewService } from '../../layout/theme-toggle/theme-preview-service';

/**
 * Las paletas que se están evaluando: un solo tono, con los colores de una escala de morados (el
 * porcentaje es su luminosidad en la escala). Se aplican al documento solo mientras la vista previa
 * está abierta, para ver también la barra y el pie de la aplicación. Las dos tienen las mismas
 * claves, para que cambiar de modo reemplace todos los valores. Las `--preview-*` son solo de la card.
 */
const LIGHT_PALETTE = {
  '--sm-background': '#f1edf8', // 95 %
  '--sm-surface': '#ffffff', // 100 %
  '--sm-text': '#1a2230',
  '--sm-text-secondary': '#4a5565',
  '--sm-control-border': '#7a8597', // sobre el fondo 3,23
  '--sm-text-disabled': '#8b95a5',
  '--sm-brand': '#452c6f', // 30 %: blanco 11,40
  '--sm-secondary-soft': '#e3daf1', // 90 %
  '--sm-secondary-active': '#d5c8ea', // 85 %
  '--sm-accent': '#6841a6', // 45 %: blanco 7,25; sobre el fondo 6,29
  '--sm-text-on-accent': '#ffffff',
  '--sm-accent-hover': '#5d3a93', // 40 %
  '--sm-focus-on-brand': '#c7b5e4', // 80 %: sobre la marca 6,05
  '--sm-error-text': '#b42318',
  '--preview-title': '#452c6f',
  '--preview-card-brand': '#513381', // 35 %: blanco 9,81
  '--preview-header-from': '#9d7ecf', // 65 %, sin texto encima
  '--preview-footer-from': '#764abc', // 51 %: blanco 6,04
  '--preview-footer-to': '#452c6f', // 30 %: blanco 11,40
  '--preview-shadow': 'rgb(0 0 0 / 0.08)',
} as const;

/**
 * Modo oscuro: fondos casi negros y grises con un matiz morado, la marca en el 20 % de la escala y
 * el acento claro (75 %) con texto oscuro, porque un morado medio no se lee sobre gris oscuro.
 */
const DARK_PALETTE: Record<keyof typeof LIGHT_PALETTE, string> = {
  '--sm-background': '#121016', // texto 15,66
  '--sm-surface': '#1e1a26', // texto 14,14
  '--sm-text': '#ece8f3',
  '--sm-text-secondary': '#b5aec2', // sobre la superficie 7,96
  '--sm-control-border': '#8a8396', // sobre la superficie 4,69
  '--sm-text-disabled': '#6f6a7a', // sobre la superficie 3,26
  '--sm-brand': '#2e1d4a', // 20 %: blanco 15,10
  '--sm-secondary-soft': '#26212f', // texto 12,98
  '--sm-secondary-active': '#3a3149', // texto 10,15
  '--sm-accent': '#b9a3dd', // 75 %: sobre la superficie 7,59
  '--sm-text-on-accent': '#170f25', // sobre el acento 8,26
  '--sm-accent-hover': '#c7b5e4', // 80 %: con su texto 9,86
  '--sm-focus-on-brand': '#c7b5e4', // sobre la marca 8,02
  '--sm-error-text': '#f97066', // sobre la superficie 6,12
  '--preview-title': '#c7b5e4', // sobre la superficie 9,06
  '--preview-card-brand': '#452c6f', // 30 %: blanco 11,40
  '--preview-header-from': '#6841a6', // 45 %, sin texto encima
  '--preview-footer-from': '#452c6f', // 30 %: blanco 11,40
  '--preview-footer-to': '#231637', // 15 %: blanco 16,92
  '--preview-shadow': 'rgb(0 0 0 / 0.5)',
};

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
    const root = inject(DOCUMENT).documentElement;
    // El modo lo elige el botón de la barra (core/layout/theme-toggle); aparece mientras esta
    // página está abierta. El modo oscuro está fuera del alcance de la aplicación (§1.3).
    const theme = inject(ThemePreviewService);
    theme.setAvailable(true);
    effect(() => {
      const palette = theme.dark() ? DARK_PALETTE : LIGHT_PALETTE;
      for (const [name, value] of Object.entries(palette)) {
        root.style.setProperty(name, value);
      }
      // Barras de desplazamiento y controles nativos del navegador, del mismo modo.
      root.style.colorScheme = theme.dark() ? 'dark' : 'light';
    });
    inject(DestroyRef).onDestroy(() => {
      theme.setAvailable(false);
      for (const name of Object.keys(LIGHT_PALETTE)) {
        root.style.removeProperty(name);
      }
      root.style.removeProperty('color-scheme');
    });
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    this.submitted.set(this.form.valid);
  }
}

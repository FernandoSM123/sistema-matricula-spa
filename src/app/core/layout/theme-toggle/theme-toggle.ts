import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { ThemePreviewService } from './theme-preview-service';

/**
 * El botón del modo claro u oscuro en la barra. El ícono muestra el modo activo (sol en el claro,
 * luna en el oscuro) y el tooltip, lo que hace al presionarlo. El layout lo carga en diferido:
 * `MatTooltip` arrastra el overlay del CDK, que no va en la carga inicial (§8.3).
 */
@Component({
  selector: 'sm-theme-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon, MatIconButton, MatTooltip],
  template: `
    <button
      mat-icon-button
      type="button"
      [matTooltip]="action()"
      [attr.aria-label]="action()"
      [attr.aria-pressed]="theme.dark()"
      (click)="theme.toggle()"
    >
      <mat-icon [svgIcon]="theme.dark() ? 'dark-mode' : 'light-mode'" aria-hidden="true" />
    </button>
  `,
})
export class ThemeToggle {
  protected readonly theme = inject(ThemePreviewService);

  protected readonly action = computed(() => (this.theme.dark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'));
}

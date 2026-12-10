import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { ThemeService } from '../../theme/theme-service';
import { themeToggleLabel } from './theme-toggle-label';

/**
 * El botón del modo claro u oscuro en la barra (RUI-24, SPEC-14-apariencia). El ícono muestra el modo
 * activo (sol en el claro, luna en el oscuro), y el tooltip y el nombre accesible, lo que hace al
 * presionarlo. El layout lo carga en diferido, porque `MatTooltip` arrastra el overlay del CDK
 * (§8.3). Mientras carga, el layout muestra el mismo botón sin el tooltip.
 */
@Component({
  selector: 'sm-theme-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon, MatIconButton, MatTooltip],
  template: `
    <button
      mat-icon-button
      type="button"
      [matTooltip]="label()"
      [attr.aria-label]="label()"
      [attr.aria-pressed]="dark()"
      (click)="theme.toggle()"
    >
      <mat-icon [svgIcon]="dark() ? 'dark-mode' : 'light-mode'" aria-hidden="true" />
    </button>
  `,
})
export class ThemeToggle {
  protected readonly theme = inject(ThemeService);

  protected readonly dark = computed(() => this.theme.mode() === 'dark');
  protected readonly label = computed(() => themeToggleLabel(this.dark()));
}

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDivider } from '@angular/material/divider';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { SessionService } from '../../session/session-service';
import { ThemeService } from '../../theme/theme-service';
import { USER_MENU_ITEMS } from '../nav-items';

/**
 * El menú de la cuenta (§2.3 de los requerimientos; diseño del usuario, 2026-12-07). En la barra, el
 * avatar y una flecha que gira con el menú abierto, con el tooltip "Menú de usuario". En el menú, el
 * nombre y el rol de quien inició sesión, Mi perfil, Cambiar contraseña, el modo oscuro como
 * interruptor (RUI-24) y Cerrar sesión (RFF-04). Con rol, el modo se cambia aquí y no con un botón
 * de la barra.
 */
@Component({
  selector: 'sm-user-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButton, MatDivider, MatIcon, MatMenu, MatMenuItem, MatMenuTrigger, MatTooltip, RouterLink, SmLabelPipe],
  templateUrl: './user-menu.html',
  styleUrl: './user-menu.scss',
})
export class UserMenu {
  protected readonly session = inject(SessionService);
  protected readonly theme = inject(ThemeService);
  protected readonly dark = computed(() => this.theme.mode() === 'dark');
  /** Una cuenta de demostración no puede cambiar su contraseña (RN-53, SPEC-20-modo-demo): sin esa opción. */
  protected readonly items = computed(() =>
    this.session.proteccion() === 'Demo'
      ? USER_MENU_ITEMS.filter((item) => item.path !== '/cambiar-contrasena')
      : USER_MENU_ITEMS,
  );
  /** El menú está abierto: gira la flecha. */
  protected readonly open = signal(false);

  protected logout(): void {
    void this.session.logout();
  }
}

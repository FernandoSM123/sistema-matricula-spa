import { EnvironmentProviders, inject, provideAppInitializer } from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';

/**
 * Íconos de Material Symbols (Apache-2.0, aviso en public/icons/LICENSE), copiados a
 * public/icons/ con el mismo nombre (docs/arquitectura.md §6.6). Se usan con
 * `<mat-icon svgIcon="search" />`.
 */
export const ICONS = [
  'menu',
  'search',
  'close',
  'edit',
  'delete',
  'visibility',
  'visibility-off',
  'copy',
  'calendar',
  'clock',
  'success',
  'warning',
  'error',
  'info',
  'first-page',
  'previous',
  'next',
  'last-page',
  'logout',
  // Las acciones de las filas de los listados (docs/arquitectura.md §6.2).
  'more',
  'deactivate',
  'reactivate',
  'groups',
  'mail',
  // Los cambios de estado de un grupo (decisión 1 de SPEC-13-grupos).
  'lock-open',
  'lock',
  'play',
  'flag',
  'cancel',
  // Las opciones del menú principal (core/layout/nav-items.ts).
  'enrollment',
  'timetable',
  'catalog',
  'school',
  'date-range',
  'room',
  'person',
  'teacher',
  'admin',
  'history',
  'bug',
  'login',
  'person-add',
  // El modo claro u oscuro (core/layout/theme-toggle, SPEC-14-apariencia).
  'light-mode',
  'dark-mode',
  // El círculo de la card de acceso en V-03 y V-04 (SPEC-14-apariencia, punto 13).
  'key',
  'lock-reset',
  // El menú de la cuenta: el avatar y la flecha que gira al abrirlo (decisión del usuario, 2026-12-07).
  'account-circle',
  'expand-more',
  // "Cambiar de grupo" en el menú de una matrícula (SPEC-15-matricula, T7).
  'swap-horiz',
  // Los cambios de estado en lote: el menú y la acción de V-23 (decisión 3 de SPEC-18-cambios-estado).
  'published-with-changes',
] as const;

export type IconName = (typeof ICONS)[number];

/** Registra los íconos en el arranque. Material los descarga con HttpClient al usarlos. */
export function provideIcons(): EnvironmentProviders {
  return provideAppInitializer(() => {
    const registry = inject(MatIconRegistry);
    const sanitizer = inject(DomSanitizer);
    for (const icon of ICONS) {
      // Única excepción a bypassSecurityTrust* (AGENTS.md, §6.6): addSvgIcon exige una URL
      // confiable, y esta es una ruta fija del propio sitio, nunca un dato externo.
      registry.addSvgIcon(icon, sanitizer.bypassSecurityTrustResourceUrl(`icons/${icon}.svg`));
    }
  });
}

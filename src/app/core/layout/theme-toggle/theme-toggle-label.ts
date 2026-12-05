/**
 * Lo que hace el botón del modo, para el tooltip y el nombre accesible. En su propio archivo porque
 * el layout lo usa en el marcador del botón: si viniera de `theme-toggle.ts`, ese archivo entero
 * (con `MatTooltip` y el overlay del CDK) entraría en la carga inicial (§8.3).
 */
export function themeToggleLabel(dark: boolean): string {
  return dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
}

import { DestroyRef, inject } from '@angular/core';
import { ThemeService } from './theme-service';

/**
 * Permite el modo oscuro mientras la página que la llama está abierta (límite de la fase 1 de
 * SPEC-apariencia, decisión 16). Se llama en el constructor. T10 la quita, junto con el límite.
 */
export function allowThemeModes(): void {
  const release = inject(ThemeService).allow();
  inject(DestroyRef).onDestroy(release);
}

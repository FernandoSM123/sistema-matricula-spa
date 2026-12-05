import { Injectable, signal } from '@angular/core';

/**
 * El modo claro u oscuro de la vista previa del login (`/vista-previa/login`). El modo oscuro está
 * fuera del alcance de la aplicación (§1.3 de los requerimientos): solo existe en esa página, que
 * marca `available` mientras está abierta para que la barra muestre el botón del modo.
 */
@Injectable({ providedIn: 'root' })
export class ThemePreviewService {
  private readonly availableState = signal(false);
  private readonly darkState = signal(false);

  /** Hay una página que sabe mostrar los dos modos. */
  readonly available = this.availableState.asReadonly();
  readonly dark = this.darkState.asReadonly();

  /** La página de la vista previa se registra al abrirse; al cerrarse vuelve al modo claro. */
  setAvailable(available: boolean): void {
    this.availableState.set(available);
    if (!available) this.darkState.set(false);
  }

  toggle(): void {
    this.darkState.update((dark) => !dark);
  }
}

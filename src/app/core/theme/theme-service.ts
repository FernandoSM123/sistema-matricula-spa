import { computed, DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

/** Única clave de `localStorage` de la aplicación (SPEC-apariencia, decisión 2). */
export const THEME_KEY = 'matricula.theme';

/** La clase de `<html>` que activa la paleta oscura (`src/styles/_palette.scss`). */
const DARK_CLASS = 'sm-dark';

/**
 * El modo claro u oscuro (RUI-24, SPEC-apariencia): el único que usa `localStorage`. Arranca con el
 * modo guardado o, si no hay, con el del sistema operativo, que no se guarda (decisión 14). Solo se
 * guarda la elección del usuario con `toggle()`. Si el navegador bloquea `localStorage`, el modo
 * funciona igual sin recordarse.
 *
 * **Límite de la fase 1** (decisión 16, lo quita T10): la clase `sm-dark` se aplica solo mientras
 * alguna página da permiso con `allow()`, como el catálogo de componentes y la vista previa del
 * login. En las demás vistas, que todavía no se revisaron en modo oscuro, se ve el modo claro.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly modeState = signal<ThemeMode>(read() ?? this.systemMode());
  private readonly permits = signal(0);

  readonly mode = this.modeState.asReadonly();
  /** Alguna página permite el modo oscuro (límite de la fase 1). */
  readonly available = computed(() => this.permits() > 0);

  constructor() {
    // §8.1: un effect para sincronizar con algo externo a Angular, la clase de <html>.
    effect(() => {
      this.document.documentElement.classList.toggle(DARK_CLASS, this.available() && this.mode() === 'dark');
    });
  }

  toggle(): void {
    const next: ThemeMode = this.mode() === 'dark' ? 'light' : 'dark';
    this.modeState.set(next);
    write(next);
  }

  /** Permite el modo oscuro mientras la página está abierta. Devuelve la función que lo retira. */
  allow(): () => void {
    this.permits.update((count) => count + 1);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.permits.update((count) => count - 1);
    };
  }

  private systemMode(): ThemeMode {
    const view = this.document.defaultView;
    return view?.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}

function read(): ThemeMode | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function write(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Bloqueado: el modo sigue en memoria y no se recuerda en la próxima visita.
  }
}

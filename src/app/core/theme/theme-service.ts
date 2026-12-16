import { DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

/** Única clave de `localStorage` de la aplicación (SPEC-14-apariencia, decisión 2). */
export const THEME_KEY = 'matricula.theme';

/** La clase de `<html>` que activa la paleta oscura (`src/styles/_palette.scss`). */
const DARK_CLASS = 'sm-dark';

/**
 * El modo claro u oscuro (RUI-24, SPEC-14-apariencia): el único que usa `localStorage`. Arranca con el
 * modo guardado o, si no hay, con el del sistema operativo, que no se guarda (decisión 14). Solo se
 * guarda la elección del usuario con `toggle()`. Si el navegador bloquea `localStorage`, el modo
 * funciona igual sin recordarse.
 *
 * Antes de Angular, `public/theme-init.js` (cargado desde `src/index.html`) pone la misma clase con las mismas reglas,
 * para que al cargar en modo oscuro no se vea un destello del claro (decisión 15).
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly modeState = signal<ThemeMode>(read() ?? this.systemMode());

  readonly mode = this.modeState.asReadonly();

  constructor() {
    // §8.1: un effect para sincronizar con algo externo a Angular, la clase de <html>.
    effect(() => {
      this.document.documentElement.classList.toggle(DARK_CLASS, this.mode() === 'dark');
    });
  }

  toggle(): void {
    const next: ThemeMode = this.mode() === 'dark' ? 'light' : 'dark';
    this.modeState.set(next);
    write(next);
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

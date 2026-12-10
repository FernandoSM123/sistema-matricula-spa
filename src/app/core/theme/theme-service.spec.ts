import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { THEME_KEY, ThemeService } from './theme-service';

describe('ThemeService (RUI-24, SPEC-14-apariencia)', () => {
  let systemDark: boolean;

  beforeEach(() => {
    localStorage.clear();
    systemDark = false;
    // jsdom no tiene matchMedia: se simula la preferencia del sistema operativo.
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({ matches: query === '(prefers-color-scheme: dark)' && systemDark })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.documentElement.classList.remove('sm-dark');
    localStorage.clear();
  });

  function create(): ThemeService {
    const service = TestBed.inject(ThemeService);
    TestBed.tick();
    return service;
  }

  const isDark = () => TestBed.inject(DOCUMENT).documentElement.classList.contains('sm-dark');

  describe('modo inicial', () => {
    it.each(['dark', 'light'] as const)('lee el modo guardado (%s)', (mode) => {
      localStorage.setItem(THEME_KEY, mode);
      expect(create().mode()).toBe(mode);
    });

    it('ignora un valor guardado desconocido y sigue al sistema', () => {
      localStorage.setItem(THEME_KEY, 'azul');
      systemDark = true;
      expect(create().mode()).toBe('dark');
    });

    it.each([
      [true, 'dark'],
      [false, 'light'],
    ] as const)('sin valor guardado sigue al sistema (oscuro: %s) y no guarda nada', (dark, mode) => {
      systemDark = dark;
      expect(create().mode()).toBe(mode);
      expect(localStorage.getItem(THEME_KEY)).toBeNull();
    });

    it('lo guardado gana sobre el sistema', () => {
      localStorage.setItem(THEME_KEY, 'light');
      systemDark = true;
      expect(create().mode()).toBe('light');
    });
  });

  it('toggle() cambia el modo y lo guarda', () => {
    const service = create();
    service.toggle();
    expect(service.mode()).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    service.toggle();
    expect(service.mode()).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
  });

  describe('la clase sm-dark de <html>', () => {
    it.each([
      ['dark', true],
      ['light', false],
    ] as const)('desde el arranque sigue al modo guardado (%s)', (mode, dark) => {
      localStorage.setItem(THEME_KEY, mode);
      create();
      expect(isDark()).toBe(dark);
    });

    it('sin modo guardado, sigue al sistema', () => {
      systemDark = true;
      create();
      expect(isDark()).toBe(true);
    });

    it('cambia con toggle()', () => {
      const service = create();
      service.toggle();
      TestBed.tick();
      expect(isDark()).toBe(true);
      service.toggle();
      TestBed.tick();
      expect(isDark()).toBe(false);
    });

    it('la quita si el script de index.html la puso y el modo resulta claro', () => {
      document.documentElement.classList.add('sm-dark');
      localStorage.setItem(THEME_KEY, 'light');
      create();
      expect(isDark()).toBe(false);
    });
  });

  describe('con localStorage bloqueado', () => {
    beforeEach(() => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('bloqueado', 'SecurityError');
      });
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('bloqueado', 'SecurityError');
      });
    });

    it('arranca con el modo del sistema y cambia de modo sin guardarlo', () => {
      systemDark = true;
      const service = create();
      expect(service.mode()).toBe('dark');
      service.toggle();
      expect(service.mode()).toBe('light');
    });
  });
});

import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { MatTooltip } from '@angular/material/tooltip';
import { By } from '@angular/platform-browser';
import { THEME_KEY, ThemeService } from '../../theme/theme-service';
import { ThemeToggle } from './theme-toggle';

describe('ThemeToggle (RUI-24, SPEC-14-apariencia)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [ThemeToggle, MatIconTestingModule] });
  });

  afterEach(() => {
    document.documentElement.classList.remove('sm-dark');
    localStorage.clear();
  });

  function create() {
    const fixture = TestBed.createComponent(ThemeToggle);
    fixture.detectChanges();
    const button = (): HTMLButtonElement => fixture.nativeElement.querySelector('button');
    const icon = () => button().querySelector('mat-icon')?.getAttribute('data-mat-icon-name');
    const tooltip = () => fixture.debugElement.query(By.directive(MatTooltip)).injector.get(MatTooltip).message;
    return { fixture, button, icon, tooltip, theme: TestBed.inject(ThemeService) };
  }

  it('en modo claro: el sol, y el tooltip y el nombre ofrecen el modo oscuro', () => {
    localStorage.setItem(THEME_KEY, 'light');
    const { button, icon, tooltip } = create();

    expect(icon()).toBe('light-mode');
    expect(tooltip()).toBe('Cambiar a modo oscuro');
    expect(button().getAttribute('aria-label')).toBe('Cambiar a modo oscuro');
    expect(button().getAttribute('aria-pressed')).toBe('false');
  });

  it('en modo oscuro: la luna, y el tooltip y el nombre ofrecen el modo claro', () => {
    localStorage.setItem(THEME_KEY, 'dark');
    const { button, icon, tooltip } = create();

    expect(icon()).toBe('dark-mode');
    expect(tooltip()).toBe('Cambiar a modo claro');
    expect(button().getAttribute('aria-label')).toBe('Cambiar a modo claro');
    expect(button().getAttribute('aria-pressed')).toBe('true');
  });

  it('el clic cambia el modo y el botón lo sigue', () => {
    localStorage.setItem(THEME_KEY, 'light');
    const { fixture, button, icon, theme } = create();

    button().click();
    fixture.detectChanges();

    expect(theme.mode()).toBe('dark');
    expect(icon()).toBe('dark-mode');
    expect(button().getAttribute('aria-pressed')).toBe('true');
  });
});

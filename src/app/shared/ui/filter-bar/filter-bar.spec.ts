import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { FilterBar } from './filter-bar';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterBar],
  template: `
    <sm-filter-bar
      [search]="search()"
      [showInactive]="showInactive()"
      [inactive]="inactive()"
      [filtered]="filtered()"
      [columns]="columns()"
      (searchChange)="searches.push($event); search.set($event)"
      (inactiveChange)="inactives.push($event)"
      (clear)="clears = clears + 1"
    >
      <span class="projected">Estado</span>
    </sm-filter-bar>
  `,
})
class Host {
  readonly search = signal('');
  readonly showInactive = signal(false);
  readonly inactive = signal(false);
  readonly filtered = signal(false);
  readonly columns = signal(0);
  readonly searches: string[] = [];
  readonly inactives: boolean[] = [];
  clears = 0;
}

describe('FilterBar (RUI-11, RUI-12)', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [MatIconTestingModule] }));

  function create() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector<HTMLInputElement>('input[type="search"]')!;
    const button = (label: string) =>
      [...element.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === label || b.getAttribute('aria-label') === label,
      );
    const type = (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    return { fixture, host: fixture.componentInstance, element, input, button, type };
  }

  it('no avisa mientras se escribe; sí con "Buscar", con el texto recortado', () => {
    const { host, button, type } = create();
    type('  inglés ');
    expect(host.searches).toEqual([]);

    button('Buscar')!.click();
    expect(host.searches).toEqual(['inglés']);
  });

  it('avisa con Enter (envío del formulario)', () => {
    const { host, element, type } = create();
    type('fotografía');
    element.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(host.searches).toEqual(['fotografía']);
  });

  it('no avisa si la búsqueda no cambió', () => {
    const { fixture, host, button, type } = create();
    type('inglés');
    button('Buscar')!.click();
    fixture.detectChanges();
    button('Buscar')!.click();
    expect(host.searches).toEqual(['inglés']);
  });

  it('al limpiar desde afuera, el campo vuelve a la búsqueda aplicada', () => {
    const { fixture, host, input, button, type } = create();
    type('inglés');
    button('Buscar')!.click();
    fixture.detectChanges();

    host.search.set('');
    fixture.detectChanges();
    expect(input.value).toBe('');
  });

  it('la lupa va fuera del campo, junto a él, con "Buscar" como nombre y tooltip', () => {
    const { element, button } = create();
    const search = button('Buscar')!;
    expect(search.closest('mat-form-field')).toBeNull();
    expect(search.previousElementSibling?.tagName).toBe('MAT-FORM-FIELD');
    expect(search.getAttribute('type')).toBe('submit');
    expect(search.textContent?.trim()).toBe('');
    expect(search.classList).toContain('mat-mdc-tooltip-trigger');
    expect(element.querySelector('mat-form-field button[aria-label="Buscar"]')).toBeNull();
  });

  it('la "x" solo aparece con texto; sin búsqueda aplicada, solo vacía el campo', () => {
    const { fixture, host, input, button, type } = create();
    expect(button('Borrar la búsqueda')).toBeUndefined();

    type('inglés');
    button('Borrar la búsqueda')!.click();
    fixture.detectChanges();
    expect(input.value).toBe('');
    expect(host.searches).toEqual([]);
    expect(document.activeElement).toBe(input);
  });

  it('la "x" quita la búsqueda aplicada', () => {
    const { fixture, host, input, button, type } = create();
    type('inglés');
    button('Buscar')!.click();
    fixture.detectChanges();

    button('Borrar la búsqueda')!.click();
    fixture.detectChanges();
    expect(host.searches).toEqual(['inglés', '']);
    expect(input.value).toBe('');
  });

  it('"Limpiar filtros" vacía también lo escrito sin aplicar', () => {
    const { fixture, host, input, button, type } = create();
    host.filtered.set(true);
    fixture.detectChanges();
    type('sin aplicar');

    button('Limpiar filtros')!.click();
    fixture.detectChanges();
    expect(input.value).toBe('');
    expect(host.clears).toBe(1);
  });

  it('"Incluir inactivos" solo si la vista lo pide, y avisa al marcarlo', () => {
    const { fixture, host, element } = create();
    expect(element.querySelector('mat-checkbox')).toBeNull();

    host.showInactive.set(true);
    fixture.detectChanges();
    const checkbox = element.querySelector<HTMLInputElement>('mat-checkbox input')!;
    expect(checkbox.checked).toBe(false);
    checkbox.click();
    expect(host.inactives).toEqual([true]);
  });

  it('"Limpiar filtros" solo con filtros aplicados', () => {
    const { fixture, host, button } = create();
    expect(button('Limpiar filtros')).toBeUndefined();

    host.filtered.set(true);
    fixture.detectChanges();
    // Secundario, de contorno (§6.6).
    expect(button('Limpiar filtros')!.classList).toContain('mat-mdc-outlined-button');
    button('Limpiar filtros')!.click();
    expect(host.clears).toBe(1);
  });

  it('proyecta los filtros de la vista, dentro del formulario de búsqueda', () => {
    const { element } = create();
    expect(element.querySelector('form[role="search"] .projected')?.textContent).toBe('Estado');
  });

  it('sin columnas, los filtros se acomodan en filas; con `columns`, en una grilla de esas columnas', () => {
    const { fixture, element, host } = create();
    const form = element.querySelector<HTMLElement>('form[role="search"]')!;
    expect(form.classList).not.toContain('grid');
    expect(form.style.getPropertyValue('--sm-filter-columns')).toBe('');

    host.columns.set(3);
    fixture.detectChanges();
    expect(form.classList).toContain('grid');
    expect(form.style.getPropertyValue('--sm-filter-columns')).toBe('3');
  });
});

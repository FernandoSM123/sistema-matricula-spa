import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { FieldIcon } from './field-icon';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldIcon],
  template: `<sm-field-icon icon="mail"><input aria-label="Correo" /></sm-field-icon>`,
})
class Host {}

describe('FieldIcon (decisión 6 de SPEC-14-apariencia)', () => {
  it('el ícono va antes del campo, oculto a los lectores de pantalla', () => {
    TestBed.configureTestingModule({ imports: [MatIconTestingModule] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement.querySelector('sm-field-icon');

    const [addon, field] = Array.from(root.children);
    expect(addon.classList).toContain('addon');
    expect(addon.getAttribute('aria-hidden')).toBe('true');
    expect(addon.querySelector('mat-icon')?.getAttribute('data-mat-icon-name')).toBe('mail');
    expect(field.querySelector('input')).not.toBeNull();
  });
});

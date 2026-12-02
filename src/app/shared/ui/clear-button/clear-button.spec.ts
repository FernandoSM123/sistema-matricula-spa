import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { ClearButton } from './clear-button';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ClearButton, MatFormField, MatInput, MatLabel, MatSuffix, ReactiveFormsModule],
  template: `
    <mat-form-field>
      <mat-label>Nombre</mat-label>
      <input matInput [formControl]="control" />
      <sm-clear-button matSuffix [control]="control" label="Nombre" />
    </mat-form-field>
  `,
})
class Host {
  readonly control = new FormControl('', { nonNullable: true });
}

describe('ClearButton', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [MatIconTestingModule] }));

  async function create() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const button = () => element.querySelector<HTMLButtonElement>('sm-clear-button button');
    return { fixture, control: fixture.componentInstance.control, element, button };
  }

  it('no aparece con el campo vacío', async () => {
    const { button } = await create();
    expect(button()).toBeNull();
  });

  it('aparece con texto, con "Borrar <campo>" como nombre accesible', async () => {
    const { fixture, control, button } = await create();
    control.setValue('Ana');
    await fixture.whenStable();
    expect(button()?.getAttribute('aria-label')).toBe('Borrar nombre');
  });

  it('no aparece con el control deshabilitado', async () => {
    const { fixture, control, button } = await create();
    control.setValue('Ana');
    control.disable();
    await fixture.whenStable();
    expect(button()).toBeNull();
  });

  it('borra el texto, marca el control y devuelve el foco al campo', async () => {
    const { fixture, control, element, button } = await create();
    control.setValue('Ana');
    await fixture.whenStable();

    button()!.click();
    await fixture.whenStable();

    expect(control.value).toBe('');
    expect(control.dirty).toBe(true);
    expect(document.activeElement).toBe(element.querySelector('input'));
    expect(button()).toBeNull();
  });
});

import { FormControl } from '@angular/forms';
import { uppercase } from './uppercase';

describe('uppercase (supuesto 1 de SPEC-11-catalogos)', () => {
  function inputWith(value: string, cursor: number): HTMLInputElement {
    const input = document.createElement('input');
    document.body.append(input);
    input.value = value;
    input.setSelectionRange(cursor, cursor);
    return input;
  }

  afterEach(() => document.body.replaceChildren());

  it('pasa el campo y el control a mayúsculas, sin mover el cursor', () => {
    const control = new FormControl('fra-1', { nonNullable: true });
    const input = inputWith('fra-1', 2);

    uppercase(control, input);

    expect(control.value).toBe('FRA-1');
    expect(input.value).toBe('FRA-1');
    expect(input.selectionStart).toBe(2);
    expect(input.selectionEnd).toBe(2);
  });

  it('también las letras con tilde y la ñ', () => {
    const control = new FormControl('', { nonNullable: true });
    uppercase(control, inputWith('año-é', 5));
    expect(control.value).toBe('AÑO-É');
  });

  it('marca el control como modificado', () => {
    const control = new FormControl('', { nonNullable: true });
    uppercase(control, inputWith('a', 1));
    expect(control.dirty).toBe(true);
  });

  it('si ya está en mayúsculas, no cambia nada', () => {
    const control = new FormControl('ABC', { nonNullable: true });
    const input = inputWith('ABC', 1);
    const changes: string[] = [];
    control.valueChanges.subscribe((v) => changes.push(v));

    uppercase(control, input);

    expect(changes).toEqual([]);
    expect(input.selectionStart).toBe(1);
  });
});

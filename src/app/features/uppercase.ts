import type { FormControl } from '@angular/forms';

/**
 * Pasa a mayúsculas lo que se escribe en un código (y en el nombre del periodo) al escribirlo, como
 * pide RFF-19 (supuesto 1 de SPEC-11-catalogos). Se llama en el `(input)` del campo:
 *
 * ```html
 * <input matInput #codigo formControlName="codigo" (input)="uppercase(form.controls.codigo, codigo)" />
 * ```
 *
 * Escribe el valor en el campo y en el control, y devuelve el cursor a donde estaba: cambiar el
 * valor de un campo lo manda al final. La API también lo guarda en mayúsculas. Lo usan `catalogos`
 * y el NRC de `grupos` (supuesto 2 de SPEC-13-grupos), por eso vive fuera de un área, como `toId`.
 */
export function uppercase(control: FormControl<string>, input: HTMLInputElement): void {
  const value = input.value.toLocaleUpperCase('es-CR');
  if (value === input.value && value === control.value) return;
  const { selectionStart, selectionEnd } = input;
  input.value = value;
  input.setSelectionRange(selectionStart, selectionEnd);
  // El campo ya muestra el valor: el control no tiene que volver a escribirlo.
  control.setValue(value, { emitModelToViewChange: false });
  control.markAsDirty();
}

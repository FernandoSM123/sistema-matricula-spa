import type { FormControl } from '@angular/forms';
import type { Modalidad } from '../../../api/models';

// El aula según la modalidad (supuesto 2 de SPEC-06-grupos de la API, RFF-24): presencial e híbrida
// la exigen; virtual no la lleva, y se envía `null`. En lugar de un validador cruzado, el control
// del aula se deshabilita en virtual: así queda fuera de la validación, y con `Validators.required`
// `SearchSelect` muestra el asterisco y "Indique el aula." cuando se usa.

/** Presencial e híbrida usan aula. Sin modalidad elegida todavía, también se pide. */
export function usesAula(modalidad: Modalidad | null): boolean {
  return modalidad !== 'Virtual';
}

/** Habilita el aula, o la vacía y la deshabilita, según la modalidad, sin avisar del cambio. */
export function syncAula(aula: FormControl<number | null>, modalidad: Modalidad | null): void {
  if (usesAula(modalidad)) {
    if (aula.disabled) aula.enable({ emitEvent: false });
  } else if (aula.enabled || aula.value !== null) {
    aula.setValue(null, { emitEvent: false });
    aula.disable({ emitEvent: false });
  }
}

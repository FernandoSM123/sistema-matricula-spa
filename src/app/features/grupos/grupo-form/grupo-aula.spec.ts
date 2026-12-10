import { FormControl, Validators } from '@angular/forms';
import { syncAula, usesAula } from './grupo-aula';

describe('grupo-aula (supuesto 2 de SPEC-06-grupos de la API)', () => {
  it('presencial e híbrida usan aula; virtual, no', () => {
    expect(usesAula('Presencial')).toBe(true);
    expect(usesAula('Hibrida')).toBe(true);
    expect(usesAula('Virtual')).toBe(false);
  });

  it('sin modalidad elegida, el aula se pide', () => {
    expect(usesAula(null)).toBe(true);
  });

  it('en virtual, el aula se vacía y se deshabilita: no cuenta para la validación', () => {
    const aula = new FormControl<number | null>(7, Validators.required);
    syncAula(aula, 'Virtual');
    expect(aula.disabled).toBe(true);
    expect(aula.value).toBeNull();
    expect(aula.valid).toBe(false); // deshabilitado: ni válido ni inválido
    expect(aula.invalid).toBe(false);
  });

  it('al volver a presencial, el aula se habilita y es obligatoria', () => {
    const aula = new FormControl<number | null>(null, Validators.required);
    syncAula(aula, 'Virtual');
    syncAula(aula, 'Presencial');
    expect(aula.enabled).toBe(true);
    expect(aula.hasError('required')).toBe(true);
  });

  it('no cambia un aula ya habilitada', () => {
    const aula = new FormControl<number | null>(7, Validators.required);
    syncAula(aula, 'Hibrida');
    expect(aula.value).toBe(7);
    expect(aula.dirty).toBe(false);
  });
});

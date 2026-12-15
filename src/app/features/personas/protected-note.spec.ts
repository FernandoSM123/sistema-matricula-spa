import { protectedNote, proteccionMarca } from './protected-note';

describe('proteccionMarca() (decisión 2 de SPEC-20-modo-demo)', () => {
  it('la marca de cada protección', () => {
    expect(proteccionMarca('Demo')).toBe('demo');
    expect(proteccionMarca('Propietario')).toBe('propietario');
    expect(proteccionMarca('Ninguna')).toBeNull();
  });
});

describe('protectedNote() (RN-53, decisión 2 de SPEC-20-modo-demo)', () => {
  it('una cuenta de demostración', () => {
    expect(protectedNote('Demo')).toBe('Esta es una cuenta de demostración: no se puede modificar.');
  });

  it('la cuenta del propietario', () => {
    expect(protectedNote('Propietario')).toBe(
      'Esta es la cuenta del propietario del sistema: solo la puede modificar él mismo.',
    );
  });

  it('sin protección, ninguna nota', () => {
    expect(protectedNote('Ninguna')).toBeNull();
  });
});

import { nombreCompleto } from './persona-name';

describe('nombreCompleto', () => {
  it('une el nombre y los apellidos con un espacio', () => {
    expect(nombreCompleto({ nombre: 'María Fernanda', apellidos: 'Quesada Rojas' })).toBe(
      'María Fernanda Quesada Rojas',
    );
  });

  it('no deja espacios de más en los extremos', () => {
    expect(nombreCompleto({ nombre: ' Laura ', apellidos: ' Jiménez Mora ' })).toBe('Laura Jiménez Mora');
  });
});

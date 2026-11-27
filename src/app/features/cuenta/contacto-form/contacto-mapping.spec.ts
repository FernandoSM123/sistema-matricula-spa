import { ESTUDIANTE_PROFILE } from '../../../../testing/session';
import { toForm, toRequest } from './contacto-mapping';

describe('toForm() y toRequest() de V-08 (§5.1)', () => {
  it('toForm(): el teléfono y la dirección del perfil; un nulo es un campo vacío', () => {
    expect(toForm(ESTUDIANTE_PROFILE)).toEqual({ telefono: '8888-8888', direccion: '' });
    const conDireccion = {
      ...ESTUDIANTE_PROFILE,
      datosPersonales: { ...ESTUDIANTE_PROFILE.datosPersonales!, direccion: 'Barrio Escalante' },
    };
    expect(toForm(conDireccion).direccion).toBe('Barrio Escalante');
    expect(toForm({ ...ESTUDIANTE_PROFILE, datosPersonales: null })).toEqual({ telefono: '', direccion: '' });
  });

  it('toRequest(): quita los espacios de los extremos y envía la dirección vacía como null', () => {
    expect(toRequest({ telefono: ' 8812-3456 ', direccion: ' Barrio Escalante ' })).toEqual({
      telefono: '8812-3456',
      direccion: 'Barrio Escalante',
    });
    expect(toRequest({ telefono: '8812-3456', direccion: '   ' })).toEqual({ telefono: '8812-3456', direccion: null });
  });
});

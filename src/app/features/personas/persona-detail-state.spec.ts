import { createdState } from './persona-detail-state';

describe('createdState (RFF-12, COR-SPA-04 C-02)', () => {
  it('con el correo enviado, sin estado', () => {
    expect(createdState({ correoEnviado: true, topeCorreoAlcanzado: false })).toBeUndefined();
  });

  it('con un fallo de envío, el aviso con "Reenviar temporal"', () => {
    expect(createdState({ correoEnviado: false, topeCorreoAlcanzado: false })).toEqual({ correoNoEnviado: true });
  });

  it('con el tope de RN-54, el aviso del tope', () => {
    expect(createdState({ correoEnviado: false, topeCorreoAlcanzado: true })).toEqual({
      correoNoEnviado: true,
      topeCorreoAlcanzado: true,
    });
  });
});

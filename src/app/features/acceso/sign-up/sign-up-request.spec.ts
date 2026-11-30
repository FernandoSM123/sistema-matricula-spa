import { SignUpFormValue, toRequest } from './sign-up-request';

const VALUE: SignUpFormValue = {
  cedula: ' 1-1789-0345 ',
  nombre: ' María Fernanda ',
  apellidos: 'Quesada Rojas ',
  telefono: ' 8812-3456',
  correo: ' maria.quesada@correo.test ',
  fechaNacimiento: null,
  direccion: '   ',
  contrasena: ' Secreta2026 ',
  confirmacion: ' Secreta2026 ',
};

describe('toRequest() de V-05 (§5.1)', () => {
  it('quita los espacios de los extremos y convierte los opcionales vacíos en null', () => {
    expect(toRequest(VALUE)).toEqual({
      cedula: '1-1789-0345',
      nombre: 'María Fernanda',
      apellidos: 'Quesada Rojas',
      telefono: '8812-3456',
      correo: 'maria.quesada@correo.test',
      fechaNacimiento: null,
      direccion: null,
      contrasena: ' Secreta2026 ',
      confirmacion: ' Secreta2026 ',
    });
  });

  it('envía la fecha como yyyy-MM-dd con sus campos locales, también cerca de la medianoche (§7.2)', () => {
    const request = toRequest({ ...VALUE, fechaNacimiento: new Date(2002, 4, 22, 23, 59, 59) });
    expect(request.fechaNacimiento).toBe('2002-05-22');
    expect(toRequest({ ...VALUE, fechaNacimiento: new Date(2002, 0, 1) }).fechaNacimiento).toBe('2002-01-01');
  });

  it('conserva la dirección escrita, sin los espacios de los extremos', () => {
    expect(toRequest({ ...VALUE, direccion: ' Barrio Escalante, San José ' }).direccion).toBe(
      'Barrio Escalante, San José',
    );
  });
});

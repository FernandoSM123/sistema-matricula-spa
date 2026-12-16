import type {
  AdministradorCreatedResponse,
  AdministradorResponse,
  EstudianteCreatedResponse,
  EstudianteResponse,
  ProfesorCreatedResponse,
  ProfesorResponse,
} from '../app/api/models';
import { pageOf } from './catalogos';

// Las pruebas de personas lo importan de aquí: ESLint no deja nombrar la carpeta de otra área.
export { pageOf };

/** Activo, con último ingreso. Su `usuarioId` es el de la sesión de prueba en las vistas que lo piden. */
export const ADMINISTRADOR_ACTIVO: AdministradorResponse = {
  id: 1,
  usuarioId: 101,
  cedula: '2-0645-0321',
  nombre: 'Roberto',
  apellidos: 'Castillo Vega',
  telefono: '8712-9087',
  correo: 'roberto.castillo@correo.test',
  activo: true,
  proteccion: 'Ninguna',
  fechaCreacion: '2023-03-10T20:05:00Z',
  ultimoIngreso: '2026-11-19T13:58:00Z',
};

/** Inactivo, sin último ingreso. */
export const ADMINISTRADOR_INACTIVO: AdministradorResponse = {
  id: 2,
  usuarioId: 102,
  cedula: '1-0876-0543',
  nombre: 'Sofía',
  apellidos: 'Méndez Arias',
  telefono: '8901-2345',
  correo: 'sofia.mendez@correo.test',
  activo: false,
  proteccion: 'Ninguna',
  fechaCreacion: '2026-11-19T15:40:00Z',
  ultimoIngreso: null,
};

/** Activo, con todos los datos. */
export const ESTUDIANTE_ACTIVO: EstudianteResponse = {
  id: 21,
  usuarioId: 221,
  cedula: '1-1789-0345',
  nombre: 'María Fernanda',
  apellidos: 'Quesada Rojas',
  telefono: '8812-3456',
  correo: 'maria.quesada@correo.test',
  fechaNacimiento: '2002-05-22',
  direccion: 'Barrio Escalante, San José',
  fechaRegistro: '2026-07-03',
  activo: true,
  proteccion: 'Ninguna',
  fechaCreacion: '2026-07-03T15:12:00Z',
  ultimoIngreso: '2026-11-19T14:15:00Z',
};

/** Inactivo, sin fecha de nacimiento, dirección ni último ingreso. */
export const ESTUDIANTE_INACTIVO: EstudianteResponse = {
  id: 22,
  usuarioId: 222,
  cedula: '1-1734-0678',
  nombre: 'Daniela',
  apellidos: 'Campos Herrera',
  telefono: '8456-7890',
  correo: 'daniela.campos@correo.test',
  fechaNacimiento: null,
  direccion: null,
  fechaRegistro: '2026-11-19',
  activo: false,
  proteccion: 'Ninguna',
  fechaCreacion: '2026-11-19T15:40:00Z',
  ultimoIngreso: null,
};

/** Activo, con especialidad y fecha de contratación. */
export const PROFESOR_ACTIVO: ProfesorResponse = {
  id: 31,
  usuarioId: 331,
  cedula: '1-1023-0456',
  nombre: 'Laura',
  apellidos: 'Jiménez Mora',
  telefono: '8890-1234',
  correo: 'laura.jimenez@correo.test',
  especialidad: 'Inglés',
  fechaContratacion: '2020-01-15',
  activo: true,
  proteccion: 'Ninguna',
  fechaCreacion: '2020-01-15T16:30:00Z',
  ultimoIngreso: '2026-11-18T23:40:00Z',
};

/** Inactivo, sin especialidad, fecha de contratación ni último ingreso. */
export const PROFESOR_INACTIVO: ProfesorResponse = {
  id: 32,
  usuarioId: 332,
  cedula: '3-0412-0789',
  nombre: 'Carlos',
  apellidos: 'Vargas Solís',
  telefono: '8567-1234',
  correo: 'carlos.vargas@correo.test',
  especialidad: null,
  fechaContratacion: null,
  activo: false,
  proteccion: 'Ninguna',
  fechaCreacion: '2026-11-19T15:40:00Z',
  ultimoIngreso: null,
};

/**
 * Las cuentas protegidas (RN-53, SPEC-20-modo-demo): el propietario (el administrador inicial) y una
 * cuenta de demostración por rol, con los correos por defecto de la API.
 */
export const ADMINISTRADOR_PROPIETARIO: AdministradorResponse = {
  ...ADMINISTRADOR_ACTIVO,
  id: 5,
  usuarioId: 105,
  cedula: '1-0101-0101',
  nombre: 'John',
  apellidos: 'Doe',
  correo: 'admin@instituto.local',
  proteccion: 'Propietario',
};
export const ADMINISTRADOR_DEMO: AdministradorResponse = {
  ...ADMINISTRADOR_ACTIVO,
  id: 6,
  usuarioId: 106,
  cedula: '9-0000-0001',
  nombre: 'Adriana',
  apellidos: 'Demo',
  correo: 'admin.demo@demo.local',
  proteccion: 'Demo',
};
export const ESTUDIANTE_DEMO: EstudianteResponse = {
  ...ESTUDIANTE_ACTIVO,
  id: 23,
  usuarioId: 223,
  cedula: '9-0000-0003',
  nombre: 'Elena',
  apellidos: 'Demo',
  correo: 'estudiante.demo@demo.local',
  proteccion: 'Demo',
};
export const PROFESOR_DEMO: ProfesorResponse = {
  ...PROFESOR_ACTIVO,
  id: 33,
  usuarioId: 333,
  cedula: '9-0000-0002',
  nombre: 'Pablo',
  apellidos: 'Demo',
  correo: 'profesor.demo@demo.local',
  proteccion: 'Demo',
};

export const ADMINISTRADORES_PAGE = pageOf([ADMINISTRADOR_ACTIVO, ADMINISTRADOR_INACTIVO]);
export const ESTUDIANTES_PAGE = pageOf([ESTUDIANTE_ACTIVO, ESTUDIANTE_INACTIVO]);
export const PROFESORES_PAGE = pageOf([PROFESOR_ACTIVO, PROFESOR_INACTIVO]);

/** Respuestas de registro (`201`), con el correo de la temporal enviado o no (RFF-12) y el tope de RN-54 (COR-SPA-04). */
export function administradorCreated(correoEnviado = true, topeCorreoAlcanzado = false): AdministradorCreatedResponse {
  return { administrador: ADMINISTRADOR_ACTIVO, correoEnviado, topeCorreoAlcanzado };
}
export function estudianteCreated(correoEnviado = true, topeCorreoAlcanzado = false): EstudianteCreatedResponse {
  return { estudiante: ESTUDIANTE_ACTIVO, correoEnviado, topeCorreoAlcanzado };
}
export function profesorCreated(correoEnviado = true, topeCorreoAlcanzado = false): ProfesorCreatedResponse {
  return { profesor: PROFESOR_ACTIVO, correoEnviado, topeCorreoAlcanzado };
}

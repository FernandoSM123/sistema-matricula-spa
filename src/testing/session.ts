import type { ProfileResponse, TokenResponse } from '../app/api/models';

/** Instante fijo de las pruebas de sesión: 2026-03-05 18:00 UTC. */
export const NOW = Date.UTC(2026, 2, 5, 18, 0, 0);

/**
 * Respuesta del login de un estudiante: el token de acceso vale una hora desde `NOW`, y la sesión,
 * 8 horas (RN-50).
 */
export const ESTUDIANTE_TOKEN: TokenResponse = {
  accessToken: 'token-estudiante',
  expiraEn: '2026-03-05T19:00:00Z',
  rol: 'Estudiante',
  debeCambiarContrasena: false,
  refreshToken: 'refresh-estudiante',
  refreshExpiraEn: '2026-03-06T02:00:00Z',
};

/** Respuesta del login con una contraseña temporal (RN-24): sin refresh token (RN-52). */
export const PASSWORD_CHANGE_TOKEN: TokenResponse = {
  ...ESTUDIANTE_TOKEN,
  accessToken: 'token-temporal',
  debeCambiarContrasena: true,
  refreshToken: null,
  refreshExpiraEn: null,
};

export const ESTUDIANTE_PROFILE: ProfileResponse = {
  usuarioId: 7,
  personaId: 3,
  correo: 'estudiante1@prueba.test',
  rol: 'Estudiante',
  activo: true,
  proteccion: 'Ninguna',
  fechaCreacion: '2026-01-10T15:00:00Z',
  ultimoIngreso: '2026-03-05T17:59:00Z',
  fechaCambioContrasena: null,
  datosPersonales: {
    cedula: '1-1111-1111',
    nombre: 'María Fernanda',
    apellidos: 'Quesada Rojas',
    telefono: '8888-8888',
    fechaNacimiento: null,
    direccion: null,
    fechaRegistro: '2026-01-10',
    especialidad: null,
    fechaContratacion: null,
  },
};

/** Respuestas del login de un profesor y de un administrador, con los mismos plazos que la del estudiante. */
export const PROFESOR_TOKEN: TokenResponse = {
  ...ESTUDIANTE_TOKEN,
  accessToken: 'token-profesor',
  rol: 'Profesor',
  refreshToken: 'refresh-profesor',
};

export const ADMINISTRADOR_TOKEN: TokenResponse = {
  ...ESTUDIANTE_TOKEN,
  accessToken: 'token-administrador',
  rol: 'Administrador',
  refreshToken: 'refresh-administrador',
};

/** Perfil de un profesor: sus datos personales llevan la especialidad y la fecha de contratación. */
export const PROFESOR_PROFILE: ProfileResponse = {
  usuarioId: 12,
  personaId: 4,
  correo: 'profesor1@prueba.test',
  rol: 'Profesor',
  activo: true,
  proteccion: 'Ninguna',
  fechaCreacion: '2025-12-01T14:00:00Z',
  ultimoIngreso: '2026-03-04T23:30:00Z',
  fechaCambioContrasena: '2025-12-02T15:10:00Z',
  datosPersonales: {
    cedula: '2-2222-2222',
    nombre: 'Andrés',
    apellidos: 'Solano Vargas',
    telefono: '8777-7777',
    fechaNacimiento: null,
    direccion: null,
    fechaRegistro: null,
    especialidad: 'Programación',
    fechaContratacion: '2025-12-01',
  },
};

/** Perfil de un administrador: solo los datos personales comunes. */
export const ADMINISTRADOR_PROFILE: ProfileResponse = {
  usuarioId: 1,
  personaId: 1,
  correo: 'admin@prueba.test',
  rol: 'Administrador',
  activo: true,
  proteccion: 'Ninguna',
  fechaCreacion: '2025-11-01T12:00:00Z',
  ultimoIngreso: null,
  fechaCambioContrasena: null,
  datosPersonales: {
    cedula: '3-3333-3333',
    nombre: 'Laura',
    apellidos: 'Jiménez Mora',
    telefono: '8666-6666',
    fechaNacimiento: null,
    direccion: null,
    fechaRegistro: null,
    especialidad: null,
    fechaContratacion: null,
  },
};

/** Perfil del estudiante de demostración (RF-62): la API rechaza cualquier cambio a su cuenta (RN-53). */
export const ESTUDIANTE_DEMO_PROFILE: ProfileResponse = {
  ...ESTUDIANTE_PROFILE,
  usuarioId: 223,
  personaId: 23,
  correo: 'estudiante.demo@demo.local',
  proteccion: 'Demo',
};

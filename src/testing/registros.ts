import type { RegistroAuditoriaResponse, RegistroErrorDetailResponse, RegistroErrorResponse } from '../app/api/models';
import type { Page } from '../app/api/pagination';
import { pageOf } from './catalogos';

// Los datos de las pruebas de sistema: registros de auditoría y de errores. Se llama `registros.ts`
// (no `sistema.ts`) para que la regla de ESLint entre áreas (§2.4) no lo confunda con la carpeta del
// área. Los `cambios` tienen la forma de `AuditRules` de la API: claves en camelCase, enums como
// texto, fechas ISO, y `{ antes, despues }` en las modificaciones (punto 3 de `SPEC-08-auditoria`).

export { pageOf } from './catalogos';

/** La operación del retiro de la matrícula 2047 y del cupo del grupo 5: dos registros, una petición. */
export const OPERACION_RETIRO = '9a41c0e25b7d4f3a8e6c1d2b0a9f8e7d';

/** Modificación de una matrícula por un administrador: el retiro, con fecha y motivo. */
export const AUDITORIA_MODIFICACION: RegistroAuditoriaResponse = {
  id: 120,
  fecha: '2026-11-19T16:12:00Z',
  accion: 'Modificacion',
  entidad: 'Matricula',
  entidadId: 2047,
  usuarioId: 1,
  usuarioCorreo: 'sofia.mendez@correo.test',
  usuarioRol: 'Administrador',
  operacionId: OPERACION_RETIRO,
  cambios: {
    estado: { antes: 'Activa', despues: 'Retirada' },
    fechaRetiro: { antes: null, despues: '2026-11-19' },
    motivoRetiro: { antes: null, despues: 'RetiroVoluntario' },
  },
};

/** Modificación del grupo en la misma operación: el cupo liberado. */
export const AUDITORIA_GRUPO: RegistroAuditoriaResponse = {
  id: 119,
  fecha: '2026-11-19T16:12:00Z',
  accion: 'Modificacion',
  entidad: 'Grupo',
  entidadId: 5,
  usuarioId: 1,
  usuarioCorreo: 'sofia.mendez@correo.test',
  usuarioRol: 'Administrador',
  operacionId: OPERACION_RETIRO,
  cambios: { cuposOcupados: { antes: 18, despues: 17 } },
};

/** Creación de una cuenta: la contraseña enmascarada (RN-44), un enum, un booleano y un id. */
export const AUDITORIA_CREACION: RegistroAuditoriaResponse = {
  id: 110,
  fecha: '2026-11-19T15:40:00Z',
  accion: 'Creacion',
  entidad: 'Usuario',
  entidadId: 58,
  usuarioId: 1,
  usuarioCorreo: 'sofia.mendez@correo.test',
  usuarioRol: 'Administrador',
  operacionId: 'c3d7e1a95b2f48e6a0d4b7c9e2f1a385',
  cambios: {
    correo: 'luis.navarro@correo.test',
    passwordHash: null,
    tempPasswordHash: '***',
    tempPasswordExpira: '2026-11-22T15:40:00+00:00',
    tempPasswordMotivo: 'CuentaNueva',
    rol: 'Estudiante',
    activo: true,
    origenRegistro: 'Administrador',
    creadoPorId: 1,
    fechaCambioContrasena: null,
  },
};

/** Eliminación de un aula, con sus últimos valores. */
export const AUDITORIA_ELIMINACION: RegistroAuditoriaResponse = {
  id: 90,
  fecha: '2026-11-15T17:20:00Z',
  accion: 'Eliminacion',
  entidad: 'Aula',
  entidadId: 9,
  usuarioId: 1,
  usuarioCorreo: 'sofia.mendez@correo.test',
  usuarioRol: 'Administrador',
  operacionId: '1f8e3b6a7c2d4e5f9a0b1c2d3e4f5a6b',
  cambios: { codigo: 'D-010', ubicacion: null, capacidad: 12, activo: false },
};

/** Creación de un periodo por el Sistema (sin autor, RN-45): solo fechas `DateOnly`. */
export const AUDITORIA_SISTEMA: RegistroAuditoriaResponse = {
  id: 5,
  fecha: '2026-07-01T08:00:00Z',
  accion: 'Creacion',
  entidad: 'Periodo',
  entidadId: 5,
  usuarioId: null,
  usuarioCorreo: null,
  usuarioRol: null,
  operacionId: '7d2a9c4e1b3f5a6c8e0d2f4a6b8c0e1d',
  cambios: {
    nombre: '2026-II',
    inicioMatricula: '2026-06-29',
    finMatricula: '2026-07-17',
    inicioClases: '2026-07-20',
    finClases: '2026-10-16',
    fechaLimiteRetiro: '2026-08-07',
  },
};

/** Modificación de un curso: el costo (moneda). */
export const AUDITORIA_CURSO: RegistroAuditoriaResponse = {
  id: 80,
  fecha: '2026-11-18T23:02:00Z',
  accion: 'Modificacion',
  entidad: 'Curso',
  entidadId: 4,
  usuarioId: 2,
  usuarioCorreo: 'roberto.castillo@correo.test',
  usuarioRol: 'Administrador',
  operacionId: 'e5b20f7c3a1d4b6e8f0a2c4d6e8f0a1b',
  cambios: { costo: { antes: 32000, despues: 35000 } },
};

export const AUDITORIA_PAGE: Page<RegistroAuditoriaResponse> = pageOf(
  [
    AUDITORIA_MODIFICACION,
    AUDITORIA_GRUPO,
    AUDITORIA_CREACION,
    AUDITORIA_CURSO,
    AUDITORIA_ELIMINACION,
    AUDITORIA_SISTEMA,
  ],
  1,
  20,
  1284,
);

/** Un error no controlado en una solicitud, con usuario. */
export const ERROR_SOLICITUD: RegistroErrorResponse = {
  id: 15,
  fecha: '2026-11-18T22:15:00Z',
  origen: 'Peticion',
  descripcion: 'Error no controlado en GET /api/v1/aulas',
  tipoExcepcion: 'Npgsql.PostgresException',
  mensaje: '42703: column a.nombre does not exist',
  metodo: 'GET',
  ruta: '/api/v1/aulas',
  usuarioId: 3,
  usuarioRol: 'Profesor',
  traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
};

/** Un correo que no se pudo enviar: sin método ni ruta. */
export const ERROR_CORREO: RegistroErrorResponse = {
  id: 16,
  fecha: '2026-11-19T15:40:00Z',
  origen: 'Correo',
  descripcion: 'No se pudo enviar el correo de contraseña temporal a luis.navarro@correo.test',
  tipoExcepcion: 'MailKit.Net.Smtp.SmtpCommandException',
  mensaje: '550 5.1.1 Mailbox unavailable',
  metodo: null,
  ruta: null,
  usuarioId: 1,
  usuarioRol: 'Administrador',
  traceId: 'c3d7e1a95b2f48e6a0d4b7c9e2f1a385',
};

/** Un error de una solicitud sin sesión. */
export const ERROR_SIN_SESION: RegistroErrorResponse = {
  id: 12,
  fecha: '2026-11-13T01:48:00Z',
  origen: 'Peticion',
  descripcion: 'Error no controlado en GET /api/v1/oferta-academica',
  tipoExcepcion: 'System.InvalidOperationException',
  mensaje: 'Sequence contains no elements',
  metodo: 'GET',
  ruta: '/api/v1/oferta-academica',
  usuarioId: null,
  usuarioRol: null,
  traceId: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
};

export const ERRORES_PAGE: Page<RegistroErrorResponse> = pageOf([ERROR_CORREO, ERROR_SOLICITUD, ERROR_SIN_SESION]);

/** El detalle del error de la solicitud, con el detalle técnico. */
export const ERROR_DETAIL: RegistroErrorDetailResponse = {
  ...ERROR_SOLICITUD,
  detalle: [
    'Npgsql.PostgresException (0x80004005): 42703: column a.nombre does not exist',
    '   at Npgsql.Internal.NpgsqlConnector.ReadMessageLong(Boolean async)',
    '   at Matricula.Application.Catalogos.AulaService.ListarAsync(ListarAulasRequest request, CancellationToken ct)',
  ].join('\n'),
};

/** El detalle del error de correo. */
export const ERROR_CORREO_DETAIL: RegistroErrorDetailResponse = {
  ...ERROR_CORREO,
  detalle: 'MailKit.Net.Smtp.SmtpCommandException: 550 5.1.1 Mailbox unavailable',
};

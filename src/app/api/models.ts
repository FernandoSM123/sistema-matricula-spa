// Nombres legibles de los tipos generados (docs/arquitectura.md §3.2). El resto del SPA importa de
// aquí, nunca de schema.d.ts. Cada módulo agrega los alias que usa.
import type { components } from './schema';

type Esquemas = components['schemas'];

export type Rol = Esquemas['Rol'];

/**
 * La protección de una cuenta (RN-53, `modo-demo` de la API): `Demo` no la cambia nadie;
 * `Propietario` (el administrador inicial), solo ella misma. La asignan las siembras de la API.
 */
export type ProteccionCuenta = Esquemas['ProteccionCuenta'];

/** El filtro por estado de los listados con activos e inactivos (RN-41, COR-07 de la API). Sin él, `Activos`. */
export type EstadoFilter = Esquemas['EstadoFilter'];

/**
 * Respuesta con token: login, cambio obligatorio, cambiar contraseña y renovación (§4.1).
 * `refreshToken` y `refreshExpiraEn` son `null` en el login con una temporal (RN-52).
 */
export type TokenResponse = Esquemas['TokenResponse'];

/** Cuerpo de `POST /auth/refresh` (RF-60). */
export type RefreshTokenRequest = Esquemas['RefreshTokenRequest'];

/** Cuerpos de `/auth`: login, cambio obligatorio, cambiar contraseña y olvido. */
export type LoginRequest = Esquemas['LoginRequest'];
export type RequiredPasswordChangeRequest = Esquemas['RequiredPasswordChangeRequest'];
export type ChangePasswordRequest = Esquemas['ChangePasswordRequest'];
export type ForgotPasswordRequest = Esquemas['ForgotPasswordRequest'];

/** Cuerpo del registro público de un estudiante (`POST /estudiantes/registro`). */
export type SignUpRequest = Esquemas['SignUpRequest'];

/** Respuesta con solo un mensaje para el usuario: olvido de contraseña y registro público. */
export type MessageResponse = Esquemas['MessageResponse'];

/** `GET /me`. */
export type ProfileResponse = Esquemas['ProfileResponse'];
export type DatosPersonalesResponse = Esquemas['DatosPersonalesResponse'];

/** Cuerpo de `PUT /me/datos-contacto`. */
export type UpdateContactoRequest = Esquemas['UpdateContactoRequest'];

/** Cuerpo de los errores de la API. Su forma interpretada es `ApiError` (§3.5). */
export type ProblemDetails = Esquemas['ProblemDetails'];
export type ValidationProblemDetails = Esquemas['ValidationProblemDetails'];

/** Modalidad de un grupo y día de un bloque de horario (enums, RUI-19). */
export type Modalidad = Esquemas['Modalidad'];
export type DiaSemana = Esquemas['DiaSemana'];

/** Un bloque del horario de un grupo. */
export type HorarioResponse = Esquemas['HorarioResponse'];

/** Un grupo `Abierto` del periodo vigente en la oferta académica (`GET /oferta-academica`, RF-50). */
export type OfertaAcademicaResponse = Esquemas['OfertaAcademicaResponse'];

/** Un periodo académico (`/periodos`, RF-35 a RF-38). */
export type PeriodoResponse = Esquemas['PeriodoResponse'];

/** Cuerpos de `POST /periodos` y `PUT /periodos/{id}`: el nombre y las cinco fechas (`'yyyy-MM-dd'`). */
export type CreatePeriodoRequest = Esquemas['CreatePeriodoRequest'];
export type UpdatePeriodoRequest = Esquemas['UpdatePeriodoRequest'];

/** Nivel de un curso (enum, RUI-19). */
export type NivelCurso = Esquemas['NivelCurso'];

/** Un curso (`/cursos`, RF-29 a RF-33), y los cuerpos de su registro y su edición. */
export type CursoResponse = Esquemas['CursoResponse'];
export type CreateCursoRequest = Esquemas['CreateCursoRequest'];
export type UpdateCursoRequest = Esquemas['UpdateCursoRequest'];

/** Un aula (`/aulas`, RF-39, RF-40), y los cuerpos de su registro y su edición. */
export type AulaResponse = Esquemas['AulaResponse'];
export type CreateAulaRequest = Esquemas['CreateAulaRequest'];
export type UpdateAulaRequest = Esquemas['UpdateAulaRequest'];

/** Estado de un grupo (enum, RUI-19). */
export type EstadoGrupo = Esquemas['EstadoGrupo'];

/** Un grupo en los listados (`GET /cursos/{id}/grupos`, `GET /grupos`…), con sus horarios (COR-05). */
export type GrupoResponse = Esquemas['GrupoResponse'];

/** El detalle de un grupo (`GET /grupos/{id}`, RF-44), que también devuelven su edición y agregar un bloque. */
export type GrupoDetailResponse = Esquemas['GrupoDetailResponse'];

/** Cuerpos de `POST /grupos` y `PUT /grupos/{id}` (RF-42, RF-45). `aulaId` es `null` en virtual. */
export type CreateGrupoRequest = Esquemas['CreateGrupoRequest'];
export type UpdateGrupoRequest = Esquemas['UpdateGrupoRequest'];

/** Cuerpo de `POST /grupos/{id}/estado` (RF-47). */
export type ChangeEstadoRequest = Esquemas['ChangeEstadoRequest'];

/** Los cuatro procesos de cambio de estado en lote de un periodo (RF-61). En la ruta van en minúsculas. */
export type ProcesoCambioEstado = Esquemas['ProcesoCambioEstado'];

/**
 * La vista previa de un proceso (`GET /periodos/{id}/cambios-estado/{proceso}`, RF-61): los grupos a
 * cambiar, a cancelar (solo en `Inicio`) y excluidos, por curso y NRC, sin paginación. `aviso` es
 * `null` si las fechas del periodo no lo piden; no bloquea.
 */
export type CambioEstadoPreviewResponse = Esquemas['CambioEstadoPreviewResponse'];

/** Un grupo de la vista previa. `motivo` solo en los excluidos. */
export type CambioEstadoGrupoResponse = Esquemas['CambioEstadoGrupoResponse'];

/** El resultado de ejecutar un proceso: los cambiados, los cancelados y los omitidos con su motivo. */
export type CambioEstadoResultResponse = Esquemas['CambioEstadoResultResponse'];

/** Cuerpo de `POST /periodos/{id}/cambios-estado/{proceso}`: de 1 a 500 ids, sin repetidos. */
export type ExecuteCambioEstadoRequest = Esquemas['ExecuteCambioEstadoRequest'];

/** Cuerpo de `POST /grupos/{id}/horarios` (RF-48): el día y las horas como `'HH:mm:ss'`. */
export type AddHorarioRequest = Esquemas['AddHorarioRequest'];

/**
 * Un bloque de un horario semanal que reúne varios grupos: la ocupación de un aula (RF-41) y los
 * horarios de las personas (RF-21, RF-28).
 */
export type BloqueHorarioResponse = Esquemas['BloqueHorarioResponse'];

/**
 * Un administrador (`/administradores`, RF-04, RF-55), la respuesta de su registro (con
 * `correoEnviado`: si salió el correo con la temporal, RF-05) y los cuerpos de su registro y su edición.
 */
export type AdministradorResponse = Esquemas['AdministradorResponse'];
export type AdministradorCreatedResponse = Esquemas['AdministradorCreatedResponse'];
export type CreateAdministradorRequest = Esquemas['CreateAdministradorRequest'];
export type UpdateAdministradorRequest = Esquemas['UpdateAdministradorRequest'];

/** Un estudiante (`/estudiantes`, RF-02, RF-15 a RF-19), la respuesta de su registro y sus cuerpos. */
export type EstudianteResponse = Esquemas['EstudianteResponse'];
export type EstudianteCreatedResponse = Esquemas['EstudianteCreatedResponse'];
export type CreateEstudianteRequest = Esquemas['CreateEstudianteRequest'];
export type UpdateEstudianteRequest = Esquemas['UpdateEstudianteRequest'];

/** Un profesor (`/profesores`, RF-03, RF-22 a RF-26), la respuesta de su registro y sus cuerpos. */
export type ProfesorResponse = Esquemas['ProfesorResponse'];
export type ProfesorCreatedResponse = Esquemas['ProfesorCreatedResponse'];
export type CreateProfesorRequest = Esquemas['CreateProfesorRequest'];
export type UpdateProfesorRequest = Esquemas['UpdateProfesorRequest'];

/** Estado de una matrícula y motivo de su retiro (enums, RUI-19). */
export type EstadoMatricula = Esquemas['EstadoMatricula'];
export type MotivoRetiro = Esquemas['MotivoRetiro'];

/**
 * Una matrícula (RF-20, RF-51 a RF-54), con el grupo, el curso, el periodo y el profesor. La
 * devuelven las listas de matrículas de un estudiante, matricular y cambiar de grupo.
 */
export type MatriculaResponse = Esquemas['MatriculaResponse'];

/** Un estudiante inscrito en un grupo (`GET /grupos/{id}/estudiantes`, RF-49), con su matrícula. */
export type EstudianteGrupoResponse = Esquemas['EstudianteGrupoResponse'];

/** Cuerpos de `POST /matriculas` (administrador), `POST /me/matriculas` (estudiante, sin su id) y del cambio de grupo. */
export type EnrollRequest = Esquemas['EnrollRequest'];
export type EnrollMeRequest = Esquemas['EnrollMeRequest'];
export type ChangeGrupoRequest = Esquemas['ChangeGrupoRequest'];

/** Respuesta de `POST /usuarios/{id}/reenviar-temporal` (RF-12): si salió el correo. */
export type ResendTemporaryPasswordResponse = Esquemas['ResendTemporaryPasswordResponse'];

/** Acción de un registro de auditoría y origen de un error (enums, RUI-19). */
export type AccionAuditoria = Esquemas['AccionAuditoria'];
export type OrigenError = Esquemas['OrigenError'];

/**
 * Un registro de auditoría (`GET /auditoria`, RF-57): un cambio de datos con su autor del momento
 * (`null` = Sistema, RN-45) y su operación. `cambios` llega como un objeto JSON sin tipo
 * (`unknown`): con `{ antes, despues }` por propiedad en las modificaciones, y con los valores en las
 * creaciones y eliminaciones (punto 3 de `SPEC-08-auditoria`). El SPA comprueba su forma al leerlo.
 */
export type RegistroAuditoriaResponse = Esquemas['RegistroAuditoriaResponse'];

/**
 * Un error inesperado registrado (`GET /errores`, RF-59), sin el detalle técnico, y su detalle
 * (`GET /errores/{id}`), con `detalle`. `traceId` son los 32 caracteres del código que ve el usuario.
 */
export type RegistroErrorResponse = Esquemas['RegistroErrorResponse'];
export type RegistroErrorDetailResponse = Esquemas['RegistroErrorDetailResponse'];

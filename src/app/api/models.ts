// Nombres legibles de los tipos generados (docs/arquitectura.md §3.2). El resto del SPA importa de
// aquí, nunca de schema.d.ts. Cada módulo agrega los alias que usa.
import type { components } from './schema';

type Esquemas = components['schemas'];

export type Rol = Esquemas['Rol'];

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

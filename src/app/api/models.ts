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

/** Un periodo académico (`GET /periodos/vigente`, RF-38). */
export type PeriodoResponse = Esquemas['PeriodoResponse'];

import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { NO_SESSION } from './http-context';
import {
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  MessageResponse,
  RefreshTokenRequest,
  RequiredPasswordChangeRequest,
  TokenResponse,
} from './models';

/** `/auth`: inicio y cierre de sesión, renovación y contraseñas. */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/auth`;

  /**
   * `POST /auth/login` (RF-06, RF-07, RF-11). Anónima. `401` con credenciales inválidas, `403 RN-29`
   * con la cuenta inactiva y `429` al superar el límite de intentos.
   */
  login(body: LoginRequest) {
    return this.http.post<TokenResponse>(`${this.url}/login`, body);
  }

  /**
   * `POST /auth/cambio-obligatorio` (RF-07, RN-24): define la contraseña después de ingresar con una
   * temporal. Devuelve el par nuevo, ya sin el cambio pendiente. `409 RN-25` si repite la temporal o
   * la actual.
   */
  changeRequiredPassword(body: RequiredPasswordChangeRequest) {
    return this.http.post<TokenResponse>(`${this.url}/cambio-obligatorio`, body);
  }

  /**
   * `POST /auth/cambiar-contrasena` (RF-09). Devuelve el par nuevo; las demás sesiones de la cuenta
   * terminan. `409 RF-09` con la actual incorrecta y `409 RN-25` si la nueva es igual a la actual.
   */
  changePassword(body: ChangePasswordRequest) {
    return this.http.post<TokenResponse>(`${this.url}/cambiar-contrasena`, body);
  }

  /**
   * `POST /auth/olvido-contrasena` (RF-10). Anónima. Responde siempre el mismo mensaje, exista o no
   * el correo (RN-28), y `429` al superar el límite.
   */
  forgotPassword(body: ForgotPasswordRequest) {
    return this.http.post<MessageResponse>(`${this.url}/olvido-contrasena`, body);
  }

  /** `POST /auth/logout` (RF-08): invalida todos los tokens de la cuenta. Responde `204`. */
  logout() {
    return this.http.post<void>(`${this.url}/logout`, null);
  }

  /**
   * `POST /auth/refresh` (RF-60): cambia el refresh token por un par nuevo (RN-51). Es anónima, así
   * que va sin el token de acceso (`NO_SESSION`). Cualquier rechazo es un `401 RF-60`.
   */
  refresh(refreshToken: string) {
    return this.http.post<TokenResponse>(`${this.url}/refresh`, { refreshToken } satisfies RefreshTokenRequest, {
      context: new HttpContext().set(NO_SESSION, true),
    });
  }
}

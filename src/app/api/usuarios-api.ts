import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { ResendTemporaryPasswordResponse } from './models';

/**
 * `/usuarios/{id}/…` (RF-12, RF-14), solo del administrador, con el `usuarioId` de la cuenta (no el
 * id del administrador, estudiante o profesor). Desactivar y reactivar por aquí es la misma
 * operación que por `/estudiantes/{id}/…` o `/profesores/{id}/…` (RN-38); los administradores solo
 * tienen esta.
 */
@Injectable({ providedIn: 'root' })
export class UsuariosApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/usuarios`;

  /**
   * `POST /usuarios/{id}/reenviar-temporal` (RF-12, RN-23, RN-27): `200` con `correoEnviado`, que
   * es `false` si el correo no salió; `409 RN-29` si la cuenta está inactiva.
   */
  resendTemporaryPassword(usuarioId: number) {
    return this.http.post<ResendTemporaryPasswordResponse>(`${this.url}/${usuarioId}/reenviar-temporal`, null);
  }

  /**
   * `POST /usuarios/{id}/desactivar` (RF-14, RN-29): `204`, `409 RN-30` si es el último
   * administrador activo, y las guardas de la cuenta (`RN-36`, `RN-37`).
   */
  deactivate(usuarioId: number) {
    return this.http.post<void>(`${this.url}/${usuarioId}/desactivar`, null);
  }

  /** `POST /usuarios/{id}/reactivar` (RF-14, RN-39): `204`. */
  reactivate(usuarioId: number) {
    return this.http.post<void>(`${this.url}/${usuarioId}/reactivar`, null);
  }
}

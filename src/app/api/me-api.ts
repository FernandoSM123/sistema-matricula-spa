import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { ProfileResponse, UpdateContactoRequest } from './models';

/** `/me`: lo de quien inició sesión. El cliente nunca envía el id del usuario (RN-18, §3.3). */
@Injectable({ providedIn: 'root' })
export class MeApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/me`;

  /** `GET /me` (RF-13) para las vistas (`V-06`, `V-08`). Se llama desde un inicializador de campo del componente. */
  profileResource() {
    return httpResource<ProfileResponse>(() => this.url);
  }

  /**
   * `GET /me`, como acción: la usa `SessionService` para el nombre del menú de la cuenta, fuera de
   * una vista.
   */
  getProfile() {
    return this.http.get<ProfileResponse>(this.url);
  }

  /** `PUT /me/datos-contacto`: el estudiante cambia su teléfono y su dirección. Devuelve el perfil. */
  updateContacto(body: UpdateContactoRequest) {
    return this.http.put<ProfileResponse>(`${this.url}/datos-contacto`, body);
  }
}

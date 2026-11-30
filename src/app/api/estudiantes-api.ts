import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { MessageResponse, SignUpRequest } from './models';

/** `/estudiantes`. `acceso` agrega el registro público; `personas`, la administración. */
@Injectable({ providedIn: 'root' })
export class EstudiantesApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/estudiantes`;

  /**
   * `POST /estudiantes/registro` (RF-01): el registro público, anónimo. Siempre crea un estudiante
   * (RN-19) y no inicia sesión. `201` con un mensaje, `409 RN-21` si la cédula o el correo ya
   * existen, y `429` al superar el límite.
   */
  signUp(body: SignUpRequest) {
    return this.http.post<MessageResponse>(`${this.url}/registro`, body);
  }
}

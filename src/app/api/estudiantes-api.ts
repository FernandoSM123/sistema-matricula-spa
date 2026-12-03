import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import {
  CreateEstudianteRequest,
  EstudianteCreatedResponse,
  EstudianteResponse,
  MessageResponse,
  SignUpRequest,
  UpdateEstudianteRequest,
} from './models';
import { ListParams, Page, toParams } from './pagination';

/** Filtros de `GET /estudiantes` (RFF-11), con los nombres de la API. */
export type EstudiantesFilters = ListParams;

/**
 * `/estudiantes`. `acceso` agrega el registro público (anónimo); `personas`, la administración
 * (RF-02, RF-16 a RF-19), solo del administrador. Con un id `null` (una dirección con un id
 * inválido), `getResource` no pide nada. Las matrículas y el horario los agrega `matricula`.
 */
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

  /** `GET /estudiantes`: `search` busca en nombre, apellidos, cédula o correo (RF-16, RN-41). */
  listResource(filters: () => EstudiantesFilters) {
    return httpResource<Page<EstudianteResponse>>(() => ({ url: this.url, params: toParams(filters()) }));
  }

  /** `GET /estudiantes/{id}` (RF-17): `404` si no existe. */
  getResource(id: () => number | null) {
    return httpResource<EstudianteResponse>(() => {
      const value = id();
      return value === null ? undefined : `${this.url}/${value}`;
    });
  }

  /**
   * `POST /estudiantes` (RF-02, RF-05): `201` con el estudiante y `correoEnviado`, `409 RN-13` o
   * `409 RN-39` (con `estudianteId` y `usuarioId`).
   */
  create(body: CreateEstudianteRequest) {
    return this.http.post<EstudianteCreatedResponse>(this.url, body);
  }

  /** `PUT /estudiantes/{id}` (RF-18, RN-31): `200` con el estudiante, `404` o `409 RN-13`. */
  update(id: number, body: UpdateEstudianteRequest) {
    return this.http.put<EstudianteResponse>(`${this.url}/${id}`, body);
  }

  /** `POST /estudiantes/{id}/desactivar` (RF-19, RN-38): `204`, o `409 RN-36` con matrículas activas. */
  deactivate(id: number) {
    return this.http.post<void>(`${this.url}/${id}/desactivar`, null);
  }

  /** `POST /estudiantes/{id}/reactivar` (RF-19, RN-38, RN-39): `204`. */
  reactivate(id: number) {
    return this.http.post<void>(`${this.url}/${id}/reactivar`, null);
  }

  /** `DELETE /estudiantes/{id}` (RF-19, RN-35): `204`, o `409 RN-34` si tuvo matrículas. */
  delete(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

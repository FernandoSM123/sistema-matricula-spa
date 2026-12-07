import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { MatriculasFilters } from './matriculas-api';
import {
  BloqueHorarioResponse,
  EnrollMeRequest,
  GrupoResponse,
  MatriculaResponse,
  ProfileResponse,
  UpdateContactoRequest,
} from './models';
import { Page, toParams } from './pagination';
import { ProfesorGruposFilters } from './profesores-api';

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

  /**
   * `GET /me/matriculas` (RF-20, RF-54), del estudiante: por inicio de clases del periodo (los más
   * recientes primero) y curso. Con `undefined` (por ejemplo, mientras se sabe si hay periodo
   * vigente), no pide nada.
   */
  matriculasResource(filters: () => MatriculasFilters | undefined) {
    return httpResource<Page<MatriculaResponse>>(() => {
      const params = filters();
      return params === undefined ? undefined : { url: `${this.url}/matriculas`, params: toParams(params) };
    });
  }

  /**
   * `POST /me/matriculas` (RF-51), del estudiante: la API toma su identidad de la sesión (RN-18).
   * `201` con la matrícula; `404` del grupo; `409` `RN-01` a `RN-06`, `RN-11` o `CONCURRENCIA`.
   */
  enroll(grupoId: number) {
    const body: EnrollMeRequest = { grupoId };
    return this.http.post<MatriculaResponse>(`${this.url}/matriculas`, body);
  }

  /**
   * `GET /me/grupos` (RF-27), del profesor: sus grupos, con los horarios (COR-05). Sin `periodoId`,
   * todos los periodos. Con `undefined`, no pide nada.
   */
  gruposResource(filters: () => ProfesorGruposFilters | undefined) {
    return httpResource<Page<GrupoResponse>>(() => {
      const params = filters();
      return params === undefined ? undefined : { url: `${this.url}/grupos`, params: toParams(params) };
    });
  }

  /**
   * `GET /me/horario` (RF-21, RF-28), del estudiante (sus grupos con matrícula activa) o del
   * profesor (sus grupos). Con el periodo `undefined` no pide nada; con `null`, el vigente (sin
   * `periodoId`), y `404` si no hay vigente.
   */
  horarioResource(periodoId: () => number | null | undefined) {
    return httpResource<BloqueHorarioResponse[]>(() => {
      const periodo = periodoId();
      return periodo === undefined
        ? undefined
        : { url: `${this.url}/horario`, params: toParams({ periodoId: periodo }) };
    });
  }
}

import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import {
  BloqueHorarioResponse,
  CreateProfesorRequest,
  GrupoResponse,
  ProfesorCreatedResponse,
  ProfesorResponse,
  UpdateProfesorRequest,
} from './models';
import { ListParams, Page, toParams } from './pagination';

/** Filtros de `GET /profesores` (RFF-11), con los nombres de la API. */
export type ProfesoresFilters = ListParams;

/**
 * Filtros de los grupos de un profesor (`GET /me/grupos` y `GET /profesores/{id}/grupos`, RF-27),
 * con los nombres de la API. Sin `periodoId`, todos los periodos.
 */
export interface ProfesorGruposFilters {
  page?: number;
  pageSize?: number;
  periodoId?: number;
}

/**
 * `/profesores` (RF-03, RF-22 a RF-26), solo del administrador. Con un id `null` (una dirección con
 * un id inválido), `getResource` no pide nada. `matricula` agrega los grupos y el horario.
 */
@Injectable({ providedIn: 'root' })
export class ProfesoresApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/profesores`;

  /**
   * `GET /profesores`: `search` busca en nombre, apellidos, cédula, especialidad o correo (RF-23,
   * RN-41).
   */
  listResource(filters: () => ProfesoresFilters) {
    return httpResource<Page<ProfesorResponse>>(() => ({ url: this.url, params: toParams(filters()) }));
  }

  /**
   * `GET /profesores` como `Observable`, para las búsquedas de `SearchSelect` (el filtro de profesor
   * de `V-28` y el profesor de `V-29`), que buscan con cada texto nuevo.
   */
  list(filters: ProfesoresFilters) {
    return this.http.get<Page<ProfesorResponse>>(this.url, { params: toParams(filters) });
  }

  /** `GET /profesores/{id}` (RF-24): `404` si no existe. */
  getResource(id: () => number | null) {
    return httpResource<ProfesorResponse>(() => {
      const value = id();
      return value === null ? undefined : `${this.url}/${value}`;
    });
  }

  /**
   * `POST /profesores` (RF-03, RF-05): `201` con el profesor y `correoEnviado`, `409 RN-13` o
   * `409 RN-39` (con `profesorId` y `usuarioId`).
   */
  create(body: CreateProfesorRequest) {
    return this.http.post<ProfesorCreatedResponse>(this.url, body);
  }

  /** `PUT /profesores/{id}` (RF-25, RN-31): `200` con el profesor, `404` o `409 RN-13`. */
  update(id: number, body: UpdateProfesorRequest) {
    return this.http.put<ProfesorResponse>(`${this.url}/${id}`, body);
  }

  /** `POST /profesores/{id}/desactivar` (RF-26, RN-38): `204`, o `409 RN-37` con grupos vigentes. */
  deactivate(id: number) {
    return this.http.post<void>(`${this.url}/${id}/desactivar`, null);
  }

  /** `POST /profesores/{id}/reactivar` (RF-26, RN-38, RN-39): `204`. */
  reactivate(id: number) {
    return this.http.post<void>(`${this.url}/${id}/reactivar`, null);
  }

  /** `DELETE /profesores/{id}` (RF-26, RN-35): `204`, o `409 RN-34` si tuvo grupos. */
  delete(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /**
   * `GET /profesores/{id}/grupos` (RF-27): los grupos del profesor, con los horarios (COR-05). Sin
   * `periodoId`, todos los periodos. Con un id `null` o los filtros `undefined`, no pide nada.
   */
  gruposResource(id: () => number | null, filters: () => ProfesorGruposFilters | undefined) {
    return httpResource<Page<GrupoResponse>>(() => {
      const value = id();
      const params = filters();
      return value === null || params === undefined
        ? undefined
        : { url: `${this.url}/${value}/grupos`, params: toParams(params) };
    });
  }

  /**
   * `GET /profesores/{id}/horario` (RF-28): los bloques de sus grupos. Con un id `null` o el periodo
   * `undefined` no pide nada; con `null`, el vigente (sin `periodoId`), y `404` si no hay vigente.
   */
  horarioResource(id: () => number | null, periodoId: () => number | null | undefined) {
    return httpResource<BloqueHorarioResponse[]>(() => {
      const value = id();
      const periodo = periodoId();
      return value === null || periodo === undefined
        ? undefined
        : { url: `${this.url}/${value}/horario`, params: toParams({ periodoId: periodo }) };
    });
  }
}

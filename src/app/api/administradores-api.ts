import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import {
  AdministradorCreatedResponse,
  AdministradorResponse,
  CreateAdministradorRequest,
  UpdateAdministradorRequest,
} from './models';
import { ListParams, Page, toParams } from './pagination';

/** Filtros de `GET /administradores` (RFF-11), con los nombres de la API. */
export type AdministradoresFilters = ListParams;

/**
 * `/administradores` (RF-04, RF-55), solo del administrador. Desactivar, reactivar y reenviar la
 * temporal de un administrador van por su `usuarioId`, en `UsuariosApi` (RN-38); los
 * administradores nunca se eliminan (RN-35). Con un id `null` (una dirección con un id inválido),
 * `getResource` no pide nada.
 */
@Injectable({ providedIn: 'root' })
export class AdministradoresApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/administradores`;

  /** `GET /administradores`: `search` busca en nombre, apellidos, cédula o correo (RF-55, RN-41). */
  listResource(filters: () => AdministradoresFilters) {
    return httpResource<Page<AdministradorResponse>>(() => ({ url: this.url, params: toParams(filters()) }));
  }

  /** `GET /administradores/{id}` (RF-55): `404` si no existe. */
  getResource(id: () => number | null) {
    return httpResource<AdministradorResponse>(() => {
      const value = id();
      return value === null ? undefined : `${this.url}/${value}`;
    });
  }

  /**
   * `POST /administradores` (RF-04, RF-05): `201` con el administrador y `correoEnviado`,
   * `409 RN-13` o `409 RN-39` (solo con `usuarioId`).
   */
  create(body: CreateAdministradorRequest) {
    return this.http.post<AdministradorCreatedResponse>(this.url, body);
  }

  /** `PUT /administradores/{id}` (RF-55): `200` con el administrador, `404` o `409 RN-13`. */
  update(id: number, body: UpdateAdministradorRequest) {
    return this.http.put<AdministradorResponse>(`${this.url}/${id}`, body);
  }
}

import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { AulaResponse, BloqueHorarioResponse, CreateAulaRequest, UpdateAulaRequest } from './models';
import { ListParams, Page, toParams } from './pagination';

/** Filtros de `GET /aulas` (RFF-18): `search` busca por código o ubicación. */
export type AulasFilters = ListParams;

/**
 * `/aulas` (RF-39, RF-40). Las consultas son del administrador y del profesor; las acciones, del
 * administrador, como la ocupación. Las consultas se llaman desde un inicializador de campo del
 * componente; con un id `null`, no piden nada.
 */
@Injectable({ providedIn: 'root' })
export class AulasApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/aulas`;

  /** `GET /aulas`: ordenadas por código (RF-40, RN-41). */
  listResource(filters: () => AulasFilters) {
    return httpResource<Page<AulaResponse>>(() => ({ url: this.url, params: toParams(filters()) }));
  }

  /** `GET /aulas` como `Observable`, para la búsqueda del aula de `V-29` (`SearchSelect`). */
  list(filters: AulasFilters) {
    return this.http.get<Page<AulaResponse>>(this.url, { params: toParams(filters) });
  }

  /** `GET /aulas/{id}`: `404` si no existe. */
  getResource(id: () => number | null) {
    return httpResource<AulaResponse>(() => {
      const value = id();
      return value === null ? undefined : `${this.url}/${value}`;
    });
  }

  /**
   * `GET /aulas/{id}/ocupacion` (RF-41, consulta 8), del administrador: los bloques de los grupos
   * no cancelados del aula en el periodo, ordenados por día y hora. Sin `periodoId`, el vigente; si
   * no hay vigente, `404`. Con un id `null` o un periodo `undefined` (todavía sin decidir), no pide
   * nada; con `null`, pide el vigente.
   */
  ocupacionResource(id: () => number | null, periodoId: () => number | null | undefined) {
    return httpResource<BloqueHorarioResponse[]>(() => {
      const value = id();
      const periodo = periodoId();
      return value === null || periodo === undefined
        ? undefined
        : { url: `${this.url}/${value}/ocupacion`, params: toParams({ periodoId: periodo }) };
    });
  }

  /** `POST /aulas` (RF-39): `201`, `409 RN-13` o `409 RN-39` (con `aulaId`). */
  create(body: CreateAulaRequest) {
    return this.http.post<AulaResponse>(this.url, body);
  }

  /** `PUT /aulas/{id}` (RF-40): `200` con el aula, `404`, `409 RN-13` o `409 RN-09` (capacidad). */
  update(id: number, body: UpdateAulaRequest) {
    return this.http.put<AulaResponse>(`${this.url}/${id}`, body);
  }

  /** `POST /aulas/{id}/desactivar` (RF-40): `204`, o `409 RN-37` con grupos vigentes. */
  deactivate(id: number) {
    return this.http.post<void>(`${this.url}/${id}/desactivar`, null);
  }

  /** `POST /aulas/{id}/reactivar` (RF-40, RN-39): `204`. */
  reactivate(id: number) {
    return this.http.post<void>(`${this.url}/${id}/reactivar`, null);
  }

  /** `DELETE /aulas/{id}` (RF-40): `204`, o `409 RN-34` si tuvo grupos. */
  delete(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

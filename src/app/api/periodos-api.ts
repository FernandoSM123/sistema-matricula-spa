import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { CreatePeriodoRequest, PeriodoResponse, UpdatePeriodoRequest } from './models';
import { ListParams, Page, toParams } from './pagination';

/** Filtros de `GET /periodos` (RFF-21): `search` busca por nombre. Los periodos no se desactivan. */
export type PeriodosFilters = Omit<ListParams, 'incluirInactivos' | 'estado'>;

/**
 * `/periodos` (RF-35 a RF-38). Las consultas son con sesión, salvo el vigente, que es anónimo; las
 * acciones, del administrador. Las consultas se llaman desde un inicializador de campo del
 * componente; con un id `null`, no piden nada.
 */
@Injectable({ providedIn: 'root' })
export class PeriodosApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/periodos`;

  /**
   * `GET /periodos` (RF-36): los más recientes primero (por inicio de clases). Con los filtros
   * `undefined`, no pide nada (las matrículas actuales de `V-31` no tienen filtro de periodo).
   */
  listResource(filters: () => PeriodosFilters | undefined) {
    return httpResource<Page<PeriodoResponse>>(() => {
      const current = filters();
      return current === undefined ? undefined : { url: this.url, params: toParams(current) };
    });
  }

  /** `GET /periodos` como `Observable`, para la búsqueda del periodo de `V-29` (`SearchSelect`). */
  list(filters: PeriodosFilters) {
    return this.http.get<Page<PeriodoResponse>>(this.url, { params: toParams(filters) });
  }

  /**
   * `GET /periodos/vigente` (RF-38), anónimo. Sin periodo vigente responde `404`, que no es un error
   * para la vista (RFF-07). Con `enabled` en `false`, no pide nada (la edición de `V-29`).
   */
  vigenteResource(enabled: () => boolean = () => true) {
    return httpResource<PeriodoResponse>(() => (enabled() ? `${this.url}/vigente` : undefined));
  }

  /** `GET /periodos/{id}` (RF-36): `404` si no existe. */
  getResource(id: () => number | null) {
    return httpResource<PeriodoResponse>(() => {
      const value = id();
      return value === null ? undefined : `${this.url}/${value}`;
    });
  }

  /** `POST /periodos` (RF-35): `201`, `400` (RN-16, por fecha) o `409 RN-13`. */
  create(body: CreatePeriodoRequest) {
    return this.http.post<PeriodoResponse>(this.url, body);
  }

  /** `PUT /periodos/{id}` (RF-36): `200` con el periodo, `400`, `404` o `409 RN-13`. */
  update(id: number, body: UpdatePeriodoRequest) {
    return this.http.put<PeriodoResponse>(`${this.url}/${id}`, body);
  }

  /** `DELETE /periodos/{id}` (RF-37): `204`, o `409 RN-34` si tiene grupos. */
  delete(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

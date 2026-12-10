import { httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { OrigenError, RegistroErrorDetailResponse, RegistroErrorResponse } from './models';
import { Page, toParams } from './pagination';

/**
 * Filtros de `GET /errores` (RF-59, consulta 12), con los nombres de la API, todos combinables.
 * `desde` y `hasta` son fechas locales del instituto (`yyyy-MM-dd`), ambas incluidas. `traceId`
 * acepta el código completo que ve el usuario o sus 32 caracteres: la API lo normaliza. `search`
 * busca en el mensaje, el tipo de error y la ruta (`SPEC-09-errores`).
 */
export interface ErroresFilters {
  page?: number;
  pageSize?: number;
  desde?: string;
  hasta?: string;
  origen?: OrigenError;
  traceId?: string;
  search?: string;
}

/**
 * `/errores` (RF-59): los errores inesperados registrados, solo de lectura y solo del administrador.
 * Se depuran a los 90 días (RN-49).
 */
@Injectable({ providedIn: 'root' })
export class ErroresApi {
  private readonly url = `${inject(API_URL)}/errores`;

  /**
   * `GET /errores`: `200` paginado, del más reciente al más antiguo, sin el detalle técnico; `400`
   * con el filtro inválido (`traceId` sin formato válido, `desde` posterior a `hasta`). Con
   * `undefined`, no pide nada.
   */
  listResource(filters: () => ErroresFilters | undefined) {
    return httpResource<Page<RegistroErrorResponse>>(() => {
      const params = filters();
      return params === undefined ? undefined : { url: this.url, params: toParams(params) };
    });
  }

  /** `GET /errores/{id}`: con el detalle técnico; `404` si no existe o ya se depuró. Con `null`, nada. */
  getResource(id: () => number | null) {
    return httpResource<RegistroErrorDetailResponse>(() => {
      const value = id();
      return value === null ? undefined : `${this.url}/${value}`;
    });
  }
}

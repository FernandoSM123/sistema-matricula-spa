import { httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { AccionAuditoria, RegistroAuditoriaResponse } from './models';
import { Page, toParams } from './pagination';

/**
 * Filtros de `GET /auditoria` (RF-57, consulta 11), con los nombres de la API, todos combinables.
 * `entidad` es el nombre de la clase (`Matricula`), sin distinguir mayúsculas; `entidadId` la exige.
 * `desde` y `hasta` son fechas locales del instituto (`yyyy-MM-dd`), ambas incluidas. `search` busca
 * en el correo del autor (supuestos 7 a 10 de `SPEC-08-auditoria`).
 */
export interface AuditoriaFilters {
  page?: number;
  pageSize?: number;
  entidad?: string;
  entidadId?: number;
  usuarioId?: number;
  accion?: AccionAuditoria;
  desde?: string;
  hasta?: string;
  operacionId?: string;
  search?: string;
}

/**
 * `/auditoria` (RF-57): los cambios de datos, solo de lectura y solo del administrador (RN-43). Del
 * más reciente al más antiguo.
 */
@Injectable({ providedIn: 'root' })
export class AuditoriaApi {
  private readonly url = `${inject(API_URL)}/auditoria`;

  /**
   * `GET /auditoria`: `200` paginado; `400` con el filtro inválido (`entidadId` sin `entidad`, una
   * entidad desconocida, `desde` posterior a `hasta`). Con `undefined`, no pide nada.
   */
  listResource(filters: () => AuditoriaFilters | undefined) {
    return httpResource<Page<RegistroAuditoriaResponse>>(() => {
      const params = filters();
      return params === undefined ? undefined : { url: this.url, params: toParams(params) };
    });
  }
}

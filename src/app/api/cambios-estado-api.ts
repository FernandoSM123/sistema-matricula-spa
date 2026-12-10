import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import {
  CambioEstadoPreviewResponse,
  CambioEstadoResultResponse,
  ExecuteCambioEstadoRequest,
  ProcesoCambioEstado,
} from './models';

/** El periodo y el proceso de la vista previa. */
export interface CambioEstadoParams {
  periodoId: number;
  proceso: ProcesoCambioEstado;
}

/**
 * `/periodos/{id}/cambios-estado/{proceso}` (RF-61), solo del administrador (`403` para otro rol).
 * El proceso va en la ruta en minúsculas (`apertura`), como en la documentación de la API, que no
 * distingue mayúsculas. Errores: `400` (proceso o `grupoIds` inválidos), `404` (periodo inexistente)
 * y, al ejecutar, `409 CONCURRENCIA`.
 */
@Injectable({ providedIn: 'root' })
export class CambiosEstadoApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/periodos`;

  /**
   * `GET …/cambios-estado/{proceso}`: la vista previa, sin cambiar nada. Con `undefined` (sin
   * periodo elegido), no pide nada.
   */
  previewResource(params: () => CambioEstadoParams | undefined) {
    return httpResource<CambioEstadoPreviewResponse>(() => {
      const value = params();
      return value === undefined ? undefined : this.path(value.periodoId, value.proceso);
    });
  }

  /**
   * `POST …/cambios-estado/{proceso}` con los grupos elegidos. La API vuelve a evaluar cada uno: el
   * que ya no cumple queda en `omitidos`, sin error. Todo o nada en un solo guardado.
   */
  execute(periodoId: number, proceso: ProcesoCambioEstado, grupoIds: readonly number[]) {
    const body: ExecuteCambioEstadoRequest = { grupoIds: [...grupoIds] };
    return this.http.post<CambioEstadoResultResponse>(this.path(periodoId, proceso), body);
  }

  private path(periodoId: number, proceso: ProcesoCambioEstado): string {
    return `${this.url}/${periodoId}/cambios-estado/${proceso.toLowerCase()}`;
  }
}

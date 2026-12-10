import type { Params } from '@angular/router';
import type { ProcesoCambioEstado } from '../../../api/models';
import { toId } from '../../route-id';
import { procesoInfo, toProceso } from './procesos';

/** Los parámetros de `V-39` tal como llegan de la URL (§3.4). */
export interface CambioEstadoQuery {
  periodoId?: string;
  proceso?: string;
}

/**
 * Lo elegido en `V-39`, ya normalizado. Sin `periodoId`, la vista usa el vigente; sin `proceso`, el
 * que sugieren las fechas del periodo (decisión 4). Ninguno de los dos se escribe en la URL hasta
 * que el administrador los elige.
 */
export interface CambioEstadoSelection {
  periodoId?: number;
  proceso?: ProcesoCambioEstado;
}

/** De la URL a la selección. Lo que no es válido se ignora, para no mostrar un `400`. */
export function toCambioEstadoSelection(query: CambioEstadoQuery): CambioEstadoSelection {
  const selection: CambioEstadoSelection = {};
  const periodoId = toId(query.periodoId);
  if (periodoId !== null) selection.periodoId = periodoId;
  const proceso = toProceso(query.proceso);
  if (proceso !== null) selection.proceso = proceso;
  return selection;
}

/** De la selección a los `queryParams`: el proceso en minúsculas, y `null` para quitar lo no elegido. */
export function toCambioEstadoQueryParams(selection: CambioEstadoSelection): Params {
  return {
    periodoId: selection.periodoId ?? null,
    proceso: selection.proceso === undefined ? null : procesoInfo(selection.proceso).path,
  };
}

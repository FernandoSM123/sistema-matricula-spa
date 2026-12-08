import type { Params } from '@angular/router';
import type { ErroresFilters } from '../../../api/errores-api';
import type { OrigenError } from '../../../api/models';
import {
  toListQueryParams,
  toOption,
  toPage,
  toPageSize,
  toSearch,
} from '../../../shared/ui/paginated-list/list-query';
import { isDateRangeInvalid, toDateParam } from '../date-filter';

/** Los orígenes de un error, en el orden del filtro. */
export const ORIGENES_ERROR: readonly OrigenError[] = ['Peticion', 'Correo'];

/** Los parámetros de `V-37` tal como llegan de la URL (§3.4), con los nombres de la API. */
export interface ErrorQuery {
  traceId?: string;
  origen?: string;
  desde?: string;
  hasta?: string;
  search?: string;
  page?: string;
  pageSize?: string;
}

/** Lo elegido en `V-37`, ya normalizado. */
export interface ErrorSelection {
  traceId?: string;
  origen?: OrigenError;
  desde?: string;
  hasta?: string;
  search?: string;
  page: number;
  pageSize: number;
}

/**
 * De la URL a la selección. Un origen desconocido o una fecha que no existe se ignoran. El código de
 * error va como lo escribió el usuario: la API lo normaliza y responde `400` si no tiene formato.
 */
export function toErrorSelection(query: ErrorQuery): ErrorSelection {
  const selection: ErrorSelection = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const traceId = toSearch(query.traceId);
  if (traceId) selection.traceId = traceId;
  const origen = toOption(query.origen, ORIGENES_ERROR);
  if (origen) selection.origen = origen;
  const desde = toDateParam(query.desde);
  if (desde) selection.desde = desde;
  const hasta = toDateParam(query.hasta);
  if (hasta) selection.hasta = hasta;
  const search = toSearch(query.search);
  if (search) selection.search = search;
  return selection;
}

/** "Desde" posterior a "Hasta": se marca en el filtro y no se pide la lista. */
export function hasErrorDateRangeError(selection: ErrorSelection): boolean {
  return isDateRangeInvalid(selection.desde, selection.hasta);
}

/** De la selección a los filtros de `GET /errores`; `undefined` (no pedir nada) con el rango inválido. */
export function toErroresFilters(selection: ErrorSelection): ErroresFilters | undefined {
  return hasErrorDateRangeError(selection) ? undefined : { ...selection };
}

/** De la selección a los `queryParams`, sin los valores por defecto, en el orden de los filtros. */
export function toErrorQueryParams(selection: ErrorSelection): Params {
  return toListQueryParams(selection, {
    traceId: selection.traceId ?? null,
    origen: selection.origen ?? null,
    desde: selection.desde ?? null,
    hasta: selection.hasta ?? null,
  });
}

/** Hay algún filtro aplicado (RUI-13). */
export function isErrorFiltered(selection: ErrorSelection): boolean {
  return Object.entries(selection).some(([key, value]) => key !== 'page' && key !== 'pageSize' && value !== undefined);
}

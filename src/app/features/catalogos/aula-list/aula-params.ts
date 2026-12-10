import type { Params } from '@angular/router';
import type { AulasFilters } from '../../../api/aulas-api';
import {
  toEstado,
  toListQueryParams,
  toPage,
  toPageSize,
  toSearch,
} from '../../../shared/ui/paginated-list/list-query';

/** Los parámetros de `V-25` tal como llegan de la URL (§3.4). */
export interface AulaQuery {
  search?: string;
  estado?: string;
  page?: string;
  pageSize?: string;
}

/** Los filtros de la vista, ya normalizados: siempre con página y tamaño. */
export type AulaListFilters = AulasFilters & { page: number; pageSize: number };

/**
 * De la URL a los filtros. El estado solo vale para el administrador (supuesto 5 de
 * SPEC-11-catalogos): el profesor ve solo las activas.
 */
export function toAulaFilters(query: AulaQuery, isAdmin: boolean): AulaListFilters {
  const filters: AulaListFilters = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const search = toSearch(query.search);
  if (search) filters.search = search;
  const estado = isAdmin ? toEstado(query.estado) : undefined;
  if (estado) filters.estado = estado;
  return filters;
}

/** De los filtros a los `queryParams`, sin los valores por defecto. */
export function toAulaQueryParams(filters: AulaListFilters): Params {
  return toListQueryParams(filters, { estado: filters.estado ?? null });
}

import type { Params } from '@angular/router';
import type { PeriodosFilters } from '../../../api/periodos-api';
import { toListQueryParams, toPage, toPageSize, toSearch } from '../../../shared/ui/paginated-list/list-query';

/** Los parámetros de `V-23` tal como llegan de la URL (§3.4). */
export interface PeriodoQuery {
  search?: string;
  page?: string;
  pageSize?: string;
}

/** Los filtros de la vista, ya normalizados: siempre con página y tamaño. */
export type PeriodoListFilters = PeriodosFilters & { page: number; pageSize: number };

/** De la URL a los filtros. Los periodos no tienen "Incluir inactivos": se eliminan, no se desactivan. */
export function toPeriodoFilters(query: PeriodoQuery): PeriodoListFilters {
  const filters: PeriodoListFilters = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const search = toSearch(query.search);
  if (search) filters.search = search;
  return filters;
}

/** De los filtros a los `queryParams`, sin los valores por defecto. */
export function toPeriodoQueryParams(filters: PeriodoListFilters): Params {
  return toListQueryParams(filters);
}

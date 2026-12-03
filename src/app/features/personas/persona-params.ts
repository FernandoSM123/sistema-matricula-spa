import type { Params } from '@angular/router';
import type { ListParams } from '../../api/pagination';
import {
  toFlag,
  toFlagParam,
  toListQueryParams,
  toPage,
  toPageSize,
  toSearch,
} from '../../shared/ui/paginated-list/list-query';

/** Los parámetros de `V-11`, `V-14` y `V-17` tal como llegan de la URL (§3.4). */
export interface PersonaQuery {
  search?: string;
  incluirInactivos?: string;
  page?: string;
  pageSize?: string;
}

/**
 * Los filtros de los tres listados de personas, ya normalizados: siempre con página y tamaño. No
 * tienen filtros propios, solo la búsqueda e "Incluir inactivos" (RFF-11).
 */
export type PersonaListFilters = ListParams & { page: number; pageSize: number };

/** De la URL a los filtros. Los valores inválidos se normalizan, como en los demás listados. */
export function toPersonaFilters(query: PersonaQuery): PersonaListFilters {
  const filters: PersonaListFilters = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const search = toSearch(query.search);
  if (search) filters.search = search;
  if (toFlag(query.incluirInactivos)) filters.incluirInactivos = true;
  return filters;
}

/** De los filtros a los `queryParams`, sin los valores por defecto. */
export function toPersonaQueryParams(filters: PersonaListFilters): Params {
  return toListQueryParams(filters, { incluirInactivos: toFlagParam(filters.incluirInactivos) });
}

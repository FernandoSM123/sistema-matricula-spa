import type { Params } from '@angular/router';
import type { ListParams } from '../../api/pagination';
import { toEstado, toListQueryParams, toPage, toPageSize, toSearch } from '../../shared/ui/paginated-list/list-query';

/** Los parámetros de `V-11`, `V-14` y `V-17` tal como llegan de la URL (§3.4). */
export interface PersonaQuery {
  search?: string;
  estado?: string;
  page?: string;
  pageSize?: string;
}

/**
 * Los filtros de los tres listados de personas, ya normalizados: siempre con página y tamaño. No
 * tienen filtros propios, solo la búsqueda y el estado: Activos, Inactivos o Todos (RFF-11, RN-41).
 */
export type PersonaListFilters = ListParams & { page: number; pageSize: number };

/** De la URL a los filtros. Los valores inválidos se normalizan, como en los demás listados. */
export function toPersonaFilters(query: PersonaQuery): PersonaListFilters {
  const filters: PersonaListFilters = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const search = toSearch(query.search);
  if (search) filters.search = search;
  const estado = toEstado(query.estado);
  if (estado) filters.estado = estado;
  return filters;
}

/** De los filtros a los `queryParams`, sin los valores por defecto. */
export function toPersonaQueryParams(filters: PersonaListFilters): Params {
  return toListQueryParams(filters, { estado: filters.estado ?? null });
}

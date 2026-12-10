import type { Params } from '@angular/router';
import type { Modalidad } from '../../../api/models';
import type { OfertaFilters } from '../../../api/oferta-api';
import {
  toListQueryParams,
  toOption,
  toPage,
  toPageSize,
  toSearch,
} from '../../../shared/ui/paginated-list/list-query';

/** Las modalidades de la API, en el orden del filtro. */
export const MODALIDADES: readonly Modalidad[] = ['Presencial', 'Virtual', 'Hibrida'];

/** Los parámetros de la oferta tal como llegan de la URL (§3.4). */
export interface OfertaQuery {
  search?: string;
  modalidad?: string;
  page?: string;
  pageSize?: string;
}

/** Los filtros de la vista, ya normalizados: siempre con página y tamaño. */
export type OfertaListFilters = OfertaFilters & { page: number; pageSize: number };

/**
 * De la URL a los filtros (supuesto 3 de SPEC-10-oferta): lo que no es válido no llega a la API, para
 * no mostrar un `400` por una dirección mal escrita. `page` que no es un entero positivo pasa a 1;
 * `pageSize` fuera de 10, 20 y 50, a 20 (RUI-10); una modalidad desconocida y una búsqueda en
 * blanco se ignoran.
 */
export function toOfertaFilters(query: OfertaQuery): OfertaListFilters {
  const filters: OfertaListFilters = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const search = toSearch(query.search);
  if (search) filters.search = search;
  const modalidad = toOption(query.modalidad, MODALIDADES);
  if (modalidad) filters.modalidad = modalidad;
  return filters;
}

/**
 * De los filtros a los `queryParams` de la navegación: sin los valores por defecto, para que la
 * dirección quede limpia, y con `null` en los que se quitan, para que el router los borre.
 */
export function toQueryParams(filters: OfertaListFilters): Params {
  return toListQueryParams(filters, { modalidad: filters.modalidad ?? null });
}

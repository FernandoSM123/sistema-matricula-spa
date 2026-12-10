import type { Params } from '@angular/router';
import type { EstadoFilter } from '../../../api/models';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from './paginated-list';

// Los parámetros comunes de los listados en la URL (§3.4): de los textos de la dirección a los
// filtros, y de vuelta. Lo que no es válido no llega a la API, para no mostrar un `400` por una
// dirección mal escrita (supuesto 3 de SPEC-10-oferta). Cada listado arma sus filtros con estas
// funciones en su `*-params.ts`, junto a los propios.

/** Los filtros comunes, ya normalizados. */
export interface ListQueryFilters {
  search?: string;
  page: number;
  pageSize: number;
}

/** Un entero positivo, o 1. */
export function toPage(value: string | undefined): number {
  const page = Number(value);
  return value && Number.isInteger(page) && page >= 1 ? page : 1;
}

/** 10, 20 o 50; cualquier otro, 20 (RUI-10). */
export function toPageSize(value: string | undefined): number {
  const pageSize = Number(value);
  return (PAGE_SIZES as readonly number[]).includes(pageSize) ? pageSize : DEFAULT_PAGE_SIZE;
}

/** La búsqueda recortada; en blanco, ninguna. */
export function toSearch(value: string | undefined): string | undefined {
  return value?.trim() || undefined;
}

/** Los valores del filtro `estado` (RN-41), en el orden del selector de `FilterBar`. */
export const ESTADOS: readonly EstadoFilter[] = ['Activos', 'Inactivos', 'Todos'];

/**
 * El estado de la URL si es válido y no es el de por defecto (Activos); si no, ninguno. Activos no va
 * en la URL ni en la petición: sin `estado`, la API devuelve los activos (COR-07 de la API).
 */
export function toEstado(value: string | undefined): EstadoFilter | undefined {
  const estado = toOption(value, ESTADOS);
  return estado === 'Activos' ? undefined : estado;
}

/** Una casilla (`incluirInactivos`): solo `'true'` la marca. */
export function toFlag(value: string | undefined): true | undefined {
  return value === 'true' ? true : undefined;
}

/** El valor si está en la lista (un enum de la API); si no, ninguno. */
export function toOption<T extends string>(value: string | undefined, options: readonly T[]): T | undefined {
  return options.find((option) => option === value);
}

/**
 * De los filtros a los `queryParams` de la navegación: sin los valores por defecto, para que la
 * dirección quede limpia, y con `null` en los que se quitan, para que el router los borre. Los
 * filtros propios del listado (`own`) van entre la búsqueda y la página, en el orden en que llegan:
 * así la dirección se lee como el formulario (`?search=…&nivel=…&page=2`).
 */
export function toListQueryParams(filters: ListQueryFilters, own: Params = {}): Params {
  return {
    search: filters.search || null,
    ...own,
    page: filters.page === 1 ? null : filters.page,
    pageSize: filters.pageSize === DEFAULT_PAGE_SIZE ? null : filters.pageSize,
  };
}

/** Una casilla en la dirección: `true`, o `null` para quitarla. */
export function toFlagParam(value: boolean | undefined): true | null {
  return value ? true : null;
}

import type { Params } from '@angular/router';
import type { CursosFilters } from '../../../api/cursos-api';
import type { NivelCurso } from '../../../api/models';
import {
  toFlag,
  toFlagParam,
  toListQueryParams,
  toOption,
  toPage,
  toPageSize,
  toSearch,
} from '../../../shared/ui/paginated-list/list-query';

/** Los niveles de la API, en el orden del filtro. */
export const NIVELES: readonly NivelCurso[] = ['Basico', 'Intermedio', 'Avanzado'];

/** Los parámetros de `V-20` tal como llegan de la URL (§3.4). */
export interface CursoQuery {
  search?: string;
  nivel?: string;
  incluirInactivos?: string;
  page?: string;
  pageSize?: string;
}

/** Los filtros de la vista, ya normalizados: siempre con página y tamaño. */
export type CursoListFilters = CursosFilters & { page: number; pageSize: number };

/**
 * De la URL a los filtros. Un nivel desconocido se ignora; "Incluir inactivos" solo vale para el
 * administrador (supuesto 5 de SPEC-11-catalogos): estudiante y profesor ven solo los activos.
 */
export function toCursoFilters(query: CursoQuery, isAdmin: boolean): CursoListFilters {
  const filters: CursoListFilters = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const search = toSearch(query.search);
  if (search) filters.search = search;
  const nivel = toOption(query.nivel, NIVELES);
  if (nivel) filters.nivel = nivel;
  if (isAdmin && toFlag(query.incluirInactivos)) filters.incluirInactivos = true;
  return filters;
}

/** De los filtros a los `queryParams`, sin los valores por defecto. */
export function toCursoQueryParams(filters: CursoListFilters): Params {
  return toListQueryParams(filters, {
    nivel: filters.nivel ?? null,
    incluirInactivos: toFlagParam(filters.incluirInactivos),
  });
}

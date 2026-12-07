import type { Params } from '@angular/router';
import type { MatriculasFilters } from '../../../api/matriculas-api';
import type { EstadoMatricula } from '../../../api/models';
import {
  toListQueryParams,
  toOption,
  toPage,
  toPageSize,
  toSearch,
} from '../../../shared/ui/paginated-list/list-query';
import { toId } from '../../route-id';

/** Los dos estados de una matrícula, en el orden del filtro. */
export const ESTADOS_MATRICULA: readonly EstadoMatricula[] = ['Activa', 'Retirada'];

/** Los parámetros de la lista de matrículas tal como llegan de la URL (§3.4), con los nombres de la API. */
export interface MatriculaQuery {
  search?: string;
  periodoId?: string;
  estado?: string;
  page?: string;
  pageSize?: string;
}

/**
 * Lo elegido en el historial, ya normalizado. Sin `periodoId`, todos los periodos: el historial
 * empieza en "Todos los periodos", y `?periodoId=todos` es lo mismo.
 */
export interface MatriculaSelection {
  search?: string;
  periodoId?: number;
  estado?: EstadoMatricula;
  page: number;
  pageSize: number;
}

/** De la URL a la selección. Lo que no es válido se ignora, para no mostrar un `400`. */
export function toMatriculaSelection(query: MatriculaQuery): MatriculaSelection {
  const selection: MatriculaSelection = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const search = toSearch(query.search);
  if (search) selection.search = search;
  const periodoId = toId(query.periodoId);
  if (periodoId !== null) selection.periodoId = periodoId;
  const estado = toOption(query.estado, ESTADOS_MATRICULA);
  if (estado) selection.estado = estado;
  return selection;
}

/** Los filtros de las matrículas actuales: las activas del periodo vigente, con la página de la URL. */
export function toActualesFilters(
  periodoId: number,
  query: Pick<MatriculaQuery, 'page' | 'pageSize'>,
): MatriculasFilters {
  return { estado: 'Activa', periodoId, page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
}

/** Hay algún filtro aplicado en el historial (RUI-13). */
export function isFiltered(selection: MatriculaSelection): boolean {
  return !!selection.search || selection.periodoId !== undefined || selection.estado !== undefined;
}

/** De la selección a los `queryParams`, sin los valores por defecto, en el orden de los filtros. */
export function toMatriculaQueryParams(selection: MatriculaSelection): Params {
  return toListQueryParams(selection, {
    periodoId: selection.periodoId ?? null,
    estado: selection.estado ?? null,
  });
}

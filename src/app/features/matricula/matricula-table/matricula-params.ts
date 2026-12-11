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
import { TODOS_PERIODOS } from '../../../shared/ui/periodo-select/periodo-select';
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
 * Lo elegido en el historial, ya normalizado. Sin `periodoId`, el vigente (o todos si no hay); con
 * `'todos'`, todos los periodos, como `V-28` y `V-35` (COR-SPA-02 C-03).
 */
export interface MatriculaSelection {
  search?: string;
  periodoId?: number | typeof TODOS_PERIODOS;
  estado?: EstadoMatricula;
  page: number;
  pageSize: number;
}

/** De la URL a la selección. Lo que no es válido se ignora, para no mostrar un `400`. */
export function toMatriculaSelection(query: MatriculaQuery): MatriculaSelection {
  const selection: MatriculaSelection = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const search = toSearch(query.search);
  if (search) selection.search = search;
  const periodoId = query.periodoId === TODOS_PERIODOS ? TODOS_PERIODOS : toId(query.periodoId);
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

/**
 * De la selección a los filtros de la API. Sin periodo elegido se usa el vigente (`vigenteId`):
 * `null` si no hay (todos los periodos) y `undefined` mientras se averigua, para no pedir dos veces.
 */
export function toMatriculaApiFilters(
  selection: MatriculaSelection,
  vigenteId: number | null | undefined,
): MatriculasFilters | undefined {
  const { periodoId: periodo, ...rest } = selection;
  const periodoId = periodo === undefined ? vigenteId : periodo === TODOS_PERIODOS ? null : periodo;
  if (periodoId === undefined) return undefined;
  return periodoId === null ? rest : { ...rest, periodoId };
}

/** Hay algún filtro aplicado en el historial (RUI-13); el periodo no cuenta, como en `V-28`. */
export function isFiltered(selection: MatriculaSelection): boolean {
  return !!selection.search || selection.estado !== undefined;
}

/** De la selección a los `queryParams`, sin los valores por defecto, en el orden de los filtros. */
export function toMatriculaQueryParams(selection: MatriculaSelection): Params {
  return toListQueryParams(selection, {
    periodoId: selection.periodoId ?? null,
    estado: selection.estado ?? null,
  });
}

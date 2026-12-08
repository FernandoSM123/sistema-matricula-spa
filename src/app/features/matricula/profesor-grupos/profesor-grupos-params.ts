import type { Params } from '@angular/router';
import type { ProfesorGruposFilters } from '../../../api/profesores-api';
import { toListQueryParams, toPage, toPageSize } from '../../../shared/ui/paginated-list/list-query';
import { TODOS_PERIODOS } from '../../../shared/ui/periodo-select/periodo-select';
import { toId } from '../../route-id';

/** Los parámetros de la lista tal como llegan de la URL (§3.4). */
export interface ProfesorGruposQuery {
  periodoId?: string;
  page?: string;
  pageSize?: string;
}

/** Lo elegido, ya normalizado. Sin `periodo`, el vigente; con `'todos'`, todos los periodos. */
export interface ProfesorGruposSelection {
  periodo?: number | typeof TODOS_PERIODOS;
  page: number;
  pageSize: number;
}

/** De la URL a la selección. Un `periodoId` inválido vuelve al vigente, para no mostrar un `400`. */
export function toProfesorGruposSelection(query: ProfesorGruposQuery): ProfesorGruposSelection {
  const selection: ProfesorGruposSelection = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const periodo = query.periodoId === TODOS_PERIODOS ? TODOS_PERIODOS : toId(query.periodoId);
  if (periodo !== null) selection.periodo = periodo;
  return selection;
}

/**
 * De la selección a los filtros de `GET /me/grupos` (o `/profesores/{id}/grupos`). Sin periodo
 * elegido, el vigente (`vigenteId`): `null` si no hay, y entonces todos los periodos (RFF-37);
 * `undefined` mientras se averigua, para no pedir nada todavía.
 */
export function toProfesorGruposFilters(
  selection: ProfesorGruposSelection,
  vigenteId: number | null | undefined,
): ProfesorGruposFilters | undefined {
  const { periodo, page, pageSize } = selection;
  const periodoId = periodo === undefined ? vigenteId : periodo === TODOS_PERIODOS ? null : periodo;
  if (periodoId === undefined) return undefined;
  return periodoId === null ? { page, pageSize } : { periodoId, page, pageSize };
}

/** De la selección a los `queryParams`, sin los valores por defecto. */
export function toProfesorGruposQueryParams(selection: ProfesorGruposSelection): Params {
  const params = toListQueryParams(selection, { periodoId: selection.periodo ?? null });
  // Sin búsqueda: la sección no la tiene.
  delete params['search'];
  return params;
}

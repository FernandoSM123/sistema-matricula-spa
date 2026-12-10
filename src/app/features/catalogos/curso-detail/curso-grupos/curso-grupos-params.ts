import type { Params } from '@angular/router';
import type { CursoGruposFilters } from '../../../../api/cursos-api';
import type { EstadoGrupo } from '../../../../api/models';
import { toListQueryParams, toOption, toPage, toPageSize } from '../../../../shared/ui/paginated-list/list-query';
import { toId } from '../../../route-id';
import { TODOS_PERIODOS } from '../../../../shared/ui/periodo-select/periodo-select';

/** Los seis estados de RUI-19, en el orden del ciclo del grupo, para el filtro del administrador. */
export const ESTADOS_GRUPO: readonly EstadoGrupo[] = [
  'Planificado',
  'Abierto',
  'Cerrado',
  'EnCurso',
  'Finalizado',
  'Cancelado',
];

/** "Todos los periodos" en la URL (`?periodoId=todos`), el valor de `PeriodoSelect`. */
export const TODOS = TODOS_PERIODOS;

/** Los parámetros de la sección "Grupos" tal como llegan de la URL del detalle (§3.4). */
export interface GruposQuery {
  periodoId?: string;
  estado?: string;
  page?: string;
  pageSize?: string;
}

/**
 * Lo elegido en la sección, ya normalizado. Sin `periodo`, el vigente (supuesto 2 de
 * SPEC-11-catalogos); con `'todos'`, todos los periodos.
 */
export interface GruposSelection {
  periodo?: number | typeof TODOS;
  estado?: EstadoGrupo;
  page: number;
  pageSize: number;
}

/**
 * De la URL a la selección. Un `periodoId` inválido vuelve al vigente; el estado solo vale para el
 * administrador: a estudiante y profesor la API ya les da solo los `Abierto` (supuesto 2).
 */
export function toGruposSelection(query: GruposQuery, isAdmin: boolean): GruposSelection {
  const selection: GruposSelection = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const periodo = query.periodoId === TODOS ? TODOS : toId(query.periodoId);
  if (periodo !== null) selection.periodo = periodo;
  const estado = isAdmin ? toOption(query.estado, ESTADOS_GRUPO) : undefined;
  if (estado) selection.estado = estado;
  return selection;
}

/**
 * De la selección a los filtros de `GET /cursos/{id}/grupos`. Sin periodo elegido se usa el vigente
 * (`vigenteId`): `null` si no hay (todos los periodos) y `undefined` mientras se averigua, para no
 * pedir nada todavía.
 */
export function toGruposApiFilters(
  selection: GruposSelection,
  vigenteId: number | null | undefined,
): CursoGruposFilters | undefined {
  const { periodo, ...rest } = selection;
  const periodoId = periodo === undefined ? vigenteId : periodo === TODOS ? null : periodo;
  if (periodoId === undefined) return undefined;
  return periodoId === null ? rest : { ...rest, periodoId };
}

/** De la selección a los `queryParams` del detalle, sin los valores por defecto. */
export function toGruposQueryParams(selection: GruposSelection): Params {
  const params = toListQueryParams(selection, {
    periodoId: selection.periodo ?? null,
    estado: selection.estado ?? null,
  });
  // Sin búsqueda: la sección no la tiene.
  delete params['search'];
  return params;
}

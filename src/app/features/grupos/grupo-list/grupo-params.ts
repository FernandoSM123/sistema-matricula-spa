import type { Params } from '@angular/router';
import type { GruposFilters } from '../../../api/grupos-api';
import type { EstadoGrupo, Modalidad } from '../../../api/models';
import {
  toListQueryParams,
  toOption,
  toPage,
  toPageSize,
  toSearch,
} from '../../../shared/ui/paginated-list/list-query';
import { TODOS_PERIODOS } from '../../../shared/ui/periodo-select/periodo-select';
import { toId } from '../../route-id';

/** Los seis estados de RUI-19, en el orden del ciclo del grupo. */
export const ESTADOS_GRUPO: readonly EstadoGrupo[] = [
  'Planificado',
  'Abierto',
  'Cerrado',
  'EnCurso',
  'Finalizado',
  'Cancelado',
];

/** Las modalidades de la API, en el orden del filtro. */
export const MODALIDADES: readonly Modalidad[] = ['Presencial', 'Virtual', 'Hibrida'];

/** Los parámetros de `V-28` tal como llegan de la URL (§3.4), con los nombres de la API. */
export interface GrupoQuery {
  search?: string;
  periodoId?: string;
  cursoId?: string;
  profesorId?: string;
  estado?: string;
  modalidad?: string;
  page?: string;
  pageSize?: string;
}

/**
 * Lo elegido en `V-28`, ya normalizado. Sin `periodo`, el vigente (o todos si no hay); con
 * `'todos'`, todos los periodos.
 */
export interface GrupoSelection {
  search?: string;
  periodo?: number | typeof TODOS_PERIODOS;
  cursoId?: number;
  profesorId?: number;
  estado?: EstadoGrupo;
  modalidad?: Modalidad;
  page: number;
  pageSize: number;
}

/** De la URL a la selección. Lo que no es válido se ignora, para no mostrar un `400`. */
export function toGrupoSelection(query: GrupoQuery): GrupoSelection {
  const selection: GrupoSelection = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const search = toSearch(query.search);
  if (search) selection.search = search;
  const periodo = query.periodoId === TODOS_PERIODOS ? TODOS_PERIODOS : toId(query.periodoId);
  if (periodo !== null) selection.periodo = periodo;
  const cursoId = toId(query.cursoId);
  if (cursoId !== null) selection.cursoId = cursoId;
  const profesorId = toId(query.profesorId);
  if (profesorId !== null) selection.profesorId = profesorId;
  const estado = toOption(query.estado, ESTADOS_GRUPO);
  if (estado) selection.estado = estado;
  const modalidad = toOption(query.modalidad, MODALIDADES);
  if (modalidad) selection.modalidad = modalidad;
  return selection;
}

/**
 * De la selección a los filtros de `GET /grupos`. Sin periodo elegido se usa el vigente
 * (`vigenteId`): `null` si no hay (todos los periodos) y `undefined` mientras se averigua, para no
 * pedir nada todavía.
 */
export function toGruposApiFilters(
  selection: GrupoSelection,
  vigenteId: number | null | undefined,
): GruposFilters | undefined {
  const { periodo, ...rest } = selection;
  const periodoId = periodo === undefined ? vigenteId : periodo === TODOS_PERIODOS ? null : periodo;
  if (periodoId === undefined) return undefined;
  return periodoId === null ? rest : { ...rest, periodoId };
}

/** De la selección a los `queryParams`, sin los valores por defecto, en el orden de los filtros. */
export function toGrupoQueryParams(selection: GrupoSelection): Params {
  return toListQueryParams(selection, {
    periodoId: selection.periodo ?? null,
    cursoId: selection.cursoId ?? null,
    profesorId: selection.profesorId ?? null,
    estado: selection.estado ?? null,
    modalidad: selection.modalidad ?? null,
  });
}

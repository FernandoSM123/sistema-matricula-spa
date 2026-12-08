import type { Params } from '@angular/router';
import type { AuditoriaFilters } from '../../../api/auditoria-api';
import type { AccionAuditoria } from '../../../api/models';
import {
  toListQueryParams,
  toOption,
  toPage,
  toPageSize,
  toSearch,
} from '../../../shared/ui/paginated-list/list-query';
import { toId } from '../../route-id';
import { AUDIT_ENTITIES } from '../audit-entities';
import { isDateRangeInvalid, toDateParam } from '../date-filter';

/** Las acciones de la auditoría, en el orden del filtro (RUI-19). */
export const ACCIONES_AUDITORIA: readonly AccionAuditoria[] = ['Creacion', 'Modificacion', 'Eliminacion'];

/** Los parámetros de `V-36` tal como llegan de la URL (§3.4), con los nombres de la API. */
export interface AuditoriaQuery {
  entidad?: string;
  entidadId?: string;
  usuarioId?: string;
  accion?: string;
  desde?: string;
  hasta?: string;
  operacionId?: string;
  search?: string;
  page?: string;
  pageSize?: string;
}

/** Lo elegido en `V-36`, ya normalizado. `entidad` lleva el nombre de la API (`Matricula`). */
export interface AuditoriaSelection {
  entidad?: string;
  entidadId?: number;
  usuarioId?: number;
  accion?: AccionAuditoria;
  desde?: string;
  hasta?: string;
  operacionId?: string;
  search?: string;
  page: number;
  pageSize: number;
}

/**
 * De la URL a la selección. Lo que no es válido se ignora, para no mostrar un `400` por una
 * dirección mal escrita: una entidad que no está en la lista fija (B-03), el id del registro sin
 * entidad, una acción desconocida o una fecha que no existe.
 */
export function toAuditoriaSelection(query: AuditoriaQuery): AuditoriaSelection {
  const selection: AuditoriaSelection = { page: toPage(query.page), pageSize: toPageSize(query.pageSize) };
  const wanted = query.entidad?.toLowerCase();
  const entidad = AUDIT_ENTITIES.find((e) => e.name.toLowerCase() === wanted)?.name;
  if (entidad) {
    selection.entidad = entidad;
    const entidadId = toId(query.entidadId);
    if (entidadId !== null) selection.entidadId = entidadId;
  }
  const usuarioId = toId(query.usuarioId);
  if (usuarioId !== null) selection.usuarioId = usuarioId;
  const accion = toOption(query.accion, ACCIONES_AUDITORIA);
  if (accion) selection.accion = accion;
  const desde = toDateParam(query.desde);
  if (desde) selection.desde = desde;
  const hasta = toDateParam(query.hasta);
  if (hasta) selection.hasta = hasta;
  const operacionId = toSearch(query.operacionId);
  if (operacionId) selection.operacionId = operacionId;
  const search = toSearch(query.search);
  if (search) selection.search = search;
  return selection;
}

/** "Desde" posterior a "Hasta": se marca en el filtro y no se pide la lista. */
export function hasDateRangeError(selection: AuditoriaSelection): boolean {
  return isDateRangeInvalid(selection.desde, selection.hasta);
}

/** De la selección a los filtros de `GET /auditoria`; `undefined` (no pedir nada) con el rango inválido. */
export function toAuditoriaFilters(selection: AuditoriaSelection): AuditoriaFilters | undefined {
  return hasDateRangeError(selection) ? undefined : { ...selection };
}

/** De la selección a los `queryParams`, sin los valores por defecto, en el orden de los filtros. */
export function toAuditoriaQueryParams(selection: AuditoriaSelection): Params {
  return toListQueryParams(selection, {
    entidad: selection.entidad ?? null,
    entidadId: selection.entidadId ?? null,
    accion: selection.accion ?? null,
    desde: selection.desde ?? null,
    hasta: selection.hasta ?? null,
    operacionId: selection.operacionId ?? null,
    usuarioId: selection.usuarioId ?? null,
  });
}

/** Hay algún filtro aplicado (RUI-13): todos cuentan, también el autor de una fila. */
export function isAuditoriaFiltered(selection: AuditoriaSelection): boolean {
  return Object.entries(selection).some(([key, value]) => key !== 'page' && key !== 'pageSize' && value !== undefined);
}

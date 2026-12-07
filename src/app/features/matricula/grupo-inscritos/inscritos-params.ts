import type { Params } from '@angular/router';
import type { EstudiantesGrupoFilters } from '../../../api/grupos-api';
import type { EstadoMatricula } from '../../../api/models';
import {
  toListQueryParams,
  toOption,
  toPage,
  toPageSize,
  toSearch,
} from '../../../shared/ui/paginated-list/list-query';

/** "Activas" (por defecto) o "Retiradas", sin "Todas": la API no puede pedirlas todas (supuesto 7). */
export const ESTADOS_INSCRITO: readonly EstadoMatricula[] = ['Activa', 'Retirada'];

/** Los parámetros de la sección tal como llegan de la URL del detalle (§3.4), con los nombres de la API. */
export interface InscritosQuery {
  search?: string;
  estado?: string;
  page?: string;
  pageSize?: string;
}

/** Lo elegido, ya normalizado. El estado siempre está: sin él en la URL, las activas. */
export interface InscritosSelection {
  search?: string;
  estado: EstadoMatricula;
  page: number;
  pageSize: number;
}

/** De la URL a la selección. Lo que no es válido se ignora, para no mostrar un `400`. */
export function toInscritosSelection(query: InscritosQuery): InscritosSelection {
  const selection: InscritosSelection = {
    estado: toOption(query.estado, ESTADOS_INSCRITO) ?? 'Activa',
    page: toPage(query.page),
    pageSize: toPageSize(query.pageSize),
  };
  const search = toSearch(query.search);
  if (search) selection.search = search;
  return selection;
}

/** A los filtros de `GET /grupos/{id}/estudiantes`, con el estado siempre explícito. */
export function toInscritosFilters(selection: InscritosSelection): EstudiantesGrupoFilters {
  return selection;
}

/** De la selección a los `queryParams`, sin los valores por defecto (las activas, la página 1). */
export function toInscritosQueryParams(selection: InscritosSelection): Params {
  return toListQueryParams(selection, { estado: selection.estado === 'Activa' ? null : selection.estado });
}

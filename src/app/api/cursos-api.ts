import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import {
  CreateCursoRequest,
  CursoResponse,
  EstadoGrupo,
  GrupoResponse,
  NivelCurso,
  UpdateCursoRequest,
} from './models';
import { ListParams, Page, toParams } from './pagination';

/** Filtros de `GET /cursos` (RFF-18), con los nombres de la API. */
export interface CursosFilters extends ListParams {
  nivel?: NivelCurso;
}

/** Filtros de `GET /cursos/{id}/grupos` (RFF-20). Sin `periodoId`, todos los periodos. */
export interface CursoGruposFilters {
  page?: number;
  pageSize?: number;
  periodoId?: number;
  estado?: EstadoGrupo;
}

/**
 * `/cursos` (RF-29 a RF-34). Las consultas son con sesión; las acciones, del administrador. Las
 * consultas se llaman desde un inicializador de campo del componente. Con un id `null` (una
 * dirección con un id inválido), los recursos no piden nada (supuesto 4 de SPEC-11-catalogos).
 */
@Injectable({ providedIn: 'root' })
export class CursosApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/cursos`;

  /** `GET /cursos`: ordenados por nombre; `search` busca por nombre o código (RF-30, RN-41). */
  listResource(filters: () => CursosFilters) {
    return httpResource<Page<CursoResponse>>(() => ({ url: this.url, params: toParams(filters()) }));
  }

  /**
   * `GET /cursos` como `Observable`, para las búsquedas de `SearchSelect` (el filtro de curso de
   * `V-28` y el curso de `V-29`), que buscan con cada texto nuevo.
   */
  list(filters: CursosFilters) {
    return this.http.get<Page<CursoResponse>>(this.url, { params: toParams(filters) });
  }

  /** `GET /cursos/{id}` (RF-31): `404` si no existe. */
  getResource(id: () => number | null) {
    return httpResource<CursoResponse>(() => {
      const value = id();
      return value === null ? undefined : `${this.url}/${value}`;
    });
  }

  /**
   * `GET /cursos/{id}/grupos` (RF-34, consulta 4). El estudiante y el profesor solo reciben los
   * `Abierto` (supuesto 7 de SPEC-06-grupos de la API); cada grupo trae sus horarios (COR-05).
   */
  gruposResource(id: () => number | null, filters: () => CursoGruposFilters | undefined) {
    return httpResource<Page<GrupoResponse>>(() => {
      const value = id();
      const params = filters();
      return value === null || params === undefined
        ? undefined
        : { url: `${this.url}/${value}/grupos`, params: toParams(params) };
    });
  }

  /** `POST /cursos` (RF-29): `201`, `409 RN-13` o `409 RN-39` (con `cursoId`). */
  create(body: CreateCursoRequest) {
    return this.http.post<CursoResponse>(this.url, body);
  }

  /** `PUT /cursos/{id}` (RF-32): `200` con el curso, `404` o `409 RN-13`. */
  update(id: number, body: UpdateCursoRequest) {
    return this.http.put<CursoResponse>(`${this.url}/${id}`, body);
  }

  /** `POST /cursos/{id}/desactivar` (RF-33): `204`, o `409 RN-37` con grupos vigentes. */
  deactivate(id: number) {
    return this.http.post<void>(`${this.url}/${id}/desactivar`, null);
  }

  /** `POST /cursos/{id}/reactivar` (RF-33, RN-39): `204`. */
  reactivate(id: number) {
    return this.http.post<void>(`${this.url}/${id}/reactivar`, null);
  }

  /** `DELETE /cursos/{id}` (RF-33): `204`, o `409 RN-34` si tuvo grupos. */
  delete(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

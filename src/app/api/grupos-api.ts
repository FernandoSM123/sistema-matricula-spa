import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import {
  AddHorarioRequest,
  CreateGrupoRequest,
  EstadoGrupo,
  EstadoMatricula,
  EstudianteGrupoResponse,
  GrupoDetailResponse,
  GrupoResponse,
  Modalidad,
  UpdateGrupoRequest,
} from './models';
import { Page, toParams } from './pagination';

/**
 * Filtros de `GET /grupos` (RFF-23), con los nombres de la API. `search` busca en el NRC y en el
 * código o el nombre del curso (COR-06), sin distinguir mayúsculas. Sin `periodoId`, todos los
 * periodos. Los grupos no se desactivan: su `estado` es el del grupo (`EstadoGrupo`), no el `EstadoFilter` de los listados de activos e inactivos.
 */
export interface GruposFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  periodoId?: number;
  cursoId?: number;
  profesorId?: number;
  estado?: EstadoGrupo;
  modalidad?: Modalidad;
}

/**
 * Filtros de los estudiantes de un grupo (`GET /grupos/{id}/estudiantes`, RFF-38), con los nombres
 * de la API. `search` busca en el nombre, los apellidos y la cédula. Sin `estado`, las activas.
 */
export interface EstudiantesGrupoFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  estado?: EstadoMatricula;
}

/**
 * `/grupos` (RF-42 a RF-48). Las consultas son con sesión, y la API decide qué grupos ve cada rol
 * (RN-18): al profesor solo los suyos, al estudiante solo los `Abierto`. Las acciones son del
 * administrador. Las consultas se llaman desde un inicializador de campo del componente; con un id
 * `null` (una dirección con un id inválido), no piden nada. `matricula` agrega los inscritos
 * (`GET /grupos/{id}/estudiantes`).
 */
@Injectable({ providedIn: 'root' })
export class GruposApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/grupos`;

  /**
   * `GET /grupos` (RF-43): por inicio de clases del periodo (los más recientes primero), curso y NRC.
   * Con `undefined` (por ejemplo, mientras se sabe si hay periodo vigente), no pide nada.
   */
  listResource(filters: () => GruposFilters | undefined) {
    return httpResource<Page<GrupoResponse>>(() => {
      const params = filters();
      return params === undefined ? undefined : { url: this.url, params: toParams(params) };
    });
  }

  /**
   * `GET /grupos` como una sola petición, para el selector con búsqueda de `V-32` del administrador,
   * que busca con cada texto nuevo (NRC o curso, decisión 2 de SPEC-15-matricula).
   */
  list(filters: GruposFilters) {
    return this.http.get<Page<GrupoResponse>>(this.url, { params: toParams(filters) });
  }

  /** `GET /grupos/{id}` (RF-44): con los horarios y los cupos; `403 RN-18` o `404`. */
  getResource(id: () => number | null) {
    return httpResource<GrupoDetailResponse>(() => {
      const value = id();
      return value === null ? undefined : `${this.url}/${value}`;
    });
  }

  /**
   * `POST /grupos` (RF-42): `201` con el detalle (nace `Planificado` y sin horarios); `400`; `404`
   * de un curso, profesor, periodo o aula; `409 RN-09`, `RN-13` o `RN-17`.
   */
  create(body: CreateGrupoRequest) {
    return this.http.post<GrupoDetailResponse>(this.url, body);
  }

  /** `PUT /grupos/{id}` (RF-45): `200` con el detalle, `400`, `404` o `409` (`RN-07`, `RN-08`, `RN-09`, `RN-13`, `RN-17`, `RF-45`). */
  update(id: number, body: UpdateGrupoRequest) {
    return this.http.put<GrupoDetailResponse>(`${this.url}/${id}`, body);
  }

  /** `DELETE /grupos/{id}` (RF-46): `204`, o `409 RN-34` si tuvo matrículas. */
  delete(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /**
   * `POST /grupos/{id}/estado` (RF-47): `204`, o `409 RF-47` (transición no permitida, o abrir sin
   * horarios). Cancelar retira las matrículas activas (RN-12).
   */
  changeEstado(id: number, estado: EstadoGrupo) {
    return this.http.post<void>(`${this.url}/${id}/estado`, { estado });
  }

  /**
   * `POST /grupos/{id}/horarios` (RF-48): `201` con el detalle del grupo; `400` (RN-15); `409 RN-14`,
   * `RN-07`, `RN-08` o `RN-06`, con el NRC con que choca en el mensaje.
   */
  addHorario(id: number, body: AddHorarioRequest) {
    return this.http.post<GrupoDetailResponse>(`${this.url}/${id}/horarios`, body);
  }

  /** `DELETE /grupos/{id}/horarios/{horarioId}` (RF-48): `204`, `404` o `409 RF-48` fuera de `Planificado`. */
  removeHorario(id: number, horarioId: number) {
    return this.http.delete<void>(`${this.url}/${id}/horarios/${horarioId}`);
  }

  /**
   * `GET /grupos/{id}/estudiantes` (RF-49), del administrador o del profesor del grupo (`403 RN-18`
   * para otro profesor): por apellidos y nombre. Sin `estado`, la API usa `Activa` (supuesto 8 de
   * `SPEC-07-matriculas`). Con un id `null` o los filtros `undefined`, no pide nada.
   */
  estudiantesResource(id: () => number | null, filters: () => EstudiantesGrupoFilters | undefined) {
    return httpResource<Page<EstudianteGrupoResponse>>(() => {
      const value = id();
      const params = filters();
      return value === null || params === undefined
        ? undefined
        : { url: `${this.url}/${value}/estudiantes`, params: toParams(params) };
    });
  }
}

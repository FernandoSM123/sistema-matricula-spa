import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { ChangeGrupoRequest, EnrollRequest, EstadoMatricula, MatriculaResponse } from './models';

/**
 * Filtros de las matrículas de un estudiante (`GET /me/matriculas` y `GET /estudiantes/{id}/matriculas`,
 * RF-20, RF-54), con los nombres de la API. `search` busca en el curso (código o nombre) y en el
 * NRC. Sin `estado`, activas y retiradas (el historial); con `Activa`, las actuales (supuesto 7 de
 * `SPEC-07-matriculas`).
 */
export interface MatriculasFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  periodoId?: number;
  estado?: EstadoMatricula;
}

/**
 * `/matriculas` (RF-51 a RF-53): las acciones sobre una matrícula, del administrador o del
 * estudiante dueño (RN-18). El estudiante matricula con `MeApi.enroll`, sin enviar su id.
 * `GET /matriculas/{id}` no lo usa ninguna vista (§7.1 de los requerimientos).
 */
@Injectable({ providedIn: 'root' })
export class MatriculasApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/matriculas`;

  /**
   * `POST /matriculas` (RF-51), del administrador: `201` con la matrícula; `404` del estudiante o
   * del grupo; `409` `RN-01`, `RN-03`, `RN-05`, `RN-06`, `RN-11` o `CONCURRENCIA`. No se le aplican
   * el estado del grupo ni las fechas (supuesto 1 de `SPEC-07-matriculas`).
   */
  enroll(estudianteId: number, grupoId: number) {
    const body: EnrollRequest = { estudianteId, grupoId };
    return this.http.post<MatriculaResponse>(this.url, body);
  }

  /**
   * `POST /matriculas/{id}/retiro` (RF-52): `204`; `403 RN-18`; `404`; `409 RF-52` (ya retirada),
   * `RN-10` (fuera de la fecha límite) o `RN-11` (grupo no abierto). Al administrador no se le
   * aplican `RN-10` ni `RN-11`.
   */
  withdraw(id: number) {
    return this.http.post<void>(`${this.url}/${id}/retiro`, null);
  }

  /**
   * `POST /matriculas/{id}/cambio-grupo` (RF-53): `201` con la matrícula nueva; todo o nada. `409`
   * `RF-53` (otro curso o periodo), `RN-02` a `RN-06`, `RN-10`, `RN-11` o `CONCURRENCIA`.
   */
  changeGrupo(id: number, grupoDestinoId: number) {
    const body: ChangeGrupoRequest = { grupoDestinoId };
    return this.http.post<MatriculaResponse>(`${this.url}/${id}/cambio-grupo`, body);
  }
}

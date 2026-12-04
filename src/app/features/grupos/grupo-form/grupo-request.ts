import type { CreateGrupoRequest, GrupoDetailResponse, Modalidad } from '../../../api/models';
import { usesAula } from './grupo-aula';

/** Los valores del formulario de `V-29`. Los ids y el cupo quedan `null` mientras no se eligen. */
export interface GrupoFormValue {
  nrc: string;
  periodoId: number | null;
  cursoId: number | null;
  profesorId: number | null;
  modalidad: Modalidad | null;
  aulaId: number | null;
  cupo: number | null;
}

/** Del grupo al formulario de edición. */
export function toGrupoForm(grupo: GrupoDetailResponse): GrupoFormValue {
  return {
    nrc: grupo.nrc,
    periodoId: grupo.periodoId,
    cursoId: grupo.cursoId,
    profesorId: grupo.profesorId,
    modalidad: grupo.modalidad,
    aulaId: grupo.aulaId,
    cupo: grupo.cupo,
  };
}

/**
 * Del formulario (ya válido) al cuerpo de `POST` y `PUT /grupos`: el NRC sin espacios en los
 * extremos y en mayúsculas (supuesto 2), y el aula `null` en virtual.
 */
export function toGrupoRequest(value: GrupoFormValue): CreateGrupoRequest {
  return {
    nrc: value.nrc.trim().toLocaleUpperCase('es-CR'),
    periodoId: value.periodoId,
    cursoId: value.cursoId,
    profesorId: value.profesorId,
    modalidad: value.modalidad,
    aulaId: usesAula(value.modalidad) ? value.aulaId : null,
    cupo: value.cupo === null ? null : Number(value.cupo),
  };
}

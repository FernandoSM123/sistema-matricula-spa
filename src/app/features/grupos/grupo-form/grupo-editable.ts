import type { EstadoGrupo } from '../../../api/models';
import type { GrupoFormValue } from './grupo-request';

/** Un campo del formulario de `V-29`. */
export type GrupoField = keyof GrupoFormValue;

/** Lo que no cambia una vez que el grupo salió de Planificado (supuesto 4 de SPEC-06-grupos de la API). */
export const LOCKED_WHEN_STARTED: readonly GrupoField[] = ['nrc', 'periodoId', 'cursoId'];

/** Si el grupo se edita y qué campos quedan deshabilitados. */
export interface EditableFields {
  editable: boolean;
  locked: readonly GrupoField[];
}

/**
 * Los campos que se editan según el estado (RFF-24): en Planificado, todos; en Abierto, Cerrado y En
 * curso, el profesor, la modalidad, el aula y el cupo; en Finalizado y Cancelado, ninguno (sin
 * formulario, supuesto 3 de SPEC-13-grupos). La API lo vuelve a comprobar (`409 RF-45`).
 */
export function editableFields(estado: EstadoGrupo): EditableFields {
  switch (estado) {
    case 'Planificado':
      return { editable: true, locked: [] };
    case 'Abierto':
    case 'Cerrado':
    case 'EnCurso':
      return { editable: true, locked: LOCKED_WHEN_STARTED };
    default:
      return { editable: false, locked: [] };
  }
}

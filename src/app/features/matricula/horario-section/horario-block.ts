import type { BloqueHorarioResponse } from '../../../api/models';
import { toLabel } from '../../../shared/formatting/labels';
import type { ScheduleBlock } from '../../../shared/ui/weekly-schedule/weekly-schedule-config';

/** Qué muestra cada bloque: el aula y el profesor (horario de un estudiante) o solo el aula (de un profesor). */
export type HorarioMode = 'estudiante' | 'profesor';

/**
 * De un bloque de la API a la grilla semanal (RFF-36, supuesto 4 de SPEC-15-matricula). El detalle es
 * el aula o, sin aula, la modalidad ("Virtual"); en el horario de un estudiante, también el profesor:
 * "A-101 · Laura Jiménez Mora". `toScheduleBlock` de `AulaOcupacion` es otra: muestra el profesor.
 */
export function toHorarioBlock(bloque: BloqueHorarioResponse, mode: HorarioMode): ScheduleBlock {
  const lugar = bloque.aulaCodigo ?? toLabel('modalidad', bloque.modalidad);
  return {
    dia: bloque.dia,
    horaInicio: bloque.horaInicio,
    horaFin: bloque.horaFin,
    grupoId: bloque.grupoId,
    nrc: bloque.nrc,
    curso: bloque.cursoNombre,
    detail: mode === 'estudiante' ? `${lugar} · ${bloque.profesorNombre}` : lugar,
  };
}

import type { GrupoResponse } from '../../../api/models';
import { toLabel } from '../../../shared/formatting/labels';

/** Un grupo destino de `V-33`: se ve siempre, pero sin cupo no se puede elegir. */
export interface Destino {
  grupo: GrupoResponse;
  sinCupo: boolean;
}

/** Los grupos del curso y periodo, separados para `V-33`. */
export interface Destinos {
  /** El grupo de origen, si llegó en la lista (supuesto 3); si no, se muestra con la matrícula. */
  actual: GrupoResponse | null;
  /** Los demás grupos, en el orden de la API. */
  destinos: Destino[];
  /** Los ids de los destinos que se pueden elegir (con cupo). */
  elegibles: number[];
}

/**
 * De los grupos del curso en el periodo (`GET /cursos/{cursoId}/grupos?periodoId=`) a lo que muestra
 * `V-33` (RFF-34): el grupo actual sale de la lista (supuesto 3 de SPEC-15-matricula) y no se ofrece
 * como destino; un destino sin cupo se marca y no se puede elegir.
 */
export function toDestinos(grupos: readonly GrupoResponse[], origenGrupoId: number): Destinos {
  const actual = grupos.find((g) => g.id === origenGrupoId) ?? null;
  const destinos = grupos
    .filter((g) => g.id !== origenGrupoId)
    .map((grupo) => ({ grupo, sinCupo: grupo.cuposDisponibles <= 0 }));
  return { actual, destinos, elegibles: destinos.filter((d) => !d.sinCupo).map((d) => d.grupo.id) };
}

/**
 * "1001 · Laura Jiménez Mora · Presencial, A-101": el NRC, el profesor, la modalidad y el aula. Sirve
 * un grupo o la matrícula (que no trae el aula), cuando el grupo actual no llegó en la lista.
 */
export function grupoSummary(
  grupo: Pick<GrupoResponse, 'nrc' | 'profesorNombre' | 'modalidad'> & { aulaCodigo?: string | null },
): string {
  const modalidad = toLabel('modalidad', grupo.modalidad);
  return `${grupo.nrc} · ${grupo.profesorNombre} · ${grupo.aulaCodigo ? `${modalidad}, ${grupo.aulaCodigo}` : modalidad}`;
}

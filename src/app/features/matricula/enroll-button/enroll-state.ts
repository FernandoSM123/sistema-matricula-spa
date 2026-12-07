import type { EstadoGrupo } from '../../../api/models';

/**
 * Lo que `EnrollButton` necesita de un grupo: sirve una fila de la oferta (`V-01`, sin `estado`,
 * porque solo trae grupos `Abierto`), de los grupos de un curso (`V-22`) o el detalle (`V-30`).
 */
export interface EnrollGrupo {
  grupoId: number;
  nrc: string;
  estado?: EstadoGrupo;
  cuposDisponibles: number;
}

/** "Matricular", la etiqueta "Ya matriculado" o nada. */
export type EnrollState = 'enroll' | 'enrolled' | 'none';

/**
 * Qué ofrece el grupo al estudiante (RFF-30, supuesto 6 de SPEC-matricula): "Ya matriculado" si tiene
 * una matrícula activa en él; "Matricular" si está `Abierto` y con cupo; si no, nada. `activos` son
 * los ids de los grupos con matrícula activa del estudiante, o `null` mientras no se saben.
 */
export function enrollState(grupo: EnrollGrupo, activos: ReadonlySet<number> | null): EnrollState {
  if (activos === null) return 'none';
  if (activos.has(grupo.grupoId)) return 'enrolled';
  const abierto = (grupo.estado ?? 'Abierto') === 'Abierto';
  return abierto && grupo.cuposDisponibles > 0 ? 'enroll' : 'none';
}

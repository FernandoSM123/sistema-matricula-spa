import type { Params } from '@angular/router';

/**
 * El registro que abre `V-36` desde un detalle ("Ver historial de cambios", RFF-40), con su nombre
 * para el aviso del filtro. Viaja en el estado de la navegación: al recargar se pierde, y el aviso
 * queda sin el nombre (supuesto 2 de SPEC-16-sistema).
 */
export interface AuditRecordName {
  /** El nombre de la entidad en la API (`Estudiante`, `Usuario`). */
  readonly entidad: string;
  readonly entidadId: number;
  /** "María Fernanda Quesada Rojas", "ING-101 · Inglés conversacional I", "Aula A-101"… */
  readonly name: string;
}

/** El estado de la navegación a `V-36`. */
export interface AuditoriaListState {
  readonly auditRecord?: AuditRecordName;
}

/** Lo que lleva el enlace: los parámetros de `V-36` y el estado con el nombre. */
export interface AuditLink {
  readonly queryParams: Params;
  readonly state: AuditoriaListState;
}

/** La ruta de `V-36` (área `sistema`). */
export const AUDITORIA_PATH = '/auditoria';

/**
 * El enlace al historial de cambios de un registro (RFF-40), y al de la cuenta de una persona con
 * `entidad = 'Usuario'` (decisión 1 de SPEC-16-sistema). Vive fuera de un área, como `toId`, porque lo
 * usan `personas`, `catalogos` y `grupos`, y lo lee `sistema`, sin que ninguna importe a otra (§2.3).
 */
export function auditLink(entidad: string, entidadId: number, name: string): AuditLink {
  return {
    queryParams: { entidad, entidadId },
    state: { auditRecord: { entidad, entidadId, name } },
  };
}

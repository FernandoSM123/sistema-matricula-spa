import type { RegistroAuditoriaResponse } from '../../../api/models';
import type { AuditRecordName } from '../../audit-link';
import { auditEntity } from '../audit-entities';
import type { AuditoriaSelection } from './auditoria-params';

/** Qué filtro explica el aviso, y qué quita "Quitar el filtro". */
export type AuditNoticeKind = 'registro' | 'operacion' | 'autor';

export interface AuditNotice {
  readonly kind: AuditNoticeKind;
  readonly text: string;
}

/**
 * Los avisos de los filtros que llegan desde otra vista o desde una fila (wireframe de `V-36`): el
 * historial de un registro (RFF-40), los cambios de una operación y los de un autor. Uno por filtro,
 * en ese orden.
 *
 * - El nombre del registro sale del estado de la navegación, solo si es del mismo registro.
 * - El correo del autor, del primer registro de la página que es suyo (el más reciente): es el del
 *   momento del cambio (RN-45). Sin resultados, el id (supuesto 3 de SPEC-16-sistema).
 */
export function auditFilterNotices(
  selection: AuditoriaSelection,
  named: AuditRecordName | null,
  items: readonly RegistroAuditoriaResponse[] | null,
): AuditNotice[] {
  const notices: AuditNotice[] = [];
  const { entidad, entidadId, operacionId, usuarioId } = selection;
  if (entidad !== undefined && entidadId !== undefined) {
    const record = `${auditEntity(entidad).label} #${entidadId}`;
    const name = named?.entidad === entidad && named.entidadId === entidadId ? named.name : null;
    const text =
      name === null
        ? `Historial de cambios del registro ${record}.`
        : entidad === 'Usuario'
          ? `Historial de cambios de la cuenta de ${name} (${record}).`
          : `Historial de cambios del registro ${record} (${name}).`;
    notices.push({ kind: 'registro', text });
  }
  if (operacionId !== undefined) {
    notices.push({
      kind: 'operacion',
      text: 'Cambios de una operación: todos los registros que guardó una misma petición.',
    });
  }
  if (usuarioId !== undefined) {
    const correo = items?.find((item) => item.usuarioId === usuarioId)?.usuarioCorreo;
    notices.push({
      kind: 'autor',
      text: correo ? `Cambios hechos por ${correo}.` : `Cambios hechos por el usuario #${usuarioId}.`,
    });
  }
  return notices;
}

/** Filtrado solo por una operación: su vacío explica que una operación que falla no guarda nada. */
export function isOnlyOperacion(selection: AuditoriaSelection): boolean {
  const others = Object.entries(selection).filter(([key]) => !['page', 'pageSize', 'operacionId'].includes(key));
  return selection.operacionId !== undefined && others.every(([, value]) => value === undefined);
}

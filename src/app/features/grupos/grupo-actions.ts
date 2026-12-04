import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { GruposApi } from '../../api/grupos-api';
import type { EstadoGrupo, GrupoResponse, HorarioResponse } from '../../api/models';
import { formatTime } from '../../shared/formatting/formatters';
import { toLabel } from '../../shared/formatting/labels';
import { ConfirmService } from '../../shared/ui/confirm-service';
import { NotificationService } from '../../shared/ui/notification-service';

/** Lo que las acciones necesitan de un grupo: sirve la fila de `V-28` y el detalle de `V-30`. */
export type GrupoTarget = Pick<GrupoResponse, 'id' | 'nrc' | 'estado' | 'cuposOcupados' | 'horarios'>;

/** La acción de avance de un estado (RFF-26): su botón, su ícono, su ventana y su aviso. */
export interface NextEstado {
  estado: EstadoGrupo;
  label: string;
  icon: string;
  title: (nrc: string) => string;
  message: string;
  running: string;
  notice: string;
}

/**
 * La única acción de avance de cada estado (RF-47): Planificado → Abierto → Cerrado → En curso →
 * Finalizado. Finalizado y Cancelado no avanzan. Los textos son los del wireframe de `V-30`.
 */
export const NEXT_ESTADO: Readonly<Record<EstadoGrupo, NextEstado | null>> = {
  Planificado: {
    estado: 'Abierto',
    label: 'Abrir grupo',
    icon: 'lock-open',
    title: (nrc) => `¿Abrir el grupo ${nrc}?`,
    message: 'Los estudiantes podrán matricularse. No se puede volver a Planificado.',
    running: 'Abriendo…',
    notice: 'Grupo abierto',
  },
  Abierto: {
    estado: 'Cerrado',
    label: 'Cerrar grupo',
    icon: 'lock',
    title: (nrc) => `¿Cerrar el grupo ${nrc}?`,
    message: 'No se aceptarán matrículas nuevas. No se puede volver a Abierto.',
    running: 'Cerrando…',
    notice: 'Grupo cerrado',
  },
  Cerrado: {
    estado: 'EnCurso',
    label: 'Iniciar clases',
    icon: 'play',
    title: (nrc) => `¿Iniciar las clases del grupo ${nrc}?`,
    message: 'El grupo pasa a En curso. No se puede volver a Cerrado.',
    running: 'Iniciando…',
    notice: 'Clases iniciadas',
  },
  EnCurso: {
    estado: 'Finalizado',
    label: 'Finalizar grupo',
    icon: 'flag',
    title: (nrc) => `¿Finalizar el grupo ${nrc}?`,
    message:
      'El grupo queda cerrado para siempre: no admite cambios de datos ni de horarios. No se puede volver a En curso.',
    running: 'Finalizando…',
    notice: 'Grupo finalizado',
  },
  Finalizado: null,
  Cancelado: null,
};

/** "Editar" no se ofrece en Finalizado ni Cancelado (RFF-24, supuesto 3). */
export function canEdit(estado: EstadoGrupo): boolean {
  return estado !== 'Finalizado' && estado !== 'Cancelado';
}

/** "Cancelar grupo" tampoco: un grupo Finalizado o Cancelado ya no cambia (RF-47). */
export function canCancel(estado: EstadoGrupo): boolean {
  return estado !== 'Finalizado' && estado !== 'Cancelado';
}

/** "Abrir grupo" se ofrece deshabilitado mientras el grupo no tiene horarios (RF-47). */
export function canAdvance(grupo: GrupoTarget): boolean {
  return NEXT_ESTADO[grupo.estado] !== null && (grupo.estado !== 'Planificado' || grupo.horarios.length > 0);
}

/**
 * Las acciones del administrador sobre un grupo (RUI-07), con su confirmación y su aviso, para el
 * detalle (`V-30`) y el menú de `V-28`. Cada una devuelve `changed`, `removed` o `null` (se canceló
 * o falló, y la ventana mostró el error); quien llama recarga o vuelve al listado.
 */
@Injectable({ providedIn: 'root' })
export class GrupoActions {
  private readonly gruposApi = inject(GruposApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);

  /** La acción de avance del estado, con su ventana simple. Con `409 RF-47`, el `detail`. */
  async advance(grupo: GrupoTarget): Promise<'changed' | null> {
    const next = NEXT_ESTADO[grupo.estado];
    if (next === null) return null;
    const done = await this.confirmService.confirm({
      title: next.title(grupo.nrc),
      message: next.message,
      action: next.label,
      running: next.running,
      run: () => firstValueFrom(this.gruposApi.changeEstado(grupo.id, next.estado), { defaultValue: undefined }),
    });
    if (!done) return null;
    this.notifications.success(next.notice);
    return 'changed';
  }

  /** Cancelar, con la ventana reforzada y la cantidad de matrículas activas que se retiran (RN-12). */
  async cancel(grupo: GrupoTarget): Promise<'changed' | null> {
    const ocupados = grupo.cuposOcupados;
    const done = await this.confirmService.confirm({
      title: `¿Cancelar el grupo ${grupo.nrc}?`,
      message:
        ocupados === 0
          ? 'El grupo no tiene matrículas activas.'
          : ocupados === 1
            ? 'Se retirará la matrícula activa del grupo (RN-12).'
            : `Se retirarán las ${ocupados} matrículas activas del grupo (RN-12).`,
      action: 'Cancelar grupo',
      running: 'Cancelando…',
      cancel: 'Volver',
      irreversible: true,
      run: () => firstValueFrom(this.gruposApi.changeEstado(grupo.id, 'Cancelado'), { defaultValue: undefined }),
    });
    if (!done) return null;
    this.notifications.success('Grupo cancelado');
    return 'changed';
  }

  /**
   * Quitar un bloque (RFF-27, RF-48), con la ventana simple. Solo se ofrece en Planificado; con
   * `409 RF-48`, el `detail`.
   */
  async removeHorario(grupo: GrupoTarget, horario: HorarioResponse): Promise<'changed' | null> {
    const dia = toLabel('dia', horario.dia).toLocaleLowerCase('es-CR');
    const done = await this.confirmService.confirm({
      title: `¿Quitar el horario del ${dia}?`,
      message:
        `Se quita el bloque de ${dia} de ${formatTime(horario.horaInicio)} a ${formatTime(horario.horaFin)} ` +
        `del grupo ${grupo.nrc}.`,
      action: 'Quitar horario',
      running: 'Quitando…',
      run: () => firstValueFrom(this.gruposApi.removeHorario(grupo.id, horario.id), { defaultValue: undefined }),
    });
    if (!done) return null;
    this.notifications.success('Horario quitado');
    return 'changed';
  }

  /** Con `409 RN-34`, "Cancelar el grupo en su lugar" abre la ventana de cancelar (decisión 4). */
  async remove(grupo: GrupoTarget): Promise<'changed' | 'removed' | null> {
    let cancelInstead = false;
    const done = await this.confirmService.confirm({
      title: `¿Eliminar el grupo ${grupo.nrc}?`,
      message:
        'También se eliminan sus horarios. Solo es posible si el grupo nunca tuvo matrículas, por ejemplo si se ' +
        'creó por error. Para dejar de ofrecerlo, cancélelo.',
      action: 'Eliminar grupo',
      running: 'Eliminando…',
      cancel: 'Volver',
      irreversible: true,
      run: () => firstValueFrom(this.gruposApi.delete(grupo.id), { defaultValue: undefined }),
      // Un grupo Finalizado o Cancelado ya no se puede cancelar: solo queda el mensaje.
      alternative: canCancel(grupo.estado)
        ? { code: 'RN-34', label: 'Cancelar el grupo en su lugar', run: async () => (cancelInstead = true) }
        : undefined,
    });
    if (done) {
      this.notifications.success('Grupo eliminado');
      return 'removed';
    }
    return cancelInstead ? this.cancel(grupo) : null;
  }
}

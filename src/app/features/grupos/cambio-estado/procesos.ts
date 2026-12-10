import type {
  CambioEstadoResultResponse,
  EstadoGrupo,
  PeriodoResponse,
  ProcesoCambioEstado,
} from '../../../api/models';
import { toLabel } from '../../../shared/formatting/labels';

/** Lo que `V-39` muestra de un proceso de RF-61. */
export interface ProcesoInfo {
  proceso: ProcesoCambioEstado;
  /** El valor en la URL de la vista (`?proceso=apertura`). */
  path: string;
  origen: EstadoGrupo;
  destino: EstadoGrupo;
  /** La opción del selector. */
  label: string;
  /** El verbo del botón: "Abrir 12 grupos". */
  verb: string;
  /** El aviso de éxito, en singular y en plural: "Se abrió 1 grupo", "Se abrieron 12 grupos". */
  done: { one: string; many: string };
  /** El botón de la confirmación mientras trabaja (RUI-08). */
  running: string;
  /** El ícono de la acción de avance en `V-30` (`NEXT_ESTADO`). */
  icon: string;
  /** El rótulo de la fecha de referencia del periodo. */
  fecha: string;
}

/** Los cuatro procesos de RF-61, en el orden del flujo de RF-47, con lo que muestra V-39. */
export const PROCESOS: readonly ProcesoInfo[] = [
  {
    proceso: 'Apertura',
    path: 'apertura',
    origen: 'Planificado',
    destino: 'Abierto',
    label: 'Abrir matrícula',
    verb: 'Abrir',
    done: { one: 'Se abrió', many: 'Se abrieron' },
    running: 'Abriendo…',
    icon: 'lock-open',
    fecha: 'Inicio de la matrícula',
  },
  {
    proceso: 'Cierre',
    path: 'cierre',
    origen: 'Abierto',
    destino: 'Cerrado',
    label: 'Cerrar matrícula',
    verb: 'Cerrar',
    done: { one: 'Se cerró', many: 'Se cerraron' },
    running: 'Cerrando…',
    icon: 'lock',
    fecha: 'Fin de la matrícula',
  },
  {
    proceso: 'Inicio',
    path: 'inicio',
    origen: 'Cerrado',
    destino: 'EnCurso',
    label: 'Iniciar clases',
    verb: 'Iniciar',
    done: { one: 'Se inició', many: 'Se iniciaron' },
    running: 'Iniciando…',
    icon: 'play',
    fecha: 'Inicio de clases',
  },
  {
    proceso: 'Finalizacion',
    path: 'finalizacion',
    origen: 'EnCurso',
    destino: 'Finalizado',
    label: 'Finalizar',
    verb: 'Finalizar',
    done: { one: 'Se finalizó', many: 'Se finalizaron' },
    running: 'Finalizando…',
    icon: 'flag',
    fecha: 'Fin de clases',
  },
];

/** La información de un proceso. */
export function procesoInfo(proceso: ProcesoCambioEstado): ProcesoInfo {
  const info = PROCESOS.find((p) => p.proceso === proceso);
  if (!info) throw new Error(`Proceso desconocido: ${proceso}`);
  return info;
}

/**
 * El texto del botón de ejecutar: "Abrir 12 grupos"; en Iniciar clases, "Iniciar 10 grupos y
 * cancelar 3", o "Cancelar 2 grupos" si solo quedan grupos a cancelar.
 */
export function executeLabel(info: ProcesoInfo, cambiar: number, cancelar: number): string {
  if (cancelar > 0 && cambiar === 0) return `Cancelar ${grupos(cancelar)}`;
  const label = `${info.verb} ${grupos(cambiar)}`;
  return cancelar > 0 ? `${label} y cancelar ${cancelar}` : label;
}

/**
 * El proceso que sugieren las fechas del periodo, comparadas con `hoy` (`'yyyy-MM-dd'`, en la zona
 * del instituto; decisión 4 de SPEC-18-cambios-estado). Coincide con los avisos de la API: el
 * sugerido nunca trae aviso, salvo Abrir matrícula antes del inicio de la matrícula.
 */
export function suggestProceso(
  periodo: Pick<PeriodoResponse, 'finMatricula' | 'inicioClases' | 'finClases'>,
  hoy: string,
): ProcesoCambioEstado {
  if (hoy >= periodo.finClases) return 'Finalizacion';
  if (hoy >= periodo.inicioClases) return 'Inicio';
  if (hoy > periodo.finMatricula) return 'Cierre';
  return 'Apertura';
}

/** El proceso del valor de la URL (`apertura`), sin distinguir mayúsculas; `null` si no es uno de los cuatro. */
export function toProceso(value: string | null | undefined): ProcesoCambioEstado | null {
  const path = value?.toLowerCase();
  return PROCESOS.find((p) => p.path === path)?.proceso ?? null;
}

/** El título y el texto de la confirmación de RUI-07, con la cantidad que cambia y la que se cancela. */
export function confirmText(
  info: ProcesoInfo,
  periodoNombre: string,
  cambiar: number,
  cancelar: number,
  aviso: string | null,
): { title: string; message: string } {
  const origen = toLabel('estadoGrupo', info.origen);
  const destino = toLabel('estadoGrupo', info.destino);
  const parts: string[] = [];
  if (cambiar > 0) {
    parts.push(`${capitalize(grupos(cambiar))} ${cambiar === 1 ? 'pasa' : 'pasan'} de ${origen} a ${destino}.`);
  }
  if (cancelar > 0) {
    const verb = cancelar === 1 ? 'pasa' : 'pasan';
    parts.push(`${capitalize(grupos(cancelar))} sin matrículas activas ${verb} a Cancelado.`);
  }
  parts.push(`No se puede volver a ${origen}.`);
  if (aviso) parts.push(`Aviso: ${aviso}`);
  return { title: `¿${executeLabel(info, cambiar, cancelar)} del periodo ${periodoNombre}?`, message: parts.join(' ') };
}

/**
 * El aviso de éxito y el encabezado del resumen: "Se abrieron 12 grupos", "Se iniciaron 10 grupos y
 * se cancelaron 3", "Se canceló 1 grupo" o, si todos se omitieron, "Ningún grupo cambió".
 */
export function resultMessage(info: ProcesoInfo, result: CambioEstadoResultResponse): string {
  const cambiados = result.cambiados.length;
  const cancelados = result.cancelados.length;
  const cancel = (n: number) => (n === 1 ? 'se canceló' : 'se cancelaron');
  if (cambiados > 0) {
    const done = `${cambiados === 1 ? info.done.one : info.done.many} ${grupos(cambiados)}`;
    return cancelados > 0 ? `${done} y ${cancel(cancelados)} ${cancelados}` : done;
  }
  if (cancelados > 0) return `${capitalize(cancel(cancelados))} ${grupos(cancelados)}`;
  return 'Ningún grupo cambió';
}

/** La línea de los omitidos del resumen: "1 grupo no cambió:", "3 grupos no cambiaron:". */
export function omittedMessage(count: number): string {
  return `${grupos(count)} no ${count === 1 ? 'cambió' : 'cambiaron'}:`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function grupos(count: number): string {
  return `${count} ${count === 1 ? 'grupo' : 'grupos'}`;
}

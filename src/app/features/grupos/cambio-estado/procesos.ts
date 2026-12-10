import type { EstadoGrupo, PeriodoResponse, ProcesoCambioEstado } from '../../../api/models';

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

function grupos(count: number): string {
  return `${count} ${count === 1 ? 'grupo' : 'grupos'}`;
}

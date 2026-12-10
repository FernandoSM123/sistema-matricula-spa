import type {
  CambioEstadoGrupoResponse,
  CambioEstadoPreviewResponse,
  CambioEstadoResultResponse,
} from '../app/api/models';
import { PERIODO_VIGENTE } from './catalogos';

// Datos de las pruebas de V-39 (RF-61), con los grupos del wireframe. Se vuelven a exportar los
// periodos porque la regla de ESLint entre áreas (§2.4) no deja importar `testing/catalogos` desde
// `features/grupos`.
export { PERIODO_FUTURO, PERIODO_PASADO, PERIODO_VIGENTE, PERIODOS_PAGE } from './catalogos';

function grupo(
  grupoId: number,
  nrc: string,
  cursoCodigo: string,
  cursoNombre: string,
  cuposOcupados: number,
  cupo: number,
  motivo: string | null = null,
): CambioEstadoGrupoResponse {
  return {
    grupoId,
    nrc,
    cursoCodigo,
    cursoNombre,
    profesorNombre: 'Laura Jiménez Mora',
    modalidad: 'Presencial',
    cupo,
    cuposOcupados,
    motivo,
  };
}

/** Abrir matrícula del periodo vigente: dos a cambiar y uno sin horarios, sin aviso. */
export const PREVIEW_APERTURA: CambioEstadoPreviewResponse = {
  periodoId: PERIODO_VIGENTE.id,
  periodoNombre: PERIODO_VIGENTE.nombre,
  proceso: 'Apertura',
  estadoOrigen: 'Planificado',
  estadoDestino: 'Abierto',
  fechaReferencia: PERIODO_VIGENTE.inicioMatricula,
  aviso: null,
  aCambiar: [
    grupo(70, '1010', 'EXC-110', 'Excel para la oficina', 0, 18),
    grupo(63, '1003', 'ING-201', 'Inglés conversacional II', 0, 20),
  ],
  aCancelar: [],
  excluidos: [grupo(69, '1009', 'ING-201', 'Inglés conversacional II', 0, 20, 'El grupo no tiene horarios.')],
};

/** Cerrar matrícula del periodo vigente antes del fin de la matrícula: con aviso. */
export const PREVIEW_CIERRE_CON_AVISO: CambioEstadoPreviewResponse = {
  periodoId: PERIODO_VIGENTE.id,
  periodoNombre: PERIODO_VIGENTE.nombre,
  proceso: 'Cierre',
  estadoOrigen: 'Abierto',
  estadoDestino: 'Cerrado',
  fechaReferencia: PERIODO_VIGENTE.finMatricula,
  aviso: 'La matrícula del periodo 2026-III termina el 28/11/2026: los estudiantes todavía pueden matricularse.',
  aCambiar: [
    grupo(64, '1004', 'EXC-110', 'Excel para la oficina', 12, 18),
    grupo(61, '1001', 'ING-101', 'Inglés conversacional I', 18, 25),
    grupo(62, '1002', 'ING-101', 'Inglés conversacional I', 30, 30),
  ],
  aCancelar: [],
  excluidos: [],
};

/** Iniciar clases del periodo vigente: uno con matrículas a cambiar y uno sin matrículas a cancelar, con aviso. */
export const PREVIEW_INICIO: CambioEstadoPreviewResponse = {
  periodoId: PERIODO_VIGENTE.id,
  periodoNombre: PERIODO_VIGENTE.nombre,
  proceso: 'Inicio',
  estadoOrigen: 'Cerrado',
  estadoDestino: 'EnCurso',
  fechaReferencia: PERIODO_VIGENTE.inicioClases,
  aviso: 'Las clases del periodo 2026-III empiezan el 07/12/2026.',
  aCambiar: [grupo(65, '1005', 'PRG-210', 'Programación en Python', 18, 18)],
  aCancelar: [grupo(71, '1011', 'FOT-300', 'Fotografía digital avanzada', 0, 15)],
  excluidos: [],
};

/** Finalizar del periodo vigente, sin grupos En curso: las tres listas vacías. */
export const PREVIEW_VACIA: CambioEstadoPreviewResponse = {
  periodoId: PERIODO_VIGENTE.id,
  periodoNombre: PERIODO_VIGENTE.nombre,
  proceso: 'Finalizacion',
  estadoOrigen: 'EnCurso',
  estadoDestino: 'Finalizado',
  fechaReferencia: PERIODO_VIGENTE.finClases,
  aviso: 'Las clases del periodo 2026-III terminan el 26/03/2027.',
  aCambiar: [],
  aCancelar: [],
  excluidos: [],
};

/** Abrir matrícula con un omitido: 1003 se abrió y 1010 ya estaba abierto. */
export const RESULT_CON_OMITIDOS: CambioEstadoResultResponse = {
  cambiados: [{ grupoId: 63, nrc: '1003', estadoNuevo: 'Abierto' }],
  cancelados: [],
  omitidos: [{ grupoId: 70, nrc: '1010', motivo: 'El grupo ya no está en estado Planificado.' }],
};

/** Iniciar clases sin omitidos: uno En curso y uno cancelado. */
export const RESULT_INICIO: CambioEstadoResultResponse = {
  cambiados: [{ grupoId: 65, nrc: '1005', estadoNuevo: 'EnCurso' }],
  cancelados: [{ grupoId: 71, nrc: '1011', estadoNuevo: 'Cancelado' }],
  omitidos: [],
};

import type { BloqueHorarioResponse, GrupoDetailResponse, GrupoResponse } from '../app/api/models';
import type { Page } from '../app/api/pagination';
import { AULA_ACTIVA, CURSO_ACTIVO, pageOf, PERIODO_PASADO, PERIODO_VIGENTE } from './catalogos';

// Los datos de otras áreas que usan las pruebas de grupos. Se vuelven a exportar aquí porque la regla
// de ESLint entre áreas (§2.4) no deja importar `testing/catalogos` ni `testing/personas` desde
// `features/grupos`.
export {
  AULA_ACTIVA,
  AULAS_PAGE,
  CURSO_ACTIVO,
  CURSO_INACTIVO,
  CURSOS_PAGE,
  pageOf,
  PERIODO_PASADO,
  PERIODO_VIGENTE,
  PERIODOS_PAGE,
} from './catalogos';
export { PROFESOR_ACTIVO, PROFESORES_PAGE } from './personas';

/** Abierto, presencial, con matrículas y dos bloques (lunes y miércoles). */
export const GRUPO_DETAIL_ABIERTO: GrupoDetailResponse = {
  id: 61,
  nrc: '1001',
  cursoId: CURSO_ACTIVO.id,
  cursoCodigo: CURSO_ACTIVO.codigo,
  cursoNombre: CURSO_ACTIVO.nombre,
  profesorId: 41,
  profesorNombre: 'Laura Jiménez Mora',
  periodoId: PERIODO_VIGENTE.id,
  periodoNombre: PERIODO_VIGENTE.nombre,
  aulaId: AULA_ACTIVA.id,
  aulaCodigo: AULA_ACTIVA.codigo,
  cupo: 25,
  cuposOcupados: 18,
  cuposDisponibles: 7,
  modalidad: 'Presencial',
  estado: 'Abierto',
  horarios: [
    { id: 71, dia: 'Lunes', horaInicio: '18:00:00', horaFin: '20:00:00' },
    { id: 72, dia: 'Miercoles', horaInicio: '18:00:00', horaFin: '20:00:00' },
  ],
  fechaCreacion: '2026-11-02T15:00:00Z',
};

/** Recién registrado: Planificado, sin horarios ni matrículas. */
export const GRUPO_DETAIL_NUEVO: GrupoDetailResponse = {
  ...GRUPO_DETAIL_ABIERTO,
  id: 62,
  nrc: '1003',
  cuposOcupados: 0,
  cuposDisponibles: 25,
  estado: 'Planificado',
  horarios: [],
};

/** Planificado con horarios: se puede abrir y quitar sus bloques. */
export const GRUPO_DETAIL_PLANIFICADO: GrupoDetailResponse = {
  ...GRUPO_DETAIL_NUEVO,
  id: 63,
  nrc: '1009',
  horarios: GRUPO_DETAIL_ABIERTO.horarios,
};

export const GRUPO_DETAIL_CERRADO: GrupoDetailResponse = {
  ...GRUPO_DETAIL_ABIERTO,
  id: 64,
  nrc: '1005',
  cuposOcupados: 25,
  cuposDisponibles: 0,
  estado: 'Cerrado',
};

export const GRUPO_DETAIL_EN_CURSO: GrupoDetailResponse = {
  ...GRUPO_DETAIL_CERRADO,
  id: 65,
  nrc: '1006',
  estado: 'EnCurso',
};

/** Finalizado, de un periodo pasado. */
export const GRUPO_DETAIL_FINALIZADO: GrupoDetailResponse = {
  ...GRUPO_DETAIL_CERRADO,
  id: 66,
  nrc: '0901',
  periodoId: PERIODO_PASADO.id,
  periodoNombre: PERIODO_PASADO.nombre,
  estado: 'Finalizado',
};

/** Cancelado: sus matrículas se retiraron, así que no tiene cupos ocupados. */
export const GRUPO_DETAIL_CANCELADO: GrupoDetailResponse = {
  ...GRUPO_DETAIL_ABIERTO,
  id: 67,
  nrc: '1007',
  cuposOcupados: 0,
  cuposDisponibles: 25,
  estado: 'Cancelado',
};

/** Virtual, sin aula. */
export const GRUPO_DETAIL_VIRTUAL: GrupoDetailResponse = {
  ...GRUPO_DETAIL_ABIERTO,
  id: 68,
  nrc: '1002',
  aulaId: null,
  aulaCodigo: null,
  cupo: 30,
  cuposOcupados: 30,
  cuposDisponibles: 0,
  modalidad: 'Virtual',
};

/** El grupo de un listado (`GrupoResponse`): el detalle sin la fecha de creación. */
export function toGrupoResponse(detail: GrupoDetailResponse): GrupoResponse {
  const grupo: Partial<GrupoDetailResponse> = { ...detail };
  delete grupo.fechaCreacion;
  return grupo as GrupoResponse;
}

export const GRUPOS_PAGE: Page<GrupoResponse> = pageOf(
  [GRUPO_DETAIL_ABIERTO, GRUPO_DETAIL_VIRTUAL, GRUPO_DETAIL_NUEVO, GRUPO_DETAIL_CANCELADO].map(toGrupoResponse),
);

/** La ocupación de un aula (RF-41): dos grupos, uno con un bloque el domingo. */
export const OCUPACION: BloqueHorarioResponse[] = [
  {
    dia: 'Lunes',
    horaInicio: '17:30:00',
    horaFin: '20:30:00',
    grupoId: 91,
    nrc: '1005',
    cursoCodigo: 'PRG-210',
    cursoNombre: 'Programación en Python',
    profesorId: 42,
    profesorNombre: 'Carlos Vargas Solís',
    aulaCodigo: AULA_ACTIVA.codigo,
    modalidad: 'Presencial',
    estado: 'Cerrado',
  },
  {
    dia: 'Martes',
    horaInicio: '17:00:00',
    horaFin: '19:00:00',
    grupoId: 92,
    nrc: '1004',
    cursoCodigo: 'EXC-110',
    cursoNombre: 'Excel para la oficina',
    profesorId: 42,
    profesorNombre: 'Carlos Vargas Solís',
    aulaCodigo: AULA_ACTIVA.codigo,
    modalidad: 'Presencial',
    estado: 'Abierto',
  },
  {
    dia: 'Domingo',
    horaInicio: '08:00:00',
    horaFin: '10:00:00',
    grupoId: 92,
    nrc: '1004',
    cursoCodigo: 'EXC-110',
    cursoNombre: 'Excel para la oficina',
    profesorId: 42,
    profesorNombre: 'Carlos Vargas Solís',
    aulaCodigo: AULA_ACTIVA.codigo,
    modalidad: 'Presencial',
    estado: 'Abierto',
  },
];

import type {
  AulaResponse,
  BloqueHorarioResponse,
  CursoResponse,
  GrupoResponse,
  PeriodoResponse,
} from '../app/api/models';
import type { Page } from '../app/api/pagination';
import { PERIODO_VIGENTE } from './oferta';

export { PERIODO_VIGENTE };

/** Una página con todos los elementos. */
export function pageOf<T>(items: T[], page = 1, pageSize = 20, totalCount = items.length): Page<T> {
  return { items, page, pageSize, totalCount };
}

/** Activo, con descripción. */
export const CURSO_ACTIVO: CursoResponse = {
  id: 11,
  codigo: 'EXC-110',
  nombre: 'Excel para la oficina',
  descripcion: 'Fórmulas, tablas y gráficos para el trabajo diario.',
  duracionHoras: 32,
  costo: 35000,
  nivel: 'Basico',
  activo: true,
  fechaCreacion: '2026-10-01T15:00:00Z',
};

/** Inactivo, sin descripción. */
export const CURSO_INACTIVO: CursoResponse = {
  id: 12,
  codigo: 'FRA-100',
  nombre: 'Francés básico',
  descripcion: null,
  duracionHoras: 40,
  costo: 42000,
  nivel: 'Intermedio',
  activo: false,
  fechaCreacion: '2026-09-15T15:00:00Z',
};

export const CURSOS_PAGE: Page<CursoResponse> = pageOf([CURSO_ACTIVO, CURSO_INACTIVO]);

/** Activa, con ubicación. */
export const AULA_ACTIVA: AulaResponse = {
  id: 21,
  codigo: 'B-201',
  ubicacion: 'Edificio B, laboratorio de cómputo',
  capacidad: 18,
  activo: true,
  fechaCreacion: '2026-10-01T15:00:00Z',
};

/** Inactiva, sin ubicación. */
export const AULA_INACTIVA: AulaResponse = {
  id: 22,
  codigo: 'C-001',
  ubicacion: null,
  capacidad: 30,
  activo: false,
  fechaCreacion: '2026-09-15T15:00:00Z',
};

export const AULAS_PAGE: Page<AulaResponse> = pageOf([AULA_ACTIVA, AULA_INACTIVA]);

/** Futuro, sin grupos: se puede eliminar. */
export const PERIODO_FUTURO: PeriodoResponse = {
  id: 3,
  nombre: '2027-I',
  inicioClases: '2027-03-01',
  finClases: '2027-05-28',
  inicioMatricula: '2027-02-01',
  finMatricula: '2027-02-19',
  fechaLimiteRetiro: '2027-03-12',
  fechaCreacion: '2026-11-20T15:00:00Z',
};

/** Pasado. */
export const PERIODO_PASADO: PeriodoResponse = {
  id: 1,
  nombre: '2026-II',
  inicioClases: '2026-07-27',
  finClases: '2026-11-13',
  inicioMatricula: '2026-07-06',
  finMatricula: '2026-07-24',
  fechaLimiteRetiro: '2026-08-14',
  fechaCreacion: '2026-06-01T15:00:00Z',
};

/** Del más reciente al más antiguo, como los ordena la API. */
export const PERIODOS_PAGE: Page<PeriodoResponse> = pageOf([PERIODO_FUTURO, PERIODO_VIGENTE, PERIODO_PASADO]);

/** Abierto, presencial y con aula, con dos días en el mismo rango. */
export const GRUPO_ABIERTO: GrupoResponse = {
  id: 31,
  nrc: '1004',
  cursoId: CURSO_ACTIVO.id,
  cursoCodigo: CURSO_ACTIVO.codigo,
  cursoNombre: CURSO_ACTIVO.nombre,
  profesorId: 41,
  profesorNombre: 'Carlos Vargas Solís',
  periodoId: PERIODO_VIGENTE.id,
  periodoNombre: PERIODO_VIGENTE.nombre,
  aulaId: AULA_ACTIVA.id,
  aulaCodigo: AULA_ACTIVA.codigo,
  cupo: 18,
  cuposOcupados: 12,
  cuposDisponibles: 6,
  modalidad: 'Presencial',
  estado: 'Abierto',
  horarios: [
    { id: 51, dia: 'Martes', horaInicio: '17:00:00', horaFin: '19:00:00' },
    { id: 52, dia: 'Jueves', horaInicio: '17:00:00', horaFin: '19:00:00' },
  ],
};

/** Finalizado, virtual y sin aula, de un periodo pasado. */
export const GRUPO_FINALIZADO: GrupoResponse = {
  ...GRUPO_ABIERTO,
  id: 32,
  nrc: '0902',
  periodoId: PERIODO_PASADO.id,
  periodoNombre: PERIODO_PASADO.nombre,
  aulaId: null,
  aulaCodigo: null,
  cuposOcupados: 18,
  cuposDisponibles: 0,
  modalidad: 'Virtual',
  estado: 'Finalizado',
  horarios: [{ id: 53, dia: 'Sabado', horaInicio: '08:00:00', horaFin: '11:00:00' }],
};

/** Planificado, sin bloques de horario todavía. */
export const GRUPO_PLANIFICADO: GrupoResponse = {
  ...GRUPO_ABIERTO,
  id: 33,
  nrc: '1010',
  cuposOcupados: 0,
  cuposDisponibles: 18,
  estado: 'Planificado',
  horarios: [],
};

export const GRUPOS_CURSO_PAGE: Page<GrupoResponse> = pageOf([GRUPO_ABIERTO, GRUPO_FINALIZADO, GRUPO_PLANIFICADO]);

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

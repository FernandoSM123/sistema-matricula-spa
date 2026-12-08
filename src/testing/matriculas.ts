import type {
  BloqueHorarioResponse,
  EstudianteGrupoResponse,
  GrupoResponse,
  MatriculaResponse,
} from '../app/api/models';
import type { Page } from '../app/api/pagination';
import { pageOf, PERIODO_PASADO, PERIODO_VIGENTE } from './catalogos';
import { GRUPO_DETAIL_ABIERTO, toGrupoResponse } from './grupos';
import { ESTUDIANTE_ACTIVO } from './personas';

// Los datos de las pruebas de matricula: las matrículas de un estudiante, los inscritos de un grupo y
// los horarios de las personas. Se llama `matriculas.ts` (no `matricula.ts`) para que la regla de
// ESLint entre áreas (§2.4) no lo confunda con la carpeta del área.
//
// Los datos de otras áreas que usan estas pruebas se vuelven a exportar aquí, porque la regla de
// ESLint entre áreas (§2.4) no deja importar `testing/catalogos` ni `testing/personas` desde
// `features/matricula`.
export { pageOf, PERIODO_PASADO, PERIODO_VIGENTE, PERIODOS_PAGE } from './catalogos';
export { ESTUDIANTE_ACTIVO } from './personas';
export { GRUPO_DETAIL_ABIERTO, GRUPO_DETAIL_VIRTUAL } from './grupos';

/** ING-101, el curso de las matrículas 1001 y 1000 (`CURSO_ACTIVO` de `catalogos` es EXC-110). */
const ING_101 = { id: 10, codigo: 'ING-101', nombre: 'Inglés conversacional I' } as const;

/** Activa, del periodo vigente: el grupo 1001 de ING-101, presencial y Abierto. */
export const MATRICULA_ACTIVA: MatriculaResponse = {
  id: 301,
  estudianteId: ESTUDIANTE_ACTIVO.id,
  estudianteCedula: ESTUDIANTE_ACTIVO.cedula,
  estudianteNombre: `${ESTUDIANTE_ACTIVO.nombre} ${ESTUDIANTE_ACTIVO.apellidos}`,
  grupoId: 61,
  nrc: '1001',
  modalidad: 'Presencial',
  estadoGrupo: 'Abierto',
  cursoId: ING_101.id,
  cursoCodigo: ING_101.codigo,
  cursoNombre: ING_101.nombre,
  periodoId: PERIODO_VIGENTE.id,
  periodoNombre: PERIODO_VIGENTE.nombre,
  profesorNombre: 'Laura Jiménez Mora',
  fechaMatricula: '2026-11-10',
  estado: 'Activa',
  fechaRetiro: null,
  motivoRetiro: null,
};

/** Activa, del periodo vigente, en otro curso (EXC-110, grupo 1004). */
export const MATRICULA_ACTIVA_OTRO_CURSO: MatriculaResponse = {
  ...MATRICULA_ACTIVA,
  id: 302,
  grupoId: 64,
  nrc: '1004',
  cursoId: 11,
  cursoCodigo: 'EXC-110',
  cursoNombre: 'Excel para la oficina',
  profesorNombre: 'Carlos Vargas Solís',
};

/** Retirada por el estudiante (retiro voluntario). */
export const MATRICULA_RETIRADA: MatriculaResponse = {
  ...MATRICULA_ACTIVA_OTRO_CURSO,
  id: 303,
  estado: 'Retirada',
  fechaRetiro: '2026-11-19',
  motivoRetiro: 'RetiroVoluntario',
};

/** Retirada por un cambio de grupo: la matrícula de origen. */
export const MATRICULA_CAMBIO_GRUPO: MatriculaResponse = {
  ...MATRICULA_ACTIVA,
  id: 304,
  grupoId: 60,
  nrc: '1000',
  estado: 'Retirada',
  fechaRetiro: '2026-11-19',
  motivoRetiro: 'CambioGrupo',
};

/** Retirada al cancelarse el grupo (RN-12), de un periodo anterior. */
export const MATRICULA_CANCELACION: MatriculaResponse = {
  ...MATRICULA_ACTIVA,
  id: 305,
  grupoId: 51,
  nrc: '0901',
  estadoGrupo: 'Cancelado',
  periodoId: PERIODO_PASADO.id,
  periodoNombre: PERIODO_PASADO.nombre,
  fechaMatricula: '2026-07-08',
  estado: 'Retirada',
  fechaRetiro: '2026-08-05',
  motivoRetiro: 'CancelacionGrupo',
};

/** Las actuales: las activas del periodo vigente. */
export const MATRICULAS_ACTUALES_PAGE: Page<MatriculaResponse> = pageOf([
  MATRICULA_ACTIVA,
  MATRICULA_ACTIVA_OTRO_CURSO,
]);

/** El historial: activas y retiradas, de todos los periodos. */
export const MATRICULAS_PAGE: Page<MatriculaResponse> = pageOf([
  MATRICULA_ACTIVA,
  MATRICULA_ACTIVA_OTRO_CURSO,
  MATRICULA_RETIRADA,
  MATRICULA_CAMBIO_GRUPO,
  MATRICULA_CANCELACION,
]);

/** Un inscrito con la matrícula activa. */
export const INSCRITO_ACTIVO: EstudianteGrupoResponse = {
  matriculaId: MATRICULA_ACTIVA.id,
  estudianteId: ESTUDIANTE_ACTIVO.id,
  cedula: ESTUDIANTE_ACTIVO.cedula,
  nombre: ESTUDIANTE_ACTIVO.nombre,
  apellidos: ESTUDIANTE_ACTIVO.apellidos,
  correo: ESTUDIANTE_ACTIVO.correo,
  fechaMatricula: '2026-11-10',
  estado: 'Activa',
  fechaRetiro: null,
  motivoRetiro: null,
};

/** Un inscrito retirado al cancelarse el grupo. */
export const INSCRITO_RETIRADO: EstudianteGrupoResponse = {
  matriculaId: 306,
  estudianteId: 22,
  cedula: '2-0812-0567',
  nombre: 'José Pablo',
  apellidos: 'Araya Brenes',
  correo: 'jose.araya@correo.test',
  fechaMatricula: '2026-11-09',
  estado: 'Retirada',
  fechaRetiro: '2026-11-30',
  motivoRetiro: 'CancelacionGrupo',
};

export const INSCRITOS_PAGE: Page<EstudianteGrupoResponse> = pageOf([INSCRITO_ACTIVO]);
export const RETIRADOS_PAGE: Page<EstudianteGrupoResponse> = pageOf([INSCRITO_RETIRADO]);

/** El horario de un estudiante: dos grupos presenciales, con el aula y el profesor. */
export const HORARIO_ESTUDIANTE: BloqueHorarioResponse[] = [
  {
    dia: 'Lunes',
    horaInicio: '18:00:00',
    horaFin: '20:00:00',
    grupoId: 61,
    nrc: '1001',
    cursoCodigo: ING_101.codigo,
    cursoNombre: ING_101.nombre,
    profesorId: 41,
    profesorNombre: 'Laura Jiménez Mora',
    aulaCodigo: 'A-101',
    modalidad: 'Presencial',
    estado: 'Abierto',
  },
  {
    dia: 'Martes',
    horaInicio: '17:00:00',
    horaFin: '19:00:00',
    grupoId: 64,
    nrc: '1004',
    cursoCodigo: 'EXC-110',
    cursoNombre: 'Excel para la oficina',
    profesorId: 42,
    profesorNombre: 'Carlos Vargas Solís',
    aulaCodigo: 'B-201',
    modalidad: 'Presencial',
    estado: 'Abierto',
  },
];

/** El horario de un profesor: un grupo presencial y uno virtual (sin aula). */
export const HORARIO_PROFESOR: BloqueHorarioResponse[] = [
  HORARIO_ESTUDIANTE[0],
  {
    dia: 'Sabado',
    horaInicio: '08:00:00',
    horaFin: '11:00:00',
    grupoId: 62,
    nrc: '1002',
    cursoCodigo: ING_101.codigo,
    cursoNombre: ING_101.nombre,
    profesorId: 41,
    profesorNombre: 'Laura Jiménez Mora',
    aulaCodigo: null,
    modalidad: 'Virtual',
    estado: 'Abierto',
  },
];

/** Los grupos de ING-101 en el vigente, para `V-33`: el de origen (1001), un destino (1008) y uno sin cupo (1002). */
const GRUPO_ING_101: GrupoResponse = {
  ...toGrupoResponse(GRUPO_DETAIL_ABIERTO),
  cursoId: ING_101.id,
  cursoCodigo: ING_101.codigo,
  cursoNombre: ING_101.nombre,
  aulaCodigo: 'A-101',
};

export const GRUPO_ORIGEN: GrupoResponse = { ...GRUPO_ING_101, id: MATRICULA_ACTIVA.grupoId, nrc: '1001' };

export const GRUPO_DESTINO: GrupoResponse = {
  ...GRUPO_ING_101,
  id: 69,
  nrc: '1008',
  cupo: 25,
  cuposOcupados: 10,
  cuposDisponibles: 15,
  horarios: [{ id: 81, dia: 'Viernes', horaInicio: '17:00:00', horaFin: '20:00:00' }],
};

export const GRUPO_DESTINO_SIN_CUPO: GrupoResponse = {
  ...GRUPO_ING_101,
  id: 70,
  nrc: '1002',
  modalidad: 'Virtual',
  aulaId: null,
  aulaCodigo: null,
  cupo: 30,
  cuposOcupados: 30,
  cuposDisponibles: 0,
  horarios: [{ id: 82, dia: 'Sabado', horaInicio: '08:00:00', horaFin: '11:00:00' }],
};

export const GRUPOS_ING_101_PAGE: Page<GrupoResponse> = pageOf([GRUPO_ORIGEN, GRUPO_DESTINO, GRUPO_DESTINO_SIN_CUPO]);

/** Los grupos de un profesor (`V-35`): el 1001 presencial ("18 de 25") y el 1002 virtual, lleno. */
export const GRUPOS_PROFESOR_PAGE: Page<GrupoResponse> = pageOf([GRUPO_ORIGEN, GRUPO_DESTINO_SIN_CUPO]);

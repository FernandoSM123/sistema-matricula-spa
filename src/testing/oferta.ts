import type { OfertaAcademicaResponse, PeriodoResponse } from '../app/api/models';
import type { Page } from '../app/api/pagination';

/** El periodo vigente de las pruebas. */
export const PERIODO_VIGENTE: PeriodoResponse = {
  id: 2,
  nombre: '2026-III',
  inicioClases: '2026-12-07',
  finClases: '2027-03-26',
  inicioMatricula: '2026-11-09',
  finMatricula: '2026-11-28',
  fechaLimiteRetiro: '2026-12-21',
  fechaCreacion: '2026-10-01T15:00:00Z',
};

/** Presencial, con aula y cupo; dos días en el mismo rango. */
export const GRUPO_CON_CUPO: OfertaAcademicaResponse = {
  grupoId: 1,
  nrc: '1001',
  cursoId: 10,
  cursoCodigo: 'ING-101',
  cursoNombre: 'Inglés conversacional I',
  profesorNombre: 'Laura Jiménez Mora',
  modalidad: 'Presencial',
  aulaCodigo: 'A-101',
  cupo: 25,
  cuposDisponibles: 7,
  horarios: [
    { id: 1, dia: 'Miercoles', horaInicio: '18:00:00', horaFin: '20:00:00' },
    { id: 2, dia: 'Lunes', horaInicio: '18:00:00', horaFin: '20:00:00' },
  ],
};

/** Virtual, sin aula y sin cupo. */
export const GRUPO_SIN_CUPO: OfertaAcademicaResponse = {
  grupoId: 2,
  nrc: '1002',
  cursoId: 10,
  cursoCodigo: 'ING-101',
  cursoNombre: 'Inglés conversacional I',
  profesorNombre: 'Laura Jiménez Mora',
  modalidad: 'Virtual',
  aulaCodigo: null,
  cupo: 30,
  cuposDisponibles: 0,
  horarios: [{ id: 3, dia: 'Sabado', horaInicio: '08:00:00', horaFin: '11:00:00' }],
};

/** Híbrido, con rangos distintos y sin orden. */
export const GRUPO_RANGOS_DISTINTOS: OfertaAcademicaResponse = {
  grupoId: 3,
  nrc: '1004',
  cursoId: 11,
  cursoCodigo: 'EXC-110',
  cursoNombre: 'Excel para la oficina',
  profesorNombre: 'Carlos Vargas Solís',
  modalidad: 'Hibrida',
  aulaCodigo: 'B-201',
  cupo: 18,
  cuposDisponibles: 6,
  horarios: [
    { id: 5, dia: 'Sabado', horaInicio: '09:00:00', horaFin: '12:00:00' },
    { id: 4, dia: 'Martes', horaInicio: '17:00:00', horaFin: '19:00:00' },
  ],
};

/** Una página de la oferta con los tres grupos. */
export const OFERTA_PAGE: Page<OfertaAcademicaResponse> = {
  items: [GRUPO_CON_CUPO, GRUPO_SIN_CUPO, GRUPO_RANGOS_DISTINTOS],
  page: 1,
  pageSize: 20,
  totalCount: 3,
};

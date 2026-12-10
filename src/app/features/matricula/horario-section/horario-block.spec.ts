import { HORARIO_ESTUDIANTE, HORARIO_PROFESOR } from '../../../../testing/matriculas';
import { toHorarioBlock } from './horario-block';

describe('toHorarioBlock (RFF-36, supuesto 4 de SPEC-15-matricula)', () => {
  const presencial = HORARIO_ESTUDIANTE[0];
  const virtual = HORARIO_PROFESOR[1];

  it('copia el día, las horas, el grupo, el NRC y el curso', () => {
    expect(toHorarioBlock(presencial, 'estudiante')).toEqual({
      dia: 'Lunes',
      horaInicio: '18:00:00',
      horaFin: '20:00:00',
      grupoId: 61,
      nrc: '1001',
      curso: 'Inglés conversacional I',
      detail: 'A-101 · Laura Jiménez Mora',
    });
  });

  it('el estudiante: el aula y el profesor; sin aula, "Virtual" y el profesor', () => {
    expect(toHorarioBlock(virtual, 'estudiante').detail).toBe('Virtual · Laura Jiménez Mora');
  });

  it('el profesor: el aula, o "Virtual" sin aula', () => {
    expect(toHorarioBlock(presencial, 'profesor').detail).toBe('A-101');
    expect(toHorarioBlock(virtual, 'profesor').detail).toBe('Virtual');
  });
});

import { apiError, ERROR_NO_RESPONSE } from '../../../testing/api-errors';
import { matriculaErrorHeading } from './matricula-error';

describe('matriculaErrorHeading (RFF-30, tabla del punto 4 de SPEC-15-matricula)', () => {
  it.each([
    ['RN-01', 'Estudiante inactivo'],
    ['RN-02', 'El grupo no está abierto'],
    ['RN-11', 'El grupo no está abierto'],
    ['RN-03', 'Sin cupo'],
    ['RN-04', 'Fuera de las fechas de matrícula'],
    ['RN-05', 'Ya matriculado en el curso'],
    ['RN-06', 'Choque de horario'],
    ['RN-10', 'Fuera de la fecha límite de retiro'],
    ['RF-52', 'La matrícula ya no está activa'],
    ['CONCURRENCIA', 'Otra persona tomó el cupo'],
  ])('%s: "%s"', (code, heading) => {
    expect(matriculaErrorHeading(apiError({ status: 409, code, detail: 'El detail de la API.' }))).toBe(heading);
  });

  it('un code sin título (RF-53) o desconocido: null, solo el detail', () => {
    expect(matriculaErrorHeading(apiError({ status: 409, code: 'RF-53', detail: 'Otro curso.' }))).toBeNull();
    expect(matriculaErrorHeading(apiError({ status: 409, code: 'RN-99', detail: 'Otra regla.' }))).toBeNull();
  });

  it('sin code o sin error: null', () => {
    expect(matriculaErrorHeading(ERROR_NO_RESPONSE)).toBeNull();
    expect(matriculaErrorHeading(apiError({ status: 404, detail: 'No existe.' }))).toBeNull();
    expect(matriculaErrorHeading(null)).toBeNull();
  });
});

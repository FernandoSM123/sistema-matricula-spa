import { apiError, ERROR_404 } from '../../../testing/api-errors';
import { filterErrors } from './filter-errors';

const FIELDS = ['entidad', 'entidadId', 'hasta'] as const;

describe('filterErrors (RFF-39, RFF-41)', () => {
  it('toma el primer mensaje de cada filtro, sin distinguir mayúsculas en la clave', () => {
    const error = apiError({
      status: 400,
      detail: 'Revise los datos enviados.',
      errors: {
        EntidadId: ['Indique la entidad del registro: los ids se repiten entre entidades.', 'Otro.'],
        Hasta: ['La fecha hasta no puede ser anterior a la fecha desde.'],
      },
    });

    expect(filterErrors(error, FIELDS)).toEqual({
      fields: {
        entidadId: 'Indique la entidad del registro: los ids se repiten entre entidades.',
        hasta: 'La fecha hasta no puede ser anterior a la fecha desde.',
      },
      detail: null,
    });
  });

  it('sin el mensaje de ninguno de los filtros de la vista, el detail', () => {
    const error = apiError({ status: 400, detail: 'Revise los datos enviados.', errors: { Page: ['Mal.'] } });
    expect(filterErrors(error, FIELDS)).toEqual({ fields: {}, detail: 'Revise los datos enviados.' });
  });

  it('otro error, o algo que no es un ApiError, no es de los filtros', () => {
    expect(filterErrors(ERROR_404, FIELDS)).toBeNull();
    expect(filterErrors(new Error('x'), FIELDS)).toBeNull();
    expect(filterErrors(undefined, FIELDS)).toBeNull();
  });
});

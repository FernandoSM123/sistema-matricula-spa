import { toCambioEstadoQueryParams, toCambioEstadoSelection } from './cambio-estado-params';

describe('cambio-estado-params (§3.4)', () => {
  it('lee el periodo y el proceso de la URL', () => {
    expect(toCambioEstadoSelection({ periodoId: '2', proceso: 'inicio' })).toEqual({
      periodoId: 2,
      proceso: 'Inicio',
    });
  });

  it('sin parámetros, nada elegido', () => {
    expect(toCambioEstadoSelection({})).toEqual({});
  });

  it('ignora los valores inválidos, cada uno por su cuenta', () => {
    expect(toCambioEstadoSelection({ periodoId: 'abc', proceso: 'cierre' })).toEqual({ proceso: 'Cierre' });
    expect(toCambioEstadoSelection({ periodoId: '0', proceso: 'otro' })).toEqual({});
    expect(toCambioEstadoSelection({ periodoId: '-3' })).toEqual({});
    expect(toCambioEstadoSelection({ periodoId: '99999999999' })).toEqual({});
    expect(toCambioEstadoSelection({ periodoId: '7', proceso: '' })).toEqual({ periodoId: 7 });
  });

  it('escribe el proceso en minúsculas y quita lo que no está elegido', () => {
    expect(toCambioEstadoQueryParams({ periodoId: 2, proceso: 'Finalizacion' })).toEqual({
      periodoId: 2,
      proceso: 'finalizacion',
    });
    expect(toCambioEstadoQueryParams({ periodoId: 3 })).toEqual({ periodoId: 3, proceso: null });
    expect(toCambioEstadoQueryParams({})).toEqual({ periodoId: null, proceso: null });
  });

  it('ida y vuelta', () => {
    for (const selection of [{ periodoId: 5, proceso: 'Apertura' as const }, { proceso: 'Cierre' as const }, {}]) {
      const params = toCambioEstadoQueryParams(selection);
      const query = {
        periodoId: params['periodoId'] === null ? undefined : String(params['periodoId']),
        proceso: params['proceso'] ?? undefined,
      };
      expect(toCambioEstadoSelection(query)).toEqual(selection);
    }
  });
});

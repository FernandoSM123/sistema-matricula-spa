import {
  hasErrorDateRangeError,
  isErrorFiltered,
  toErroresFilters,
  toErrorQueryParams,
  toErrorSelection,
} from './error-params';

const TRACE = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01';

describe('error-params (RUI-11)', () => {
  it('sin parámetros: la primera página de 20, sin filtros', () => {
    expect(toErrorSelection({})).toEqual({ page: 1, pageSize: 20 });
  });

  it('lee todos los filtros válidos; el código va como se escribió, sin espacios a los lados', () => {
    expect(
      toErrorSelection({
        traceId: ` ${TRACE} `,
        origen: 'Correo',
        desde: '2026-11-01',
        hasta: '2026-11-30',
        search: ' smtp ',
        page: '2',
        pageSize: '50',
      }),
    ).toEqual({
      traceId: TRACE,
      origen: 'Correo',
      desde: '2026-11-01',
      hasta: '2026-11-30',
      search: 'smtp',
      page: 2,
      pageSize: 50,
    });
  });

  it('ignora un origen desconocido y una fecha que no existe', () => {
    expect(toErrorSelection({ origen: 'Otro', desde: '2026-02-30', hasta: 'ayer' })).toEqual({ page: 1, pageSize: 20 });
  });

  it('"Desde" posterior a "Hasta": no pide la lista', () => {
    const selection = toErrorSelection({ desde: '2026-11-30', hasta: '2026-11-01' });
    expect(hasErrorDateRangeError(selection)).toBe(true);
    expect(toErroresFilters(selection)).toBeUndefined();
    expect(toErroresFilters(toErrorSelection({ desde: '2026-11-01', hasta: '2026-11-01' }))).toEqual({
      desde: '2026-11-01',
      hasta: '2026-11-01',
      page: 1,
      pageSize: 20,
    });
  });

  it('a la URL, en el orden de los filtros y sin los valores por defecto', () => {
    expect(
      toErrorQueryParams({
        page: 1,
        pageSize: 20,
        search: 'smtp',
        origen: 'Peticion',
        traceId: TRACE,
        hasta: '2026-11-30',
      }),
    ).toEqual({
      search: 'smtp',
      traceId: TRACE,
      origen: 'Peticion',
      desde: null,
      hasta: '2026-11-30',
      page: null,
      pageSize: null,
    });
  });

  it('cualquier filtro cuenta como filtrado; la página no', () => {
    expect(isErrorFiltered({ page: 3, pageSize: 50 })).toBe(false);
    expect(isErrorFiltered({ page: 1, pageSize: 20, origen: 'Correo' })).toBe(true);
    expect(isErrorFiltered({ page: 1, pageSize: 20, traceId: 'abc' })).toBe(true);
  });
});

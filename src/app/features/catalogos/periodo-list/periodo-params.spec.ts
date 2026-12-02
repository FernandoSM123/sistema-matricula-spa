import { toPeriodoFilters, toPeriodoQueryParams } from './periodo-params';

describe('periodo-params (V-23)', () => {
  it('sin parámetros: página 1 y 20 filas', () => {
    expect(toPeriodoFilters({})).toEqual({ page: 1, pageSize: 20 });
  });

  it('toma la búsqueda y la página, y normaliza los inválidos', () => {
    expect(toPeriodoFilters({ search: ' 2026 ', page: '2', pageSize: '10' })).toEqual({
      search: '2026',
      page: 2,
      pageSize: 10,
    });
    expect(toPeriodoFilters({ search: ' ', page: 'x', pageSize: '30' })).toEqual({ page: 1, pageSize: 20 });
  });

  it('a los queryParams, sin los valores por defecto', () => {
    expect(toPeriodoQueryParams({ page: 1, pageSize: 20 })).toEqual({ search: null, page: null, pageSize: null });
    expect(toPeriodoQueryParams({ search: '2027', page: 2, pageSize: 50 })).toEqual({
      search: '2027',
      page: 2,
      pageSize: 50,
    });
  });
});

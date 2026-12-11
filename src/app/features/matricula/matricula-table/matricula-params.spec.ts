import {
  isFiltered,
  toActualesFilters,
  toMatriculaApiFilters,
  toMatriculaQueryParams,
  toMatriculaSelection,
} from './matricula-params';

describe('matricula-params (§3.4, RUI-11)', () => {
  describe('toMatriculaSelection', () => {
    it('sin parámetros: sin periodo elegido (el vigente) y todos los estados, página 1 de 20', () => {
      expect(toMatriculaSelection({})).toEqual({ page: 1, pageSize: 20 });
    });

    it('toma la búsqueda recortada, el periodo, el estado y la página', () => {
      expect(
        toMatriculaSelection({ search: '  ING ', periodoId: '2', estado: 'Retirada', page: '3', pageSize: '50' }),
      ).toEqual({ search: 'ING', periodoId: 2, estado: 'Retirada', page: 3, pageSize: 50 });
    });

    it('"todos" se conserva (COR-SPA-02 C-03); los valores inválidos se ignoran, sin llegar a la API', () => {
      expect(
        toMatriculaSelection({ search: ' ', periodoId: 'todos', estado: 'activa', page: '0', pageSize: '30' }),
      ).toEqual({ periodoId: 'todos', page: 1, pageSize: 20 });
      expect(toMatriculaSelection({ periodoId: '-1', estado: 'Cancelada', page: 'x' })).toEqual({
        page: 1,
        pageSize: 20,
      });
    });
  });

  it('toActualesFilters: las activas del periodo, con la página de la URL', () => {
    expect(toActualesFilters(2, {})).toEqual({ estado: 'Activa', periodoId: 2, page: 1, pageSize: 20 });
    expect(toActualesFilters(2, { page: '2', pageSize: '10' })).toEqual({
      estado: 'Activa',
      periodoId: 2,
      page: 2,
      pageSize: 10,
    });
  });

  it('toMatriculaApiFilters: sin periodo, el vigente; con "todos" o sin vigente, todos (COR-SPA-02 C-03)', () => {
    expect(toMatriculaApiFilters({ page: 1, pageSize: 20 }, 4)).toEqual({ periodoId: 4, page: 1, pageSize: 20 });
    expect(toMatriculaApiFilters({ page: 1, pageSize: 20 }, null)).toEqual({ page: 1, pageSize: 20 });
    expect(toMatriculaApiFilters({ page: 1, pageSize: 20 }, undefined)).toBeUndefined();
    expect(toMatriculaApiFilters({ periodoId: 'todos', page: 1, pageSize: 20 }, 4)).toEqual({ page: 1, pageSize: 20 });
    expect(toMatriculaApiFilters({ periodoId: 2, estado: 'Activa', page: 1, pageSize: 20 }, undefined)).toEqual({
      periodoId: 2,
      estado: 'Activa',
      page: 1,
      pageSize: 20,
    });
  });

  it('isFiltered: la búsqueda o el estado; el periodo y la página no cuentan', () => {
    expect(isFiltered({ page: 3, pageSize: 50 })).toBe(false);
    expect(isFiltered({ search: 'ING', page: 1, pageSize: 20 })).toBe(true);
    expect(isFiltered({ periodoId: 2, page: 1, pageSize: 20 })).toBe(false);
    expect(isFiltered({ periodoId: 'todos', page: 1, pageSize: 20 })).toBe(false);
    expect(isFiltered({ estado: 'Activa', page: 1, pageSize: 20 })).toBe(true);
  });

  describe('toMatriculaQueryParams', () => {
    it('quita los valores por defecto con null, para que el router los borre', () => {
      expect(toMatriculaQueryParams({ page: 1, pageSize: 20 })).toEqual({
        search: null,
        periodoId: null,
        estado: null,
        page: null,
        pageSize: null,
      });
    });

    it('escribe los filtros con los nombres de la API, en el orden de la barra', () => {
      const params = toMatriculaQueryParams({ search: 'ING', periodoId: 2, estado: 'Activa', page: 2, pageSize: 50 });
      expect(params).toEqual({ search: 'ING', periodoId: 2, estado: 'Activa', page: 2, pageSize: 50 });
      expect(Object.keys(params)).toEqual(['search', 'periodoId', 'estado', 'page', 'pageSize']);
    });

    it('ida y vuelta: la selección se recupera de sus parámetros', () => {
      const selection = { search: 'FOT', periodoId: 1, estado: 'Retirada' as const, page: 2, pageSize: 10 };
      const params = toMatriculaQueryParams(selection);
      const query = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v === null ? undefined : String(v)]));
      expect(toMatriculaSelection(query)).toEqual(selection);
    });
  });
});

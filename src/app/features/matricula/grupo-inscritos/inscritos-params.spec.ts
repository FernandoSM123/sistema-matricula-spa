import { toInscritosFilters, toInscritosQueryParams, toInscritosSelection } from './inscritos-params';

describe('los parámetros de GrupoInscritos (RFF-38, supuesto 7)', () => {
  it('de la URL: la búsqueda recortada, el estado y la página', () => {
    expect(toInscritosSelection({ search: ' araya ', estado: 'Retirada', page: '2', pageSize: '50' })).toEqual({
      search: 'araya',
      estado: 'Retirada',
      page: 2,
      pageSize: 50,
    });
  });

  it('sin estado, o uno inválido (también "Todas"), las activas', () => {
    expect(toInscritosSelection({}).estado).toBe('Activa');
    expect(toInscritosSelection({ estado: 'todas' }).estado).toBe('Activa');
  });

  it('a la API: el estado siempre explícito', () => {
    expect(toInscritosFilters(toInscritosSelection({}))).toEqual({ estado: 'Activa', page: 1, pageSize: 20 });
  });

  it('a la URL: sin las activas ni la página 1', () => {
    expect(toInscritosQueryParams({ estado: 'Activa', page: 1, pageSize: 20 })).toEqual({
      search: null,
      estado: null,
      page: null,
      pageSize: null,
    });
    expect(toInscritosQueryParams({ search: 'x', estado: 'Retirada', page: 2, pageSize: 20 })).toEqual({
      search: 'x',
      estado: 'Retirada',
      page: 2,
      pageSize: null,
    });
  });
});

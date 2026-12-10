import { toPersonaFilters, toPersonaQueryParams } from './persona-params';

describe('persona-params (V-11, V-14, V-17)', () => {
  describe('toPersonaFilters', () => {
    it('sin parámetros: página 1, 20 filas y sin filtros', () => {
      expect(toPersonaFilters({})).toEqual({ page: 1, pageSize: 20 });
    });

    it('toma la búsqueda recortada, el estado y la página', () => {
      expect(toPersonaFilters({ search: ' quesada ', estado: 'Inactivos', page: '2', pageSize: '50' })).toEqual({
        search: 'quesada',
        estado: 'Inactivos',
        page: 2,
        pageSize: 50,
      });
    });

    it('los valores inválidos se normalizan', () => {
      expect(toPersonaFilters({ page: '0', pageSize: '7', estado: 'inactivos', search: '  ' })).toEqual({
        page: 1,
        pageSize: 20,
      });
    });

    it('Activos es el valor por defecto: no queda en los filtros (RN-41)', () => {
      expect(toPersonaFilters({ estado: 'Activos' })).toEqual({ page: 1, pageSize: 20 });
    });
  });

  describe('toPersonaQueryParams', () => {
    it('sin los valores por defecto, y con null en los que se quitan', () => {
      expect(toPersonaQueryParams({ page: 1, pageSize: 20 })).toEqual({
        search: null,
        estado: null,
        page: null,
        pageSize: null,
      });
    });

    it('ida y vuelta: toPersonaFilters(toPersonaQueryParams(f)) es f', () => {
      const filters = { search: 'rojas', estado: 'Todos' as const, page: 3, pageSize: 10 };
      const raw = Object.fromEntries(
        Object.entries(toPersonaQueryParams(filters)).map(([k, v]) => [k, v === null ? undefined : String(v)]),
      );
      expect(toPersonaFilters(raw)).toEqual(filters);
    });
  });
});

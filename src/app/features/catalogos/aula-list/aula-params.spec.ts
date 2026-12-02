import { toAulaFilters, toAulaQueryParams } from './aula-params';

describe('aula-params (V-25)', () => {
  describe('toAulaFilters', () => {
    it('sin parámetros: página 1, 20 filas y sin filtros', () => {
      expect(toAulaFilters({}, true)).toEqual({ page: 1, pageSize: 20 });
    });

    it('el administrador: toma la búsqueda, los inactivos y la página', () => {
      expect(
        toAulaFilters({ search: ' edificio b ', incluirInactivos: 'true', page: '2', pageSize: '50' }, true),
      ).toEqual({ search: 'edificio b', incluirInactivos: true, page: 2, pageSize: 50 });
    });

    it('el profesor: incluirInactivos se ignora (supuesto 5)', () => {
      expect(toAulaFilters({ incluirInactivos: 'true', search: 'b' }, false)).toEqual({
        search: 'b',
        page: 1,
        pageSize: 20,
      });
    });

    it('los valores inválidos se normalizan', () => {
      expect(toAulaFilters({ page: '-1', pageSize: '7', incluirInactivos: 'si', search: '  ' }, true)).toEqual({
        page: 1,
        pageSize: 20,
      });
    });
  });

  describe('toAulaQueryParams', () => {
    it('sin los valores por defecto, y con null en los que se quitan', () => {
      expect(toAulaQueryParams({ page: 1, pageSize: 20 })).toEqual({
        search: null,
        incluirInactivos: null,
        page: null,
        pageSize: null,
      });
    });

    it('ida y vuelta: toAulaFilters(toAulaQueryParams(f)) es f', () => {
      const filters = { search: 'lab', incluirInactivos: true as const, page: 3, pageSize: 10 };
      const raw = Object.fromEntries(
        Object.entries(toAulaQueryParams(filters)).map(([k, v]) => [k, v === null ? undefined : String(v)]),
      );
      expect(toAulaFilters(raw, true)).toEqual(filters);
    });
  });
});

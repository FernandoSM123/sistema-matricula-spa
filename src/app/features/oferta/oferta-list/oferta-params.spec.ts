import { DEFAULT_PAGE_SIZE } from '../../../shared/ui/paginated-list/paginated-list';
import { MODALIDADES, toOfertaFilters, toQueryParams } from './oferta-params';

describe('parámetros de la oferta (§3.4, supuesto 3)', () => {
  describe('toOfertaFilters', () => {
    it('sin parámetros: página 1, 20 filas y sin filtros', () => {
      expect(toOfertaFilters({})).toEqual({ page: 1, pageSize: DEFAULT_PAGE_SIZE });
    });

    it('con parámetros válidos, los toma', () => {
      expect(toOfertaFilters({ search: ' ing ', modalidad: 'Hibrida', page: '3', pageSize: '50' })).toEqual({
        search: 'ing',
        modalidad: 'Hibrida',
        page: 3,
        pageSize: 50,
      });
    });

    it.each(['abc', '0', '-2', '1.5', ''])('page=%s pasa a 1', (page) => {
      expect(toOfertaFilters({ page }).page).toBe(1);
    });

    it.each(['15', '100', 'x', '0'])('pageSize=%s, fuera de 10, 20 y 50, pasa a 20 (RUI-10)', (pageSize) => {
      expect(toOfertaFilters({ pageSize }).pageSize).toBe(20);
    });

    it.each(['Foo', 'presencial', 'Híbrida', ''])('una modalidad desconocida (%s) se ignora', (modalidad) => {
      expect(toOfertaFilters({ modalidad }).modalidad).toBeUndefined();
    });

    it('una búsqueda en blanco se ignora', () => {
      expect(toOfertaFilters({ search: '   ' }).search).toBeUndefined();
    });

    it('las tres modalidades de la API', () => {
      expect(MODALIDADES).toEqual(['Presencial', 'Virtual', 'Hibrida']);
    });
  });

  describe('toQueryParams', () => {
    it('quita los valores por defecto y los filtros vacíos, con null para que el router los borre', () => {
      expect(toQueryParams({ page: 1, pageSize: 20 })).toEqual({
        search: null,
        modalidad: null,
        page: null,
        pageSize: null,
      });
    });

    it('escribe los filtros y la página', () => {
      expect(toQueryParams({ search: 'ing', modalidad: 'Virtual', page: 2, pageSize: 10 })).toEqual({
        search: 'ing',
        modalidad: 'Virtual',
        page: 2,
        pageSize: 10,
      });
    });

    it('ida y vuelta: toOfertaFilters(toQueryParams(f)) es f', () => {
      const filters = { search: 'adm', modalidad: 'Presencial' as const, page: 4, pageSize: 50 };
      const params = toQueryParams(filters);
      const raw = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v === null ? undefined : String(v)]));
      expect(toOfertaFilters(raw)).toEqual(filters);
    });
  });
});

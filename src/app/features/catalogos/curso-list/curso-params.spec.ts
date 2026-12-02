import { NIVELES, toCursoFilters, toCursoQueryParams } from './curso-params';

describe('parámetros de Cursos (§3.4, RFF-18)', () => {
  it('los niveles de la API, en orden', () => {
    expect(NIVELES).toEqual(['Basico', 'Intermedio', 'Avanzado']);
  });

  describe('toCursoFilters', () => {
    it('sin parámetros: página 1, 20 filas y sin filtros', () => {
      expect(toCursoFilters({}, true)).toEqual({ page: 1, pageSize: 20 });
    });

    it('el administrador: toma la búsqueda, el nivel, los inactivos y la página', () => {
      expect(
        toCursoFilters(
          { search: ' exc ', nivel: 'Avanzado', incluirInactivos: 'true', page: '2', pageSize: '10' },
          true,
        ),
      ).toEqual({ search: 'exc', nivel: 'Avanzado', incluirInactivos: true, page: 2, pageSize: 10 });
    });

    it('estudiante y profesor: incluirInactivos se ignora (supuesto 5)', () => {
      expect(toCursoFilters({ incluirInactivos: 'true', nivel: 'Basico' }, false)).toEqual({
        nivel: 'Basico',
        page: 1,
        pageSize: 20,
      });
    });

    it.each(['Básico', 'basico', 'Foo', ''])('un nivel desconocido (%s) se ignora', (nivel) => {
      expect(toCursoFilters({ nivel }, true).nivel).toBeUndefined();
    });

    it('incluirInactivos distinto de "true" se ignora', () => {
      expect(toCursoFilters({ incluirInactivos: 'false' }, true).incluirInactivos).toBeUndefined();
    });
  });

  describe('toCursoQueryParams', () => {
    it('quita los valores por defecto, con null para que el router los borre', () => {
      expect(toCursoQueryParams({ page: 1, pageSize: 20 })).toEqual({
        search: null,
        nivel: null,
        incluirInactivos: null,
        page: null,
        pageSize: null,
      });
    });

    it('ida y vuelta: toCursoFilters(toCursoQueryParams(f)) es f', () => {
      const filters = {
        search: 'ing',
        nivel: 'Intermedio' as const,
        incluirInactivos: true as const,
        page: 3,
        pageSize: 50,
      };
      const params = toCursoQueryParams(filters);
      const raw = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v === null ? undefined : String(v)]));
      expect(toCursoFilters(raw, true)).toEqual(filters);
    });
  });
});

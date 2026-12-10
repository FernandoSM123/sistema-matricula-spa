import { ESTADOS_GRUPO, toGruposApiFilters, toGruposQueryParams, toGruposSelection } from './curso-grupos-params';

describe('curso-grupos-params (supuesto 2 de SPEC-11-catalogos)', () => {
  it('los seis estados de RUI-19, en el orden del ciclo del grupo', () => {
    expect(ESTADOS_GRUPO).toEqual(['Planificado', 'Abierto', 'Cerrado', 'EnCurso', 'Finalizado', 'Cancelado']);
  });

  describe('toGruposSelection', () => {
    it('sin parámetros: el periodo vigente (sin elegir), página 1 y 20 filas', () => {
      expect(toGruposSelection({}, true)).toEqual({ page: 1, pageSize: 20 });
    });

    it('el administrador: toma el periodo, el estado y la página', () => {
      expect(toGruposSelection({ periodoId: '3', estado: 'Abierto', page: '2', pageSize: '50' }, true)).toEqual({
        periodo: 3,
        estado: 'Abierto',
        page: 2,
        pageSize: 50,
      });
    });

    it('"todos" elige todos los periodos', () => {
      expect(toGruposSelection({ periodoId: 'todos' }, true).periodo).toBe('todos');
    });

    it.each(['abc', '0', '-2', '1.5'])('un periodoId inválido (%s) vuelve al vigente', (periodoId) => {
      expect(toGruposSelection({ periodoId }, true).periodo).toBeUndefined();
    });

    it('un estado desconocido se ignora', () => {
      expect(toGruposSelection({ estado: 'Borrador' }, true).estado).toBeUndefined();
    });

    it('estudiante y profesor: el estado se ignora (la API ya da solo los Abierto)', () => {
      expect(toGruposSelection({ periodoId: '3', estado: 'Cancelado' }, false)).toEqual({
        periodo: 3,
        page: 1,
        pageSize: 20,
      });
    });
  });

  describe('toGruposApiFilters', () => {
    const base = { page: 2, pageSize: 10 };

    it('un periodo elegido va como periodoId', () => {
      expect(toGruposApiFilters({ ...base, periodo: 3, estado: 'Abierto' }, undefined)).toEqual({
        ...base,
        periodoId: 3,
        estado: 'Abierto',
      });
    });

    it('"todos": sin periodoId', () => {
      expect(toGruposApiFilters({ ...base, periodo: 'todos' }, undefined)).toEqual(base);
    });

    it('sin elegir: el vigente; sin vigente (null), todos; mientras se averigua (undefined), nada', () => {
      expect(toGruposApiFilters(base, 2)).toEqual({ ...base, periodoId: 2 });
      expect(toGruposApiFilters(base, null)).toEqual(base);
      expect(toGruposApiFilters(base, undefined)).toBeUndefined();
    });
  });

  describe('toGruposQueryParams', () => {
    it('sin los valores por defecto, y con null en los que se quitan', () => {
      expect(toGruposQueryParams({ page: 1, pageSize: 20 })).toEqual({
        periodoId: null,
        estado: null,
        page: null,
        pageSize: null,
      });
    });

    it('el periodo, "todos", el estado y la página', () => {
      expect(toGruposQueryParams({ periodo: 3, estado: 'Cerrado', page: 2, pageSize: 50 })).toEqual({
        periodoId: 3,
        estado: 'Cerrado',
        page: 2,
        pageSize: 50,
      });
      expect(toGruposQueryParams({ periodo: 'todos', page: 1, pageSize: 20 })['periodoId']).toBe('todos');
    });

    it('ida y vuelta: toGruposSelection(toGruposQueryParams(s)) es s', () => {
      const selection = { periodo: 'todos' as const, estado: 'EnCurso' as const, page: 4, pageSize: 10 };
      const raw = Object.fromEntries(
        Object.entries(toGruposQueryParams(selection)).map(([k, v]) => [k, v === null ? undefined : String(v)]),
      );
      expect(toGruposSelection(raw, true)).toEqual(selection);
    });
  });
});

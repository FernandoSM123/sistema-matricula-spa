import { toGrupoQueryParams, toGrupoSelection, toGruposApiFilters } from './grupo-params';

describe('toGrupoSelection (V-28, §3.4)', () => {
  it('sin parámetros: página 1 de 20, sin filtros y el periodo sin elegir (el vigente)', () => {
    expect(toGrupoSelection({})).toEqual({ page: 1, pageSize: 20 });
  });

  it('normaliza cada filtro', () => {
    expect(
      toGrupoSelection({
        search: ' 1001 ',
        periodoId: '2',
        cursoId: '11',
        profesorId: '7',
        estado: 'EnCurso',
        modalidad: 'Hibrida',
        page: '3',
        pageSize: '50',
      }),
    ).toEqual({
      search: '1001',
      periodo: 2,
      cursoId: 11,
      profesorId: 7,
      estado: 'EnCurso',
      modalidad: 'Hibrida',
      page: 3,
      pageSize: 50,
    });
  });

  it('acepta "todos" como periodo', () => {
    expect(toGrupoSelection({ periodoId: 'todos' }).periodo).toBe('todos');
  });

  it('ignora lo que no es válido', () => {
    expect(
      toGrupoSelection({
        search: '  ',
        periodoId: 'x',
        cursoId: '-1',
        profesorId: '0',
        estado: 'Abiert',
        modalidad: 'Hibrída',
        page: '0',
        pageSize: '7',
      }),
    ).toEqual({ page: 1, pageSize: 20 });
  });
});

describe('toGruposApiFilters', () => {
  const selection = { search: '1001', cursoId: 11, page: 2, pageSize: 10 };

  it('sin periodo elegido usa el vigente', () => {
    expect(toGruposApiFilters(selection, 2)).toEqual({ ...selection, periodoId: 2 });
  });

  it('sin periodo elegido y sin vigente, todos los periodos', () => {
    expect(toGruposApiFilters(selection, null)).toEqual(selection);
  });

  it('sin periodo elegido, espera a saber si hay vigente', () => {
    expect(toGruposApiFilters(selection, undefined)).toBeUndefined();
  });

  it('con un periodo elegido no espera al vigente', () => {
    expect(toGruposApiFilters({ ...selection, periodo: 3 }, undefined)).toEqual({ ...selection, periodoId: 3 });
  });

  it('con "todos", sin periodoId', () => {
    expect(toGruposApiFilters({ ...selection, periodo: 'todos' }, 2)).toEqual(selection);
  });
});

describe('toGrupoQueryParams', () => {
  it('quita los valores por defecto', () => {
    expect(toGrupoQueryParams({ page: 1, pageSize: 20 })).toEqual({
      search: null,
      periodoId: null,
      cursoId: null,
      profesorId: null,
      estado: null,
      modalidad: null,
      page: null,
      pageSize: null,
    });
  });

  it('lleva cada filtro con el nombre de la API, en el orden de la vista', () => {
    const params = toGrupoQueryParams({
      search: '1001',
      periodo: 'todos',
      cursoId: 11,
      profesorId: 7,
      estado: 'Abierto',
      modalidad: 'Virtual',
      page: 2,
      pageSize: 50,
    });
    expect(Object.entries(params)).toEqual([
      ['search', '1001'],
      ['periodoId', 'todos'],
      ['cursoId', 11],
      ['profesorId', 7],
      ['estado', 'Abierto'],
      ['modalidad', 'Virtual'],
      ['page', 2],
      ['pageSize', 50],
    ]);
  });
});

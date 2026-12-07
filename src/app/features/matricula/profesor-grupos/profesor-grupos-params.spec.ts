import {
  toProfesorGruposFilters,
  toProfesorGruposQueryParams,
  toProfesorGruposSelection,
} from './profesor-grupos-params';

describe('los parámetros de ProfesorGrupos (RFF-37)', () => {
  it('de la URL: el periodo, "todos" y la página; lo inválido se ignora', () => {
    expect(toProfesorGruposSelection({ periodoId: '3', page: '2', pageSize: '50' })).toEqual({
      periodo: 3,
      page: 2,
      pageSize: 50,
    });
    expect(toProfesorGruposSelection({ periodoId: 'todos' }).periodo).toBe('todos');
    expect(toProfesorGruposSelection({ periodoId: 'abc', page: '-1', pageSize: '7' })).toEqual({
      page: 1,
      pageSize: 20,
    });
  });

  it('a la API: sin periodo elegido, el vigente; sin vigente, todos; mientras se sabe, nada', () => {
    const selection = { page: 1, pageSize: 20 };
    expect(toProfesorGruposFilters(selection, 2)).toEqual({ periodoId: 2, page: 1, pageSize: 20 });
    expect(toProfesorGruposFilters(selection, null)).toEqual({ page: 1, pageSize: 20 });
    expect(toProfesorGruposFilters(selection, undefined)).toBeUndefined();
  });

  it('a la API: un periodo elegido o "todos", sin esperar el vigente', () => {
    expect(toProfesorGruposFilters({ periodo: 3, page: 1, pageSize: 20 }, undefined)).toEqual({
      periodoId: 3,
      page: 1,
      pageSize: 20,
    });
    expect(toProfesorGruposFilters({ periodo: 'todos', page: 2, pageSize: 20 }, 2)).toEqual({ page: 2, pageSize: 20 });
  });

  it('a la URL: sin los valores por defecto', () => {
    expect(toProfesorGruposQueryParams({ page: 1, pageSize: 20 })).toEqual({
      periodoId: null,
      page: null,
      pageSize: null,
    });
    expect(toProfesorGruposQueryParams({ periodo: 'todos', page: 2, pageSize: 50 })).toEqual({
      periodoId: 'todos',
      page: 2,
      pageSize: 50,
    });
  });
});

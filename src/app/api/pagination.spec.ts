import { toParams } from './pagination';

describe('toParams', () => {
  it('quita null, undefined y los textos vacíos o en blanco', () => {
    expect(toParams({ a: null, b: undefined, c: '', d: '   ', e: 'x' })).toEqual({ e: 'x' });
  });

  it('convierte números y booleanos a texto, incluidos 0 y false', () => {
    expect(toParams({ page: 2, pageSize: 0, uno: true, otro: false })).toEqual({
      page: '2',
      pageSize: '0',
      uno: 'true',
      otro: 'false',
    });
  });

  it('pasa el filtro por estado tal cual (RN-41, COR-07 de la API)', () => {
    expect(toParams({ estado: 'Inactivos', page: 1 })).toEqual({ estado: 'Inactivos', page: '1' });
  });

  it('recorta los espacios de los extremos de la búsqueda', () => {
    expect(toParams({ search: '  Ana Mora ' })).toEqual({ search: 'Ana Mora' });
  });

  it('acepta una interfaz de filtros sin firma de índice', () => {
    const filters: { search?: string; page?: number } = { search: 'ana', page: 1 };
    expect(toParams(filters)).toEqual({ search: 'ana', page: '1' });
  });
});

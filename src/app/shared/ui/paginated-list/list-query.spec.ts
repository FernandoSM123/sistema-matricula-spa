import {
  ESTADOS,
  toEstado,
  toFlag,
  toFlagParam,
  toListQueryParams,
  toOption,
  toPage,
  toPageSize,
  toSearch,
} from './list-query';

describe('parámetros comunes de los listados (§3.4, RUI-10, RUI-11)', () => {
  it.each([
    ['3', 3],
    [undefined, 1],
    ['abc', 1],
    ['0', 1],
    ['-2', 1],
    ['1.5', 1],
    ['', 1],
  ])('toPage(%s) es %s', (value, expected) => {
    expect(toPage(value)).toBe(expected);
  });

  it.each([
    ['10', 10],
    ['50', 50],
    [undefined, 20],
    ['15', 20],
    ['100', 20],
    ['x', 20],
  ])('toPageSize(%s) es %s: fuera de 10, 20 y 50, 20', (value, expected) => {
    expect(toPageSize(value)).toBe(expected);
  });

  it('toSearch() recorta, y una búsqueda en blanco es ninguna', () => {
    expect(toSearch(' ing ')).toBe('ing');
    expect(toSearch('   ')).toBeUndefined();
    expect(toSearch(undefined)).toBeUndefined();
  });

  it('toFlag() solo acepta "true"', () => {
    expect(toFlag('true')).toBe(true);
    expect(toFlag('false')).toBeUndefined();
    expect(toFlag('1')).toBeUndefined();
    expect(toFlag(undefined)).toBeUndefined();
  });

  it('toOption() acepta solo un valor de la lista, sin distinguir nada más', () => {
    const options = ['Basico', 'Intermedio'] as const;
    expect(toOption('Basico', options)).toBe('Basico');
    expect(toOption('basico', options)).toBeUndefined();
    expect(toOption('', options)).toBeUndefined();
    expect(toOption(undefined, options)).toBeUndefined();
  });

  it('toListQueryParams() quita los valores por defecto, con null para que el router los borre', () => {
    expect(toListQueryParams({ page: 1, pageSize: 20 })).toEqual({ search: null, page: null, pageSize: null });
    expect(toListQueryParams({ search: 'ing', page: 2, pageSize: 50 })).toEqual({
      search: 'ing',
      page: 2,
      pageSize: 50,
    });
  });

  it('toListQueryParams() pone los filtros propios entre la búsqueda y la página', () => {
    const params = toListQueryParams(
      { search: 'x', page: 2, pageSize: 20 },
      { nivel: 'Basico', incluirInactivos: null },
    );
    expect(Object.keys(params)).toEqual(['search', 'nivel', 'incluirInactivos', 'page', 'pageSize']);
  });

  it('toFlagParam() escribe true o null', () => {
    expect(toFlagParam(true)).toBe(true);
    expect(toFlagParam(false)).toBeNull();
    expect(toFlagParam(undefined)).toBeNull();
  });
});

describe('filtro por estado (RN-41, COR-07 de la API)', () => {
  it('los valores van en el orden del selector', () => {
    expect(ESTADOS).toEqual(['Activos', 'Inactivos', 'Todos']);
  });

  it.each([
    ['Inactivos', 'Inactivos'],
    ['Todos', 'Todos'],
  ])('toEstado(%s) es %s', (value, expected) => {
    expect(toEstado(value)).toBe(expected);
  });

  // Activos es el valor por defecto: no va en la URL ni en la petición. Lo demás no es válido.
  it.each([['Activos'], [undefined], [''], ['inactivos'], ['foo'], ['7']])('toEstado(%s) es undefined', (value) => {
    expect(toEstado(value)).toBeUndefined();
  });
});

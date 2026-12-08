import {
  hasDateRangeError,
  isAuditoriaFiltered,
  toAuditoriaFilters,
  toAuditoriaQueryParams,
  toAuditoriaSelection,
} from './auditoria-params';

describe('auditoria-params (RUI-11)', () => {
  it('sin parámetros: la primera página de 20, sin filtros', () => {
    expect(toAuditoriaSelection({})).toEqual({ page: 1, pageSize: 20 });
  });

  it('lee todos los filtros válidos, con la entidad con el nombre de la API', () => {
    expect(
      toAuditoriaSelection({
        entidad: 'matricula',
        entidadId: '2047',
        usuarioId: '7',
        accion: 'Modificacion',
        desde: '2026-11-01',
        hasta: '2026-11-30',
        operacionId: ' 9a41c0e2 ',
        search: ' sofia ',
        page: '3',
        pageSize: '50',
      }),
    ).toEqual({
      entidad: 'Matricula',
      entidadId: 2047,
      usuarioId: 7,
      accion: 'Modificacion',
      desde: '2026-11-01',
      hasta: '2026-11-30',
      operacionId: '9a41c0e2',
      search: 'sofia',
      page: 3,
      pageSize: 50,
    });
  });

  it('descarta lo inválido: una entidad desconocida, el id sin entidad, una acción, una fecha', () => {
    expect(
      toAuditoriaSelection({
        entidad: 'Factura',
        entidadId: '12',
        usuarioId: 'x',
        accion: 'Borrado',
        desde: '2026-02-30',
        hasta: '30/11/2026',
        operacionId: '  ',
      }),
    ).toEqual({ page: 1, pageSize: 20 });
  });

  it('toAuditoriaFilters() pasa la selección a la API, y nada con "Desde" posterior a "Hasta"', () => {
    const selection = toAuditoriaSelection({ entidad: 'Curso', entidadId: '4', desde: '2026-11-01', page: '2' });
    expect(toAuditoriaFilters(selection)).toEqual({
      entidad: 'Curso',
      entidadId: 4,
      desde: '2026-11-01',
      page: 2,
      pageSize: 20,
    });

    const invalid = toAuditoriaSelection({ desde: '2026-11-30', hasta: '2026-11-01' });
    expect(hasDateRangeError(invalid)).toBe(true);
    expect(toAuditoriaFilters(invalid)).toBeUndefined();
    expect(hasDateRangeError(toAuditoriaSelection({ desde: '2026-11-30', hasta: '2026-11-30' }))).toBe(false);
  });

  it('toAuditoriaQueryParams(): sin los valores por defecto, con null en los que se quitan', () => {
    expect(
      toAuditoriaQueryParams({
        entidad: 'Estudiante',
        entidadId: 12,
        accion: 'Creacion',
        search: 'sofia',
        page: 1,
        pageSize: 20,
      }),
    ).toEqual({
      search: 'sofia',
      entidad: 'Estudiante',
      entidadId: 12,
      accion: 'Creacion',
      desde: null,
      hasta: null,
      operacionId: null,
      usuarioId: null,
      page: null,
      pageSize: null,
    });
  });

  it('isAuditoriaFiltered(): cualquier filtro cuenta; la página no', () => {
    expect(isAuditoriaFiltered({ page: 4, pageSize: 50 })).toBe(false);
    expect(isAuditoriaFiltered({ usuarioId: 7, page: 1, pageSize: 20 })).toBe(true);
    expect(isAuditoriaFiltered({ hasta: '2026-11-30', page: 1, pageSize: 20 })).toBe(true);
  });
});

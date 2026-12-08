import { AUDITORIA_MODIFICACION, AUDITORIA_SISTEMA } from '../../../../testing/registros';
import { auditFilterNotices, isOnlyOperacion } from './audit-filter-notice';

const BASE = { page: 1, pageSize: 20 };
const MARIA = { entidad: 'Estudiante', entidadId: 12, name: 'María Fernanda Quesada Rojas' };

describe('auditFilterNotices (wireframe de V-36)', () => {
  it('sin los filtros de un registro, una operación o un autor, ninguno', () => {
    expect(auditFilterNotices({ ...BASE, accion: 'Creacion', search: 'sofia' }, MARIA, null)).toEqual([]);
  });

  it('el historial de un registro, con el nombre del estado de la navegación', () => {
    expect(auditFilterNotices({ ...BASE, entidad: 'Estudiante', entidadId: 12 }, MARIA, null)).toEqual([
      {
        kind: 'registro',
        text: 'Historial de cambios del registro Estudiante #12 (María Fernanda Quesada Rojas).',
      },
    ]);
  });

  it('sin nombre, o con el de otro registro, el aviso va sin el nombre', () => {
    const expected = [{ kind: 'registro', text: 'Historial de cambios del registro Matrícula #12.' }];
    expect(auditFilterNotices({ ...BASE, entidad: 'Matricula', entidadId: 12 }, null, null)).toEqual(expected);
    expect(auditFilterNotices({ ...BASE, entidad: 'Matricula', entidadId: 12 }, MARIA, null)).toEqual(expected);
  });

  it('la cuenta de una persona (decisión 1)', () => {
    const named = { entidad: 'Usuario', entidadId: 58, name: 'Luis Diego Navarro Pérez' };
    expect(auditFilterNotices({ ...BASE, entidad: 'Usuario', entidadId: 58 }, named, null)).toEqual([
      { kind: 'registro', text: 'Historial de cambios de la cuenta de Luis Diego Navarro Pérez (Usuario #58).' },
    ]);
  });

  it('una entidad sin id no es el historial de un registro', () => {
    expect(auditFilterNotices({ ...BASE, entidad: 'Curso' }, null, null)).toEqual([]);
  });

  it('una operación', () => {
    expect(auditFilterNotices({ ...BASE, operacionId: '9a41' }, null, null)).toEqual([
      { kind: 'operacion', text: 'Cambios de una operación: todos los registros que guardó una misma petición.' },
    ]);
  });

  it('un autor: el correo de su registro más reciente en la página, o su id sin resultados', () => {
    const items = [AUDITORIA_SISTEMA, AUDITORIA_MODIFICACION];
    expect(auditFilterNotices({ ...BASE, usuarioId: 1 }, null, items)).toEqual([
      { kind: 'autor', text: 'Cambios hechos por sofia.mendez@correo.test.' },
    ]);
    expect(auditFilterNotices({ ...BASE, usuarioId: 7 }, null, [])).toEqual([
      { kind: 'autor', text: 'Cambios hechos por el usuario #7.' },
    ]);
  });

  it('varios a la vez, en el orden registro, operación y autor', () => {
    const kinds = auditFilterNotices(
      { ...BASE, usuarioId: 1, operacionId: '9a41', entidad: 'Grupo', entidadId: 5 },
      null,
      null,
    ).map((n) => n.kind);
    expect(kinds).toEqual(['registro', 'operacion', 'autor']);
  });
});

describe('isOnlyOperacion', () => {
  it('solo la operación (la página no cuenta)', () => {
    expect(isOnlyOperacion({ page: 2, pageSize: 50, operacionId: '9a41' })).toBe(true);
    expect(isOnlyOperacion({ ...BASE, operacionId: '9a41', accion: 'Creacion' })).toBe(false);
    expect(isOnlyOperacion(BASE)).toBe(false);
  });
});

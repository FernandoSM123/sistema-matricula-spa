import { formatAuditValue, propertyLabel, toChangeRows } from './audit-changes';
import {
  AUDITORIA_CREACION,
  AUDITORIA_CURSO,
  AUDITORIA_ELIMINACION,
  AUDITORIA_MODIFICACION,
  AUDITORIA_SISTEMA,
} from '../../../testing/registros';
import { normalizeWhitespace } from '../../../testing/whitespace';

describe('toChangeRows (RFF-39)', () => {
  it('modificación: propiedad, valor anterior y valor nuevo, en el orden de la entidad', () => {
    expect(toChangeRows('Matricula', 'Modificacion', AUDITORIA_MODIFICACION.cambios)).toEqual([
      { label: 'Estado', before: 'Activa', value: 'Retirada' },
      { label: 'Fecha de retiro', before: '—', value: '19/11/2026' },
      { label: 'Motivo de retiro', before: '—', value: 'Retiro voluntario' },
    ]);
  });

  it('modificación de un costo: la moneda en los dos valores', () => {
    const rows = toChangeRows('Curso', 'Modificacion', AUDITORIA_CURSO.cambios)?.map((row) => ({
      label: row.label,
      before: normalizeWhitespace(row.before ?? ''),
      value: normalizeWhitespace(row.value),
    }));
    expect(rows).toEqual([{ label: 'Costo', before: '₡32 000,00', value: '₡35 000,00' }]);
  });

  it('creación: propiedad y valor, con la contraseña protegida (RN-44)', () => {
    expect(toChangeRows('Usuario', 'Creacion', AUDITORIA_CREACION.cambios)).toEqual([
      { label: 'Correo', value: 'luis.navarro@correo.test' },
      { label: 'Rol', value: 'Estudiante' },
      { label: 'Activo', value: 'Sí' },
      { label: 'Contraseña', value: '—' },
      { label: 'Contraseña temporal', value: 'Valor protegido' },
      { label: 'Vencimiento de la temporal', value: '22/11/2026 9:40 a. m.' },
      { label: 'Motivo de la temporal', value: 'Cuenta nueva' },
      { label: 'Último cambio de contraseña', value: '—' },
      { label: 'Origen del registro', value: 'Administrador' },
      { label: 'Creado por', value: '#1' },
    ]);
  });

  it('eliminación: los últimos valores', () => {
    expect(toChangeRows('Aula', 'Eliminacion', AUDITORIA_ELIMINACION.cambios)).toEqual([
      { label: 'Código', value: 'D-010' },
      { label: 'Ubicación', value: '—' },
      { label: 'Capacidad', value: '12' },
      { label: 'Activa', value: 'No' },
    ]);
  });

  it('creación de un periodo: las fechas DateOnly sin zona', () => {
    expect(toChangeRows('Periodo', 'Creacion', AUDITORIA_SISTEMA.cambios)).toEqual([
      { label: 'Nombre', value: '2026-II' },
      { label: 'Inicio de la matrícula', value: '29/06/2026' },
      { label: 'Fin de la matrícula', value: '17/07/2026' },
      { label: 'Inicio de clases', value: '20/07/2026' },
      { label: 'Fin de clases', value: '16/10/2026' },
      { label: 'Límite de retiro', value: '07/08/2026' },
    ]);
  });

  it('una propiedad desconocida va al final, con su nombre y su valor tal como llegan', () => {
    expect(toChangeRows('Curso', 'Creacion', { prerequisito: 'ING-101', codigo: 'ING-201' })).toEqual([
      { label: 'Código', value: 'ING-201' },
      { label: 'prerequisito', value: 'ING-101' },
    ]);
  });

  it('una modificación con un valor sin "antes" y "despues" lo muestra como valor nuevo', () => {
    expect(toChangeRows('Aula', 'Modificacion', { capacidad: 20 })).toEqual([
      { label: 'Capacidad', before: '—', value: '20' },
    ]);
  });

  it.each([
    ['null', null],
    ['un texto', '{"estado":"Activa"}'],
    ['un arreglo', [1, 2]],
    ['un objeto vacío', {}],
  ])('con cambios que no tienen la forma esperada (%s) devuelve null', (_case, cambios) => {
    expect(toChangeRows('Curso', 'Creacion', cambios)).toBeNull();
  });
});

describe('formatAuditValue (§5 de los requerimientos)', () => {
  it.each<[string, string, unknown, string]>([
    ['Estudiante', 'fechaNacimiento', '2001-03-05', '05/03/2001'],
    ['Usuario', 'fechaCambioContrasena', '2026-03-06T00:30:00+00:00', '05/03/2026 6:30 p. m.'],
    ['Horario', 'horaInicio', '18:00:00', '6:00 p. m.'],
    ['Curso', 'costo', 25000, '₡25 000,00'],
    ['Curso', 'duracionHoras', 1200, '1 200'],
    ['Curso', 'nivel', 'Basico', 'Básico'],
    ['Grupo', 'estado', 'EnCurso', 'En curso'],
    ['Horario', 'dia', 'Miercoles', 'Miércoles'],
    ['Usuario', 'origenRegistro', 'RegistroPublico', 'Registro público'],
    ['Curso', 'activo', false, 'No'],
    ['Grupo', 'aulaId', 21, '#21'],
    ['Grupo', 'aulaId', null, '—'],
    ['Estudiante', 'direccion', '', '—'],
    ['Usuario', 'passwordHash', '***', 'Valor protegido'],
    ['Estudiante', 'telefono', '8890-1234', '8890-1234'],
  ])('%s.%s: %j → %s', (entidad, propiedad, valor, esperado) => {
    expect(normalizeWhitespace(formatAuditValue(entidad, propiedad, valor))).toBe(esperado);
  });

  it('un valor con otro tipo que el del formato se muestra tal como llega', () => {
    expect(formatAuditValue('Curso', 'costo', 'gratis')).toBe('gratis');
    expect(formatAuditValue('Grupo', 'cupo', '30')).toBe('30');
  });

  it('en una propiedad desconocida, los números, booleanos y objetos se muestran como texto', () => {
    expect(formatAuditValue('Curso', 'otro', 7)).toBe('7');
    expect(formatAuditValue('Curso', 'otro', true)).toBe('Sí');
    expect(formatAuditValue('Curso', 'otro', { a: 1 })).toBe('{"a":1}');
  });
});

describe('propertyLabel', () => {
  it('distingue la etiqueta por entidad', () => {
    expect(propertyLabel('Aula', 'activo')).toBe('Activa');
    expect(propertyLabel('Curso', 'activo')).toBe('Activo');
    expect(propertyLabel('Grupo', 'cuposOcupados')).toBe('Cupos ocupados');
    expect(propertyLabel('Estudiante', 'usuarioId')).toBe('Usuario');
  });

  it('en una entidad o una propiedad desconocida devuelve el nombre tal como llega', () => {
    expect(propertyLabel('Factura', 'monto')).toBe('monto');
    expect(propertyLabel('Curso', 'prerequisito')).toBe('prerequisito');
  });
});

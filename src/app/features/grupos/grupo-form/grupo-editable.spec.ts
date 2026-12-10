import { editableFields, LOCKED_WHEN_STARTED } from './grupo-editable';

describe('editableFields (supuesto 4 de SPEC-06-grupos de la API)', () => {
  it('Planificado: todos los campos', () => {
    expect(editableFields('Planificado')).toEqual({ editable: true, locked: [] });
  });

  it.each(['Abierto', 'Cerrado', 'EnCurso'] as const)('%s: NRC, periodo y curso bloqueados', (estado) => {
    expect(editableFields(estado)).toEqual({ editable: true, locked: ['nrc', 'periodoId', 'cursoId'] });
  });

  it.each(['Finalizado', 'Cancelado'] as const)('%s: no se edita', (estado) => {
    expect(editableFields(estado).editable).toBe(false);
  });

  it('los bloqueados no incluyen el profesor, la modalidad, el aula ni el cupo', () => {
    expect(LOCKED_WHEN_STARTED).not.toContain('profesorId');
    expect(LOCKED_WHEN_STARTED).not.toContain('modalidad');
    expect(LOCKED_WHEN_STARTED).not.toContain('aulaId');
    expect(LOCKED_WHEN_STARTED).not.toContain('cupo');
  });
});

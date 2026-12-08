import { auditLink } from './audit-link';

describe('auditLink (RFF-40)', () => {
  it('lleva la entidad y el id en la dirección, y el nombre en el estado de la navegación', () => {
    expect(auditLink('Estudiante', 12, 'María Fernanda Quesada Rojas')).toEqual({
      queryParams: { entidad: 'Estudiante', entidadId: 12 },
      state: { auditRecord: { entidad: 'Estudiante', entidadId: 12, name: 'María Fernanda Quesada Rojas' } },
    });
  });
});

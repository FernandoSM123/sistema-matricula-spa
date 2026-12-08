import { AUDIT_ENTITIES, auditEntity, auditRecordLink } from './audit-entities';

describe('audit-entities (B-03)', () => {
  it('tiene las diez entidades auditadas de la API, ordenadas por la etiqueta', () => {
    expect(AUDIT_ENTITIES.map((e) => e.name)).toEqual([
      'Administrador',
      'Aula',
      'Curso',
      'Estudiante',
      'Grupo',
      'Horario',
      'Matricula',
      'Periodo',
      'Profesor',
      'Usuario',
    ]);
    expect(AUDIT_ENTITIES.map((e) => e.label)).toEqual([
      'Administrador',
      'Aula',
      'Curso',
      'Estudiante',
      'Grupo',
      'Horario',
      'Matrícula',
      'Periodo',
      'Profesor',
      'Usuario',
    ]);
  });

  it('auditEntity() encuentra la entidad sin distinguir mayúsculas', () => {
    expect(auditEntity('matricula').label).toBe('Matrícula');
    expect(auditEntity('Matricula').name).toBe('Matricula');
  });

  it('auditEntity() con una entidad desconocida devuelve su nombre como etiqueta, sin vista', () => {
    const entity = auditEntity('Factura');
    expect(entity.label).toBe('Factura');
    expect(auditRecordLink('Factura', 3)).toBeNull();
  });

  it.each([
    ['Administrador', ['/administradores', 7]],
    ['Estudiante', ['/estudiantes', 7]],
    ['Profesor', ['/profesores', 7]],
    ['Curso', ['/cursos', 7]],
    ['Aula', ['/aulas', 7]],
    ['Grupo', ['/grupos', 7]],
  ])('"Abrir registro" de %s lleva a su detalle', (entidad, link) => {
    expect(auditRecordLink(entidad, 7)).toEqual(link);
  });

  it.each(['Usuario', 'Periodo', 'Horario', 'Matricula'])('%s no tiene vista (supuesto 5)', (entidad) => {
    expect(auditRecordLink(entidad, 7)).toBeNull();
  });
});

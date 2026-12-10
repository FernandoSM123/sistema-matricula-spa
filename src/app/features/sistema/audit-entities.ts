// Las entidades auditadas de la API (B-03, descartada en COR-01: el SPA mantiene la lista fija y la
// actualiza si el backend agrega una). La usan el filtro de `V-36`, la fila de cada registro y
// "Abrir registro" (RFF-39).

/** Una entidad auditada: el nombre de la API (el del filtro), su etiqueta y, si la tiene, su vista. */
export interface AuditEntity {
  /** El nombre de la clase en la API (`Matricula`): el valor del filtro `entidad`. */
  readonly name: string;
  readonly label: string;
  /** El detalle del registro, o nada si la entidad no tiene vista (supuesto 5 de `SPEC-16-sistema`). */
  readonly path?: string;
}

/** Ordenadas por la etiqueta, como las muestra el filtro. */
export const AUDIT_ENTITIES: readonly AuditEntity[] = [
  { name: 'Administrador', label: 'Administrador', path: '/administradores' },
  { name: 'Aula', label: 'Aula', path: '/aulas' },
  { name: 'Curso', label: 'Curso', path: '/cursos' },
  { name: 'Estudiante', label: 'Estudiante', path: '/estudiantes' },
  { name: 'Grupo', label: 'Grupo', path: '/grupos' },
  { name: 'Horario', label: 'Horario' },
  { name: 'Matricula', label: 'Matrícula' },
  { name: 'Periodo', label: 'Periodo' },
  { name: 'Profesor', label: 'Profesor', path: '/profesores' },
  { name: 'Usuario', label: 'Usuario' },
];

/**
 * La entidad con ese nombre, sin distinguir mayúsculas, como el filtro de la API. Una desconocida
 * (una entidad nueva del backend) se muestra con su nombre y sin vista, para no romper la lista.
 */
export function auditEntity(name: string): AuditEntity {
  const wanted = name.toLowerCase();
  return AUDIT_ENTITIES.find((e) => e.name.toLowerCase() === wanted) ?? { name, label: name };
}

/** El enlace de "Abrir registro" (`['/estudiantes', 12]`), o `null` si la entidad no tiene vista. */
export function auditRecordLink(entidad: string, id: number): (string | number)[] | null {
  const { path } = auditEntity(entidad);
  return path ? [path, id] : null;
}

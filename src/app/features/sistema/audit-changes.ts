import type { AccionAuditoria } from '../../api/models';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatTime,
} from '../../shared/formatting/formatters';
import { LabelType, toLabel } from '../../shared/formatting/labels';
import { auditEntity } from './audit-entities';

// Los cambios de un registro de auditoría (RFF-39, RN-44), como texto listo para la tabla:
// etiquetas legibles por entidad y los formatos de §5 de los requerimientos. `cambios` llega sin
// tipo (`JsonElement`), así que se comprueba su forma antes de leerlo (punto 3 de `SPEC-08-auditoria`).

/** Cómo se muestra el valor de una propiedad. `{ label }` es un enum, con su tabla de `LABELS`. */
type AuditFormat =
  'text' | 'date' | 'dateTime' | 'time' | 'currency' | 'number' | 'boolean' | 'id' | { label: LabelType };

interface AuditProperty {
  readonly label: string;
  readonly format: AuditFormat;
}

type PropertyTable = Readonly<Record<string, AuditProperty>>;

/** Una fila de la tabla de cambios. `before` solo en las modificaciones. */
export interface AuditChangeRow {
  readonly label: string;
  readonly before?: string;
  readonly value: string;
}

/** El valor de una contraseña o una temporal en `cambios` (RN-44). */
export const MASKED_VALUE = '***';

const PERSONA: PropertyTable = {
  cedula: { label: 'Cédula', format: 'text' },
  nombre: { label: 'Nombre', format: 'text' },
  apellidos: { label: 'Apellidos', format: 'text' },
  telefono: { label: 'Teléfono', format: 'text' },
};

/**
 * Las propiedades auditadas de cada entidad, en el orden en que se muestran (las propiedades
 * escalares de `Domain/Entities` de la API, sin las que excluye `AuditRules`: `id`, `fechaCreacion`,
 * `fechaModificacion`, `ultimoIngreso`, `securityStamp` y `version`). Por entidad, porque una misma
 * clave puede llevar otra etiqueta (`activo`: "Activo" o "Activa"; supuesto 7 de `SPEC-16-sistema`).
 */
export const AUDIT_PROPERTIES: Readonly<Record<string, PropertyTable>> = {
  Usuario: {
    correo: { label: 'Correo', format: 'text' },
    rol: { label: 'Rol', format: { label: 'rol' } },
    activo: { label: 'Activo', format: 'boolean' },
    passwordHash: { label: 'Contraseña', format: 'text' },
    tempPasswordHash: { label: 'Contraseña temporal', format: 'text' },
    tempPasswordExpira: { label: 'Vencimiento de la temporal', format: 'dateTime' },
    tempPasswordMotivo: { label: 'Motivo de la temporal', format: { label: 'motivoTemporal' } },
    fechaCambioContrasena: { label: 'Último cambio de contraseña', format: 'dateTime' },
    origenRegistro: { label: 'Origen del registro', format: { label: 'origenRegistro' } },
    creadoPorId: { label: 'Creado por', format: 'id' },
  },
  Administrador: {
    ...PERSONA,
    usuarioId: { label: 'Usuario', format: 'id' },
  },
  Estudiante: {
    ...PERSONA,
    fechaNacimiento: { label: 'Fecha de nacimiento', format: 'date' },
    direccion: { label: 'Dirección', format: 'text' },
    fechaRegistro: { label: 'Fecha de registro', format: 'date' },
    usuarioId: { label: 'Usuario', format: 'id' },
  },
  Profesor: {
    ...PERSONA,
    especialidad: { label: 'Especialidad', format: 'text' },
    fechaContratacion: { label: 'Fecha de contratación', format: 'date' },
    usuarioId: { label: 'Usuario', format: 'id' },
  },
  Curso: {
    codigo: { label: 'Código', format: 'text' },
    nombre: { label: 'Nombre', format: 'text' },
    descripcion: { label: 'Descripción', format: 'text' },
    duracionHoras: { label: 'Duración (horas)', format: 'number' },
    costo: { label: 'Costo', format: 'currency' },
    nivel: { label: 'Nivel', format: { label: 'nivelCurso' } },
    activo: { label: 'Activo', format: 'boolean' },
  },
  Periodo: {
    nombre: { label: 'Nombre', format: 'text' },
    inicioMatricula: { label: 'Inicio de la matrícula', format: 'date' },
    finMatricula: { label: 'Fin de la matrícula', format: 'date' },
    inicioClases: { label: 'Inicio de clases', format: 'date' },
    finClases: { label: 'Fin de clases', format: 'date' },
    fechaLimiteRetiro: { label: 'Límite de retiro', format: 'date' },
  },
  Aula: {
    codigo: { label: 'Código', format: 'text' },
    ubicacion: { label: 'Ubicación', format: 'text' },
    capacidad: { label: 'Capacidad', format: 'number' },
    activo: { label: 'Activa', format: 'boolean' },
  },
  Grupo: {
    nrc: { label: 'NRC', format: 'text' },
    cursoId: { label: 'Curso', format: 'id' },
    profesorId: { label: 'Profesor', format: 'id' },
    periodoId: { label: 'Periodo', format: 'id' },
    aulaId: { label: 'Aula', format: 'id' },
    modalidad: { label: 'Modalidad', format: { label: 'modalidad' } },
    cupo: { label: 'Cupo', format: 'number' },
    cuposOcupados: { label: 'Cupos ocupados', format: 'number' },
    estado: { label: 'Estado', format: { label: 'estadoGrupo' } },
  },
  Horario: {
    grupoId: { label: 'Grupo', format: 'id' },
    dia: { label: 'Día', format: { label: 'dia' } },
    horaInicio: { label: 'Hora de inicio', format: 'time' },
    horaFin: { label: 'Hora de fin', format: 'time' },
  },
  Matricula: {
    estudianteId: { label: 'Estudiante', format: 'id' },
    grupoId: { label: 'Grupo', format: 'id' },
    fechaMatricula: { label: 'Fecha de matrícula', format: 'date' },
    estado: { label: 'Estado', format: { label: 'estadoMatricula' } },
    fechaRetiro: { label: 'Fecha de retiro', format: 'date' },
    motivoRetiro: { label: 'Motivo de retiro', format: { label: 'motivoRetiro' } },
  },
};

const EMPTY = '—';

function propertiesOf(entidad: string): PropertyTable {
  return AUDIT_PROPERTIES[auditEntity(entidad).name] ?? {};
}

function propertyOf(entidad: string, propiedad: string): AuditProperty | undefined {
  const table = propertiesOf(entidad);
  return Object.hasOwn(table, propiedad) ? table[propiedad] : undefined;
}

/** La etiqueta de una propiedad, o su nombre tal como llega si no está en la tabla. */
export function propertyLabel(entidad: string, propiedad: string): string {
  return propertyOf(entidad, propiedad)?.label ?? propiedad;
}

/**
 * Un valor de `cambios` como texto: `null` y `''` son "—", `"***"` es "Valor protegido" (RN-44), y
 * lo demás según el formato de la propiedad. Un valor con otro tipo que el esperado, o de una
 * propiedad desconocida, se muestra tal como llega.
 */
export function formatAuditValue(entidad: string, propiedad: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return EMPTY;
  if (value === MASKED_VALUE) return 'Valor protegido';
  const format = propertyOf(entidad, propiedad)?.format ?? 'text';
  return formatted(format, value) ?? plain(value);
}

/** El valor con su formato, o `undefined` si el tipo no es el del formato. */
function formatted(format: AuditFormat, value: unknown): string | undefined {
  if (typeof format === 'object') return typeof value === 'string' ? toLabel(format.label, value) : undefined;
  switch (format) {
    case 'date':
      return typeof value === 'string' ? formatDate(value) : undefined;
    case 'dateTime':
      return typeof value === 'string' ? formatDateTime(value) : undefined;
    case 'time':
      return typeof value === 'string' ? formatTime(value) : undefined;
    case 'currency':
      return typeof value === 'number' ? formatCurrency(value) : undefined;
    case 'number':
      return typeof value === 'number' ? formatNumber(value) : undefined;
    case 'id':
      return typeof value === 'number' ? `#${value}` : undefined;
    case 'boolean':
    case 'text':
      return undefined;
  }
}

/** Un valor sin formato propio: el texto, el número, "Sí" o "No", o el JSON de un objeto. */
function plain(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (typeof value === 'number') return String(value);
  return JSON.stringify(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBeforeAfter(value: unknown): value is { antes: unknown; despues: unknown } {
  return isRecord(value) && 'antes' in value && 'despues' in value;
}

/**
 * Las filas de la tabla de cambios, en el orden de la entidad (la API guarda `cambios` en `jsonb`,
 * que reordena las claves) y las propiedades desconocidas al final. Devuelve `null` si `cambios` no
 * es un objeto con propiedades: la vista muestra que no se pueden mostrar, sin romper la lista.
 */
export function toChangeRows(entidad: string, accion: AccionAuditoria, cambios: unknown): AuditChangeRow[] | null {
  if (!isRecord(cambios)) return null;
  const order = Object.keys(propertiesOf(entidad));
  const rank = (key: string) => {
    const index = order.indexOf(key);
    return index === -1 ? order.length : index;
  };
  const keys = Object.keys(cambios).sort((a, b) => rank(a) - rank(b));
  if (keys.length === 0) return null;

  return keys.map((property) => {
    const raw = cambios[property];
    const label = propertyLabel(entidad, property);
    const show = (value: unknown) => formatAuditValue(entidad, property, value);
    if (accion !== 'Modificacion') return { label, value: show(raw) };
    return isBeforeAfter(raw)
      ? { label, before: show(raw.antes), value: show(raw.despues) }
      : { label, before: EMPTY, value: show(raw) };
  });
}

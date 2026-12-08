// Etiquetas legibles de los enums de la API (RUI-19). Un valor que no está en la tabla
// se muestra tal como llega.

const LABELS = {
  rol: {
    Administrador: 'Administrador',
    Profesor: 'Profesor',
    Estudiante: 'Estudiante',
  },
  nivelCurso: {
    Basico: 'Básico',
    Intermedio: 'Intermedio',
    Avanzado: 'Avanzado',
  },
  modalidad: {
    Presencial: 'Presencial',
    Virtual: 'Virtual',
    Hibrida: 'Híbrida',
  },
  estadoGrupo: {
    Planificado: 'Planificado',
    Abierto: 'Abierto',
    Cerrado: 'Cerrado',
    EnCurso: 'En curso',
    Finalizado: 'Finalizado',
    Cancelado: 'Cancelado',
  },
  estadoMatricula: {
    Activa: 'Activa',
    Retirada: 'Retirada',
  },
  motivoRetiro: {
    RetiroVoluntario: 'Retiro voluntario',
    CambioGrupo: 'Cambio de grupo',
    CancelacionGrupo: 'Cancelación del grupo',
  },
  dia: {
    Lunes: 'Lunes',
    Martes: 'Martes',
    Miercoles: 'Miércoles',
    Jueves: 'Jueves',
    Viernes: 'Viernes',
    Sabado: 'Sábado',
    Domingo: 'Domingo',
  },
  accionAuditoria: {
    Creacion: 'Creación',
    Modificacion: 'Modificación',
    Eliminacion: 'Eliminación',
  },
  origenError: {
    Peticion: 'Solicitud',
    Correo: 'Correo',
  },
  // Dos enums de la cuenta que solo se ven en los cambios de la auditoría (V-36, RFF-39).
  motivoTemporal: {
    CuentaNueva: 'Cuenta nueva',
    Olvido: 'Olvido de contraseña',
    ReenvioAdministrador: 'Reenvío del administrador',
  },
  origenRegistro: {
    RegistroPublico: 'Registro público',
    Administrador: 'Administrador',
  },
} as const satisfies Record<string, Record<string, string>>;

export type LabelType = keyof typeof LABELS;

/** `toLabel('estadoGrupo', 'EnCurso')` → `En curso`. */
export function toLabel(type: LabelType, value: string | null | undefined): string {
  if (!value) return '';
  const table: Record<string, string> = LABELS[type];
  // Object.hasOwn evita tomar como etiqueta una propiedad heredada, como 'toString'.
  return Object.hasOwn(table, value) ? table[value] : value;
}

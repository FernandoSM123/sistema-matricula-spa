import { format } from 'date-fns';
import { SignUpRequest } from '../../../api/models';

/** Lo que tiene el formulario de `V-05`: la fecha es el `Date` del selector (medianoche local). */
export interface SignUpFormValue {
  cedula: string;
  nombre: string;
  apellidos: string;
  telefono: string;
  correo: string;
  fechaNacimiento: Date | null;
  direccion: string;
  contrasena: string;
  confirmacion: string;
}

/**
 * El cuerpo de `POST /estudiantes/registro` (§5.1): quita los espacios de los extremos, convierte los
 * opcionales vacíos en `null` y la fecha en `'yyyy-MM-dd'` con sus campos locales, sin pasar por
 * UTC (§7.2). Las contraseñas van tal cual: los espacios pueden ser parte de ellas.
 */
export function toRequest(value: SignUpFormValue): SignUpRequest {
  const direccion = value.direccion.trim();
  return {
    cedula: value.cedula.trim(),
    nombre: value.nombre.trim(),
    apellidos: value.apellidos.trim(),
    telefono: value.telefono.trim(),
    correo: value.correo.trim(),
    fechaNacimiento: value.fechaNacimiento ? format(value.fechaNacimiento, 'yyyy-MM-dd') : null,
    direccion: direccion === '' ? null : direccion,
    contrasena: value.contrasena,
    confirmacion: value.confirmacion,
  };
}

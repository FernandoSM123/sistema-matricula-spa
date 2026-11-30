import { ProfileResponse, UpdateContactoRequest } from '../../../api/models';

/** Lo que tiene el formulario de `V-08`. */
export interface ContactoFormValue {
  telefono: string;
  direccion: string;
}

/** El perfil de `GET /me` como valores del formulario: un nulo es un campo vacío. */
export function toForm(profile: ProfileResponse): ContactoFormValue {
  return {
    telefono: profile.datosPersonales?.telefono ?? '',
    direccion: profile.datosPersonales?.direccion ?? '',
  };
}

/**
 * El cuerpo de `PUT /me/datos-contacto` (§5.1): sin los espacios de los extremos, y la dirección
 * vacía como `null`, que la borra.
 */
export function toRequest(value: ContactoFormValue): UpdateContactoRequest {
  const direccion = value.direccion.trim();
  return { telefono: value.telefono.trim(), direccion: direccion === '' ? null : direccion };
}

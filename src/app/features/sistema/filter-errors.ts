import { isApiError } from '../../api/api-error';

/**
 * Lo que la API rechazó de los filtros de un listado (`400`, RFF-39 y RFF-41): el mensaje de cada
 * filtro y, si ninguno trae el suyo, el `detail`.
 */
export interface FilterErrors {
  /** El primer mensaje de cada filtro, con el nombre del parámetro (`entidadId`, `traceId`). */
  readonly fields: Readonly<Record<string, string>>;
  /** El mensaje general, si el `400` no trae el de ninguno de los filtros de la vista. */
  readonly detail: string | null;
}

/**
 * Los errores de un filtro inválido, o `null` si el error no es un `400` de la API. Las claves de
 * `errors` llegan con el nombre de la propiedad de la API (`EntidadId`, `Hasta`, `TraceId`; T1 de
 * `sistema`), así que se comparan sin distinguir mayúsculas, como `applyServerErrors`.
 */
export function filterErrors(error: unknown, fields: readonly string[]): FilterErrors | null {
  if (!isApiError(error) || error.status !== 400) return null;
  const found: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.errors)) {
    const field = fields.find((name) => name.toLowerCase() === key.toLowerCase());
    if (field && messages.length > 0 && !(field in found)) found[field] = messages[0];
  }
  const anyField = Object.keys(found).length > 0;
  return { fields: found, detail: anyField ? null : (error.detail ?? 'Revise los filtros.') };
}

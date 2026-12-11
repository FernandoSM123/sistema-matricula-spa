let counter = 0;

/**
 * Un texto único para los datos de una prueba (decisión 2 de SPEC-19-e2e): el prefijo y 7 caracteres en
 * mayúsculas (base 36 del momento y un contador). Con el prefijo `E2E` mide 10, lo que cabe en el campo
 * más corto que lo usa (el NRC de un grupo, RUI-06). Se repite cada ~25 días, más que suficiente para la
 * base de desarrollo.
 */
export function unique(prefix = 'E2E'): string {
  const stamp = (Date.now() % 36 ** 6).toString(36).padStart(6, '0');
  const suffix = (counter++ % 36).toString(36);
  return `${prefix}${stamp}${suffix}`.toUpperCase();
}

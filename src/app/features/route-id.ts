/** El mayor id de la API (`int32`). */
const MAX_ID = 2_147_483_647;

/**
 * El `:id` de una dirección de detalle o de edición, como número. Si no es un entero positivo de la
 * API (`/cursos/abc`), `null`: la vista muestra "no existe" sin llamar a la API (supuesto 4 de
 * SPEC-11-catalogos). Lo usan `catalogos` y `personas`, por eso vive fuera de un área (supuesto 1 de
 * SPEC-12-personas).
 */
export function toId(value: string | undefined): number | null {
  if (value === undefined || !/^[1-9][0-9]*$/.test(value)) return null;
  const id = Number(value);
  return id <= MAX_ID ? id : null;
}

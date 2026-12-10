// Las fechas de los filtros de `V-36` y `V-37` (`desde`, `hasta`): fechas locales del instituto
// como `'yyyy-MM-dd'` (`DateOnly`), que la API interpreta en `America/Costa_Rica` (RUI-16). El
// selector de fecha entrega un `Date` a medianoche local; se leen sus campos locales, sin zona, y
// nunca se arma un `Date` con `new Date('yyyy-MM-dd')`, que lo toma como UTC (supuesto 9 de
// SPEC-16-sistema, §7 de la arquitectura).

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Una fecha de la URL si es `'yyyy-MM-dd'` y existe en el calendario; si no, ninguna. */
export function toDateParam(value: string | undefined): string | undefined {
  return value !== undefined && fromDateOnly(value) !== null ? value : undefined;
}

/** `'2026-11-05'` → el `Date` del selector (medianoche local), o `null` si no es una fecha válida. */
export function fromDateOnly(value: string): Date | null {
  const parts = DATE_ONLY.exec(value);
  if (!parts) return null;
  const [year, month, day] = [Number(parts[1]), Number(parts[2]), Number(parts[3])];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** El `Date` del selector → `'2026-11-05'`, con sus campos locales; `null` sin fecha o inválida. */
export function toDateOnly(date: Date | null): string | null {
  if (date === null || Number.isNaN(date.getTime())) return null;
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear()).padStart(4, '0')}-${month}-${day}`;
}

/** `desde` posterior a `hasta`: la API lo rechaza; el SPA lo marca sin pedir la lista. */
export function isDateRangeInvalid(desde: string | undefined, hasta: string | undefined): boolean {
  return desde !== undefined && hasta !== undefined && desde > hasta;
}

/** El mensaje del rango inválido, en el campo "Hasta" (wireframes de `V-36` y `V-37`). */
export const DATE_RANGE_MESSAGE = 'Debe ser igual o posterior a la fecha "Desde".';

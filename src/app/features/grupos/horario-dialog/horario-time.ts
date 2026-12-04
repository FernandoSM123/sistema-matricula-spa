/**
 * Una hora del selector como la espera la API (`'HH:mm:ss'`, `TimeOnly`). `mat-timepicker` entrega
 * un `Date` con la hora local elegida, así que se leen sus campos locales: `toISOString` la pasaría a
 * UTC y cambiaría la hora. Los segundos no se eligen, van en cero.
 */
export function toApiTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

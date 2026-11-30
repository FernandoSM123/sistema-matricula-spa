import { APP_LOCALE, formatTime } from './formatters';
import { toLabel } from './labels';

// El horario de un grupo en líneas (RUI-17). Va en su propio archivo, no en formatters.ts: el build
// reparte módulos enteros, y formatters.ts está en la carga inicial, así que todo lo que exporta
// entra en ella aunque solo lo usen las vistas diferidas (oferta T2).

/** Un bloque de horario, como lo traen `HorarioResponse` y `BloqueHorarioResponse`. */
export interface ScheduleBlock {
  dia: string;
  horaInicio: string;
  horaFin: string;
}

/** Una línea del horario de un grupo: `{ days: 'Lunes y miércoles', hours: '6:00 p. m. – 8:00 p. m.' }`. */
export interface ScheduleLine {
  days: string;
  hours: string;
}

/**
 * El horario de un grupo en líneas (RUI-17): los bloques se ordenan por día (lunes a domingo) y hora,
 * y los días con el mismo inicio y fin se unen en una línea ("Lunes y miércoles"). Cada rango
 * distinto va en su línea, en el orden de su primer día. Un día desconocido va al final, tal cual.
 */
export function formatSchedule(blocks: readonly ScheduleBlock[] | null | undefined): ScheduleLine[] {
  if (!blocks?.length) return [];
  const sorted = [...blocks].sort(
    (a, b) => dayIndex(a.dia) - dayIndex(b.dia) || a.horaInicio.localeCompare(b.horaInicio),
  );
  const ranges = new Map<string, { start: string; end: string; days: string[] }>();
  for (const block of sorted) {
    const key = `${block.horaInicio}|${block.horaFin}`;
    const range = ranges.get(key) ?? { start: block.horaInicio, end: block.horaFin, days: [] };
    range.days.push(toLabel('dia', block.dia));
    ranges.set(key, range);
  }
  return [...ranges.values()].map((range) => ({
    days: capitalize(listFormat().format(range.days.map((day, i) => (i === 0 ? day : lowerDay(day))))),
    hours: `${formatTime(range.start)} – ${formatTime(range.end)}`,
  }));
}

const WEEK = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo'];

function dayIndex(dia: string): number {
  const index = WEEK.indexOf(dia);
  return index === -1 ? WEEK.length : index;
}

/** Los días conocidos van en minúscula después del primero; uno desconocido, tal cual. */
function lowerDay(label: string): string {
  return WEEK.some((dia) => toLabel('dia', dia) === label) ? label.toLocaleLowerCase(APP_LOCALE) : label;
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase(APP_LOCALE) + text.slice(1);
}

// Se crea al primer uso, como los formatos de fecha.
let LIST_FORMAT: Intl.ListFormat | undefined;

function listFormat(): Intl.ListFormat {
  return (LIST_FORMAT ??= new Intl.ListFormat(APP_LOCALE, { style: 'long', type: 'conjunction' }));
}

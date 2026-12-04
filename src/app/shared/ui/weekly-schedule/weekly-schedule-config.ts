import { formatTime } from '../../formatting/formatters';
import { toLabel } from '../../formatting/labels';

// La configuración de la grilla y la lista por día de `WeeklySchedule` (docs/arquitectura.md §6.3).
// Son funciones puras, sin FullCalendar: así se prueban, y la lista no lo descarga.

/** Un bloque de la grilla: el horario de un grupo un día, con lo que se muestra de él. */
export interface ScheduleBlock {
  /** `Lunes`…`Domingo`, como lo trae la API. */
  dia: string;
  horaInicio: string;
  horaFin: string;
  grupoId: number;
  nrc: string;
  curso: string;
  /** El aula o el profesor, según la vista; vacío si no aplica. */
  detail?: string;
}

/** Un bloque recurrente de FullCalendar (`timeGridWeek`). */
export interface CalendarEvent {
  id: string;
  title: string;
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
  extendedProps: { block: ScheduleBlock };
}

/** Lo que cambia con los bloques; el resto de las opciones es fijo (weekly-schedule-calendar.ts). */
export interface CalendarConfig {
  events: CalendarEvent[];
  hiddenDays: number[];
  slotMinTime: string;
  slotMaxTime: string;
}

/** Un bloque de la lista, con sus horas y su texto ya armados. */
export interface DayListBlock extends ScheduleBlock {
  /** `5:30 p. m. – 8:30 p. m.` */
  hours: string;
  /** `1005 Programación en Python · Carlos Vargas` */
  text: string;
}

/** Un día de la lista: "Lunes" y sus bloques, por hora. */
export interface DayListItem {
  dia: string;
  label: string;
  blocks: DayListBlock[];
}

const WEEK = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo'];
const HOUR_MS = 3600_000;

/**
 * La parte de la configuración de FullCalendar que sale de los bloques: los eventos, que se repiten
 * cada semana con el día traducido de `Lunes`…`Domingo` a 1…0; el domingo oculto salvo que tenga
 * bloques; y las filas de la hora del primer bloque a la del último, redondeadas a la hora. Sin
 * bloques, de 8:00 a 18:00. Un día desconocido no se dibuja.
 */
export function toCalendarOptions(blocks: readonly ScheduleBlock[]): CalendarConfig {
  const known = blocks.filter((block) => WEEK.includes(block.dia));
  if (known.length === 0) return { events: [], hiddenDays: [0], slotMinTime: '08:00:00', slotMaxTime: '18:00:00' };
  const starts = known.map((block) => toMs(block.horaInicio));
  const ends = known.map((block) => toMs(block.horaFin));
  return {
    events: known.map((block, i) => ({
      id: String(i),
      title: `${block.nrc} ${block.curso}`,
      daysOfWeek: [(WEEK.indexOf(block.dia) + 1) % 7],
      startTime: block.horaInicio,
      endTime: block.horaFin,
      extendedProps: { block },
    })),
    hiddenDays: known.some((block) => block.dia === 'Domingo') ? [] : [0],
    slotMinTime: toHour(Math.floor(Math.min(...starts) / HOUR_MS)),
    slotMaxTime: toHour(Math.ceil(Math.max(...ends) / HOUR_MS)),
  };
}

/** La lista por día de las pantallas angostas: de lunes a domingo, y cada día por hora. */
export function toDayList(blocks: readonly ScheduleBlock[]): DayListItem[] {
  const days = new Map<string, DayListBlock[]>();
  const sorted = [...blocks].sort(
    (a, b) => dayIndex(a.dia) - dayIndex(b.dia) || a.horaInicio.localeCompare(b.horaInicio),
  );
  for (const block of sorted) {
    const day = days.get(block.dia) ?? [];
    day.push({
      ...block,
      hours: `${formatTime(block.horaInicio)} – ${formatTime(block.horaFin)}`,
      text: [`${block.nrc} ${block.curso}`, block.detail].filter(Boolean).join(' · '),
    });
    days.set(block.dia, day);
  }
  return [...days].map(([dia, dayBlocks]) => ({ dia, label: toLabel('dia', dia), blocks: dayBlocks }));
}

/** El rótulo de una fila, desde su hora en milisegundos: `8:00 a. m.` (RUI-17). */
export function slotLabel(milliseconds: number): string {
  const minutes = Math.round(milliseconds / 60_000);
  return formatTime(`${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:00`);
}

function dayIndex(dia: string): number {
  const index = WEEK.indexOf(dia);
  return index === -1 ? WEEK.length : index;
}

/** `'18:30:00'` → milisegundos desde la medianoche. */
function toMs(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return (hours * 60 + minutes) * 60_000;
}

function toHour(hour: number): string {
  return `${pad(hour)}:00:00`;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

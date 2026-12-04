import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { MatProgressBar } from '@angular/material/progress-bar';
import { CalendarOptions, FullCalendarModule } from '@fullcalendar/angular';
import themePlugin from '@fullcalendar/angular/themes/classic';
import timeGridPlugin from '@fullcalendar/angular/timegrid';
import type { EventApi } from 'fullcalendar';
import esLocale from 'fullcalendar/locales/es';
import { formatTime } from '../../formatting/formatters';
import { ScheduleBlock, slotLabel, toCalendarOptions } from './weekly-schedule-config';

/** La hoja de FullCalendar que arma angular.json (`bundleName`, sin inyectar), del propio sitio. */
const STYLESHEET = 'fullcalendar.css';

let stylesLoaded: Promise<void> | undefined;

/**
 * Agrega la hoja de FullCalendar la primera vez y avisa cuando cargó (o falló: el calendario se
 * dibuja igual). Las veces siguientes, la misma promesa.
 */
function loadStyles(document: Document): Promise<void> {
  return (stylesLoaded ??= new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = STYLESHEET;
    link.onload = link.onerror = () => resolve();
    document.head.appendChild(link);
  }));
}

/** Las opciones que no cambian con los bloques (docs/arquitectura.md §6.3, verificadas en T1). */
const BASE_OPTIONS: CalendarOptions = {
  plugins: [themePlugin, timeGridPlugin],
  initialView: 'timeGridWeek',
  locale: esLocale,
  headerToolbar: false,
  allDaySlot: false,
  firstDay: 1,
  dayHeaderFormat: { weekday: 'long' },
  height: 'auto',
  // FullCalendar no deja el espacio en "8:00 a. m."; los rótulos van con el formateador de §7.
  slotHeaderContent: (info) => (info.time ? slotLabel(info.time.milliseconds) : info.text),
  // Las clases propias, para el estilo, en lugar de las internas (que llevan hash).
  eventClass: 'sm-schedule-event',
  dayHeaderClass: 'sm-schedule-day',
  slotHeaderClass: 'sm-schedule-slot',
};

/**
 * La grilla de `WeeklySchedule` en pantallas anchas: FullCalendar 7 (`timeGridWeek`). Es el único
 * archivo que importa FullCalendar, y solo se carga dentro del bloque `@defer` de `WeeklySchedule`,
 * así que ni FullCalendar ni sus estilos entran en la carga inicial ni en el chunk de la vista.
 * Su hoja de estilos se agrega al dibujarse por primera vez (`fullcalendar.css`), y el calendario
 * espera a que cargue, para medirse ya con ella. Sin encapsulación: las clases propias de sus
 * opciones se aplican a lo que dibuja FullCalendar, fuera de la plantilla.
 */
@Component({
  selector: 'sm-weekly-schedule-calendar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [FullCalendarModule, MatProgressBar],
  templateUrl: './weekly-schedule-calendar.html',
  styleUrl: './weekly-schedule-calendar.scss',
})
export class WeeklyScheduleCalendar {
  readonly blocks = input.required<readonly ScheduleBlock[]>();
  readonly grupoSelect = output<number>();

  protected readonly stylesReady = signal(false);

  constructor() {
    void loadStyles(inject(DOCUMENT)).then(() => this.stylesReady.set(true));
  }

  protected readonly options = computed<CalendarOptions>(() => ({
    ...BASE_OPTIONS,
    ...toCalendarOptions(this.blocks()),
    eventClick: (info) => this.grupoSelect.emit(this.blockOf(info.event).grupoId),
  }));

  protected blockOf(event: EventApi): ScheduleBlock {
    return event.extendedProps['block'];
  }

  protected hours(event: EventApi): string {
    const block = this.blockOf(event);
    return `${formatTime(block.horaInicio)} – ${formatTime(block.horaFin)}`;
  }
}

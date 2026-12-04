import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatProgressBar } from '@angular/material/progress-bar';
import { map } from 'rxjs';
import { CARDS_QUERY } from '../paginated-list/paginated-list';
import { WeeklyScheduleCalendar } from './weekly-schedule-calendar';
import { ScheduleBlock, toDayList } from './weekly-schedule-config';

/** El mensaje del horario vacío (RFF-29): el texto y, debajo, qué puede hacer el usuario. */
export interface ScheduleEmptyMessage {
  text: string;
  detail?: string;
}

/**
 * La grilla del horario semanal (RFF-29, docs/arquitectura.md §6.3). Es de presentación pura: recibe
 * los bloques y avisa el grupo elegido con `grupoSelect`; la vista navega a `V-30`.
 * - Desde 600 px, FullCalendar (`WeeklyScheduleCalendar`), cargado con `@defer` solo entonces.
 * - Por debajo, una lista propia por día, que no descarga FullCalendar.
 * - Con el calendario, la misma lista queda como texto para los lectores de pantalla, oculta a la
 *   vista (`cdk-visually-hidden`); los bloques del calendario son los que se eligen.
 * - Sin bloques, el mensaje del vacío.
 */
@Component({
  selector: 'sm-weekly-schedule',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatProgressBar, WeeklyScheduleCalendar],
  templateUrl: './weekly-schedule.html',
  styleUrl: './weekly-schedule.scss',
})
export class WeeklySchedule {
  readonly blocks = input.required<readonly ScheduleBlock[]>();
  readonly emptyMessage = input.required<ScheduleEmptyMessage>();
  readonly grupoSelect = output<number>();

  protected readonly narrow = toSignal(
    inject(BreakpointObserver)
      .observe(CARDS_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  protected readonly days = computed(() => toDayList(this.blocks()));
}

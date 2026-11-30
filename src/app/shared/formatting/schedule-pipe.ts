import { Pipe, PipeTransform } from '@angular/core';
import { formatSchedule, ScheduleBlock, ScheduleLine } from './schedule';

/** `@for (line of grupo.horarios | smSchedule; ...)` → las líneas del horario (RUI-17). */
@Pipe({ name: 'smSchedule' })
export class SmSchedulePipe implements PipeTransform {
  transform(value: readonly ScheduleBlock[] | null | undefined): ScheduleLine[] {
    return formatSchedule(value);
  }
}

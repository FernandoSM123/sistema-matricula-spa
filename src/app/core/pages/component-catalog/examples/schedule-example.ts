import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { MatCheckbox } from '@angular/material/checkbox';
import { PeriodoSelect, PeriodoValue } from '../../../../shared/ui/periodo-select/periodo-select';
import { WeeklySchedule } from '../../../../shared/ui/weekly-schedule/weekly-schedule';
import { ScheduleBlock } from '../../../../shared/ui/weekly-schedule/weekly-schedule-config';
import { PERIODOS_EJEMPLO } from './filters-example';

const VIGENTE_ID = 2;

const BLOCKS: readonly ScheduleBlock[] = (
  [
    ['Lunes', '17:30:00', '20:30:00', 1005, 'Programación en Python', 'Carlos Vargas Solís'],
    ['Miercoles', '17:30:00', '20:30:00', 1005, 'Programación en Python', 'Carlos Vargas Solís'],
    ['Martes', '08:00:00', '10:00:00', 1001, 'Inglés conversacional I', 'Laura Jiménez Mora'],
    ['Jueves', '08:00:00', '10:00:00', 1001, 'Inglés conversacional I', 'Laura Jiménez Mora'],
    ['Sabado', '09:00:00', '12:00:00', 1010, 'Fotografía básica', 'Ana Rodríguez Castro'],
    ['Domingo', '13:00:00', '16:00:00', 1012, 'Cocina costarricense', 'Ana Lucía Vargas Soto'],
  ] as const
).map(([dia, horaInicio, horaFin, nrc, curso, detail]) => ({
  dia,
  horaInicio,
  horaFin,
  grupoId: nrc,
  nrc: String(nrc),
  curso,
  detail,
}));

/**
 * Sección 10 del catálogo: `WeeklySchedule` con bloques de lunes a domingo, como la ocupación de un
 * aula (V-27), y el vacío. Desde 600 px es la grilla de FullCalendar, que se descarga al verla; por
 * debajo, la lista por día. `PeriodoSelect` va sin "Todos los periodos", y "Sin periodo vigente"
 * muestra "Elija un periodo" (RFF-29).
 */
@Component({
  selector: 'sm-schedule-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatCheckbox, PeriodoSelect, WeeklySchedule],
  template: `
    <div class="controls">
      <sm-periodo-select
        class="periodo"
        [periodos]="periodos"
        [vigenteId]="sinVigente() ? null : vigenteId"
        [value]="periodo()"
        (valueChange)="periodo.set($event)"
      />
      <mat-checkbox [checked]="sinVigente()" (change)="toggleVigente($event.checked)">Sin periodo vigente</mat-checkbox>
      <mat-checkbox [checked]="empty()" (change)="empty.set($event.checked)">Sin bloques</mat-checkbox>
    </div>
    <sm-weekly-schedule [blocks]="shown()" [emptyMessage]="emptyMessage()" (grupoSelect)="selected.set($event)" />
    <p class="result" aria-live="polite">Grupo elegido: {{ selected() ?? 'ninguno' }}</p>
  `,
  styles: `
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: var(--sm-space-3);
      align-items: center;
      margin-bottom: var(--sm-space-3);
    }
    .periodo {
      width: 14rem;
    }
    .result {
      margin: var(--sm-space-2) 0 0;
      color: var(--sm-text-secondary);
    }
  `,
})
export class ScheduleExample {
  protected readonly periodos = PERIODOS_EJEMPLO;
  protected readonly vigenteId = VIGENTE_ID;
  protected readonly periodo = signal<PeriodoValue>(VIGENTE_ID);
  protected readonly sinVigente = signal(false);
  protected readonly empty = signal(false);
  protected readonly selected = signal<number | null>(null);

  protected readonly shown = computed(() => (this.empty() || this.periodo() === null ? [] : BLOCKS));

  protected readonly emptyMessage = computed(() => {
    const periodo = PERIODOS_EJEMPLO.find((p) => p.id === this.periodo());
    return periodo
      ? {
          text: `El aula no tiene clases en ${periodo.nombre}.`,
          detail: 'Cambie el periodo para ver la ocupación de otros periodos.',
        }
      : { text: 'Elija un periodo para ver la ocupación.' };
  });

  /** Sin vigente, la vista no elige un periodo por su cuenta: pide elegir uno (RFF-29). */
  protected toggleVigente(sinVigente: boolean): void {
    this.sinVigente.set(sinVigente);
    this.periodo.set(sinVigente ? null : VIGENTE_ID);
  }
}

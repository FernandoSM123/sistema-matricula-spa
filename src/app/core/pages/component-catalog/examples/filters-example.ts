import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { delay, Observable, of } from 'rxjs';
import type { PeriodoResponse } from '../../../../api/models';
import { toLabel } from '../../../../shared/formatting/labels';
import { FilterBar } from '../../../../shared/ui/filter-bar/filter-bar';
import { PeriodoSelect, PeriodoValue, TODOS_PERIODOS } from '../../../../shared/ui/periodo-select/periodo-select';
import { SearchOption, SearchSelect } from '../../../../shared/ui/search-select/search-select';

const ESTADOS = ['Planificado', 'Abierto', 'Cerrado', 'EnCurso', 'Finalizado', 'Cancelado'] as const;

/** Del más reciente al más antiguo, como los ordena la API. */
export const PERIODOS_EJEMPLO: readonly PeriodoResponse[] = [
  ['2027-I', '2027-03-01'],
  ['2026-III', '2026-11-30'],
  ['2026-II', '2026-07-27'],
].map(([nombre, inicioClases], i) => ({
  id: 3 - i,
  nombre,
  inicioClases,
  finClases: inicioClases,
  inicioMatricula: inicioClases,
  finMatricula: inicioClases,
  fechaLimiteRetiro: inicioClases,
  fechaCreacion: '2026-01-01T00:00:00Z',
}));

const VIGENTE_ID = 2;

const PROFESORES: readonly SearchOption[] = [
  'Ana Rodríguez Castro',
  'Ana Lucía Vargas Soto',
  'Carlos Vargas Solís',
  'Laura Jiménez Mora',
].map((text, i) => ({ id: i + 1, text }));

/** Sin tildes ni mayúsculas, para comparar. */
function plain(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es-CR');
}

/**
 * Sección 2 del catálogo: `FilterBar` con los filtros de la vista proyectados, como en los grupos
 * (V-28): el periodo (`PeriodoSelect` con "Todos los periodos"), el profesor (`SearchSelect` que
 * busca al presionar Enter, decisión 3 de SPEC-13-grupos) y el estado. Muestra lo que avisaría a la
 * vista; el listado completo, con la URL, está en la sección 1.
 */
@Component({
  selector: 'sm-filters-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterBar, MatFormField, MatLabel, MatOption, MatSelect, PeriodoSelect, ReactiveFormsModule, SearchSelect],
  template: `
    <sm-filter-bar
      searchPlaceholder="NRC"
      [search]="search()"
      [filtered]="filtered()"
      (searchChange)="search.set($event)"
      (clear)="clear()"
    >
      <sm-periodo-select
        class="filter"
        allowAll
        [periodos]="periodos"
        [vigenteId]="vigenteId"
        [value]="periodo()"
        (valueChange)="periodo.set($event)"
      />
      <sm-search-select
        class="filter"
        label="Profesor"
        searchOn="enter"
        placeholder="Escriba y presione Enter"
        noResults="No hay profesores que coincidan."
        [formControl]="profesor"
        [search]="searchProfesores"
      />
      <mat-form-field class="filter">
        <mat-label>Estado</mat-label>
        <mat-select [value]="estado()" (selectionChange)="estado.set($event.value)">
          <mat-option [value]="null">Todos</mat-option>
          @for (value of estados; track value) {
            <mat-option [value]="value">{{ label(value) }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
    </sm-filter-bar>
    <p class="result" aria-live="polite">Filtros aplicados: {{ summary() }}</p>
  `,
  styles: `
    .filter {
      width: 12rem;
    }
    .result {
      margin: var(--sm-space-2) 0 0;
      color: var(--sm-text-secondary);
    }
    @media (max-width: 599.98px) {
      .filter {
        width: auto;
      }
    }
  `,
})
export class FiltersExample {
  protected readonly estados = ESTADOS;
  protected readonly periodos = PERIODOS_EJEMPLO;
  protected readonly vigenteId = VIGENTE_ID;
  protected readonly search = signal('');
  protected readonly periodo = signal<PeriodoValue>(VIGENTE_ID);
  protected readonly profesor = new FormControl<number | null>(null);
  private readonly profesorId = toSignal(this.profesor.valueChanges, { initialValue: null });
  protected readonly estado = signal<string | null>(null);

  /** Una búsqueda en memoria con 400 ms de espera, como la API. */
  protected readonly searchProfesores = (text: string): Observable<readonly SearchOption[]> =>
    of(PROFESORES.filter((p) => plain(p.text).includes(plain(text)))).pipe(delay(400));

  // El periodo no cuenta como filtro: vuelve al vigente al limpiar (V-28).
  protected readonly filtered = computed(
    () => this.search() !== '' || this.profesorId() !== null || this.estado() !== null,
  );

  protected readonly summary = computed(() => {
    const periodo = this.periodo();
    const parts = [
      `Periodo: ${periodo === TODOS_PERIODOS ? 'todos' : PERIODOS_EJEMPLO.find((p) => p.id === periodo)?.nombre}`,
    ];
    if (this.search() !== '') parts.push(`NRC: "${this.search()}"`);
    const profesor = PROFESORES.find((p) => p.id === this.profesorId());
    if (profesor) parts.push(`Profesor: ${profesor.text}`);
    if (this.estado() !== null) parts.push(`Estado: ${this.label(this.estado())}`);
    return parts.join(' · ');
  });

  protected clear(): void {
    this.search.set('');
    this.periodo.set(VIGENTE_ID);
    this.profesor.setValue(null);
    this.estado.set(null);
  }

  protected label(value: string | null): string {
    return toLabel('estadoGrupo', value);
  }
}

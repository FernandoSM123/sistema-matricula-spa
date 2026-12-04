import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AulasApi } from '../../../../api/aulas-api';
import type { BloqueHorarioResponse } from '../../../../api/models';
import { PeriodosApi } from '../../../../api/periodos-api';
import { ContentState, ContentTemplate } from '../../../../shared/ui/content-state/content-state';
import { PeriodoSelect, PeriodoValue } from '../../../../shared/ui/periodo-select/periodo-select';
import { WeeklySchedule } from '../../../../shared/ui/weekly-schedule/weekly-schedule';
import { ScheduleBlock } from '../../../../shared/ui/weekly-schedule/weekly-schedule-config';
import { toId } from '../../../route-id';

/** Los periodos del selector: los más recientes primero, como los ordena la API. */
const PERIODOS_FILTER = { pageSize: 100 } as const;

/** De un bloque de la ocupación al de la grilla: NRC, curso y, de detalle, el profesor. */
export function toScheduleBlock(bloque: BloqueHorarioResponse): ScheduleBlock {
  return {
    dia: bloque.dia,
    horaInicio: bloque.horaInicio,
    horaFin: bloque.horaFin,
    grupoId: bloque.grupoId,
    nrc: bloque.nrc,
    curso: bloque.cursoNombre,
    detail: bloque.profesorNombre,
  };
}

/**
 * La sección "Ocupación" de `V-27` (RFF-22, RF-41), solo del administrador: los bloques de los
 * grupos no cancelados del aula en un periodo, en la grilla semanal (`WeeklySchedule`). El periodo
 * empieza en el vigente y vive en la URL del detalle (`periodoId`, RUI-11); sin vigente, pide elegir
 * uno sin consultar (RFF-29). Cada bloque abre su grupo (`V-30`).
 */
@Component({
  selector: 'sm-aula-ocupacion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ContentState, ContentTemplate, PeriodoSelect, WeeklySchedule],
  templateUrl: './aula-ocupacion.html',
  styleUrl: './aula-ocupacion.scss',
})
export class AulaOcupacion {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly periodosApi = inject(PeriodosApi);

  readonly aulaId = input.required<number>();
  /** El `periodoId` de la URL del detalle, que `AulaDetail` recibe y pasa tal cual. */
  readonly periodoId = input<string>();

  protected readonly periodos = this.periodosApi.listResource(() => PERIODOS_FILTER);
  private readonly vigente = this.periodosApi.vigenteResource();

  /** El id del vigente; `null` si no hay (`404`) o no se pudo saber; `undefined` mientras carga. */
  protected readonly vigenteId = computed<number | null | undefined>(() => {
    if (this.vigente.hasValue()) return this.vigente.value().id;
    return this.vigente.status() === 'error' ? null : undefined;
  });

  /** El periodo que se muestra: el de la URL o, sin él, el vigente; `null` sin vigente. */
  protected readonly periodo = computed<number | null | undefined>(() => toId(this.periodoId()) ?? this.vigenteId());

  /** Sin periodo decidido (o sin vigente), no se consulta: `ocupacionResource` pediría el vigente. */
  protected readonly ocupacion = inject(AulasApi).ocupacionResource(this.aulaId, () => this.periodo() ?? undefined);

  protected readonly blocks = computed(() =>
    this.ocupacion.hasValue() ? this.ocupacion.value().map(toScheduleBlock) : [],
  );

  /** El vacío lo dibuja la grilla, con su mensaje: `ContentState` no lo trata como vacío. */
  protected readonly neverEmpty = () => false;

  /** El vacío con el nombre del periodo, o la indicación de elegir uno (RFF-29). */
  protected readonly emptyMessage = computed(() => {
    const id = this.periodo();
    const fromList = this.periodos.hasValue() ? this.periodos.value().items.find((p) => p.id === id) : undefined;
    const vigente = this.vigente.hasValue() ? this.vigente.value() : undefined;
    const nombre = fromList?.nombre ?? (vigente !== undefined && vigente.id === id ? vigente.nombre : undefined);
    return nombre
      ? {
          text: `El aula no tiene clases en ${nombre}.`,
          detail: 'Cambie el periodo para ver la ocupación de otros periodos.',
        }
      : { text: 'Elija un periodo para ver la ocupación.' };
  });

  protected applyPeriodo(periodo: PeriodoValue): void {
    if (typeof periodo !== 'number') return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { periodoId: periodo },
      queryParamsHandling: 'merge',
      fragment: 'ocupacion',
    });
  }

  protected openGrupo(grupoId: number): void {
    void this.router.navigate(['/grupos', grupoId]);
  }
}

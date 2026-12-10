import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor } from '@angular/material/button';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EstudiantesApi } from '../../../api/estudiantes-api';
import { MeApi } from '../../../api/me-api';
import { PeriodosApi } from '../../../api/periodos-api';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { PeriodoSelect, PeriodoValue } from '../../../shared/ui/periodo-select/periodo-select';
import { WeeklySchedule } from '../../../shared/ui/weekly-schedule/weekly-schedule';
import { toId } from '../../route-id';
import { ProfesoresApi } from '../../../api/profesores-api';
import { HorarioMode, toHorarioBlock } from './horario-block';

/** De quién es el horario: la sesión (`/me/horario`), un estudiante o un profesor (las vistas del administrador). */
export type HorarioSource = 'me' | { estudianteId: number } | { profesorId: number };

/** Todos los periodos en el selector: no son más de unos pocos (hasta 100). */
const PERIODOS_FILTER = { pageSize: 100 } as const;

/**
 * El horario semanal (RFF-36), en `V-34` y en las pestañas "Horario" de `V-16` y `V-19` (decisión 1
 * de SPEC-15-matricula): `PeriodoSelect` sin "Todos" y `WeeklySchedule`. El periodo es el de la URL
 * (`periodoId`, que la vista pasa tal cual) o, sin él, el vigente; mientras se sabe si hay vigente,
 * no se pide nada, y sin vigente se muestra "Elija un periodo" (RFF-29). Cada bloque abre `V-30`.
 * Con `showOferta`, el vacío ofrece "Ver la oferta académica" (el estudiante en `V-34`).
 */
@Component({
  selector: 'sm-horario-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ContentState, ContentTemplate, MatAnchor, PeriodoSelect, RouterLink, WeeklySchedule],
  templateUrl: './horario-section.html',
  styleUrl: './horario-section.scss',
})
export class HorarioSection {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly periodosApi = inject(PeriodosApi);

  readonly source = input<HorarioSource>('me');
  /** Qué muestran los bloques: el aula y el profesor, o solo el aula (supuesto 4). */
  readonly mode = input.required<HorarioMode>();
  /** El `periodoId` de la URL de la vista. */
  readonly periodoId = input<string>();
  readonly showOferta = input(false);

  protected readonly periodos = this.periodosApi.listResource(() => PERIODOS_FILTER);
  private readonly vigente = this.periodosApi.vigenteResource();

  /** El id del vigente; `null` si no hay (`404`) o no se pudo saber; `undefined` mientras carga. */
  protected readonly vigenteId = computed<number | null | undefined>(() => {
    if (this.vigente.hasValue()) return this.vigente.value().id;
    return this.vigente.status() === 'error' ? null : undefined;
  });

  /** El periodo que se muestra: el de la URL o, sin él, el vigente; `null` sin vigente. */
  protected readonly periodo = computed<number | null | undefined>(() => toId(this.periodoId()) ?? this.vigenteId());

  /** El periodo para la API: siempre explícito; sin periodo decidido, no se pide nada. */
  private readonly apiPeriodo = computed(() => this.periodo() ?? undefined);

  private readonly estudianteId = computed(() => {
    const source = this.source();
    return typeof source === 'object' && 'estudianteId' in source ? source.estudianteId : null;
  });

  private readonly profesorId = computed(() => {
    const source = this.source();
    return typeof source === 'object' && 'profesorId' in source ? source.profesorId : null;
  });

  private readonly mine = inject(MeApi).horarioResource(() => (this.source() === 'me' ? this.apiPeriodo() : undefined));
  private readonly ofEstudiante = inject(EstudiantesApi).horarioResource(this.estudianteId, this.apiPeriodo);
  private readonly ofProfesor = inject(ProfesoresApi).horarioResource(this.profesorId, this.apiPeriodo);

  protected readonly horario = computed(() => {
    const source = this.source();
    if (source === 'me') return this.mine;
    return 'estudianteId' in source ? this.ofEstudiante : this.ofProfesor;
  });

  protected readonly blocks = computed(() => {
    const horario = this.horario();
    const mode = this.mode();
    return horario.hasValue() ? horario.value().map((b) => toHorarioBlock(b, mode)) : [];
  });

  /** El vacío lo dibuja la grilla, con su mensaje: `ContentState` no lo trata como vacío. */
  protected readonly neverEmpty = () => false;

  /** El nombre del periodo que se muestra, de la lista o del vigente. */
  private readonly periodoNombre = computed(() => {
    const id = this.periodo();
    const fromList = this.periodos.hasValue() ? this.periodos.value().items.find((p) => p.id === id) : undefined;
    const vigente = this.vigente.hasValue() ? this.vigente.value() : undefined;
    return fromList?.nombre ?? (vigente !== undefined && vigente.id === id ? vigente.nombre : undefined);
  });

  protected readonly emptyMessage = computed(() => {
    const nombre = this.periodoNombre();
    return { text: nombre ? `No hay clases en el periodo ${nombre}.` : 'No hay clases en este periodo.' };
  });

  /** Sin vigente ni periodo elegido (RFF-29). */
  protected readonly noPeriodoMessage = {
    text: 'No hay un periodo vigente.',
    detail: 'Elija un periodo para ver el horario.',
  };

  protected applyPeriodo(periodo: PeriodoValue): void {
    if (typeof periodo !== 'number') return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { periodoId: periodo },
      queryParamsHandling: 'merge',
    });
  }

  protected openGrupo(grupoId: number): void {
    void this.router.navigate(['/grupos', grupoId]);
  }
}

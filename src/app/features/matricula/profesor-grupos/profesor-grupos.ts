import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MeApi } from '../../../api/me-api';
import { PeriodosApi } from '../../../api/periodos-api';
import { ProfesoresApi } from '../../../api/profesores-api';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { SmSchedulePipe } from '../../../shared/formatting/schedule-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { PeriodoSelect, PeriodoValue, TODOS_PERIODOS } from '../../../shared/ui/periodo-select/periodo-select';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import {
  ProfesorGruposSelection,
  toProfesorGruposFilters,
  toProfesorGruposQueryParams,
  toProfesorGruposSelection,
} from './profesor-grupos-params';

/** Todos los periodos en el selector: no son más de unos pocos (hasta 100). */
const PERIODOS_FILTER = { pageSize: 100 } as const;

/**
 * Los grupos de un profesor (RFF-37), en `V-35` y en la pestaña "Grupos" de `V-19` (decisión 1 de
 * SPEC-15-matricula). Sin `profesorId`, los de la sesión (`GET /me/grupos`); con él, los de ese profesor
 * (`GET /profesores/{id}/grupos`). El periodo empieza en el vigente o, sin vigente, en "Todos los
 * periodos"; el periodo y la página van en la URL. Los cupos, como ocupados de total ("18 de 25").
 * "Ver grupo" abre `V-30`. Con "Todos los periodos" y sin grupos, el vacío de `V-19` es "Este profesor
 * todavía no tiene grupos."
 */
@Component({
  selector: 'sm-profesor-grupos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ColumnTemplate,
    ContentState,
    ContentTemplate,
    MatIcon,
    MatIconButton,
    MatMenu,
    MatMenuContent,
    MatMenuItem,
    MatMenuTrigger,
    MatTooltip,
    PaginatedList,
    PeriodoSelect,
    RouterLink,
    SmLabelPipe,
    SmSchedulePipe,
    StatusBadge,
  ],
  templateUrl: './profesor-grupos.html',
  styleUrl: './profesor-grupos.scss',
})
export class ProfesorGrupos {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly periodosApi = inject(PeriodosApi);

  /** El profesor de `V-19`; sin él, el de la sesión (`V-35`). */
  readonly profesorId = input<number | null>(null);
  // Los parámetros de la URL de la vista, que esta recibe y pasa tal cual.
  readonly periodoId = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly selection = computed(() =>
    toProfesorGruposSelection({ periodoId: this.periodoId(), page: this.page(), pageSize: this.pageSize() }),
  );

  protected readonly periodos = this.periodosApi.listResource(() => PERIODOS_FILTER);
  private readonly vigente = this.periodosApi.vigenteResource();

  /** El id del vigente; `null` si no hay (`404`) o no se pudo saber; `undefined` mientras carga. */
  protected readonly vigenteId = computed<number | null | undefined>(() => {
    if (this.vigente.hasValue()) return this.vigente.value().id;
    return this.vigente.status() === 'error' ? null : undefined;
  });

  /** El periodo que muestra el filtro: el elegido o, sin elegir, el vigente (o todos si no hay). */
  protected readonly periodoValue = computed<PeriodoValue>(() => {
    const periodo = this.selection().periodo;
    if (periodo !== undefined) return periodo;
    const vigenteId = this.vigenteId();
    return vigenteId === undefined ? null : (vigenteId ?? TODOS_PERIODOS);
  });

  /** Comparados por valor: recalcularlos al llegar el vigente, con un periodo ya elegido, no repite la petición. */
  private readonly apiFilters = computed(() => toProfesorGruposFilters(this.selection(), this.vigenteId()), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });

  private readonly mine = inject(MeApi).gruposResource(() =>
    this.profesorId() === null ? this.apiFilters() : undefined,
  );
  private readonly ofProfesor = inject(ProfesoresApi).gruposResource(this.profesorId, this.apiFilters);

  protected readonly grupos = computed(() => (this.profesorId() === null ? this.mine : this.ofProfesor));

  /** El nombre del periodo filtrado, para el vacío; `null` con "Todos los periodos". */
  protected readonly periodoNombre = computed(() => {
    const value = this.periodoValue();
    if (typeof value !== 'number') return null;
    const fromList = this.periodos.hasValue() ? this.periodos.value().items.find((p) => p.id === value) : undefined;
    const vigente = this.vigente.hasValue() ? this.vigente.value() : undefined;
    return fromList?.nombre ?? (vigente?.id === value ? vigente.nombre : null);
  });

  protected applyPeriodo(periodo: number | typeof TODOS_PERIODOS): void {
    this.navigate({ ...this.selection(), periodo, page: 1 });
  }

  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.selection(), page, pageSize });
  }

  private navigate(selection: ProfesorGruposSelection): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toProfesorGruposQueryParams(selection),
      queryParamsHandling: 'merge',
    });
  }
}

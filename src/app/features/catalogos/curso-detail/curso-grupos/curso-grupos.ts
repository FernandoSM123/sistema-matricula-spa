import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { CursosApi } from '../../../../api/cursos-api';
import { MeApi } from '../../../../api/me-api';
import type { EstadoGrupo, GrupoResponse } from '../../../../api/models';
import { PeriodosApi } from '../../../../api/periodos-api';
import { SmLabelPipe } from '../../../../shared/formatting/label-pipe';
import { SmSchedulePipe } from '../../../../shared/formatting/schedule-pipe';
import { ContentState, ContentTemplate } from '../../../../shared/ui/content-state/content-state';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../../shared/ui/paginated-list/paginated-list';
import { PeriodoSelect } from '../../../../shared/ui/periodo-select/periodo-select';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';
import { EnrollButton, toEnrollGrupo } from '../../../matricula';
import {
  ESTADOS_GRUPO,
  GruposSelection,
  TODOS,
  toGruposApiFilters,
  toGruposQueryParams,
  toGruposSelection,
} from './curso-grupos-params';

/** Los periodos del filtro: los más recientes primero, como los ordena la API (supuesto 2). */
const PERIODOS_FILTER = { pageSize: 100 } as const;

/**
 * La sección "Grupos" de `V-22` (RFF-20): los grupos del curso, filtrados por periodo (para todos;
 * empieza en el vigente) y por estado (solo el administrador; a los demás la API les da solo los
 * `Abierto`). Los filtros y la página viven en la URL del detalle (RUI-11).
 */
@Component({
  selector: 'sm-curso-grupos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ColumnTemplate,
    ContentState,
    ContentTemplate,
    EnrollButton,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    PaginatedList,
    PeriodoSelect,
    SmLabelPipe,
    SmSchedulePipe,
    StatusBadge,
  ],
  templateUrl: './curso-grupos.html',
  styleUrl: './curso-grupos.scss',
})
export class CursoGrupos {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly periodosApi = inject(PeriodosApi);

  readonly cursoId = input.required<number>();
  readonly isAdmin = input(false);
  /** El estudiante: "Matricular" o "Ya matriculado" en cada grupo (RFF-30, `EnrollButton` de `matricula`). */
  readonly isEstudiante = input(false);
  // Los parámetros de la URL del detalle, que `CursoDetail` recibe y pasa tal cual.
  readonly periodoId = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly estados = ESTADOS_GRUPO;

  protected readonly selection = computed(() =>
    toGruposSelection(
      { periodoId: this.periodoId(), estado: this.estado(), page: this.page(), pageSize: this.pageSize() },
      this.isAdmin(),
    ),
  );

  protected readonly periodos = this.periodosApi.listResource(() => PERIODOS_FILTER);
  private readonly vigente = this.periodosApi.vigenteResource();

  /** El id del vigente; `null` si no hay (`404`) o no se pudo saber; `undefined` mientras carga. */
  protected readonly vigenteId = computed<number | null | undefined>(() => {
    if (this.vigente.hasValue()) return this.vigente.value().id;
    return this.vigente.status() === 'error' ? null : undefined;
  });

  /** El periodo que muestra el filtro: el elegido o, sin elegir, el vigente (o todos si no hay). */
  protected readonly periodoValue = computed(() => {
    const periodo = this.selection().periodo;
    if (periodo !== undefined) return periodo;
    const vigenteId = this.vigenteId();
    return vigenteId === undefined ? null : (vigenteId ?? TODOS);
  });

  /**
   * Los filtros de la consulta, comparados por valor: recalcularlos (al llegar el vigente, con un
   * periodo ya elegido) no repite la petición.
   */
  private readonly apiFilters = computed(() => toGruposApiFilters(this.selection(), this.vigenteId()), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });

  protected readonly grupos = inject(CursosApi).gruposResource(this.cursoId, this.apiFilters);

  protected readonly filtered = computed(() => this.selection().estado !== undefined);

  /**
   * Las matrículas activas del estudiante en el periodo elegido (en todos, con "Todos los periodos"),
   * para "Ya matriculado" (supuesto 6 de SPEC-matricula): una sola petición, con hasta 100.
   */
  private readonly matriculasActivas = inject(MeApi).matriculasResource(() => {
    const filters = this.apiFilters();
    if (!this.isEstudiante() || filters === undefined) return undefined;
    return { estado: 'Activa', periodoId: filters.periodoId, pageSize: 100 };
  });

  /** Los grupos con matrícula activa; `null` mientras no se saben. */
  /** Las matrículas activas; `null` mientras no se saben. */
  protected readonly activas = computed(() =>
    this.matriculasActivas.hasValue() ? this.matriculasActivas.value().items : null,
  );

  protected readonly toEnrollGrupo = toEnrollGrupo;

  /** El nombre del periodo filtrado, para el vacío: "No hay grupos de este curso en 2026-III.". */
  protected readonly periodoNombre = computed(() => {
    const value = this.periodoValue();
    if (typeof value !== 'number') return null;
    const fromList = this.periodos.hasValue() ? this.periodos.value().items.find((p) => p.id === value) : undefined;
    const vigente = this.vigente.hasValue() ? this.vigente.value() : undefined;
    return fromList?.nombre ?? (vigente?.id === value ? vigente.nombre : null);
  });

  protected readonly grupoLink = (g: GrupoResponse) => ['/grupos', g.id];

  protected applyPeriodo(periodo: number | typeof TODOS): void {
    this.navigate({ ...this.selection(), periodo, page: 1 });
  }

  protected applyEstado(estado: EstadoGrupo | undefined): void {
    this.navigate({ ...this.selection(), estado, page: 1 });
  }

  /** Vuelve al vigente y a todos los estados, con el mismo tamaño de página. */
  protected clearFilters(): void {
    this.navigate({ page: 1, pageSize: this.selection().pageSize });
  }

  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.selection(), page, pageSize });
  }

  private navigate(selection: GruposSelection): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toGruposQueryParams(selection) });
  }
}

import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor, MatIconButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EstudiantesApi } from '../../../api/estudiantes-api';
import type { MatriculasFilters } from '../../../api/matriculas-api';
import { MeApi } from '../../../api/me-api';
import type { EstadoMatricula, MatriculaResponse, PeriodoResponse } from '../../../api/models';
import { PeriodosApi } from '../../../api/periodos-api';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { PeriodoSelect, PeriodoValue, TODOS_PERIODOS } from '../../../shared/ui/periodo-select/periodo-select';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { ChangeGrupoAction } from '../change-grupo-action';
import { WithdrawAction } from '../withdraw-action';
import {
  ESTADOS_MATRICULA,
  isFiltered,
  MatriculaSelection,
  toActualesFilters,
  toMatriculaQueryParams,
  toMatriculaSelection,
} from './matricula-params';

/**
 * Qué lista es y qué acciones tiene cada fila (plan de `matricula`):
 *
 * - `'actuales'`: las activas del periodo vigente del estudiante (`V-31`), sin filtros.
 * - `'historial'`: todas las del estudiante (`V-31`), con filtros; solo "Ver grupo".
 * - `'admin'`: todas las de un estudiante, para el administrador (pestaña "Matrículas" de `V-16`),
 *   con filtros; "Ver grupo" y, en las activas, "Cambiar de grupo" y "Retirar".
 */
export type MatriculaTableActions = 'actuales' | 'historial' | 'admin';

/** Los periodos del filtro: los más recientes primero, como los ordena la API. */
const PERIODOS_FILTER = { pageSize: 100 } as const;

/**
 * La lista de matrículas de un estudiante (RFF-32, RFF-35): las actuales o el historial de `V-31`, y
 * la pestaña "Matrículas" de `V-16` (decisión 1 de SPEC-15-matricula). Sin `estudianteId`, las del
 * estudiante de la sesión (`GET /me/matriculas`); con él, las de ese estudiante
 * (`GET /estudiantes/{id}/matriculas`). Los filtros y la página llegan de la URL de la vista que la
 * contiene, y la lista navega conservando los demás parámetros (como `pestana`): no sabe en qué ruta
 * está.
 */
@Component({
  selector: 'sm-matricula-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ColumnTemplate,
    ContentState,
    ContentTemplate,
    FilterBar,
    MatAnchor,
    MatFormField,
    MatIcon,
    MatIconButton,
    MatLabel,
    MatMenu,
    MatMenuContent,
    MatMenuItem,
    MatMenuTrigger,
    MatOption,
    MatSelect,
    MatTooltip,
    PaginatedList,
    PeriodoSelect,
    RouterLink,
    SmDatePipe,
    SmLabelPipe,
    StatusBadge,
  ],
  templateUrl: './matricula-table.html',
  styleUrl: './matricula-table.scss',
})
export class MatriculaTable {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly withdrawAction = inject(WithdrawAction);
  private readonly changeGrupoAction = inject(ChangeGrupoAction);

  /** El estudiante; sin él, el de la sesión. */
  readonly estudianteId = input<number | null>(null);
  readonly actions = input.required<MatriculaTableActions>();
  /** El nombre del estudiante (sin apellidos), para "¿Retirar a María Fernanda…?" en `'admin'`. */
  readonly estudianteNombre = input<string>();
  /**
   * El periodo vigente, que la vista ya pidió: las actuales son sus matrículas activas, y el filtro
   * del historial lo marca "(vigente)". `null` si no hay; `undefined` mientras se averigua.
   */
  readonly vigente = input<PeriodoResponse | null | undefined>(undefined);
  /** La matrícula recién registrada, con la marca "Nueva" (supuesto 5 de SPEC-15-matricula). */
  readonly nuevaId = input<number | null>(null);
  // Los parámetros de la URL de la vista, que la vista recibe y pasa tal cual.
  readonly search = input<string>();
  readonly periodoId = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly estados = ESTADOS_MATRICULA;

  protected readonly actuales = computed(() => this.actions() === 'actuales');
  protected readonly admin = computed(() => this.actions() === 'admin');

  protected readonly selection = computed(() =>
    toMatriculaSelection({
      search: this.search(),
      periodoId: this.periodoId(),
      estado: this.estado(),
      page: this.page(),
      pageSize: this.pageSize(),
    }),
  );

  /** Las actuales esperan al vigente; sin él, no piden nada (la vista muestra su aviso). */
  private readonly filters = computed<MatriculasFilters | undefined>(
    () => {
      if (!this.actuales()) return this.selection();
      const vigente = this.vigente();
      return vigente ? toActualesFilters(vigente.id, { page: this.page(), pageSize: this.pageSize() }) : undefined;
    },
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  // Las dos fuentes: solo pide la que corresponde.
  private readonly mine = inject(MeApi).matriculasResource(() =>
    this.estudianteId() === null ? this.filters() : undefined,
  );
  private readonly ofEstudiante = inject(EstudiantesApi).matriculasResource(this.estudianteId, () =>
    this.estudianteId() === null ? undefined : this.filters(),
  );
  protected readonly matriculas = computed(() => (this.estudianteId() === null ? this.mine : this.ofEstudiante));

  /** Los periodos del filtro, solo en el historial. */
  protected readonly periodos = inject(PeriodosApi).listResource(() => (this.actuales() ? undefined : PERIODOS_FILTER));

  protected readonly vigenteId = computed(() => this.vigente()?.id ?? null);
  protected readonly periodoValue = computed<PeriodoValue>(() => this.selection().periodoId ?? TODOS_PERIODOS);
  protected readonly filtered = computed(() => !this.actuales() && isFiltered(this.selection()));

  /** Vuelve a pedir la lista, después de retirarse o cambiar de grupo. */
  reload(): void {
    this.matriculas().reload();
  }

  /** "Cambiar de grupo" (RFF-34, `V-33`): con éxito, la lista se recarga. */
  protected async changeGrupo(matricula: MatriculaResponse): Promise<void> {
    if (await this.changeGrupoAction.change(matricula)) this.reload();
  }

  /**
   * "Retirarme" (RFF-33) o, del administrador, "Retirar" (en el contexto de `V-16`, sin la fecha
   * límite ni el estado del grupo): con éxito, la lista se recarga.
   */
  protected async withdraw(matricula: MatriculaResponse): Promise<void> {
    const done = this.admin()
      ? await this.withdrawAction.withdraw(
          { ...matricula, estudianteNombre: this.estudianteNombre() ?? matricula.estudianteNombre },
          'estudiante-admin',
        )
      : await this.withdrawAction.withdraw(matricula, 'estudiante');
    if (done) this.reload();
  }

  protected applySearch(search: string): void {
    this.applyFilter({ search });
  }

  protected applyPeriodo(periodo: number | typeof TODOS_PERIODOS): void {
    this.applyFilter({ periodoId: periodo === TODOS_PERIODOS ? undefined : periodo });
  }

  protected applyEstado(estado: EstadoMatricula | undefined): void {
    this.applyFilter({ estado });
  }

  /** Quita los filtros y conserva el tamaño de página. */
  protected clearFilters(): void {
    this.navigate({ page: 1, pageSize: this.selection().pageSize });
  }

  /** Cambiar de página o de tamaño conserva los filtros (RUI-10). */
  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.selection(), page, pageSize });
  }

  private applyFilter(change: Partial<MatriculaSelection>): void {
    this.navigate({ ...this.selection(), ...change, page: 1 });
  }

  private navigate(selection: MatriculaSelection): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toMatriculaQueryParams(selection),
      queryParamsHandling: 'merge',
    });
  }
}

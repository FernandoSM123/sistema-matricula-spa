import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CursosApi } from '../../../api/cursos-api';
import type { CursoResponse, NivelCurso } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { SmCurrencyPipe } from '../../../shared/formatting/currency-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { CursoListFilters, NIVELES, toCursoFilters, toCursoQueryParams } from './curso-params';

/**
 * `V-20` Cursos (RFF-18), para todos con sesión. El administrador ve además "Registrar curso",
 * "Incluir inactivos" y la columna Estado; estudiante y profesor, solo los activos y sin acciones.
 * El estado del listado vive en la URL y llega como `input()` (§3.4).
 */
@Component({
  selector: 'sm-curso-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ColumnTemplate,
    ContentState,
    ContentTemplate,
    FilterBar,
    MatAnchor,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    PaginatedList,
    RouterLink,
    SmCurrencyPipe,
    SmLabelPipe,
    StatusBadge,
  ],
  templateUrl: './curso-list.html',
  styleUrl: './curso-list.scss',
})
export class CursoList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(SessionService);

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly search = input<string>();
  readonly nivel = input<string>();
  readonly incluirInactivos = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');

  protected readonly filters = computed(() =>
    toCursoFilters(
      {
        search: this.search(),
        nivel: this.nivel(),
        incluirInactivos: this.incluirInactivos(),
        page: this.page(),
        pageSize: this.pageSize(),
      },
      this.isAdmin(),
    ),
  );

  /** Hay algún filtro aplicado: "Limpiar filtros" y el vacío con filtros (RUI-11, RUI-13). */
  protected readonly filtered = computed(() => {
    const { search, nivel, incluirInactivos } = this.filters();
    return !!search || !!nivel || !!incluirInactivos;
  });
  protected readonly niveles = NIVELES;

  protected readonly cursos = inject(CursosApi).listResource(this.filters);
  protected readonly detailLink = (curso: CursoResponse) => ['/cursos', curso.id];

  protected applySearch(search: string): void {
    this.navigate({ ...this.filters(), search, page: 1 });
  }

  protected applyNivel(nivel: NivelCurso | undefined): void {
    this.navigate({ ...this.filters(), nivel, page: 1 });
  }

  protected applyInactive(incluirInactivos: boolean): void {
    this.navigate({ ...this.filters(), incluirInactivos, page: 1 });
  }

  protected clearFilters(): void {
    this.navigate({ ...this.filters(), search: undefined, nivel: undefined, incluirInactivos: undefined, page: 1 });
  }

  /** Cambiar de página o de tamaño conserva los filtros (RUI-10). */
  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.filters(), page, pageSize });
  }

  private navigate(filters: CursoListFilters): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toCursoQueryParams(filters) });
  }
}

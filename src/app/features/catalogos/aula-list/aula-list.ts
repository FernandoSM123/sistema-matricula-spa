import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor } from '@angular/material/button';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AulasApi } from '../../../api/aulas-api';
import type { AulaResponse } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { SmNumberPipe } from '../../../shared/formatting/number-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { AulaListFilters, toAulaFilters, toAulaQueryParams } from './aula-params';

/**
 * `V-25` Aulas (RFF-22), para el administrador y el profesor. El administrador ve además "Registrar
 * aula", "Incluir inactivos" y la columna Estado; el profesor, solo las activas y sin acciones. El
 * estado del listado vive en la URL y llega como `input()` (§3.4).
 */
@Component({
  selector: 'sm-aula-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ColumnTemplate,
    ContentState,
    ContentTemplate,
    FilterBar,
    MatAnchor,
    PaginatedList,
    RouterLink,
    SmNumberPipe,
    StatusBadge,
  ],
  templateUrl: './aula-list.html',
  styleUrl: './aula-list.scss',
})
export class AulaList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(SessionService);

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly search = input<string>();
  readonly incluirInactivos = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');

  protected readonly filters = computed(() =>
    toAulaFilters(
      {
        search: this.search(),
        incluirInactivos: this.incluirInactivos(),
        page: this.page(),
        pageSize: this.pageSize(),
      },
      this.isAdmin(),
    ),
  );

  /** Hay algún filtro aplicado: "Limpiar filtros" y el vacío con filtros (RUI-11, RUI-13). */
  protected readonly filtered = computed(() => {
    const { search, incluirInactivos } = this.filters();
    return !!search || !!incluirInactivos;
  });

  protected readonly aulas = inject(AulasApi).listResource(this.filters);
  protected readonly detailLink = (aula: AulaResponse) => ['/aulas', aula.id];

  protected applySearch(search: string): void {
    this.navigate({ ...this.filters(), search, page: 1 });
  }

  protected applyInactive(incluirInactivos: boolean): void {
    this.navigate({ ...this.filters(), incluirInactivos, page: 1 });
  }

  protected clearFilters(): void {
    this.navigate({ ...this.filters(), search: undefined, incluirInactivos: undefined, page: 1 });
  }

  /** Cambiar de página o de tamaño conserva los filtros (RUI-10). */
  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.filters(), page, pageSize });
  }

  private navigate(filters: AulaListFilters): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toAulaQueryParams(filters) });
  }
}

import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import type { Modalidad } from '../../../api/models';
import { OfertaApi } from '../../../api/oferta-api';
import { PeriodosApi } from '../../../api/periodos-api';
import { SessionService } from '../../../core/session/session-service';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { SmSchedulePipe } from '../../../shared/formatting/schedule-pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { MODALIDADES, OfertaListFilters, toOfertaFilters, toQueryParams } from './oferta-params';

/**
 * `V-01` Oferta académica (RFF-07): los grupos `Abierto` del periodo vigente, para todos los roles,
 * incluido el visitante. El estado del listado vive en la URL y llega como `input()` (§3.4): aplicar
 * un filtro o cambiar de página es navegar a `/oferta` con otros parámetros (RUI-11).
 */
@Component({
  selector: 'sm-oferta-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Banner,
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
    SmDatePipe,
    SmLabelPipe,
    SmSchedulePipe,
    StatusBadge,
  ],
  templateUrl: './oferta-list.html',
  styleUrl: './oferta-list.scss',
})
export class OfertaList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(SessionService);

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly search = input<string>();
  readonly modalidad = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();
  /** `sesion-cerrada` después de cerrar sesión (RFF-04). */
  readonly aviso = input<string>();

  protected readonly filters = computed(() =>
    toOfertaFilters({
      search: this.search(),
      modalidad: this.modalidad(),
      page: this.page(),
      pageSize: this.pageSize(),
    }),
  );

  /** Hay búsqueda o modalidad: "Limpiar filtros" y el vacío con filtros (RUI-11, RUI-13). */
  protected readonly filtered = computed(() => !!this.filters().search || !!this.filters().modalidad);
  protected readonly modalidades = MODALIDADES;

  /**
   * Sin sesión (o con la sesión terminada): las acciones del visitante (RFF-07). Las acciones del
   * estudiante ("Matricular", "Ya matriculado") las agrega `matricula` (decisión 2 del mapa).
   */
  protected readonly visitor = computed(() => !this.session.isActive());
  /** "Inicie sesión para matricular" vuelve a la oferta con sus filtros, sin el aviso (§2.5). */
  protected readonly loginParams = computed(() => ({
    volver: this.router.serializeUrl(
      this.router.createUrlTree(['/oferta'], { queryParams: toQueryParams(this.filters()) }),
    ),
  }));
  protected readonly loggedOut = computed(() => this.aviso() === 'sesion-cerrada');

  protected readonly oferta = inject(OfertaApi).listResource(this.filters);
  /** Sin periodo vigente responde `404`: la barra no se muestra (RFF-07, supuesto 2, decisión 1). */
  protected readonly periodo = inject(PeriodosApi).vigenteResource();

  /** "Cerrar" quita el aviso de la dirección, sin dejarlo en el historial (supuesto 5). */
  protected closeNotice(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { aviso: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected applySearch(search: string): void {
    this.navigate({ ...this.filters(), search, page: 1 });
  }

  protected applyModalidad(modalidad: Modalidad | undefined): void {
    this.navigate({ ...this.filters(), modalidad, page: 1 });
  }

  protected clearFilters(): void {
    this.navigate({ ...this.filters(), search: undefined, modalidad: undefined, page: 1 });
  }

  /** Cambiar de página o de tamaño conserva los filtros (RUI-10). */
  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.filters(), page, pageSize });
  }

  /** Sin `queryParamsHandling`: los parámetros que no son del listado (como `aviso`) se quitan. */
  private navigate(filters: OfertaListFilters): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toQueryParams(filters) });
  }
}

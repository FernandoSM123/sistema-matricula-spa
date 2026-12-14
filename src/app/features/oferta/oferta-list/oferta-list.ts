import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MeApi } from '../../../api/me-api';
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
import { EnrollButton } from '../../matricula';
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
    EnrollButton,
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

  /** Sin sesión (o con la sesión terminada): las acciones del visitante (RFF-07). */
  protected readonly visitor = computed(() => !this.session.isActive());
  /** El estudiante: "Matricular" o "Ya matriculado" en cada grupo (RFF-30, `EnrollButton` de `matricula`). */
  protected readonly estudiante = computed(() => !this.visitor() && this.session.rol() === 'Estudiante');
  /** "Inicie sesión para matricular" vuelve a la oferta con sus filtros, sin el aviso (§2.5). */
  protected readonly loginParams = computed(() => ({
    volver: this.router.serializeUrl(
      this.router.createUrlTree(['/oferta'], { queryParams: toQueryParams(this.filters()) }),
    ),
  }));
  /**
   * El aviso del cierre de sesión (RFF-04). En una cuenta de demostración la API cierra solo esa sesión
   * (RN-52, SPEC-20-modo-demo), así que no dice "en todos sus dispositivos".
   */
  protected readonly loggedOutNotice = computed(() => {
    switch (this.aviso()) {
      case 'sesion-cerrada':
        return 'Cerró sesión. La sesión se cerró en todos sus dispositivos.';
      case 'sesion-cerrada-demo':
        return 'Cerró sesión.';
      default:
        return null;
    }
  });

  protected readonly oferta = inject(OfertaApi).listResource(this.filters);
  /** Sin periodo vigente responde `404`: la barra no se muestra (RFF-07, supuesto 2, decisión 1). */
  protected readonly periodo = inject(PeriodosApi).vigenteResource();

  /**
   * Las matrículas activas del estudiante en el periodo vigente, para "Ya matriculado" (supuesto 6 de
   * SPEC-15-matricula): una sola petición, con hasta 100.
   */
  private readonly matriculasActivas = inject(MeApi).matriculasResource(() =>
    this.estudiante() && this.periodo.hasValue()
      ? { estado: 'Activa', periodoId: this.periodo.value().id, pageSize: 100 }
      : undefined,
  );

  /** Los grupos con matrícula activa; `null` mientras no se saben (o si no se pudieron pedir). */
  /** Las matrículas activas; `null` mientras no se saben. */
  protected readonly activas = computed(() =>
    this.matriculasActivas.hasValue() ? this.matriculasActivas.value().items : null,
  );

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

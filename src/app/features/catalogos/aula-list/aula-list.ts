import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AulasApi } from '../../../api/aulas-api';
import type { AulaResponse, EstadoFilter } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { SmNumberPipe } from '../../../shared/formatting/number-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { AulaActionResult, AulaActions } from '../aula-actions';
import { AulaListFilters, toAulaFilters, toAulaQueryParams } from './aula-params';

/**
 * `V-25` Aulas (RFF-22), para el administrador y el profesor. El administrador ve además "Registrar
 * aula", el selector "Estado" y la columna Estado; el profesor, solo las activas y sin acciones. El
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
    MatIcon,
    MatIconButton,
    MatMenu,
    MatMenuContent,
    MatMenuItem,
    MatMenuTrigger,
    MatTooltip,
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
  private readonly actions = inject(AulaActions);

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly search = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');

  protected readonly filters = computed(() =>
    toAulaFilters(
      {
        search: this.search(),
        estado: this.estado(),
        page: this.page(),
        pageSize: this.pageSize(),
      },
      this.isAdmin(),
    ),
  );

  /** Hay algún filtro aplicado: "Limpiar filtros" y el vacío con filtros (RUI-11, RUI-13). */
  protected readonly filtered = computed(() => {
    const { search, estado } = this.filters();
    return !!search || !!estado;
  });

  protected readonly aulas = inject(AulasApi).listResource(this.filters);

  protected applySearch(search: string): void {
    this.navigate({ ...this.filters(), search, page: 1 });
  }

  /** Activos llega como `undefined`: es el valor por defecto y sale de la URL (RN-41). */
  protected applyEstado(estado: EstadoFilter | undefined): void {
    this.navigate({ ...this.filters(), estado, page: 1 });
  }

  protected clearFilters(): void {
    this.navigate({ ...this.filters(), search: undefined, estado: undefined, page: 1 });
  }

  /** Cambiar de página o de tamaño conserva los filtros (RUI-10). */
  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.filters(), page, pageSize });
  }

  // Las acciones de cada fila, del administrador (RUI-07): las mismas confirmaciones que el detalle.
  protected async deactivate(aula: AulaResponse): Promise<void> {
    this.after(aula, await this.actions.deactivate(aula));
  }

  protected async reactivate(aula: AulaResponse): Promise<void> {
    this.after(aula, await this.actions.reactivate(aula));
  }

  protected async remove(aula: AulaResponse): Promise<void> {
    this.after(aula, await this.actions.remove(aula));
  }

  /** Después de una acción: recarga la página, o abre el detalle en su ocupación ("Ver la ocupación", RN-37). */
  private after(aula: AulaResponse, result: AulaActionResult): void {
    if (result === 'showOcupacion') void this.router.navigate(['/aulas', aula.id], { fragment: 'ocupacion' });
    else if (result !== null) this.aulas.reload();
  }

  private navigate(filters: AulaListFilters): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toAulaQueryParams(filters) });
  }
}

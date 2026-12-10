import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { PeriodoResponse } from '../../../api/models';
import { PeriodosApi } from '../../../api/periodos-api';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { ConfirmService } from '../../../shared/ui/confirm-service';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { NotificationService } from '../../../shared/ui/notification-service';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { PeriodoListFilters, toPeriodoFilters, toPeriodoQueryParams } from './periodo-params';

/** Lo que `V-24` pasa en el estado de la navegación al registrar un periodo (supuesto 7). */
export interface PeriodoListState {
  nuevo?: number;
}

/**
 * `V-23` Periodos (RFF-21), del administrador: los periodos de los más recientes a los más antiguos,
 * con "Vigente" en el de hoy y "Nuevo" en el recién registrado (supuesto 7 de SPEC-11-catalogos). Cada
 * fila lleva Editar, "Ver grupos" (`/grupos?periodoId=`, decisión 2) y Eliminar. No hay detalle: el
 * nombre no es un enlace. El estado del listado vive en la URL (§3.4).
 */
@Component({
  selector: 'sm-periodo-list',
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
    SmDatePipe,
    StatusBadge,
  ],
  templateUrl: './periodo-list.html',
  styleUrl: './periodo-list.scss',
})
export class PeriodoList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly periodosApi = inject(PeriodosApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);

  /**
   * El periodo recién registrado, del estado de la navegación que abrió la vista. No está en la URL:
   * desaparece al recargar o al cambiar de página (supuesto 7).
   */
  protected readonly nuevoId = (this.router.currentNavigation()?.extras.state as PeriodoListState | undefined)?.nuevo;

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly search = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly filters = computed(() =>
    toPeriodoFilters({ search: this.search(), page: this.page(), pageSize: this.pageSize() }),
  );
  protected readonly filtered = computed(() => !!this.filters().search);

  protected readonly periodos = this.periodosApi.listResource(this.filters);
  private readonly vigente = this.periodosApi.vigenteResource();

  /** El id del vigente; ninguno sin vigente (`404`) o mientras carga. */
  protected readonly vigenteId = computed(() => (this.vigente.hasValue() ? this.vigente.value().id : null));

  protected applySearch(search: string): void {
    this.navigate({ ...this.filters(), search, page: 1 });
  }

  protected clearFilters(): void {
    this.navigate({ ...this.filters(), search: undefined, page: 1 });
  }

  /** Cambiar de página o de tamaño conserva la búsqueda (RUI-10). */
  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.filters(), page, pageSize });
  }

  protected async remove(periodo: PeriodoResponse): Promise<void> {
    const done = await this.confirmService.confirm({
      title: `¿Eliminar el periodo ${periodo.nombre}?`,
      message: 'Solo es posible si el periodo no tiene grupos.',
      action: 'Eliminar periodo',
      running: 'Eliminando…',
      irreversible: true,
      // RN-34: la ventana muestra el mensaje; un periodo no se desactiva.
      run: () => firstValueFrom(this.periodosApi.delete(periodo.id), { defaultValue: undefined }),
    });
    if (!done) return;
    this.notifications.success('Periodo eliminado');
    this.periodos.reload();
  }

  private navigate(filters: PeriodoListFilters): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toPeriodoQueryParams(filters) });
  }
}

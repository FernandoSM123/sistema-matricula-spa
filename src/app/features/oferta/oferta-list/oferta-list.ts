import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { OfertaApi } from '../../../api/oferta-api';
import { PeriodosApi } from '../../../api/periodos-api';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { SmSchedulePipe } from '../../../shared/formatting/schedule-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { ColumnTemplate, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { toOfertaFilters } from './oferta-params';

/**
 * `V-01` Oferta académica (RFF-07): los grupos `Abierto` del periodo vigente, para todos los roles,
 * incluido el visitante. El estado del listado vive en la URL y llega como `input()` (§3.4).
 */
@Component({
  selector: 'sm-oferta-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ColumnTemplate,
    ContentState,
    ContentTemplate,
    PaginatedList,
    SmDatePipe,
    SmLabelPipe,
    SmSchedulePipe,
    StatusBadge,
  ],
  templateUrl: './oferta-list.html',
  styleUrl: './oferta-list.scss',
})
export class OfertaList {
  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly search = input<string>();
  readonly modalidad = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly filters = computed(() =>
    toOfertaFilters({
      search: this.search(),
      modalidad: this.modalidad(),
      page: this.page(),
      pageSize: this.pageSize(),
    }),
  );

  protected readonly oferta = inject(OfertaApi).listResource(this.filters);
  /** Sin periodo vigente responde `404`: la barra no se muestra (RFF-07, supuesto 2, decisión 1). */
  protected readonly periodo = inject(PeriodosApi).vigenteResource();
}

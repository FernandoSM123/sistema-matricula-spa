import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GruposApi } from '../../../api/grupos-api';
import type { EstadoGrupo, EstadoMatricula, EstudianteGrupoResponse } from '../../../api/models';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { WithdrawAction } from '../withdraw-action';
import {
  ESTADOS_INSCRITO,
  InscritosSelection,
  toInscritosFilters,
  toInscritosQueryParams,
  toInscritosSelection,
} from './inscritos-params';

/**
 * La sección "Estudiantes inscritos" de `V-30` (RFF-38), para el administrador y el profesor del
 * grupo: `GET /grupos/{id}/estudiantes`, con búsqueda y "Activas" o "Retiradas" (supuesto 7). Con
 * "Retiradas", la columna Retiro. El administrador tiene "Ver estudiante" (`V-16`) y, en las
 * activas, "Retirar" (`WithdrawAction` en el contexto de `V-30`); al retirar, avisa por `withdrawn`
 * para que el detalle actualice sus cupos. Los filtros y la página van en la URL del detalle.
 */
@Component({
  selector: 'sm-grupo-inscritos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ColumnTemplate,
    ContentState,
    ContentTemplate,
    FilterBar,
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
    RouterLink,
    SmDatePipe,
    SmLabelPipe,
  ],
  templateUrl: './grupo-inscritos.html',
  styleUrl: './grupo-inscritos.scss',
})
export class GrupoInscritos {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly withdrawAction = inject(WithdrawAction);

  readonly grupoId = input.required<number>();
  /** El NRC, para la confirmación de "Retirar". */
  readonly nrc = input.required<string>();
  /** El estado del grupo: en uno `Cancelado`, el vacío de las activas lo explica. */
  readonly estadoGrupo = input.required<EstadoGrupo>();
  readonly isAdmin = input(false);
  // Los parámetros de la URL del detalle, que `GrupoDetail` recibe y pasa tal cual.
  readonly search = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  /** Se retiró una matrícula: el detalle recarga el grupo, por sus cupos. */
  readonly withdrawn = output<void>();

  protected readonly estados = ESTADOS_INSCRITO;

  protected readonly selection = computed(() =>
    toInscritosSelection({
      search: this.search(),
      estado: this.estado(),
      page: this.page(),
      pageSize: this.pageSize(),
    }),
  );

  protected readonly inscritos = inject(GruposApi).estudiantesResource(this.grupoId, () =>
    toInscritosFilters(this.selection()),
  );

  protected readonly retiradas = computed(() => this.selection().estado === 'Retirada');
  /** Solo la búsqueda cuenta como filtro: "Activas" y "Retiradas" tienen su propio vacío. */
  protected readonly filtered = computed(() => this.selection().search !== undefined);

  /** Vuelve a pedir la lista, por ejemplo después de cambiar el estado del grupo. */
  reload(): void {
    this.inscritos.reload();
  }

  protected async withdraw(inscrito: EstudianteGrupoResponse): Promise<void> {
    const target = {
      id: inscrito.matriculaId,
      nrc: this.nrc(),
      estudianteNombre: `${inscrito.nombre} ${inscrito.apellidos}`,
    };
    if (await this.withdrawAction.withdraw(target, 'grupo-admin')) {
      this.reload();
      this.withdrawn.emit();
    }
  }

  protected applySearch(search: string): void {
    this.navigate({ ...this.selection(), search: search || undefined, page: 1 });
  }

  protected applyEstado(estado: EstadoMatricula): void {
    this.navigate({ ...this.selection(), estado, page: 1 });
  }

  /** Quita la búsqueda; conserva "Activas" o "Retiradas" y el tamaño de página. */
  protected clearFilters(): void {
    const { estado, pageSize } = this.selection();
    this.navigate({ estado, page: 1, pageSize });
  }

  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.selection(), page, pageSize });
  }

  private navigate(selection: InscritosSelection): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toInscritosQueryParams(selection),
      queryParamsHandling: 'merge',
    });
  }
}

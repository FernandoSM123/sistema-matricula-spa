import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CursosApi } from '../../../api/cursos-api';
import type { CursoResponse, EstadoFilter, NivelCurso } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { SmCurrencyPipe } from '../../../shared/formatting/currency-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { CursoActionResult, CursoActions } from '../curso-actions';
import { CursoListFilters, NIVELES, toCursoFilters, toCursoQueryParams } from './curso-params';

/**
 * `V-20` Cursos (RFF-18), para todos con sesión. El administrador ve además "Registrar curso",
 * el selector "Estado" y la columna Estado; estudiante y profesor, solo los activos y sin acciones.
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
    MatIcon,
    MatIconButton,
    MatMenu,
    MatMenuContent,
    MatMenuItem,
    MatMenuTrigger,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    MatTooltip,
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
  private readonly actions = inject(CursoActions);

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly search = input<string>();
  readonly nivel = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');

  protected readonly filters = computed(() =>
    toCursoFilters(
      {
        search: this.search(),
        nivel: this.nivel(),
        estado: this.estado(),
        page: this.page(),
        pageSize: this.pageSize(),
      },
      this.isAdmin(),
    ),
  );

  /** Hay algún filtro aplicado: "Limpiar filtros" y el vacío con filtros (RUI-11, RUI-13). */
  protected readonly filtered = computed(() => {
    const { search, nivel, estado } = this.filters();
    return !!search || !!nivel || !!estado;
  });
  protected readonly niveles = NIVELES;

  protected readonly cursos = inject(CursosApi).listResource(this.filters);

  protected applySearch(search: string): void {
    this.navigate({ ...this.filters(), search, page: 1 });
  }

  protected applyNivel(nivel: NivelCurso | undefined): void {
    this.navigate({ ...this.filters(), nivel, page: 1 });
  }

  /** Activos llega como `undefined`: es el valor por defecto y sale de la URL (RN-41). */
  protected applyEstado(estado: EstadoFilter | undefined): void {
    this.navigate({ ...this.filters(), estado, page: 1 });
  }

  protected clearFilters(): void {
    this.navigate({ ...this.filters(), search: undefined, nivel: undefined, estado: undefined, page: 1 });
  }

  /** Cambiar de página o de tamaño conserva los filtros (RUI-10). */
  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.filters(), page, pageSize });
  }

  // Las acciones de cada fila, del administrador (RUI-07): las mismas confirmaciones que el detalle.
  protected async deactivate(curso: CursoResponse): Promise<void> {
    await this.after(curso, await this.actions.deactivate(curso));
  }

  protected async reactivate(curso: CursoResponse): Promise<void> {
    await this.after(curso, await this.actions.reactivate(curso));
  }

  protected async remove(curso: CursoResponse): Promise<void> {
    await this.after(curso, await this.actions.remove(curso));
  }

  /** Después de una acción: recarga la página, o abre el detalle en sus grupos ("Ver sus grupos", RN-37). */
  private async after(curso: CursoResponse, result: CursoActionResult): Promise<void> {
    if (result === 'changed' || result === 'removed') this.cursos.reload();
    else if (result === 'showGroups') await this.router.navigate(['/cursos', curso.id], { fragment: 'grupos' });
  }

  private navigate(filters: CursoListFilters): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toCursoQueryParams(filters) });
  }
}

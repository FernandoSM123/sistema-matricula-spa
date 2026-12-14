import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EstudiantesApi } from '../../../api/estudiantes-api';
import type { EstadoFilter, EstudianteResponse } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { EstudianteActionResult, EstudianteActions } from '../estudiante-actions';
import { nombreCompleto } from '../persona-name';
import { proteccionMarca } from '../protected-note';
import { PersonaListFilters, toPersonaFilters, toPersonaQueryParams } from '../persona-params';

/**
 * `V-14` Estudiantes (RFF-11), solo para el administrador: búsqueda, el selector "Estado", la tabla
 * y el menú de acciones de cada fila (§6.2). El estado del listado vive en la URL y llega como
 * `input()` (§3.4). El orden de las filas lo da la API.
 */
@Component({
  selector: 'sm-estudiante-list',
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
    StatusBadge,
  ],
  templateUrl: './estudiante-list.html',
  styleUrl: './estudiante-list.scss',
})
export class EstudianteList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly actions = inject(EstudianteActions);
  private readonly session = inject(SessionService);

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly search = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly nombreCompleto = nombreCompleto;

  /** Una cuenta protegida lleva su marca y no ofrece las acciones de cuenta (RN-53, decisión 2 de SPEC-20-modo-demo). */
  protected readonly proteccionMarca = proteccionMarca;
  protected canChange(estudiante: EstudianteResponse): boolean {
    return this.session.canChange(estudiante);
  }

  protected readonly filters = computed(() =>
    toPersonaFilters({
      search: this.search(),
      estado: this.estado(),
      page: this.page(),
      pageSize: this.pageSize(),
    }),
  );

  /** Hay algún filtro aplicado: "Limpiar filtros" y el vacío con filtros (RUI-11, RUI-13). */
  protected readonly filtered = computed(() => {
    const { search, estado } = this.filters();
    return !!search || !!estado;
  });

  protected readonly estudiantes = inject(EstudiantesApi).listResource(this.filters);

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

  // Las acciones de cada fila (RUI-07): las mismas confirmaciones que el detalle.
  protected async resend(estudiante: EstudianteResponse): Promise<void> {
    this.after(await this.actions.resendTemporaryPassword(estudiante));
  }

  /** Con "Ver sus matrículas" (`409 RN-36`), abre `V-16` en la pestaña "Matrículas". */
  protected async deactivate(estudiante: EstudianteResponse): Promise<void> {
    const result = await this.actions.deactivate(estudiante);
    if (result === 'showMatriculas') {
      await this.router.navigate(['/estudiantes', estudiante.id], { queryParams: { pestana: 'matriculas' } });
    } else this.after(result);
  }

  protected async reactivate(estudiante: EstudianteResponse): Promise<void> {
    this.after(await this.actions.reactivate(estudiante));
  }

  protected async remove(estudiante: EstudianteResponse): Promise<void> {
    this.after(await this.actions.remove(estudiante));
  }

  /** Después de una acción: recarga la página. */
  private after(result: EstudianteActionResult): void {
    if (result === 'changed' || result === 'removed') this.estudiantes.reload();
  }

  private navigate(filters: PersonaListFilters): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toPersonaQueryParams(filters) });
  }
}

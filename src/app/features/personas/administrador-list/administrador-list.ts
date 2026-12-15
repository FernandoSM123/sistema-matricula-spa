import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdministradoresApi } from '../../../api/administradores-api';
import type { AdministradorResponse, EstadoFilter } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { AdministradorActionResult, AdministradorActions } from '../administrador-actions';
import { nombreCompleto } from '../persona-name';
import { proteccionMarca } from '../protected-note';
import { PersonaListFilters, toPersonaFilters, toPersonaQueryParams } from '../persona-params';

/**
 * `V-11` Administradores (RFF-11), solo para el administrador: como `V-14`, con la marca "Usted" en
 * la fila propia y sin Eliminar (RN-35). Sin el vacío sin filtros: siempre hay al menos un
 * administrador activo, el de la sesión (RN-30). El estado del listado vive en la URL y llega como
 * `input()` (§3.4). El orden de las filas lo da la API.
 */
@Component({
  selector: 'sm-administrador-list',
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
  templateUrl: './administrador-list.html',
  styleUrl: './administrador-list.scss',
})
export class AdministradorList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly actions = inject(AdministradorActions);
  private readonly session = inject(SessionService);

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly search = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly nombreCompleto = nombreCompleto;

  /** La fila del administrador de la sesión lleva "Usted" (decisión 1). */
  protected isSelf(administrador: AdministradorResponse): boolean {
    return this.session.isSelf(administrador.usuarioId);
  }

  /** Las cuentas protegidas llevan su marca y no ofrecen las acciones de cuenta (RN-53, decisión 2 de SPEC-20-modo-demo). */
  protected readonly proteccionMarca = proteccionMarca;
  protected canChange(administrador: AdministradorResponse): boolean {
    return this.session.canChange(administrador);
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

  protected readonly administradores = inject(AdministradoresApi).listResource(this.filters);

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
  protected async resend(administrador: AdministradorResponse): Promise<void> {
    this.after(await this.actions.resendTemporaryPassword(administrador));
  }

  protected async deactivate(administrador: AdministradorResponse): Promise<void> {
    this.after(await this.actions.deactivate(administrador));
  }

  protected async reactivate(administrador: AdministradorResponse): Promise<void> {
    this.after(await this.actions.reactivate(administrador));
  }

  /** Después de una acción: recarga la página; si se desactivó a sí mismo, la sesión ya terminó. */
  private after(result: AdministradorActionResult): void {
    if (result === 'changed') this.administradores.reload();
  }

  private navigate(filters: PersonaListFilters): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toPersonaQueryParams(filters) });
  }
}

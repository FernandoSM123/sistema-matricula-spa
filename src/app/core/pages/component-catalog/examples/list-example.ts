import { ChangeDetectionStrategy, Component, computed, inject, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import type { EstadoFilter } from '../../../../api/models';
import type { Page } from '../../../../api/pagination';
import { ConfirmService } from '../../../../shared/ui/confirm-service';
import { ContentState, ContentTemplate } from '../../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../../shared/ui/filter-bar/filter-bar';
import {
  ColumnTemplate,
  DEFAULT_PAGE_SIZE,
  PAGE_SIZES,
  PageChange,
  PaginatedList,
} from '../../../../shared/ui/paginated-list/paginated-list';
import { toEstado } from '../../../../shared/ui/paginated-list/list-query';
import { NotificationService } from '../../../../shared/ui/notification-service';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';

interface Estudiante {
  id: number;
  cedula: string;
  nombre: string;
  correo: string;
  telefono: string;
  activo: boolean;
}

const NOMBRES = ['María Fernanda', 'José Pablo', 'Valeria', 'Andrés', 'Luis Diego', 'Daniela', 'Sofía', 'Mauricio'];
const APELLIDOS = ['Quesada Rojas', 'Araya Brenes', 'Chaves Mora', 'Salazar Ulate', 'Navarro Pérez', 'Solís Vega'];

/** 46 estudiantes de ejemplo; uno de cada siete, inactivo. */
const ESTUDIANTES: readonly Estudiante[] = Array.from({ length: 46 }, (_, i) => {
  const nombre = `${NOMBRES[i % NOMBRES.length]} ${APELLIDOS[i % APELLIDOS.length]}`;
  return {
    id: i + 1,
    cedula: `${(i % 7) + 1}-${String(1000 + i * 37).padStart(4, '0')}-${String(100 + i * 13)
      .slice(-4)
      .padStart(4, '0')}`,
    nombre,
    correo: `${nombre.split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')}.${i + 1}@correo.test`,
    telefono: `8${String(100 + i).padStart(3, '0')}-${String(4000 + i * 11).slice(-4)}`,
    activo: i % 7 !== 3,
  };
});

/** Los parámetros del listado, como en la URL y en la API (§3.4). */
interface Filters {
  search: string;
  page: number;
  pageSize: number;
  /** Sin él, Activos (RN-41). */
  estado?: EstadoFilter;
}

function toFilters(params: Record<string, string | undefined>): Filters {
  const page = Number(params['page']);
  const pageSize = Number(params['pageSize']);
  return {
    search: params['search']?.trim() ?? '',
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    pageSize: (PAGE_SIZES as readonly number[]).includes(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
    estado: toEstado(params['estado']),
  };
}

/** El filtro `estado` de la API: sin él, los activos; Inactivos, solo los inactivos; Todos, todos. */
function matchesEstado(estado: EstadoFilter | undefined, activo: boolean): boolean {
  if (estado === 'Todos') return true;
  return estado === 'Inactivos' ? !activo : activo;
}

/** La búsqueda en memoria que haría la API, con 600 ms de espera. */
async function search(filters: Filters): Promise<Page<Estudiante>> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  const text = filters.search.toLocaleLowerCase('es-CR');
  const found = ESTUDIANTES.filter(
    (e) =>
      matchesEstado(filters.estado, e.activo) &&
      (text === '' || `${e.cedula} ${e.nombre} ${e.correo}`.toLocaleLowerCase('es-CR').includes(text)),
  );
  const start = (filters.page - 1) * filters.pageSize;
  return {
    items: found.slice(start, start + filters.pageSize),
    page: filters.page,
    pageSize: filters.pageSize,
    totalCount: found.length,
  };
}

/**
 * Secciones 1 y 9 del catálogo: un listado de estudiantes en memoria, armado como lo hará una vista.
 * El estado está en la URL (`?search=&page=&pageSize=&estado=`): recargar o volver atrás
 * lo conserva. Cambiar un filtro vuelve a la página 1 (§3.4).
 *
 * La última columna es "Acciones": un botón con tres puntos abre el menú con las acciones de la fila,
 * cada una con su ícono (Ver detalle, Editar, Desactivar o Reactivar y, separada, Eliminar). En el
 * ejemplo, Desactivar, Reactivar y Eliminar solo piden confirmación: los datos no cambian.
 */
@Component({
  selector: 'sm-list-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ColumnTemplate,
    ContentState,
    ContentTemplate,
    FilterBar,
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
  template: `
    <!-- Los filtros y la tabla, en una card blanca con borde, como los formularios. -->
    <div class="card">
      <sm-filter-bar
        searchPlaceholder="Nombre, cédula o correo"
        showEstado
        [search]="filters().search"
        [estado]="filters().estado"
        [filtered]="filtered()"
        (searchChange)="navigate({ search: $event })"
        (estadoChange)="navigate({ estado: $event })"
        (clear)="navigate({ search: '', estado: undefined })"
      />

      <div class="frame">
        <sm-content-state
          [resource]="estudiantes"
          [filtered]="filtered()"
          loadingLabel="Cargando estudiantes"
          (clearFilters)="navigate({ search: '', estado: undefined })"
        >
          <p smEmpty class="title">No hay estudiantes registrados.</p>
          <ng-template [smContent]="estudiantes" let-page>
            <sm-paginated-list label="Estudiantes" [page]="page" (pageChange)="changePage($event)">
              <ng-template [smColumn]="page" name="cedula" header="Cédula" let-e>{{ e.cedula }}</ng-template>
              <ng-template [smColumn]="page" name="nombre" header="Nombre" primary let-e>{{ e.nombre }}</ng-template>
              <ng-template [smColumn]="page" name="correo" header="Correo" let-e>{{ e.correo }}</ng-template>
              <ng-template [smColumn]="page" name="telefono" header="Teléfono" let-e>{{ e.telefono }}</ng-template>
              <ng-template [smColumn]="page" name="estado" header="Estado" let-e>
                <sm-status-badge kind="activo" [value]="e.activo" />
              </ng-template>
              <ng-template [smColumn]="page" name="acciones" header="Acciones" let-e>
                <button
                  mat-icon-button
                  type="button"
                  class="row-menu"
                  matTooltip="Acciones"
                  [attr.aria-label]="'Acciones de ' + e.nombre"
                  [matMenuTriggerFor]="rowMenu"
                  [matMenuTriggerData]="{ $implicit: e }"
                >
                  <mat-icon svgIcon="more" />
                </button>
              </ng-template>
            </sm-paginated-list>
          </ng-template>
        </sm-content-state>
      </div>
    </div>

    <!-- Un solo menú para todas las filas: cada botón le pasa su fila (matMenuTriggerData). -->
    <mat-menu #rowMenu="matMenu" xPosition="after">
      <ng-template matMenuContent let-e>
        <a mat-menu-item [routerLink]="detailLink(e)">
          <mat-icon svgIcon="visibility" />
          <span>Ver detalle</span>
        </a>
        <a mat-menu-item [routerLink]="editLink(e)">
          <mat-icon svgIcon="edit" />
          <span>Editar</span>
        </a>
        @if (e.activo) {
          <button mat-menu-item type="button" (click)="confirmExample('Desactivar', e)">
            <mat-icon svgIcon="deactivate" />
            <span>Desactivar</span>
          </button>
        } @else {
          <button mat-menu-item type="button" (click)="confirmExample('Reactivar', e)">
            <mat-icon svgIcon="reactivate" />
            <span>Reactivar</span>
          </button>
        }
        <button mat-menu-item type="button" class="danger" (click)="confirmExample('Eliminar', e)">
          <mat-icon svgIcon="delete" />
          <span>Eliminar</span>
        </button>
      </ng-template>
    </mat-menu>
  `,
  styles: `
    /* Como el \`form\` de los formularios: superficie blanca, borde y esquinas de 8 px. */
    .card {
      display: grid;
      gap: var(--sm-space-3);
      padding: var(--sm-space-4);
      background: var(--sm-surface);
      border: 1px solid var(--sm-secondary-active);
      border-radius: var(--sm-space-2);
    }
    /* La tabla conserva su borde dentro de la card, para separarla de los filtros. */
    .frame {
      border: 1px solid var(--sm-secondary-active);
      border-radius: var(--sm-space-1);
      overflow: hidden;
    }
    @media (max-width: 599.98px) {
      .card {
        padding: var(--sm-space-3);
      }
    }
    .title {
      margin: 0;
      font-weight: 600;
    }
    /* El botón de tres puntos, sin agrandar la fila. */
    .row-menu {
      margin-block: -8px;
    }
    /* "Eliminar" en el tono de error, como en las ventanas de confirmación. */
    .danger {
      --mat-menu-item-label-text-color: var(--sm-error-text);
      --mat-menu-item-icon-color: var(--sm-error-text);
    }
  `,
})
export class ListExample {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);

  private readonly queryParams = toSignal(this.route.queryParams, { initialValue: {} });
  protected readonly filters = computed(() => toFilters(this.queryParams()));
  protected readonly filtered = computed(() => this.filters().search !== '' || !!this.filters().estado);

  protected readonly estudiantes = resource({ params: () => this.filters(), loader: ({ params }) => search(params) });

  /** La ruta del detalle (V-16). Todavía no existe: el enlace abre "Página no encontrada". */
  protected readonly detailLink = (e: Estudiante) => ['/estudiantes', e.id];
  protected readonly editLink = (e: Estudiante) => ['/estudiantes', e.id, 'editar'];

  /** Las acciones del menú, de ejemplo: piden confirmación y avisan, sin cambiar los datos. */
  protected async confirmExample(action: 'Desactivar' | 'Reactivar' | 'Eliminar', e: Estudiante): Promise<void> {
    const done = await this.confirmService.confirm({
      title: `¿${action} a ${e.nombre}?`,
      message: 'Es un ejemplo: los datos no cambian.',
      action,
      irreversible: action === 'Eliminar',
    });
    if (done) this.notifications.success(`${action}: listo (ejemplo)`);
  }

  /** Cambiar un filtro vuelve a la página 1. Los valores por defecto no se escriben en la URL. */
  protected navigate(change: Partial<Filters>): void {
    this.write({ ...this.filters(), ...change, page: 1 });
  }

  protected changePage({ page, pageSize }: PageChange): void {
    this.write({ ...this.filters(), page, pageSize });
  }

  private write(filters: Filters): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: filters.search || null,
        page: filters.page === 1 ? null : filters.page,
        pageSize: filters.pageSize === DEFAULT_PAGE_SIZE ? null : filters.pageSize,
        estado: filters.estado ?? null,
      },
      queryParamsHandling: 'merge', // Conserva ?pestana= de la sección 11.
    });
  }
}

import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconButton } from '@angular/material/button';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatDatepicker, MatDatepickerInput, MatDatepickerToggle } from '@angular/material/datepicker';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ErroresApi } from '../../../api/errores-api';
import type { OrigenError } from '../../../api/models';
import { SmDateTimePipe } from '../../../shared/formatting/date-time-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { ClearButton } from '../../../shared/ui/clear-button/clear-button';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { DATE_RANGE_MESSAGE, fromDateOnly, toDateOnly } from '../date-filter';
import { filterErrors } from '../filter-errors';
import {
  ErrorSelection,
  hasErrorDateRangeError,
  isErrorFiltered,
  ORIGENES_ERROR,
  toErroresFilters,
  toErrorQueryParams,
  toErrorSelection,
} from './error-params';

/** Los filtros que pueden traer un mensaje del `400`, con el nombre del parámetro de la API. */
const FILTER_FIELDS = ['traceId', 'origen', 'desde', 'hasta', 'search'];

/** Un `ErrorStateMatcher` que marca el campo cuando hay un mensaje, aunque no se haya tocado. */
function matcher(hasError: () => boolean): ErrorStateMatcher {
  return { isErrorState: () => hasError() };
}

/**
 * `V-37` Errores (RFF-41): los errores inesperados de la API y los correos que no se pudieron
 * enviar, del más reciente al más antiguo, con filtros combinables en la URL (§3.4). El código de
 * error va primero, porque es lo que busca el administrador cuando alguien reporta un error. Un
 * filtro inválido (`400`, o "Desde" posterior a "Hasta") muestra su mensaje en el campo, en lugar de
 * la lista, como en `V-36`.
 */
@Component({
  selector: 'sm-error-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ClearButton,
    ColumnTemplate,
    ContentState,
    ContentTemplate,
    FilterBar,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatError,
    MatFormField,
    MatHint,
    MatIcon,
    MatIconButton,
    MatInput,
    MatLabel,
    MatMenu,
    MatMenuContent,
    MatMenuItem,
    MatMenuTrigger,
    MatOption,
    MatSelect,
    MatSuffix,
    MatTooltip,
    PaginatedList,
    ReactiveFormsModule,
    RouterLink,
    SmDateTimePipe,
    SmLabelPipe,
  ],
  templateUrl: './error-list.html',
  styleUrl: './error-list.scss',
})
export class ErrorList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly traceId = input<string>();
  readonly origen = input<string>();
  readonly desde = input<string>();
  readonly hasta = input<string>();
  readonly search = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly origenes = ORIGENES_ERROR;

  protected readonly selection = computed(() =>
    toErrorSelection({
      traceId: this.traceId(),
      origen: this.origen(),
      desde: this.desde(),
      hasta: this.hasta(),
      search: this.search(),
      page: this.page(),
      pageSize: this.pageSize(),
    }),
  );

  /** Los filtros de la consulta, comparados por valor, para no repetir la petición. */
  private readonly apiFilters = computed(() => toErroresFilters(this.selection()), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });

  protected readonly errores = inject(ErroresApi).listResource(this.apiFilters);

  protected readonly filtered = computed(() => isErrorFiltered(this.selection()));
  protected readonly rangeError = computed(() => hasErrorDateRangeError(this.selection()));

  /** Lo que la API rechazó de los filtros (`400`), o `null`. */
  protected readonly serverErrors = computed(() => filterErrors(this.errores.error(), FILTER_FIELDS));

  /** El mensaje de cada campo: el del cliente primero, después el de la API. */
  protected readonly fieldError = computed<Record<string, string | null>>(() => {
    const server = this.serverErrors()?.fields ?? {};
    return {
      traceId: server['traceId'] ?? null,
      origen: server['origen'] ?? null,
      desde: server['desde'] ?? null,
      hasta: this.rangeError() ? DATE_RANGE_MESSAGE : (server['hasta'] ?? null),
    };
  });

  /** Hay un filtro marcado: en lugar de la lista, "Corrija el filtro marcado…". */
  protected readonly invalidFilters = computed(() => this.rangeError() || this.serverErrors() !== null);

  protected readonly matchers = {
    traceId: matcher(() => this.fieldError()['traceId'] !== null),
    origen: matcher(() => this.fieldError()['origen'] !== null),
    desde: matcher(() => this.fieldError()['desde'] !== null),
    hasta: matcher(() => this.fieldError()['hasta'] !== null),
  };

  /**
   * Los controles de los filtros, sueltos, que siguen a la URL. Hacen falta para que `MatInput` y
   * `MatSelect` calculen su estado de error (con `matchers`), y para la "x" del código.
   */
  protected readonly controls = {
    traceId: new FormControl('', { nonNullable: true }),
    origen: new FormControl<OrigenError | null>(null),
    desde: new FormControl<Date | null>(null),
    hasta: new FormControl<Date | null>(null),
  };

  constructor() {
    // La URL manda: al volver atrás o limpiar los filtros, los controles toman su valor. El código
    // avisa del cambio, para que su "x" aparezca con el valor de la URL.
    effect(() => {
      const { traceId, origen, desde, hasta } = this.selection();
      const c = this.controls;
      c.traceId.setValue(traceId ?? '');
      c.origen.setValue(origen ?? null, { emitEvent: false });
      c.desde.setValue(this.dateOf(desde), { emitEvent: false });
      c.hasta.setValue(this.dateOf(hasta), { emitEvent: false });
    });
  }

  protected applySearch(search: string): void {
    this.applyFilter({ search: search || undefined });
  }

  /** El código se aplica con Enter (RUI-12), como lo escribió el usuario: la API lo normaliza. */
  protected applyTraceId(event: Event, text: string): void {
    event.preventDefault(); // Sin enviar la búsqueda de FilterBar, que está en el mismo formulario.
    const traceId = text.trim() || undefined;
    if (traceId !== this.selection().traceId) this.applyFilter({ traceId });
  }

  /** La "x" del código quita el filtro, como la de la búsqueda. */
  protected clearTraceId(): void {
    if (this.selection().traceId !== undefined) this.applyFilter({ traceId: undefined });
  }

  protected applyOrigen(origen: OrigenError | null): void {
    this.applyFilter({ origen: origen ?? undefined });
  }

  protected applyDesde(date: Date | null): void {
    this.applyFilter({ desde: toDateOnly(date) ?? undefined });
  }

  protected applyHasta(date: Date | null): void {
    this.applyFilter({ hasta: toDateOnly(date) ?? undefined });
  }

  /** Quita los filtros y conserva el tamaño de página. */
  protected clearFilters(): void {
    this.navigate({ page: 1, pageSize: this.selection().pageSize });
  }

  /** Cambiar de página o de tamaño conserva los filtros (RUI-10). */
  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.selection(), page, pageSize });
  }

  private dateOf(value: string | undefined): Date | null {
    return value === undefined ? null : fromDateOnly(value);
  }

  private applyFilter(change: Partial<ErrorSelection>): void {
    this.navigate({ ...this.selection(), ...change, page: 1 });
  }

  private navigate(selection: ErrorSelection): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toErrorQueryParams(selection) });
  }
}

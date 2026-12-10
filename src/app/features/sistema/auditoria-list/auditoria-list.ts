import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatDatepicker, MatDatepickerInput, MatDatepickerToggle } from '@angular/material/datepicker';
import {
  MatAccordion,
  MatExpansionPanel,
  MatExpansionPanelContent,
  MatExpansionPanelHeader,
} from '@angular/material/expansion';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuditoriaApi } from '../../../api/auditoria-api';
import type { AccionAuditoria, RegistroAuditoriaResponse } from '../../../api/models';
import { SmDateTimePipe } from '../../../shared/formatting/date-time-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { PAGE_SIZES } from '../../../shared/ui/paginated-list/paginated-list';
import { Banner } from '../../../shared/ui/banner/banner';
import { ClearButton } from '../../../shared/ui/clear-button/clear-button';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import type { AuditoriaListState } from '../../audit-link';
import { toId } from '../../route-id';
import { AuditChanges } from '../audit-changes/audit-changes';
import { AUDIT_ENTITIES, auditEntity, auditRecordLink } from '../audit-entities';
import { DATE_RANGE_MESSAGE, fromDateOnly, toDateOnly } from '../date-filter';
import { filterErrors } from '../filter-errors';
import { AuditNoticeKind, auditFilterNotices, isOnlyOperacion } from './audit-filter-notice';
import {
  ACCIONES_AUDITORIA,
  AuditoriaSelection,
  hasDateRangeError,
  isAuditoriaFiltered,
  toAuditoriaFilters,
  toAuditoriaQueryParams,
  toAuditoriaSelection,
} from './auditoria-params';

/** Los filtros que pueden traer un mensaje del `400`, con el nombre del parámetro de la API. */
const FILTER_FIELDS = ['entidad', 'entidadId', 'usuarioId', 'accion', 'desde', 'hasta', 'operacionId', 'search'];

/** Los caracteres de la operación que se ven en la fila; el valor completo va en el tooltip. */
const OPERACION_SHORT = 8;

/** El mensaje del id del registro que no es un número (el mismo de la API). */
const ENTIDAD_ID_MESSAGE = 'El id del registro debe ser un número mayor que 0.';

/** Un `ErrorStateMatcher` que marca el campo cuando hay un mensaje, aunque no se haya tocado. */
function matcher(hasError: () => boolean): ErrorStateMatcher {
  return { isErrorState: () => hasError() };
}

/**
 * `V-36` Auditoría (RFF-39): los cambios de datos, del más reciente al más antiguo, con filtros
 * combinables en la URL (§3.4). Es una lista de registros que se expanden, no una tabla (supuesto 4
 * de SPEC-16-sistema): cada registro lleva su tabla de cambios. Un filtro inválido (`400`, o "Desde"
 * posterior a "Hasta") muestra su mensaje en el campo, en lugar de la lista.
 */
@Component({
  selector: 'sm-auditoria-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AuditChanges,
    Banner,
    ClearButton,
    ContentState,
    ContentTemplate,
    FilterBar,
    MatAccordion,
    MatButton,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatError,
    MatExpansionPanel,
    MatExpansionPanelContent,
    MatExpansionPanelHeader,
    MatFormField,
    MatHint,
    MatIcon,
    MatInput,
    MatLabel,
    MatOption,
    MatPaginator,
    MatSelect,
    MatSuffix,
    MatTooltip,
    ReactiveFormsModule,
    RouterLink,
    SmDateTimePipe,
    SmLabelPipe,
    StatusBadge,
  ],
  templateUrl: './auditoria-list.html',
  styleUrl: './auditoria-list.scss',
})
export class AuditoriaList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly entidad = input<string>();
  readonly entidadId = input<string>();
  readonly usuarioId = input<string>();
  readonly accion = input<string>();
  readonly desde = input<string>();
  readonly hasta = input<string>();
  readonly operacionId = input<string>();
  readonly search = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly entidades = AUDIT_ENTITIES;
  protected readonly acciones = ACCIONES_AUDITORIA;
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly dateRangeMessage = DATE_RANGE_MESSAGE;

  protected readonly selection = computed(() =>
    toAuditoriaSelection({
      entidad: this.entidad(),
      entidadId: this.entidadId(),
      usuarioId: this.usuarioId(),
      accion: this.accion(),
      desde: this.desde(),
      hasta: this.hasta(),
      operacionId: this.operacionId(),
      search: this.search(),
      page: this.page(),
      pageSize: this.pageSize(),
    }),
  );

  /** Los filtros de la consulta, comparados por valor, para no repetir la petición. */
  private readonly apiFilters = computed(() => toAuditoriaFilters(this.selection()), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });

  protected readonly registros = inject(AuditoriaApi).listResource(this.apiFilters);

  /**
   * El registro y su nombre, si la vista se abrió desde un detalle (RFF-40). Se lee al crearla: el
   * aviso lo usa solo mientras la dirección sea de ese registro (supuesto 2 de SPEC-16-sistema).
   */
  private readonly auditRecord =
    (this.router.currentNavigation()?.extras.state as AuditoriaListState | undefined)?.auditRecord ?? null;

  /** Los avisos del registro, la operación y el autor filtrados, con "Quitar el filtro". */
  protected readonly notices = computed(() =>
    auditFilterNotices(
      this.selection(),
      this.auditRecord,
      this.registros.hasValue() ? this.registros.value().items : null,
    ),
  );

  /** Filtrado solo por una operación: el vacío explica que una operación que falla no guarda nada. */
  protected readonly onlyOperacion = computed(() => isOnlyOperacion(this.selection()));

  protected readonly filtered = computed(() => isAuditoriaFiltered(this.selection()));
  /** El vacío de los filtros, salvo con solo una operación, que tiene el suyo. */
  protected readonly filteredEmpty = computed(() => this.filtered() && !this.onlyOperacion());
  protected readonly rangeError = computed(() => hasDateRangeError(this.selection()));

  /** Lo que la API rechazó de los filtros (`400`), o `null`. */
  protected readonly serverErrors = computed(() => filterErrors(this.registros.error(), FILTER_FIELDS));

  /** El id del registro escrito que no es un número; se borra al cambiar el de la URL. */
  protected readonly entidadIdError = linkedSignal<number | undefined, string | null>({
    source: () => this.selection().entidadId,
    computation: () => null,
  });

  /** El mensaje de cada campo: el del cliente primero, después el de la API. */
  protected readonly fieldError = computed<Record<string, string | null>>(() => {
    const server = this.serverErrors()?.fields ?? {};
    return {
      entidad: server['entidad'] ?? null,
      entidadId: this.entidadIdError() ?? server['entidadId'] ?? null,
      accion: server['accion'] ?? null,
      desde: server['desde'] ?? null,
      hasta: this.rangeError() ? DATE_RANGE_MESSAGE : (server['hasta'] ?? null),
      operacionId: server['operacionId'] ?? null,
    };
  });

  /** Hay un filtro marcado: en lugar de la lista, "Corrija el filtro marcado…" (RFF-39). */
  protected readonly invalidFilters = computed(() => this.rangeError() || this.serverErrors() !== null);

  protected readonly matchers = {
    entidad: matcher(() => this.fieldError()['entidad'] !== null),
    entidadId: matcher(() => this.fieldError()['entidadId'] !== null),
    accion: matcher(() => this.fieldError()['accion'] !== null),
    desde: matcher(() => this.fieldError()['desde'] !== null),
    hasta: matcher(() => this.fieldError()['hasta'] !== null),
    operacionId: matcher(() => this.fieldError()['operacionId'] !== null),
  };

  /**
   * Los controles de los filtros, sueltos, que siguen a la URL. Hacen falta para que `MatInput` y
   * `MatSelect` calculen su estado de error (con `matchers`): sin un control, no lo recalculan.
   */
  protected readonly controls = {
    entidad: new FormControl<string | null>(null),
    entidadId: new FormControl('', { nonNullable: true }),
    accion: new FormControl<AccionAuditoria | null>(null),
    desde: new FormControl<Date | null>(null),
    hasta: new FormControl<Date | null>(null),
    operacionId: new FormControl('', { nonNullable: true }),
  };

  constructor() {
    // La URL manda: al volver atrás o limpiar los filtros, los controles toman su valor. El id del
    // registro se habilita solo con una entidad elegida. Los de texto avisan del cambio, para que su
    // "x" aparezca (o se oculte) con el valor de la URL.
    effect(() => {
      const { entidad, entidadId, accion, desde, hasta, operacionId } = this.selection();
      const c = this.controls;
      c.entidad.setValue(entidad ?? null, { emitEvent: false });
      c.entidadId.setValue(entidadId === undefined ? '' : String(entidadId));
      if (entidad) c.entidadId.enable();
      else c.entidadId.disable();
      c.accion.setValue(accion ?? null, { emitEvent: false });
      c.desde.setValue(this.dateOf(desde), { emitEvent: false });
      c.hasta.setValue(this.dateOf(hasta), { emitEvent: false });
      c.operacionId.setValue(operacionId ?? '');
    });
  }

  /** "Matrícula #2047": la etiqueta de la entidad y el id. */
  protected recordText(registro: RegistroAuditoriaResponse): string {
    return `${auditEntity(registro.entidad).label} #${registro.entidadId}`;
  }

  /** "Abrir registro": el detalle del registro, o `null` si la entidad no tiene vista (supuesto 5). */
  protected recordLink(registro: RegistroAuditoriaResponse): (string | number)[] | null {
    return auditRecordLink(registro.entidad, registro.entidadId);
  }

  /** "Ver los cambios de este autor": solo ese filtro, en la página 1. */
  protected filterByAutor(usuarioId: number): void {
    this.navigate({ usuarioId, page: 1, pageSize: this.selection().pageSize });
  }

  /** "Ver toda la operación": solo ese filtro, en la página 1. */
  protected filterByOperacion(operacionId: string): void {
    this.navigate({ operacionId, page: 1, pageSize: this.selection().pageSize });
  }

  /** "Quitar el filtro" de un aviso: con el registro, también la entidad. */
  protected removeNotice(kind: AuditNoticeKind): void {
    const change: Partial<AuditoriaSelection> =
      kind === 'registro'
        ? { entidad: undefined, entidadId: undefined }
        : kind === 'operacion'
          ? { operacionId: undefined }
          : { usuarioId: undefined };
    this.applyFilter(change);
  }

  /** Los primeros caracteres de la operación, con "…" (wireframe de `V-36`). */
  protected shortOperacion(operacionId: string): string {
    return operacionId.length > OPERACION_SHORT ? `${operacionId.slice(0, OPERACION_SHORT)}…` : operacionId;
  }

  protected applySearch(search: string): void {
    this.applyFilter({ search: search || undefined });
  }

  /** Quitar la entidad quita también el id del registro, que no se puede filtrar solo. */
  protected applyEntidad(entidad: string | null): void {
    this.applyFilter(entidad ? { entidad } : { entidad: undefined, entidadId: undefined });
  }

  /** El id del registro se aplica con Enter (RUI-12). En blanco lo quita; si no es un número, lo marca. */
  protected applyEntidadId(event: Event, text: string): void {
    event.preventDefault(); // Sin enviar la búsqueda de FilterBar, que está en el mismo formulario.
    const value = text.trim();
    const entidadId = toId(value);
    if (value !== '' && entidadId === null) {
      this.entidadIdError.set(ENTIDAD_ID_MESSAGE);
      return;
    }
    this.entidadIdError.set(null);
    if ((entidadId ?? undefined) !== this.selection().entidadId)
      this.applyFilter({ entidadId: entidadId ?? undefined });
  }

  /** La "x" del id del registro quita el filtro, como la de la búsqueda. */
  protected clearEntidadId(): void {
    this.entidadIdError.set(null);
    if (this.selection().entidadId !== undefined) this.applyFilter({ entidadId: undefined });
  }

  protected applyAccion(accion: AccionAuditoria | null): void {
    this.applyFilter({ accion: accion ?? undefined });
  }

  protected applyDesde(date: Date | null): void {
    this.applyFilter({ desde: toDateOnly(date) ?? undefined });
  }

  protected applyHasta(date: Date | null): void {
    this.applyFilter({ hasta: toDateOnly(date) ?? undefined });
  }

  /** La operación se aplica con Enter, como la búsqueda (RUI-12). */
  protected applyOperacion(event: Event, text: string): void {
    event.preventDefault();
    const operacionId = text.trim() || undefined;
    if (operacionId !== this.selection().operacionId) this.applyFilter({ operacionId });
  }

  /** La "x" de la operación quita el filtro. */
  protected clearOperacion(): void {
    if (this.selection().operacionId !== undefined) this.applyFilter({ operacionId: undefined });
  }

  /** Quita los filtros y conserva el tamaño de página. */
  protected clearFilters(): void {
    this.navigate({ page: 1, pageSize: this.selection().pageSize });
  }

  /** Cambiar de página o de tamaño conserva los filtros (RUI-10). */
  protected changePage(event: PageEvent): void {
    this.navigate({ ...this.selection(), page: event.pageIndex + 1, pageSize: event.pageSize });
  }

  private dateOf(value: string | undefined): Date | null {
    return value === undefined ? null : fromDateOnly(value);
  }

  private applyFilter(change: Partial<AuditoriaSelection>): void {
    this.navigate({ ...this.selection(), ...change, page: 1 });
  }

  private navigate(selection: AuditoriaSelection): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toAuditoriaQueryParams(selection) });
  }
}

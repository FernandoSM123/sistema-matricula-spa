import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatAnchor } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatIcon } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { CambioEstadoParams, CambiosEstadoApi } from '../../../api/cambios-estado-api';
import type { CambioEstadoPreviewResponse, PeriodoResponse, ProcesoCambioEstado } from '../../../api/models';
import { PeriodosApi } from '../../../api/periodos-api';
import { formatLongDate, todayIso } from '../../../shared/formatting/formatters';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { CARDS_QUERY } from '../../../shared/ui/paginated-list/paginated-list';
import { PeriodoSelect, PeriodoValue } from '../../../shared/ui/periodo-select/periodo-select';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { CambioEstadoSelection, toCambioEstadoQueryParams, toCambioEstadoSelection } from './cambio-estado-params';
import { CambioEstadoTable } from './cambio-estado-table/cambio-estado-table';
import { PROCESOS, procesoInfo, suggestProceso } from './procesos';

/** Los periodos del selector: los más recientes primero, como los ordena la API (como `V-28`). */
const PERIODOS_FILTER = { pageSize: 100 } as const;

/** Vacía si no hay grupos en ninguna de las tres secciones. */
function isEmptyPreview(preview: CambioEstadoPreviewResponse): boolean {
  return preview.aCambiar.length === 0 && preview.aCancelar.length === 0 && preview.excluidos.length === 0;
}

/**
 * `V-39` Cambios de estado (RFF-42, RF-61), del administrador. El periodo y el proceso viven en la
 * URL y llegan como `input()` (§3.4). Sin periodo, el vigente; sin vigente, pide elegir uno, como la
 * grilla (RFF-29). Sin proceso, el que sugieren las fechas del periodo (decisión 4). Ninguno de los
 * dos se escribe en la URL hasta que el administrador lo elige.
 *
 * La vista previa (`GET …/cambios-estado/{proceso}`) muestra hasta tres secciones, sin las vacías,
 * y el aviso de la API, que no bloquea. La ejecución llega en T4.
 */
@Component({
  selector: 'sm-cambio-estado',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Banner,
    CambioEstadoTable,
    ContentState,
    ContentTemplate,
    MatAnchor,
    MatButtonToggle,
    MatButtonToggleGroup,
    MatIcon,
    PeriodoSelect,
    RouterLink,
    SmLabelPipe,
    StatusBadge,
  ],
  templateUrl: './cambio-estado.html',
  styleUrl: './cambio-estado.scss',
})
export class CambioEstado {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly periodosApi = inject(PeriodosApi);

  // Los parámetros de la URL (withComponentInputBinding, §3.4).
  readonly periodoId = input<string>();
  readonly proceso = input<string>();

  protected readonly procesos = PROCESOS;

  protected readonly selection = computed(() =>
    toCambioEstadoSelection({ periodoId: this.periodoId(), proceso: this.proceso() }),
  );

  protected readonly periodos = this.periodosApi.listResource(() => PERIODOS_FILTER);
  private readonly vigente = this.periodosApi.vigenteResource();

  /** El id del vigente; `null` si no hay (`404`) o no se pudo saber; `undefined` mientras carga. */
  private readonly vigenteId = computed<number | null | undefined>(() => {
    if (this.vigente.hasValue()) return this.vigente.value().id;
    return this.vigente.status() === 'error' ? null : undefined;
  });

  protected readonly vigenteSelectId = computed(() => this.vigenteId() ?? null);

  /** El periodo elegido o, sin elegir, el vigente; `null` sin vigente; `undefined` mientras se sabe. */
  private readonly periodoIdValue = computed<number | null | undefined>(
    () => this.selection().periodoId ?? this.vigenteId(),
  );

  protected readonly periodoValue = computed<PeriodoValue>(() => this.periodoIdValue() ?? null);

  /** Sin periodo en la URL ni vigente: la vista pide elegir uno. */
  protected readonly noPeriodo = computed(() => this.periodoIdValue() === null);

  /** Las fechas del periodo, para sugerir el proceso: de la lista o, si es el vigente, de su consulta. */
  private readonly periodo = computed<PeriodoResponse | null | undefined>(() => {
    const id = this.periodoIdValue();
    if (id === null || id === undefined) return id;
    if (this.vigente.hasValue() && this.vigente.value().id === id) return this.vigente.value();
    if (!this.periodos.hasValue()) return this.periodos.status() === 'error' ? null : undefined;
    return this.periodos.value().items.find((p) => p.id === id) ?? null;
  });

  /**
   * El proceso de la URL o, sin él, el que sugieren las fechas del periodo (decisión 4). Si no se
   * conocen las fechas (un periodo que no está en la lista, por ejemplo uno que no existe), Abrir
   * matrícula, para que la vista previa responda (el `404` del periodo, si es el caso).
   */
  protected readonly procesoValue = computed<ProcesoCambioEstado | undefined>(() => {
    const elegido = this.selection().proceso;
    if (elegido !== undefined) return elegido;
    const periodo = this.periodo();
    if (periodo === undefined) return undefined;
    return periodo === null ? 'Apertura' : suggestProceso(periodo, todayIso());
  });

  /** Los parámetros de la vista previa, comparados por valor, para no repetir la petición. */
  private readonly previewParams = computed<CambioEstadoParams | undefined>(
    () => {
      const periodoId = this.periodoIdValue();
      const proceso = this.procesoValue();
      return typeof periodoId === 'number' && proceso !== undefined ? { periodoId, proceso } : undefined;
    },
    { equal: (a, b) => a?.periodoId === b?.periodoId && a?.proceso === b?.proceso },
  );

  protected readonly preview = inject(CambiosEstadoApi).previewResource(this.previewParams);
  protected readonly isEmpty = isEmptyPreview;
  protected readonly procesoInfo = procesoInfo;
  protected readonly formatLongDate = formatLongDate;

  /** En celular, los procesos van en una columna (como las tarjetas de los listados, §6.2). */
  protected readonly narrow = toSignal(
    inject(BreakpointObserver)
      .observe(CARDS_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  /** Elegir otro periodo conserva el proceso solo si estaba en la URL; si no, se vuelve a sugerir. */
  protected selectPeriodo(periodoId: Exclude<PeriodoValue, null>): void {
    if (typeof periodoId !== 'number') return;
    this.navigate({ ...this.selection(), periodoId });
  }

  /** El proceso elegido queda en la URL; el periodo, solo si ya estaba (el vigente no se escribe). */
  protected selectProceso(proceso: ProcesoCambioEstado): void {
    this.navigate({ ...this.selection(), proceso });
  }

  private navigate(selection: CambioEstadoSelection): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toCambioEstadoQueryParams(selection) });
  }
}

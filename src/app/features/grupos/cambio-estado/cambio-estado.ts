import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatIcon } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import { CambioEstadoParams, CambiosEstadoApi } from '../../../api/cambios-estado-api';
import type { ApiError } from '../../../api/api-error';
import type {
  CambioEstadoPreviewResponse,
  CambioEstadoResultResponse,
  PeriodoResponse,
  ProcesoCambioEstado,
} from '../../../api/models';
import { PeriodosApi } from '../../../api/periodos-api';
import { formatLongDate, todayIso } from '../../../shared/formatting/formatters';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { ConfirmService } from '../../../shared/ui/confirm-service';
import { NotificationService } from '../../../shared/ui/notification-service';
import { CARDS_QUERY } from '../../../shared/ui/paginated-list/paginated-list';
import { PeriodoSelect, PeriodoValue } from '../../../shared/ui/periodo-select/periodo-select';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { CambioEstadoSelection, toCambioEstadoQueryParams, toCambioEstadoSelection } from './cambio-estado-params';
import { GruposSelection, MAX_GRUPOS } from './cambio-estado-selection';
import { CambioEstadoTable } from './cambio-estado-table/cambio-estado-table';
import {
  confirmText,
  executeLabel,
  omittedMessage,
  PROCESOS,
  procesoInfo,
  resultMessage,
  suggestProceso,
} from './procesos';

/** Los periodos del selector: los más recientes primero, como los ordena la API (como `V-28`). */
const PERIODOS_FILTER = { pageSize: 100 } as const;

/** Vacía si no hay grupos en ninguna de las tres secciones. */
/** El resultado de la última ejecución, con el periodo y el proceso en que se hizo. */
interface LastResult {
  periodoId: number;
  proceso: ProcesoCambioEstado;
  result: CambioEstadoResultResponse;
}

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
 * y el aviso de la API, que no bloquea. Los grupos a cambiar y a cancelar empiezan elegidos, y la
 * selección se reinicia con cada vista previa (supuesto 1). Ejecutar pide confirmación (reforzada con
 * grupos a cancelar o con aviso) y corre dentro de ella (`run`, como RFF-26). El resultado queda arriba
 * de la vista previa hasta cambiar de periodo o de proceso, y la vista previa se vuelve a pedir. Con
 * `409 CONCURRENCIA`, la confirmación ofrece "Actualizar la vista previa" (`alternative`).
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
    MatButton,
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

  private readonly api = inject(CambiosEstadoApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly injector = inject(Injector);
  private readonly resultBanner = viewChild('resultBanner', { read: ElementRef<HTMLElement> });

  protected readonly preview = this.api.previewResource(this.previewParams);

  /** Los grupos elegidos: una selección nueva con cada respuesta de la vista previa (supuesto 1). */
  protected readonly gruposSelection = computed(() =>
    this.preview.hasValue() ? GruposSelection.of(this.preview.value()) : null,
  );

  private readonly lastResult = signal<LastResult | null>(null);

  /** El resultado de la última ejecución, solo mientras se ve el mismo periodo y proceso. */
  protected readonly result = computed(() => {
    const last = this.lastResult();
    const params = this.previewParams();
    return last !== null && last.periodoId === params?.periodoId && last.proceso === params.proceso ? last : null;
  });

  protected readonly maxGrupos = MAX_GRUPOS;
  protected readonly executeLabel = executeLabel;
  protected readonly resultMessage = resultMessage;
  protected readonly omittedMessage = omittedMessage;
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

  /** Cuántos grupos elegidos hay en cada sección seleccionable. */
  protected counts(p: CambioEstadoPreviewResponse, selection: GruposSelection): { cambiar: number; cancelar: number } {
    return {
      cambiar: selection.count(p.aCambiar.map((g) => g.grupoId)),
      cancelar: selection.count(p.aCancelar.map((g) => g.grupoId)),
    };
  }

  /**
   * Ejecuta el proceso con los grupos elegidos, después de la confirmación (RUI-07). Solo se envían los
   * elegidos; la API vuelve a evaluar cada uno y omite con su motivo los que ya no cumplen.
   */
  protected async execute(p: CambioEstadoPreviewResponse, selection: GruposSelection): Promise<void> {
    const ids = selection.ids();
    if (ids.length === 0 || ids.length > MAX_GRUPOS) return;
    const info = procesoInfo(p.proceso);
    const { cambiar, cancelar } = this.counts(p, selection);
    const { title, message } = confirmText(info, p.periodoNombre, cambiar, cancelar, p.aviso);
    let result: CambioEstadoResultResponse | undefined;
    let refresh = false;
    const done = await this.confirmService.confirm({
      title,
      message,
      action: executeLabel(info, cambiar, cancelar),
      running: info.running,
      // Con grupos a cancelar, "Cancelar" se confundiría con la acción (como en V-30).
      cancel: cancelar > 0 ? 'Volver' : undefined,
      irreversible: cancelar > 0 || p.aviso !== null,
      run: async () => {
        result = await firstValueFrom(this.api.execute(p.periodoId, p.proceso, ids));
      },
      errorHeading: (error: ApiError) => (error.code === 'CONCURRENCIA' ? 'Ningún grupo cambió' : null),
      alternative: {
        code: 'CONCURRENCIA',
        label: 'Actualizar la vista previa',
        run: async () => (refresh = true),
      },
    });
    if (done && result !== undefined) {
      this.lastResult.set({ periodoId: p.periodoId, proceso: p.proceso, result });
      // El foco va al resumen: el botón de ejecutar se deshabilita si ya no quedan grupos (RUI-07, §6.5).
      afterNextRender(() => this.resultBanner()?.nativeElement.focus(), { injector: this.injector });
      if (result.cambiados.length + result.cancelados.length > 0) {
        this.notifications.success(resultMessage(info, result));
      }
      this.preview.reload();
    } else if (refresh) {
      this.preview.reload();
    }
  }

  private navigate(selection: CambioEstadoSelection): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toCambioEstadoQueryParams(selection) });
  }
}

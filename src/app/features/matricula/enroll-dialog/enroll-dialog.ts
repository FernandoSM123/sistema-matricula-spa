import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { firstValueFrom, map, Observable, of } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { EstudiantesApi } from '../../../api/estudiantes-api';
import { GruposApi } from '../../../api/grupos-api';
import { MatriculasApi } from '../../../api/matriculas-api';
import { MeApi } from '../../../api/me-api';
import type { GrupoResponse, MatriculaResponse } from '../../../api/models';
import { PeriodosApi } from '../../../api/periodos-api';
import { toLabel } from '../../../shared/formatting/labels';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { formatSchedule } from '../../../shared/formatting/schedule';
import { SmSchedulePipe } from '../../../shared/formatting/schedule-pipe';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { asApiError } from '../../../shared/ui/as-api-error';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { PeriodoSelect, PeriodoValue } from '../../../shared/ui/periodo-select/periodo-select';
import { SearchOption, SearchSelect } from '../../../shared/ui/search-select/search-select';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { matriculaErrorHeading } from '../matricula-error';

/**
 * Lo que recibe la ventana. El estudiante: el grupo en que se matricula y sus matrículas activas, las
 * de "Ya matriculado" (ante el `409 RN-05`, la del mismo curso y periodo se ofrece para "Cambiar de
 * grupo", decisión 3 de SPEC-15-matricula). El administrador (`V-16`): el estudiante; el periodo y el
 * grupo se eligen en la ventana.
 */
export type EnrollDialogData =
  { grupoId: number; activas?: readonly MatriculaResponse[] } | { estudiante: { id: number; nombreCompleto: string } };

/**
 * Con qué se cierra: la matrícula nueva, o la matrícula activa del mismo curso que se quiere cambiar
 * al grupo elegido (`RN-05`, decisión 3). Sin valor, se canceló.
 */
export type EnrollDialogResult =
  { matricula: MatriculaResponse } | { changeFrom: MatriculaResponse; destinoId: number };

/** Rechazos de una regla o de un permiso: repetir daría lo mismo, así que "Matricular" desaparece. */
const FINAL_STATUSES = new Set([403, 404, 409]);

/** Los periodos del selector: no son más de unos pocos (hasta 100). */
const PERIODOS_FILTER = { pageSize: 100 } as const;

/** Las coincidencias del buscador de grupos (§6.2, fila 5). */
const SEARCH_PAGE_SIZE = 10;

/** Estados en que un grupo ya no recibe matrículas: su opción no muestra los cupos. */
const SIN_CUPOS: ReadonlySet<string> = new Set(['Finalizado', 'Cancelado']);

/**
 * La opción de un grupo en el buscador: "1007 · FOT-300 Fotografía digital avanzada", con el detalle
 * "Abierto · Sábado 9:00 a. m. – 12:00 p. m. · 6 cupos disponibles" (sin cupos si ya terminó o se canceló).
 */
export function toGrupoOption(grupo: GrupoResponse): SearchOption {
  const horario = formatSchedule(grupo.horarios).map((line) => `${line.days} ${line.hours}`);
  const cupos = SIN_CUPOS.has(grupo.estado) ? [] : [`${grupo.cuposDisponibles} cupos disponibles`];
  return {
    id: grupo.id,
    text: `${grupo.nrc} · ${grupo.cursoCodigo} ${grupo.cursoNombre}`,
    detail: [toLabel('estadoGrupo', grupo.estado), ...horario, ...cupos].join(' · '),
  };
}

/**
 * `V-32` Matricular en un grupo (RFF-30, RFF-31), en dos modos:
 *
 * - **Estudiante** (sobre `V-01`, `V-22` o `V-30`): pide el grupo (`GET /grupos/{id}`, supuesto 2) y
 *   muestra su resumen. "Matricular" envía `POST /me/matriculas` (la API toma al estudiante de la
 *   sesión, RN-18).
 * - **Administrador** (sobre `V-16`): "Matricular a …", el aviso de lo que no se le aplica, el periodo
 *   (el vigente por defecto) y el grupo con `SearchSelect` sobre `GET /grupos?periodoId=&search=`
 *   (NRC o curso, de todos los estados, decisión 2). Al elegirlo, el mismo resumen. "Matricular" envía
 *   `POST /matriculas`.
 *
 * La ventana es la confirmación simple (RUI-07). Los rechazos van arriba del resumen, con su título
 * según el `code` (RUI-04); elegir otro grupo los quita. Con `CONCURRENCIA`, "Intentar de nuevo"
 * vuelve a pedir el grupo. Con `RN-05`, "Cambiar de grupo" si encuentra la matrícula activa del mismo
 * curso y periodo (decisión 3): la del estudiante, de las que ya se pidieron; la del administrador,
 * de `GET /estudiantes/{id}/matriculas`. Con `201`, se cierra con la matrícula nueva.
 */
@Component({
  selector: 'sm-enroll-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActionError,
    Banner,
    ContentState,
    ContentTemplate,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    PeriodoSelect,
    ReactiveFormsModule,
    SearchSelect,
    SmLabelPipe,
    SmSchedulePipe,
    SubmitButton,
  ],
  templateUrl: './enroll-dialog.html',
  styleUrl: './enroll-dialog.scss',
})
export class EnrollDialog {
  private readonly meApi = inject(MeApi);
  private readonly matriculasApi = inject(MatriculasApi);
  private readonly gruposApi = inject(GruposApi);
  private readonly periodosApi = inject(PeriodosApi);
  private readonly dialogRef = inject<MatDialogRef<EnrollDialog, EnrollDialogResult>>(MatDialogRef);
  private readonly data = inject<EnrollDialogData>(MAT_DIALOG_DATA);

  /** El estudiante que matricula el administrador; `null` en el modo del estudiante. */
  protected readonly estudiante = 'estudiante' in this.data ? this.data.estudiante : null;
  protected readonly admin = this.estudiante !== null;

  // El periodo y el grupo del administrador.
  protected readonly periodos = this.periodosApi.listResource(() => (this.admin ? PERIODOS_FILTER : undefined));
  private readonly vigente = this.periodosApi.vigenteResource(() => this.admin);
  protected readonly vigenteId = computed(() => (this.vigente.hasValue() ? this.vigente.value().id : null));
  /** El periodo elegido: empieza en el vigente; `null` sin vigente, hasta elegir uno. */
  protected readonly periodoId = linkedSignal<number | null>(() => this.vigenteId());
  protected readonly grupoControl = new FormControl<number | null>(null);
  private readonly elegido = toSignal(this.grupoControl.valueChanges, { initialValue: null });

  /** El grupo del resumen: el que llega (estudiante) o el elegido (administrador). */
  protected readonly grupoId = computed(() => ('grupoId' in this.data ? this.data.grupoId : this.elegido()));
  protected readonly grupo = this.gruposApi.getResource(this.grupoId);

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly waitSeconds = retryCountdown(this.error);
  protected readonly heading = computed(() => matriculaErrorHeading(this.error()));

  /** Después de un rechazo de una regla, "Matricular" desaparece (hasta elegir otro grupo, el administrador). */
  protected readonly rejected = computed(() => {
    const status = this.error()?.status;
    return status !== undefined && FINAL_STATUSES.has(status);
  });

  /**
   * Ante el `RN-05` del administrador, las matrículas activas del estudiante en el periodo del grupo
   * (decisión 3). Solo se piden entonces.
   */
  private readonly activasDelEstudiante = inject(EstudiantesApi).matriculasResource(
    () => this.estudiante?.id ?? null,
    () =>
      this.error()?.code === 'RN-05' && this.grupo.hasValue()
        ? { estado: 'Activa', periodoId: this.grupo.value().periodoId, pageSize: 100 }
        : undefined,
  );

  private readonly activas = computed<readonly MatriculaResponse[]>(() => {
    if ('activas' in this.data) return this.data.activas ?? [];
    return this.activasDelEstudiante.hasValue() ? this.activasDelEstudiante.value().items : [];
  });

  /**
   * Ante el `409 RN-05`, la matrícula activa del mismo curso y periodo, para "Cambiar de grupo"; si no
   * está (por ejemplo, se retiró mientras tanto), `null` y el botón no aparece.
   */
  protected readonly changeFrom = computed(() => {
    if (this.error()?.code !== 'RN-05' || !this.grupo.hasValue()) return null;
    const grupo = this.grupo.value();
    return (
      this.activas().find(
        (m) => m.cursoId === grupo.cursoId && m.periodoId === grupo.periodoId && m.grupoId !== grupo.id,
      ) ?? null
    );
  });

  /** Las coincidencias del grupo en el periodo elegido; sin periodo, ninguna. */
  protected readonly searchGrupos = (text: string): Observable<SearchOption[]> => {
    const periodoId = this.periodoId();
    if (periodoId === null) return of([]);
    return this.gruposApi
      .list({ periodoId, search: text, pageSize: SEARCH_PAGE_SIZE })
      .pipe(map((page) => page.items.map(toGrupoOption)));
  };

  constructor() {
    // Elegir otro grupo quita el rechazo anterior: "Matricular" vuelve.
    this.grupoControl.valueChanges.subscribe(() => this.error.set(null));
  }

  /** Otro periodo: el grupo elegido era del anterior. */
  protected choosePeriodo(periodo: PeriodoValue): void {
    if (typeof periodo !== 'number' || periodo === this.periodoId()) return;
    this.periodoId.set(periodo);
    this.grupoControl.setValue(null);
  }

  /** Cierra `V-32` para abrir `V-33` con este grupo como destino (decisión 3). */
  protected changeGrupo(matricula: MatriculaResponse): void {
    const destinoId = this.grupoId();
    if (destinoId !== null) this.dialogRef.close({ changeFrom: matricula, destinoId });
  }

  protected async submit(): Promise<void> {
    const grupoId = this.grupoId();
    if (this.submitting() || grupoId === null || !this.grupo.hasValue()) return;
    this.submitting.set(true);
    this.error.set(null);
    // Mientras se envía no se cierra con Escape ni con un clic fuera: la matrícula ya salió.
    this.dialogRef.disableClose = true;
    try {
      const request =
        this.estudiante === null ? this.meApi.enroll(grupoId) : this.matriculasApi.enroll(this.estudiante.id, grupoId);
      const matricula = await firstValueFrom(request);
      this.dialogRef.close({ matricula });
    } catch (e) {
      this.error.set(asApiError(e));
    } finally {
      this.submitting.set(false);
      this.dialogRef.disableClose = false;
    }
  }

  /** `CONCURRENCIA`: vuelve a pedir el grupo para ver sus cupos actuales, con "Matricular" otra vez. */
  protected reloadGrupo(): void {
    this.error.set(null);
    this.grupo.reload();
  }
}

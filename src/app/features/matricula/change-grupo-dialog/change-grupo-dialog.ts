import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatRadioButton, MatRadioGroup } from '@angular/material/radio';
import { firstValueFrom } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { CursosApi } from '../../../api/cursos-api';
import { MatriculasApi } from '../../../api/matriculas-api';
import type { GrupoResponse, MatriculaResponse } from '../../../api/models';
import { formatSchedule } from '../../../shared/formatting/schedule';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { asApiError } from '../../../shared/ui/as-api-error';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { matriculaErrorHeading } from '../matricula-error';
import { grupoSummary, toDestinos } from './destinos';

/** Lo que recibe la ventana: la matrícula activa de origen y, desde el `RN-05` de `V-32`, el destino. */
export interface ChangeGrupoDialogData {
  matricula: MatriculaResponse;
  /** El grupo destino ya elegido (decisión 3 de SPEC-15-matricula). */
  destinoId?: number;
}

/** Todos los grupos del curso en el periodo: no son más de unos pocos (hasta 100). */
const PAGE_SIZE = 100;

/** Rechazos de una regla o de un permiso: repetir con el mismo destino daría lo mismo. */
const FINAL_STATUSES = new Set([403, 404, 409]);

/**
 * `V-33` Cambiar de grupo (RFF-34, RF-53), desde una matrícula activa. Muestra el grupo actual y los
 * otros grupos del mismo curso y periodo (`GET /cursos/{cursoId}/grupos?periodoId=`; al estudiante la
 * API solo le da los `Abierto`), con los sin cupo deshabilitados. La ventana es la confirmación
 * simple (RUI-07). Los rechazos, con su título, arriba (RUI-04); elegir otro destino los quita. Con
 * `CONCURRENCIA`, "Volver a cargar los grupos" pide los destinos de nuevo. Con `201`, se cierra con
 * la matrícula nueva.
 */
@Component({
  selector: 'sm-change-grupo-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActionError,
    ContentState,
    ContentTemplate,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    MatRadioButton,
    MatRadioGroup,
    StatusBadge,
    SubmitButton,
  ],
  templateUrl: './change-grupo-dialog.html',
  styleUrl: './change-grupo-dialog.scss',
})
export class ChangeGrupoDialog {
  private readonly matriculasApi = inject(MatriculasApi);
  private readonly dialogRef = inject<MatDialogRef<ChangeGrupoDialog, MatriculaResponse>>(MatDialogRef);
  private readonly data = inject<ChangeGrupoDialogData>(MAT_DIALOG_DATA);

  protected readonly matricula = this.data.matricula;
  protected readonly grupos = inject(CursosApi).gruposResource(
    () => this.matricula.cursoId,
    () => ({ periodoId: this.matricula.periodoId, pageSize: PAGE_SIZE }),
  );

  protected readonly destinos = computed(() =>
    this.grupos.hasValue() ? toDestinos(this.grupos.value().items, this.matricula.grupoId) : null,
  );

  /** El destino elegido; el que llega de `V-32` cuenta solo si se puede elegir. */
  protected readonly selected = linkedSignal<number | null>(() => {
    const elegibles = this.destinos()?.elegibles ?? [];
    const preset = this.data.destinoId;
    return preset !== undefined && elegibles.includes(preset) ? preset : null;
  });

  /**
   * "1001 · Laura Jiménez Mora · Presencial, A-101 · Lunes y miércoles, 6:00 p. m. – 8:00 p. m.": el
   * grupo de la lista, o la matrícula si no llegó (supuesto 3).
   */
  protected readonly actualLine = computed(() => {
    const actual = this.destinos()?.actual;
    if (!actual) return grupoSummary(this.matricula);
    const horario = formatSchedule(actual.horarios).map((line) => ` · ${line.days}, ${line.hours}`);
    return grupoSummary(actual) + horario.join('');
  });

  protected readonly selectedNrc = computed(
    () => this.destinos()?.destinos.find((d) => d.grupo.id === this.selected())?.grupo.nrc ?? null,
  );

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly waitSeconds = retryCountdown(this.error);
  protected readonly heading = computed(() => matriculaErrorHeading(this.error()));
  protected readonly concurrency = computed(() => this.error()?.code === 'CONCURRENCIA');

  /** Después de un rechazo de una regla, "Cambiar" desaparece hasta elegir otro destino. */
  protected readonly rejected = computed(() => {
    const status = this.error()?.status;
    return status !== undefined && FINAL_STATUSES.has(status);
  });

  protected readonly grupoSummary = grupoSummary;

  /** "Viernes, 5:00 p. m. – 8:00 p. m. · 15 de 25 cupos disponibles". */
  protected detailLine(grupo: GrupoResponse): string {
    const horario = formatSchedule(grupo.horarios).map((line) => `${line.days}, ${line.hours}`);
    return [...horario, `${grupo.cuposDisponibles} de ${grupo.cupo} cupos disponibles`].join(' · ');
  }

  protected choose(grupoId: number): void {
    if (grupoId === this.selected()) return;
    this.selected.set(grupoId);
    this.error.set(null);
  }

  protected async submit(): Promise<void> {
    const destino = this.selected();
    if (this.submitting() || destino === null) return;
    this.submitting.set(true);
    this.error.set(null);
    // Mientras se envía no se cierra con Escape ni con un clic fuera: el cambio ya salió.
    this.dialogRef.disableClose = true;
    try {
      const nueva = await firstValueFrom(this.matriculasApi.changeGrupo(this.matricula.id, destino));
      this.dialogRef.close(nueva);
    } catch (e) {
      this.error.set(asApiError(e));
    } finally {
      this.submitting.set(false);
      this.dialogRef.disableClose = false;
    }
  }

  /** `CONCURRENCIA`: vuelve a pedir los grupos, para ver sus cupos actuales. */
  protected reloadGrupos(): void {
    this.error.set(null);
    this.grupos.reload();
  }
}

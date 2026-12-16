import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
} from '@angular/material/dialog';
import type { ApiError } from '../../../api/api-error';
import { retryCountdown } from '../../forms/retry-countdown';
import { ActionError } from '../action-error/action-error';
import { asApiError } from '../as-api-error';
import { DialogTitle } from '../dialog-title/dialog-title';

/** La acción adicional de RUI-04 que ofrece la ventana ante un rechazo, p. ej. "Desactivar curso". */
export interface ConfirmAlternative {
  /** El `code` del rechazo que la ofrece (`RN-34`). */
  code: string;
  label: string;
  run: () => Promise<unknown>;
}

/** Lo que recibe `ConfirmService.confirm()` (RUI-07, docs/arquitectura.md §6.2). */
export interface ConfirmOptions {
  /** Nombra la acción y el registro: "¿Desactivar a María Fernanda Quesada Rojas?". */
  title: string;
  /** Explica la consecuencia. */
  message: string;
  /** El botón de confirmar repite el verbo: "Desactivar estudiante", no "Aceptar". */
  action: string;
  /** Reforzada: destaca que no se puede deshacer y deja el foco inicial en "Cancelar". */
  irreversible?: boolean;
  /** El texto de "Cancelar", si la ventana necesita otro ("Seguir editando", RUI-09). */
  cancel?: string;
  /**
   * La acción, si la ejecuta la ventana (decisión 3 de SPEC-08-componentes): al confirmar, la ventana
   * espera a que termine. Si falla con un `ApiError`, lo muestra sin cerrarse.
   */
  run?: () => Promise<unknown>;
  /** El texto del botón mientras `run` trabaja: "Eliminando…" (RUI-08). */
  running?: string;
  /** La acción adicional ante un rechazo con su `code` (RUI-04). */
  alternative?: ConfirmAlternative;
  /**
   * El título del rechazo de `run`, arriba del `detail` (supuesto 10 de SPEC-15-matricula): la vista lo
   * calcula con el `code`. Con `null`, el error va sin título.
   */
  errorHeading?: (error: ApiError) => string | null;
}

/**
 * Un fallo de la acción que no es un error de la API, con su texto para el usuario (decisión 2 de
 * SPEC-12-personas). Por ejemplo, `POST /usuarios/{id}/reenviar-temporal` responde `200` con
 * `correoEnviado: false`: `run` rechaza con `new ActionFailure('No se pudo enviar el correo…')`, y
 * la ventana lo muestra sin cerrarse, con "Intentar de nuevo".
 *
 * Con `{ retry: false }`, repetir no serviría (el tope de correos de RN-54, COR-SPA-04 C-01): la
 * ventana muestra el texto sin el botón de confirmar, y solo queda "Cerrar".
 */
export class ActionFailure extends Error {
  readonly retry: boolean;

  constructor(message: string, options: { retry?: boolean } = {}) {
    super(message);
    this.name = 'ActionFailure';
    this.retry = options.retry ?? true;
  }
}

/** Rechazos de una regla o de un permiso: repetir la acción daría lo mismo, solo queda cerrar. */
const FINAL_STATUSES = new Set([403, 404, 409]);

/**
 * La ventana de `ConfirmService`. Se cierra con `true` al confirmar, o cuando `run` termina; con
 * nada al cancelar o después de la acción alternativa.
 */
@Component({
  selector: 'sm-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ActionError, MatButton, MatDialogActions, MatDialogClose, MatDialogContent, DialogTitle],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
  host: { '[class.irreversible]': 'options.irreversible' },
})
export class ConfirmDialog {
  protected readonly options = inject<ConfirmOptions>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<ConfirmDialog, true>>(MatDialogRef);

  /** Qué está trabajando: la acción, la alternativa o nada. */
  protected readonly busy = signal<'action' | 'alternative' | null>(null);
  protected readonly error = signal<ApiError | null>(null);
  /** El texto de un `ActionFailure`: se puede reintentar, con "Intentar de nuevo". */
  protected readonly failure = signal<string | null>(null);
  /** Un `ActionFailure` con `{ retry: false }`: sin el botón de confirmar (COR-SPA-04 C-01). */
  private readonly failureIsFinal = signal(false);
  protected readonly waitSeconds = retryCountdown(this.error);

  protected readonly final = computed(() => {
    if (this.failureIsFinal()) return true;
    const status = this.error()?.status;
    return status !== undefined && FINAL_STATUSES.has(status);
  });
  protected readonly alternative = computed(() => {
    const alternative = this.options.alternative;
    return alternative !== undefined && this.error()?.code === alternative.code ? alternative : null;
  });
  protected readonly errorHeading = computed(() => {
    const error = this.error();
    return error === null || this.options.errorHeading === undefined ? null : this.options.errorHeading(error);
  });
  protected readonly cancelLabel = computed(() =>
    this.error() === null && !this.failureIsFinal() ? (this.options.cancel ?? 'Cancelar') : 'Cerrar',
  );

  protected confirm(): void {
    if (this.options.run === undefined) {
      this.ref.close(true);
      return;
    }
    void this.execute('action', this.options.run);
  }

  protected runAlternative(alternative: ConfirmAlternative): void {
    void this.execute('alternative', alternative.run);
  }

  private async execute(what: 'action' | 'alternative', run: () => Promise<unknown>): Promise<void> {
    this.busy.set(what);
    this.failure.set(null);
    try {
      await run();
      this.ref.close(what === 'action' ? true : undefined);
    } catch (error) {
      if (error instanceof ActionFailure) {
        this.error.set(null);
        this.failure.set(error.message);
        this.failureIsFinal.set(!error.retry);
      } else {
        this.error.set(asApiError(error));
      }
    } finally {
      this.busy.set(null);
    }
  }
}

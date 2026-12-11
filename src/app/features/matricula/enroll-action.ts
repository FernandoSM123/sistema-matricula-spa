import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import type { MatriculaResponse } from '../../api/models';
import { NotificationService } from '../../shared/ui/notification-service';
import { ChangeGrupoAction } from './change-grupo-action';
import { EnrollDialog, EnrollDialogData, EnrollDialogResult } from './enroll-dialog/enroll-dialog';

/** El estudiante que matricula el administrador: su id y su nombre completo, para el título. */
export interface EnrollTarget {
  id: number;
  nombreCompleto: string;
}

/**
 * "Matricular" del administrador en `V-16` (RFF-31): abre `V-32` en su modo y, con éxito, avisa
 * "Matrícula registrada en el grupo 1007". Ante el `409 RN-05`, "Cambiar de grupo" sigue en `V-33`
 * con el grupo elegido como destino (decisión 3 de SPEC-15-matricula). Devuelve la matrícula nueva, o
 * `null` si se canceló, para que la vista recargue su lista.
 */
@Injectable({ providedIn: 'root' })
export class EnrollAction {
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  private readonly changeGrupoAction = inject(ChangeGrupoAction);

  async enroll(estudiante: EnrollTarget): Promise<MatriculaResponse | null> {
    const ref = this.dialog.open<EnrollDialog, EnrollDialogData, EnrollDialogResult>(EnrollDialog, {
      data: { estudiante },
      // El grupo, el primer campo: no la X de arriba (COR-SPA-02 C-07).
      autoFocus: 'sm-search-select input',
      restoreFocus: true,
      maxWidth: '40rem',
      width: 'calc(100vw - 32px)',
    });
    const result = await firstValueFrom(ref.afterClosed());
    if (!result) return null;
    if ('changeFrom' in result) return this.changeGrupoAction.change(result.changeFrom, result.destinoId);
    this.notifications.success(`Matrícula registrada en el grupo ${result.matricula.nrc}`);
    return result.matricula;
  }
}

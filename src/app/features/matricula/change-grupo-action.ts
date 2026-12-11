import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import type { MatriculaResponse } from '../../api/models';
import { NotificationService } from '../../shared/ui/notification-service';
import { ChangeGrupoDialog, ChangeGrupoDialogData } from './change-grupo-dialog/change-grupo-dialog';

/**
 * Abre `V-33` Cambiar de grupo (RFF-34) sobre una matrícula activa y, con el cambio hecho, avisa
 * "Cambio al grupo 1008 realizado". Devuelve la matrícula nueva, o `null` si se canceló, para que la
 * vista recargue su lista.
 */
@Injectable({ providedIn: 'root' })
export class ChangeGrupoAction {
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);

  async change(matricula: MatriculaResponse, destinoId?: number): Promise<MatriculaResponse | null> {
    const ref = this.dialog.open<ChangeGrupoDialog, ChangeGrupoDialogData, MatriculaResponse>(ChangeGrupoDialog, {
      data: { matricula, destinoId },
      maxWidth: '36rem',
      // "Cancelar": los grupos todavía no llegaron, y la X de arriba no es el primer paso (COR-SPA-02 C-07).
      autoFocus: '.cancel',
    });
    const nueva = await firstValueFrom(ref.afterClosed());
    if (!nueva) return null;
    this.notifications.success(`Cambio al grupo ${nueva.nrc} realizado`);
    return nueva;
  }
}

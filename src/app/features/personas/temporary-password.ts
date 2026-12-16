import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { UsuariosApi } from '../../api/usuarios-api';
import { ActionFailure, ConfirmService } from '../../shared/ui/confirm-service';
import { NotificationService } from '../../shared/ui/notification-service';

/** El texto de la ventana cuando la API no pudo enviar el correo (decisión 2 de SPEC-12-personas). */
export const RESEND_FAILED = 'No se pudo enviar el correo con la contraseña temporal. Intente de nuevo.';

/** El texto de la ventana cuando el destinatario agotó su tope diario de correos (RN-54, COR-SPA-04 C-01). */
export const RESEND_QUOTA = 'Se alcanzó el límite diario de correos para este destinatario. Intente mañana.';

/**
 * Reenviar la contraseña temporal (RFF-15), igual para las tres personas: la confirmación simple con
 * el correo y, con `correoEnviado: false`, la ventana abierta con "Intentar de nuevo"
 * (`ActionFailure`). Con `topeCorreoAlcanzado: true` (RN-54), el texto del tope sin reintento
 * (COR-SPA-04 C-01). `409 RN-29` muestra el `detail`. Lo usan `EstudianteActions`,
 * `ProfesorActions` y `AdministradorActions`.
 */
@Injectable({ providedIn: 'root' })
export class TemporaryPassword {
  private readonly usuariosApi = inject(UsuariosApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);

  /** `quien`: "el estudiante", "el profesor" o "el administrador", para "Antes de reenviar…". */
  async resend(persona: { usuarioId: number; correo: string }, quien: string): Promise<'changed' | null> {
    const done = await this.confirmService.confirm({
      title: '¿Reenviar la contraseña temporal?',
      message:
        `Se enviará una contraseña temporal nueva a ${persona.correo}. Vence en 72 horas y reemplaza a cualquier ` +
        `otra pendiente. Antes de reenviar, confirme que ${quien} todavía usa ese correo.`,
      action: 'Reenviar temporal',
      running: 'Reenviando…',
      run: async () => {
        const { correoEnviado, topeCorreoAlcanzado } = await firstValueFrom(
          this.usuariosApi.resendTemporaryPassword(persona.usuarioId),
        );
        if (topeCorreoAlcanzado) throw new ActionFailure(RESEND_QUOTA, { retry: false });
        if (!correoEnviado) throw new ActionFailure(RESEND_FAILED);
      },
    });
    if (!done) return null;
    this.notifications.success('Contraseña temporal enviada');
    return 'changed';
  }
}

import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { SessionService } from '../../../core/session/session-service';
import { AdministradoresApi } from '../../../api/administradores-api';
import type { AdministradorResponse } from '../../../api/models';
import { SmDateTimePipe } from '../../../shared/formatting/date-time-pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { auditLink } from '../../audit-link';
import { toId } from '../../route-id';
import { AdministradorActionResult, AdministradorActions } from '../administrador-actions';
import { PersonaDetailState } from '../persona-detail-state';
import { nombreCompleto } from '../persona-name';
import { protectedNote, proteccionMarca } from '../protected-note';

/**
 * `V-13` Detalle de administrador (RFF-14 a RFF-16): los datos y las acciones según el estado, sin
 * Eliminar (RN-35). En el propio, la marca "Usted" y la ventana de "Desactivar su propia cuenta", que
 * termina la sesión. Al llegar del registro con `correoEnviado: false`, el aviso fijo de RFF-12, que viaja en el
 * estado de la navegación y no vuelve al recargar (supuesto 4).
 */
@Component({
  selector: 'sm-administrador-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Banner,
    ContentState,
    ContentTemplate,
    DetailHeader,
    MatAnchor,
    MatButton,
    MatIcon,
    RouterLink,
    SmDateTimePipe,
    StatusBadge,
  ],
  templateUrl: './administrador-detail.html',
  styleUrl: './administrador-detail.scss',
})
export class AdministradorDetail {
  private readonly router = inject(Router);
  private readonly actions = inject(AdministradorActions);
  private readonly session = inject(SessionService);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();

  protected readonly nombreCompleto = nombreCompleto;

  /** El detalle del administrador de la sesión lleva "Usted" (decisión 1). */
  protected isSelf(administrador: AdministradorResponse): boolean {
    return this.session.isSelf(administrador.usuarioId);
  }

  /**
   * Una cuenta protegida lleva su marca y, si no se puede cambiar, la nota en lugar de las acciones de
   * cuenta (RN-53, decisión 2 de SPEC-20-modo-demo).
   */
  protected readonly proteccionMarca = proteccionMarca;
  protected canChange(administrador: AdministradorResponse): boolean {
    return this.session.canChange(administrador);
  }
  protected note(administrador: AdministradorResponse): string | null {
    return this.canChange(administrador) ? null : protectedNote(administrador.proteccion);
  }
  protected readonly administradorId = computed(() => toId(this.id()));
  protected readonly administrador = inject(AdministradoresApi).getResource(this.administradorId);

  /**
   * "Ver historial de cambios" y "Ver historial de la cuenta" (decisión 1 de SPEC-16-sistema): `V-36` con
   * el registro filtrado y su nombre en el estado de la navegación (RFF-40).
   */
  protected readonly historial = computed(() => {
    if (!this.administrador.hasValue()) return null;
    const e = this.administrador.value();
    const name = nombreCompleto(e);
    return { registro: auditLink('Administrador', e.id, name), cuenta: auditLink('Usuario', e.usuarioId, name) };
  });

  /** El estado de la navegación, si se llegó desde el registro (RFF-12). */
  private readonly created = this.router.currentNavigation()?.extras.state as PersonaDetailState | undefined;
  /** El aviso de `correoEnviado: false`, solo si se llegó desde el registro con él. */
  protected readonly correoNoEnviado = signal(this.created?.correoNoEnviado === true);
  /** El correo no salió por el tope de RN-54: el aviso va sin "Reenviar temporal" (COR-SPA-04 C-02). */
  protected readonly topeCorreoAlcanzado = this.created?.topeCorreoAlcanzado === true;

  /** Reenviar con éxito resuelve el aviso fijo (RUI-21). */
  protected async resend(administrador: AdministradorResponse): Promise<void> {
    const result = await this.actions.resendTemporaryPassword(administrador);
    if (result !== null) this.correoNoEnviado.set(false);
    await this.after(result);
  }

  protected async deactivate(administrador: AdministradorResponse): Promise<void> {
    await this.after(await this.actions.deactivate(administrador));
  }

  protected async reactivate(administrador: AdministradorResponse): Promise<void> {
    await this.after(await this.actions.reactivate(administrador));
  }

  /** Después de una acción: recarga el administrador; si se desactivó a sí mismo, la sesión ya terminó. */
  private async after(result: AdministradorActionResult): Promise<void> {
    if (result === 'changed') this.administrador.reload();
  }
}

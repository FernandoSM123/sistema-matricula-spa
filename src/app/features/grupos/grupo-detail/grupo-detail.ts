import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { GruposApi } from '../../../api/grupos-api';
import type { GrupoDetailResponse } from '../../../api/models';
import { homeLink } from '../../../core/session/home-route';
import { SessionService } from '../../../core/session/session-service';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { SmTimePipe } from '../../../shared/formatting/time-pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { toId } from '../../route-id';
import { canAdvance, canCancel, canEdit, GrupoActions, NEXT_ESTADO, NextEstado } from '../grupo-actions';

/** La miga del encabezado: a dónde vuelve cada rol. */
interface Breadcrumb {
  label: string;
  link: string | readonly unknown[];
}

/**
 * `V-30` Detalle de grupo (RFF-25), para los tres roles: la API decide qué grupos ve cada uno
 * (RN-18), y un `403` lleva al aviso de `V-09` (`ContentState`). La miga sigue al rol: "Grupos"
 * (administrador), "Mis grupos" (profesor) o el curso (estudiante). Los datos, los cupos, los
 * horarios y los avisos fijos según el estado. Las acciones del administrador, según el estado, con
 * `GrupoActions` (RFF-26 a RFF-28) y los cambios de horario con `HorarioDialog` (T9).
 */
@Component({
  selector: 'sm-grupo-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Banner,
    ContentState,
    ContentTemplate,
    DetailHeader,
    MatAnchor,
    MatButton,
    RouterLink,
    SmLabelPipe,
    SmTimePipe,
    StatusBadge,
  ],
  templateUrl: './grupo-detail.html',
  styleUrl: './grupo-detail.scss',
})
export class GrupoDetail {
  private readonly session = inject(SessionService);
  private readonly actions = inject(GrupoActions);
  private readonly router = inject(Router);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();

  protected readonly grupoId = computed(() => toId(this.id()));
  protected readonly grupo = inject(GruposApi).getResource(this.grupoId);

  /** "Ir a Grupos", "Ir a Mis grupos" o "Ir a Mis matrículas", según el rol. */
  protected readonly home = computed(() => homeLink(this.session));

  /** Las acciones son del administrador; el profesor y el estudiante solo consultan. */
  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');

  protected readonly canEdit = canEdit;
  protected readonly canCancel = canCancel;
  protected readonly canAdvance = canAdvance;

  /** La acción de avance del estado, o `null` en Finalizado y Cancelado. */
  protected next(grupo: GrupoDetailResponse): NextEstado | null {
    return NEXT_ESTADO[grupo.estado];
  }

  protected async advance(grupo: GrupoDetailResponse): Promise<void> {
    await this.after(await this.actions.advance(grupo));
  }

  protected async cancel(grupo: GrupoDetailResponse): Promise<void> {
    await this.after(await this.actions.cancel(grupo));
  }

  protected async remove(grupo: GrupoDetailResponse): Promise<void> {
    await this.after(await this.actions.remove(grupo));
  }

  /** Después de un cambio, recarga el detalle; después de eliminar, vuelve a `V-28`. */
  private async after(result: 'changed' | 'removed' | null): Promise<void> {
    if (result === 'changed') this.grupo.reload();
    else if (result === 'removed') await this.router.navigate(['/grupos']);
  }

  protected breadcrumb(grupo: GrupoDetailResponse): Breadcrumb {
    switch (this.session.rol()) {
      case 'Administrador':
        return { label: 'Grupos', link: '/grupos' };
      case 'Profesor':
        return { label: 'Mis grupos', link: '/mis-grupos' };
      default:
        return { label: grupo.cursoNombre, link: ['/cursos', grupo.cursoId] };
    }
  }
}

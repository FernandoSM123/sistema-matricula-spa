import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor } from '@angular/material/button';
import { RouterLink } from '@angular/router';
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

/** La miga del encabezado: a dónde vuelve cada rol. */
interface Breadcrumb {
  label: string;
  link: string | readonly unknown[];
}

/**
 * `V-30` Detalle de grupo (RFF-25), para los tres roles: la API decide qué grupos ve cada uno
 * (RN-18), y un `403` lleva al aviso de `V-09` (`ContentState`). La miga sigue al rol: "Grupos"
 * (administrador), "Mis grupos" (profesor) o el curso (estudiante). Los datos, los cupos, los
 * horarios y los avisos fijos según el estado. El administrador tiene "Editar"; las demás acciones
 * llegan con `GrupoActions` (T8) y los cambios de horario con `HorarioDialog` (T9).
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

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();

  protected readonly grupoId = computed(() => toId(this.id()));
  protected readonly grupo = inject(GruposApi).getResource(this.grupoId);

  /** "Ir a Grupos", "Ir a Mis grupos" o "Ir a Mis matrículas", según el rol. */
  protected readonly home = computed(() => homeLink(this.session));

  /** Las acciones son del administrador; el profesor y el estudiante solo consultan. */
  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');

  /** "Editar", salvo en Finalizado y Cancelado (RFF-24, supuesto 3). */
  protected canEdit(grupo: GrupoDetailResponse): boolean {
    return grupo.estado !== 'Finalizado' && grupo.estado !== 'Cancelado';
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

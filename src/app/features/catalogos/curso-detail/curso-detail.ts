import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, viewChild } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CursosApi } from '../../../api/cursos-api';
import type { CursoResponse } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { SmCurrencyPipe } from '../../../shared/formatting/currency-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { ConfirmService } from '../../../shared/ui/confirm-service';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { NotificationService } from '../../../shared/ui/notification-service';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { toId } from '../route-id';
import { CursoGrupos } from './curso-grupos/curso-grupos';

/**
 * `V-22` Detalle de curso (RFF-20), para todos con sesión. El administrador ve además la etiqueta
 * de estado y las acciones: Editar, Desactivar o Reactivar, y Eliminar (RUI-07). Debajo, la
 * sección "Grupos" (`CursoGrupos`). "Ver historial de cambios" llega con `sistema`.
 */
@Component({
  selector: 'sm-curso-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ContentState,
    ContentTemplate,
    CursoGrupos,
    DetailHeader,
    MatAnchor,
    MatButton,
    RouterLink,
    SmCurrencyPipe,
    SmLabelPipe,
    StatusBadge,
  ],
  templateUrl: './curso-detail.html',
  styleUrl: './curso-detail.scss',
})
export class CursoDetail {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(SessionService);
  private readonly cursosApi = inject(CursosApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();
  // Los filtros de la sección "Grupos", que los normaliza (RUI-11).
  readonly periodoId = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly cursoId = computed(() => toId(this.id()));
  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');
  protected readonly curso = this.cursosApi.getResource(this.cursoId);

  private readonly grupos = viewChild<ElementRef<HTMLElement>>('grupos');

  protected async deactivate(curso: CursoResponse): Promise<void> {
    let showGroups = false;
    const done = await this.confirmService.confirm({
      title: `¿Desactivar el curso ${curso.codigo}?`,
      message:
        'No se podrán crear grupos nuevos de este curso, y deja de aparecer en el listado para estudiantes y ' +
        'profesores. Sus grupos anteriores se conservan. Puede reactivarlo después.',
      action: 'Desactivar curso',
      running: 'Desactivando…',
      run: () => firstValueFrom(this.cursosApi.deactivate(curso.id), { defaultValue: undefined }),
      // RN-37: la sección "Grupos" muestra los vigentes (RFF-20).
      alternative: { code: 'RN-37', label: 'Ver sus grupos', run: async () => (showGroups = true) },
    });
    if (done) this.afterChange('Curso desactivado');
    else if (showGroups) await this.showGroups();
  }

  protected async reactivate(curso: CursoResponse): Promise<void> {
    const done = await this.confirmService.confirm({
      title: `¿Reactivar el curso ${curso.codigo}?`,
      message: 'Volverá a aparecer en los listados y se podrán crear grupos nuevos.',
      action: 'Reactivar curso',
      running: 'Reactivando…',
      run: () => firstValueFrom(this.cursosApi.reactivate(curso.id), { defaultValue: undefined }),
    });
    if (done) this.afterChange('Curso reactivado');
  }

  protected async remove(curso: CursoResponse): Promise<void> {
    let deactivateInstead = false;
    const done = await this.confirmService.confirm({
      title: `¿Eliminar el curso ${curso.codigo}?`,
      message:
        'Solo es posible si el curso nunca tuvo grupos, por ejemplo si se registró por error. Para dejar de ' +
        'ofrecerlo, desactívelo.',
      action: 'Eliminar curso',
      running: 'Eliminando…',
      irreversible: true,
      run: () => firstValueFrom(this.cursosApi.delete(curso.id), { defaultValue: undefined }),
      // RN-34: desactivar en su lugar, con su propia confirmación (RUI-07, wireframe).
      alternative: { code: 'RN-34', label: 'Desactivar en su lugar', run: async () => (deactivateInstead = true) },
    });
    if (done) {
      this.notifications.success('Curso eliminado');
      void this.router.navigate(['/cursos']);
    } else if (deactivateInstead) {
      await this.deactivate(curso);
    }
  }

  private afterChange(message: string): void {
    this.notifications.success(message);
    this.curso.reload();
  }

  /**
   * "Ver sus grupos" (RN-37): lleva a la sección "Grupos" sin filtro de estado, para que se vean los
   * vigentes, y le pasa el foco, que también la desplaza a la vista.
   */
  private async showGroups(): Promise<void> {
    await this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { estado: null },
      queryParamsHandling: 'merge',
      fragment: 'grupos',
    });
    this.grupos()?.nativeElement.focus();
  }
}

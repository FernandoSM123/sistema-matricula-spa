import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CursosApi } from '../../../api/cursos-api';
import type { CursoResponse } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { SmCurrencyPipe } from '../../../shared/formatting/currency-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { CursoActionResult, CursoActions } from '../curso-actions';
import { auditLink } from '../../audit-link';
import { toId } from '../../route-id';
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
    MatIcon,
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
  private readonly actions = inject(CursoActions);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();
  // Los filtros de la sección "Grupos", que los normaliza (RUI-11).
  readonly periodoId = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly cursoId = computed(() => toId(this.id()));
  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');
  protected readonly isEstudiante = computed(() => this.session.rol() === 'Estudiante');
  protected readonly curso = this.cursosApi.getResource(this.cursoId);

  /**
   * "Ver historial de cambios", solo para el administrador: `V-36` con
   * el registro filtrado y su nombre en el estado de la navegación (RFF-40).
   */
  protected readonly historial = computed(() => {
    if (!this.isAdmin() || !this.curso.hasValue()) return null;
    const e = this.curso.value();
    return { registro: auditLink('Curso', e.id, `${e.codigo} · ${e.nombre}`) };
  });

  private readonly grupos = viewChild<ElementRef<HTMLElement>>('grupos');

  constructor() {
    // "Ver sus grupos" desde el listado (RN-37) abre el detalle con #grupos: el foco va a la sección
    // cuando aparece, una sola vez.
    let focusGroups = this.route.snapshot.fragment === 'grupos';
    effect(() => {
      const section = this.grupos();
      if (!focusGroups || section === undefined) return;
      focusGroups = false;
      section.nativeElement.focus();
    });
  }

  protected async deactivate(curso: CursoResponse): Promise<void> {
    await this.after(await this.actions.deactivate(curso));
  }

  protected async reactivate(curso: CursoResponse): Promise<void> {
    await this.after(await this.actions.reactivate(curso));
  }

  protected async remove(curso: CursoResponse): Promise<void> {
    await this.after(await this.actions.remove(curso));
  }

  /** Después de una acción: recarga el curso, vuelve al listado si se eliminó, o lleva a sus grupos. */
  private async after(result: CursoActionResult): Promise<void> {
    if (result === 'changed') this.curso.reload();
    else if (result === 'removed') await this.router.navigate(['/cursos']);
    else if (result === 'showGroups') await this.showGroups();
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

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
import { AulasApi } from '../../../api/aulas-api';
import type { AulaResponse } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { SmNumberPipe } from '../../../shared/formatting/number-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { AulaActionResult, AulaActions } from '../aula-actions';
import { auditLink } from '../../audit-link';
import { toId } from '../../route-id';
import { AulaOcupacion } from './aula-ocupacion/aula-ocupacion';

/**
 * `V-27` Detalle de aula (RFF-22), para el administrador y el profesor. El administrador ve además
 * la etiqueta de estado, las acciones (Editar, Desactivar o Reactivar, y Eliminar, RUI-07) y la
 * sección "Ocupación" (`AulaOcupacion`). Con `409 RN-37`, "Ver la ocupación" lleva a esa sección
 * (supuesto 8 de SPEC-11-catalogos). "Ver historial de cambios", con `sistema`.
 */
@Component({
  selector: 'sm-aula-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AulaOcupacion,
    ContentState,
    ContentTemplate,
    DetailHeader,
    MatAnchor,
    MatButton,
    MatIcon,
    RouterLink,
    SmNumberPipe,
    StatusBadge,
  ],
  templateUrl: './aula-detail.html',
  styleUrl: './aula-detail.scss',
})
export class AulaDetail {
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly aulasApi = inject(AulasApi);
  private readonly actions = inject(AulaActions);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();
  /** El periodo de la ocupación, en la URL del detalle (RUI-11). */
  readonly periodoId = input<string>();

  protected readonly aulaId = computed(() => toId(this.id()));
  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');
  protected readonly aula = this.aulasApi.getResource(this.aulaId);

  /**
   * "Ver historial de cambios", solo para el administrador: `V-36` con
   * el registro filtrado y su nombre en el estado de la navegación (RFF-40).
   */
  protected readonly historial = computed(() => {
    if (!this.isAdmin() || !this.aula.hasValue()) return null;
    const e = this.aula.value();
    return { registro: auditLink('Aula', e.id, `Aula ${e.codigo}`) };
  });

  private readonly route = inject(ActivatedRoute);
  private readonly ocupacion = viewChild<ElementRef<HTMLElement>>('ocupacion');

  constructor() {
    // "Ver la ocupación" desde el listado (RN-37) abre el detalle con #ocupacion: el foco va a la
    // sección cuando aparece, una sola vez.
    let focusOcupacion = this.route.snapshot.fragment === 'ocupacion';
    effect(() => {
      const section = this.ocupacion();
      if (!focusOcupacion || section === undefined) return;
      focusOcupacion = false;
      section.nativeElement.focus();
    });
  }

  protected async deactivate(aula: AulaResponse): Promise<void> {
    await this.after(await this.actions.deactivate(aula));
  }

  protected async reactivate(aula: AulaResponse): Promise<void> {
    await this.after(await this.actions.reactivate(aula));
  }

  protected async remove(aula: AulaResponse): Promise<void> {
    await this.after(await this.actions.remove(aula));
  }

  /** Después de una acción: recarga el aula, vuelve al listado si se eliminó, o lleva a su ocupación. */
  private async after(result: AulaActionResult): Promise<void> {
    if (result === 'changed') this.aula.reload();
    else if (result === 'removed') await this.router.navigate(['/aulas']);
    else if (result === 'showOcupacion') await this.showOcupacion();
  }

  /** "Ver la ocupación" (RN-37): lleva a la sección y le pasa el foco, que también la desplaza a la vista. */
  private async showOcupacion(): Promise<void> {
    await this.router.navigate([], { relativeTo: this.route, queryParamsHandling: 'preserve', fragment: 'ocupacion' });
    this.ocupacion()?.nativeElement.focus();
  }
}

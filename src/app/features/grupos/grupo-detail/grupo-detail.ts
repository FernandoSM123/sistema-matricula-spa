import { ChangeDetectionStrategy, Component, computed, inject, Injector, input, viewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { GruposApi } from '../../../api/grupos-api';
import { MeApi } from '../../../api/me-api';
import type { GrupoDetailResponse, HorarioResponse } from '../../../api/models';
import { NotificationService } from '../../../shared/ui/notification-service';
import { homeLink } from '../../../core/session/home-route';
import { SessionService } from '../../../core/session/session-service';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { SmTimePipe } from '../../../shared/formatting/time-pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { auditLink } from '../../audit-link';
import { toId } from '../../route-id';
import { HorarioDialog, HorarioDialogData } from '../horario-dialog/horario-dialog';
import { EnrollButton, GrupoInscritos, toEnrollGrupo } from '../../matricula';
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
 * `GrupoActions` (RFF-26 a RFF-28); los horarios se agregan con `HorarioDialog` y se quitan en
 * Planificado.
 */
@Component({
  selector: 'sm-grupo-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Banner,
    ContentState,
    ContentTemplate,
    DetailHeader,
    EnrollButton,
    GrupoInscritos,
    MatAnchor,
    MatButton,
    MatIcon,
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
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  private readonly notifications = inject(NotificationService);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();
  // Los parámetros de la sección "Estudiantes inscritos", que se pasan tal cual.
  readonly search = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  /** La sección de inscritos (administrador y profesor), para recargarla después de un cambio. */
  private readonly inscritos = viewChild(GrupoInscritos);

  protected readonly grupoId = computed(() => toId(this.id()));
  protected readonly grupo = inject(GruposApi).getResource(this.grupoId);

  /** "Ir a Grupos", "Ir a Mis grupos" o "Ir a Mis matrículas", según el rol. */
  protected readonly home = computed(() => homeLink(this.session));

  /** Las acciones son del administrador; el profesor y el estudiante solo consultan. */
  protected readonly isAdmin = computed(() => this.session.rol() === 'Administrador');

  /**
   * "Ver historial de cambios", solo para el administrador: `V-36` con
   * el registro filtrado y su nombre en el estado de la navegación (RFF-40).
   */
  protected readonly historial = computed(() => {
    if (!this.isAdmin() || !this.grupo.hasValue()) return null;
    const e = this.grupo.value();
    return { registro: auditLink('Grupo', e.id, `Grupo ${e.nrc}`) };
  });

  /** "Estudiantes inscritos" (RFF-38): el administrador y el profesor (solo llega a los suyos, RN-18). */
  protected readonly showInscritos = computed(() => this.session.rol() !== 'Estudiante');

  /** El estudiante: "Matricular" o "Ya matriculado" en el encabezado (RFF-30, `EnrollButton`). */
  protected readonly isEstudiante = computed(() => this.session.rol() === 'Estudiante');

  /** Sus matrículas activas del periodo del grupo, para "Ya matriculado" (supuesto 6 de SPEC-15-matricula). */
  private readonly matriculasActivas = inject(MeApi).matriculasResource(() =>
    this.isEstudiante() && this.grupo.hasValue()
      ? { estado: 'Activa', periodoId: this.grupo.value().periodoId, pageSize: 100 }
      : undefined,
  );

  /** Las matrículas activas; `null` mientras no se saben. */
  protected readonly activas = computed(() =>
    this.matriculasActivas.hasValue() ? this.matriculasActivas.value().items : null,
  );

  protected readonly enrollGrupo = computed(() => (this.grupo.hasValue() ? toEnrollGrupo(this.grupo.value()) : null));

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

  /** "Quitar" un bloque, solo en Planificado (RF-48). */
  protected canRemoveHorarios(grupo: GrupoDetailResponse): boolean {
    return this.isAdmin() && grupo.estado === 'Planificado';
  }

  /** "Agregar horario": con `201`, el detalle toma la respuesta sin otra petición. */
  protected async addHorario(grupo: GrupoDetailResponse): Promise<void> {
    const ref = this.dialog.open<HorarioDialog, HorarioDialogData, GrupoDetailResponse>(HorarioDialog, {
      data: { grupo },
      // El inyector de la vista: la ventana usa el adaptador de fechas del área (§2.5).
      injector: this.injector,
      // El día, el primer campo: no la X de arriba (COR-SPA-02 C-07).
      autoFocus: 'mat-select',
      restoreFocus: true,
      maxWidth: '32rem',
      width: 'calc(100vw - 32px)',
    });
    const updated = await firstValueFrom(ref.afterClosed());
    if (!updated) return;
    this.grupo.set(updated);
    this.notifications.success('Horario agregado');
  }

  protected async removeHorario(grupo: GrupoDetailResponse, horario: HorarioResponse): Promise<void> {
    await this.after(await this.actions.removeHorario(grupo, horario));
  }

  protected async remove(grupo: GrupoDetailResponse): Promise<void> {
    await this.after(await this.actions.remove(grupo));
  }

  /** Retirar a un inscrito cambia los cupos: se recarga el detalle. */
  protected reloadGrupo(): void {
    this.grupo.reload();
  }

  /**
   * Después de un cambio, recarga el detalle y los inscritos (cancelar retira sus matrículas);
   * después de eliminar, vuelve a `V-28`.
   */
  private async after(result: 'changed' | 'removed' | null): Promise<void> {
    if (result === 'changed') {
      this.grupo.reload();
      this.inscritos()?.reload();
    } else if (result === 'removed') await this.router.navigate(['/grupos']);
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

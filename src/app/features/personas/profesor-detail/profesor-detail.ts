import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTab, MatTabContent, MatTabGroup } from '@angular/material/tabs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProfesoresApi } from '../../../api/profesores-api';
import type { ProfesorResponse } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { SmDateTimePipe } from '../../../shared/formatting/date-time-pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { HorarioSection, ProfesorGrupos } from '../../matricula';
import { auditLink } from '../../audit-link';
import { toId } from '../../route-id';
import { ProfesorActionResult, ProfesorActions } from '../profesor-actions';
import { PersonaDetailState } from '../persona-detail-state';
import { nombreCompleto } from '../persona-name';
import { protectedNote, proteccionMarca } from '../protected-note';

/** Las pestañas, con su nombre en la URL (`?pestana=grupos`, §6.2 fila 11). */
const TABS = ['datos', 'grupos', 'horario'] as const;

/**
 * `V-19` Detalle de profesor (RFF-14 a RFF-17), para el administrador: las acciones según el estado
 * y tres pestañas, Datos, Grupos (`ProfesorGrupos`, RFF-37) y Horario (`HorarioSection`), con la
 * activa en la URL (`?pestana=`, §6.2 fila 11). Cada pestaña se crea al abrirla, con sus propios
 * parámetros, que salen al cambiar de pestaña (supuesto 8 de SPEC-15-matricula). Al llegar del registro
 * con `correoEnviado: false`, el aviso fijo de RFF-12, que viaja en el estado de la navegación y no
 * vuelve al recargar (supuesto 4).
 */
@Component({
  selector: 'sm-profesor-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Banner,
    ContentState,
    ContentTemplate,
    DetailHeader,
    HorarioSection,
    MatAnchor,
    MatButton,
    MatIcon,
    MatTab,
    MatTabContent,
    MatTabGroup,
    ProfesorGrupos,
    RouterLink,
    SmDatePipe,
    SmDateTimePipe,
    StatusBadge,
  ],
  templateUrl: './profesor-detail.html',
  styleUrl: './profesor-detail.scss',
})
export class ProfesorDetail {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly actions = inject(ProfesorActions);
  private readonly session = inject(SessionService);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();
  // La pestaña y los parámetros de la que está abierta (supuesto 8).
  readonly pestana = input<string>();
  readonly periodoId = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly selectedIndex = computed(() => Math.max(0, TABS.indexOf(this.pestana() as never)));

  protected readonly nombreCompleto = nombreCompleto;

  /**
   * Una cuenta protegida lleva su marca y, en lugar de las acciones de cuenta, la nota (RN-53, decisión 2
   * de SPEC-20-modo-demo). Los grupos y el horario no cambian: los datos relacionados no se protegen.
   */
  protected readonly proteccionMarca = proteccionMarca;
  protected canChange(profesor: ProfesorResponse): boolean {
    return this.session.canChange(profesor);
  }
  protected note(profesor: ProfesorResponse): string | null {
    return this.canChange(profesor) ? null : protectedNote(profesor.proteccion);
  }
  protected readonly profesorId = computed(() => toId(this.id()));
  protected readonly profesor = inject(ProfesoresApi).getResource(this.profesorId);

  /**
   * "Ver historial de cambios" y "Ver historial de la cuenta" (decisión 1 de SPEC-16-sistema): `V-36` con
   * el registro filtrado y su nombre en el estado de la navegación (RFF-40).
   */
  protected readonly historial = computed(() => {
    if (!this.profesor.hasValue()) return null;
    const e = this.profesor.value();
    const name = nombreCompleto(e);
    return { registro: auditLink('Profesor', e.id, name), cuenta: auditLink('Usuario', e.usuarioId, name) };
  });

  /** El estado de la navegación, si se llegó desde el registro (RFF-12). */
  private readonly created = this.router.currentNavigation()?.extras.state as PersonaDetailState | undefined;
  /** El aviso de `correoEnviado: false`, solo si se llegó desde el registro con él. */
  protected readonly correoNoEnviado = signal(this.created?.correoNoEnviado === true);
  /** El correo no salió por el tope de RN-54: el aviso va sin "Reenviar temporal" (COR-SPA-04 C-02). */
  protected readonly topeCorreoAlcanzado = this.created?.topeCorreoAlcanzado === true;

  /** Reenviar con éxito resuelve el aviso fijo (RUI-21). */
  protected async resend(profesor: ProfesorResponse): Promise<void> {
    const result = await this.actions.resendTemporaryPassword(profesor);
    if (result !== null) this.correoNoEnviado.set(false);
    await this.after(result);
  }

  protected async deactivate(profesor: ProfesorResponse): Promise<void> {
    await this.after(await this.actions.deactivate(profesor));
  }

  protected async reactivate(profesor: ProfesorResponse): Promise<void> {
    await this.after(await this.actions.reactivate(profesor));
  }

  protected async remove(profesor: ProfesorResponse): Promise<void> {
    await this.after(await this.actions.remove(profesor));
  }

  /** Cambiar de pestaña deja solo la pestaña en la URL (supuesto 8); "Datos" va sin parámetro. */
  protected selectTab(index: number): void {
    if (index === this.selectedIndex()) return;
    this.openTab(TABS[index]);
  }

  private openTab(tab: (typeof TABS)[number]): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: tab === 'datos' ? {} : { pestana: tab } });
  }

  /**
   * Después de una acción: recarga el profesor, vuelve al listado si se eliminó, o abre la pestaña
   * "Grupos" con "Ver sus grupos" (`409 RN-37`).
   */
  private async after(result: ProfesorActionResult): Promise<void> {
    if (result === 'changed') this.profesor.reload();
    else if (result === 'removed') await this.router.navigate(['/profesores']);
    else if (result === 'showGrupos') this.openTab('grupos');
  }
}

import { ChangeDetectionStrategy, Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTab, MatTabContent, MatTabGroup } from '@angular/material/tabs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EstudiantesApi } from '../../../api/estudiantes-api';
import type { EstudianteResponse } from '../../../api/models';
import { SessionService } from '../../../core/session/session-service';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { SmDateTimePipe } from '../../../shared/formatting/date-time-pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { DetailHeader } from '../../../shared/ui/detail-header/detail-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { EnrollAction, HorarioSection, MatriculaTable } from '../../matricula';
import { auditLink } from '../../audit-link';
import { toId } from '../../route-id';
import { EstudianteActionResult, EstudianteActions } from '../estudiante-actions';
import { PersonaDetailState } from '../persona-detail-state';
import { nombreCompleto } from '../persona-name';
import { protectedNote, proteccionMarca } from '../protected-note';

/** Las pestañas, con su nombre en la URL (`?pestana=matriculas`, §6.2 fila 11). */
const TABS = ['datos', 'matriculas', 'horario'] as const;

/**
 * `V-16` Detalle de estudiante (RFF-14 a RFF-17), para el administrador: las acciones según el estado
 * y tres pestañas (SPEC-15-matricula): Datos, Matrículas (`MatriculaTable`, RFF-35) y Horario
 * (`HorarioSection`), con la activa en la URL (`?pestana=`, §6.2 fila 11). Cada pestaña se crea al
 * abrirla, con sus propios parámetros, que salen al cambiar de pestaña (supuesto 8 de SPEC-15-matricula).
 * Al llegar del registro con `correoEnviado: false`, el aviso fijo de RFF-12, que viaja en el estado
 * de la navegación y no vuelve al recargar (supuesto 4).
 */
@Component({
  selector: 'sm-estudiante-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Banner,
    ContentState,
    ContentTemplate,
    DetailHeader,
    HorarioSection,
    MatriculaTable,
    MatTab,
    MatTabContent,
    MatTabGroup,
    MatAnchor,
    MatButton,
    MatIcon,
    RouterLink,
    SmDatePipe,
    SmDateTimePipe,
    StatusBadge,
  ],
  templateUrl: './estudiante-detail.html',
  styleUrl: './estudiante-detail.scss',
})
export class EstudianteDetail {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly actions = inject(EstudianteActions);
  private readonly session = inject(SessionService);
  private readonly enrollAction = inject(EnrollAction);
  /** La lista de la pestaña "Matrículas", para recargarla después de matricular. */
  private readonly matriculas = viewChild(MatriculaTable);

  /** El `:id` de la dirección (withComponentInputBinding, §3.4). */
  readonly id = input<string>();
  /** La pestaña y los parámetros de la activa, de la URL. */
  readonly pestana = input<string>();
  readonly search = input<string>();
  readonly periodoId = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly selectedIndex = computed(() => Math.max(0, TABS.indexOf(this.pestana() as never)));

  protected readonly nombreCompleto = nombreCompleto;

  /**
   * Una cuenta protegida lleva su marca y, en lugar de las acciones de cuenta, la nota (RN-53, decisión 2
   * de SPEC-20-modo-demo). Las matrículas y el horario no cambian: los datos relacionados no se protegen.
   */
  protected readonly proteccionMarca = proteccionMarca;
  protected canChange(estudiante: EstudianteResponse): boolean {
    return this.session.canChange(estudiante);
  }
  protected note(estudiante: EstudianteResponse): string | null {
    return this.canChange(estudiante) ? null : protectedNote(estudiante.proteccion);
  }
  protected readonly estudianteId = computed(() => toId(this.id()));
  protected readonly estudiante = inject(EstudiantesApi).getResource(this.estudianteId);

  /**
   * "Ver historial de cambios" y "Ver historial de la cuenta" (decisión 1 de SPEC-16-sistema): `V-36` con
   * el registro filtrado y su nombre en el estado de la navegación (RFF-40).
   */
  protected readonly historial = computed(() => {
    if (!this.estudiante.hasValue()) return null;
    const e = this.estudiante.value();
    const name = nombreCompleto(e);
    return { registro: auditLink('Estudiante', e.id, name), cuenta: auditLink('Usuario', e.usuarioId, name) };
  });

  /** El estado de la navegación, si se llegó desde el registro (RFF-12). */
  private readonly created = this.router.currentNavigation()?.extras.state as PersonaDetailState | undefined;
  /** El aviso de `correoEnviado: false`, solo si se llegó desde el registro con él. */
  protected readonly correoNoEnviado = signal(this.created?.correoNoEnviado === true);
  /** El correo no salió por el tope de RN-54: el aviso va sin "Reenviar temporal" (COR-SPA-04 C-02). */
  protected readonly topeCorreoAlcanzado = this.created?.topeCorreoAlcanzado === true;

  /** Reenviar con éxito resuelve el aviso fijo (RUI-21). */
  protected async resend(estudiante: EstudianteResponse): Promise<void> {
    const result = await this.actions.resendTemporaryPassword(estudiante);
    if (result !== null) this.correoNoEnviado.set(false);
    await this.after(result);
  }

  protected async deactivate(estudiante: EstudianteResponse): Promise<void> {
    await this.after(await this.actions.deactivate(estudiante));
  }

  protected async reactivate(estudiante: EstudianteResponse): Promise<void> {
    await this.after(await this.actions.reactivate(estudiante));
  }

  protected async remove(estudiante: EstudianteResponse): Promise<void> {
    await this.after(await this.actions.remove(estudiante));
  }

  /** "Matricular" (RFF-31): abre `V-32` del administrador; con éxito, la lista se recarga. */
  protected async enroll(estudiante: EstudianteResponse): Promise<void> {
    const matricula = await this.enrollAction.enroll({ id: estudiante.id, nombreCompleto: nombreCompleto(estudiante) });
    if (matricula) this.matriculas()?.reload();
  }

  /** Cambiar de pestaña deja solo la pestaña en la URL: los filtros son de la anterior (supuesto 8). */
  protected selectTab(index: number): void {
    if (index === this.selectedIndex()) return;
    this.openTab(TABS[index]);
  }

  private openTab(tab: (typeof TABS)[number]): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: tab === 'datos' ? {} : { pestana: tab } });
  }

  /**
   * Después de una acción: recarga el estudiante, vuelve al listado si se eliminó, o abre
   * "Matrículas" con "Ver sus matrículas" (`409 RN-36`).
   */
  private async after(result: EstudianteActionResult): Promise<void> {
    if (result === 'changed') this.estudiante.reload();
    else if (result === 'removed') await this.router.navigate(['/estudiantes']);
    else if (result === 'showMatriculas') this.openTab('matriculas');
  }
}

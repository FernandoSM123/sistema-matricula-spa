import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import type { CambioEstadoGrupoResponse } from '../../../../api/models';
import { SmLabelPipe } from '../../../../shared/formatting/label-pipe';
import { CARDS_QUERY } from '../../../../shared/ui/paginated-list/paginated-list';

/**
 * Una sección de la vista previa de `V-39` (RFF-42): los grupos en el orden de la API (curso y NRC),
 * sin paginación. El NRC abre `V-30` en la misma pestaña (supuesto 5). Como los listados (§6.2,
 * `PaginatedList`), es una tabla desde 600 px y tarjetas por debajo (RUI-14). Con `showMotivo`,
 * agrega la columna Motivo de los excluidos.
 */
@Component({
  selector: 'sm-cambio-estado-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatTableModule, RouterLink, SmLabelPipe],
  templateUrl: './cambio-estado-table.html',
  styleUrl: './cambio-estado-table.scss',
})
export class CambioEstadoTable {
  readonly grupos = input.required<readonly CambioEstadoGrupoResponse[]>();
  /** Para los lectores de pantalla: el título de la sección. */
  readonly label = input.required<string>();
  readonly showMotivo = input(false, { transform: booleanAttribute });

  protected readonly columns = computed(() => {
    const base = ['nrc', 'curso', 'profesor', 'modalidad', 'cupos'];
    return this.showMotivo() ? [...base, 'motivo'] : base;
  });

  protected readonly cards = toSignal(
    inject(BreakpointObserver)
      .observe(CARDS_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
}

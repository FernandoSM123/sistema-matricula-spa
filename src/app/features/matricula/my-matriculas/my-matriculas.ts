import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatAnchor } from '@angular/material/button';
import { MatTab, MatTabContent, MatTabGroup } from '@angular/material/tabs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PeriodosApi } from '../../../api/periodos-api';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { asApiError } from '../../../shared/ui/as-api-error';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { MatriculaTable } from '../matricula-table/matricula-table';

/** Las pestañas, con su nombre en la URL (`?pestana=historial`, §6.2 fila 11). */
const TABS = ['actuales', 'historial'] as const;

/** El estado de la navegación al llegar de matricular: la matrícula nueva (supuesto 5 de SPEC-15-matricula). */
export interface MyMatriculasState {
  nueva?: number;
}

/**
 * `V-31` Mis matrículas (RFF-32), la página de inicio del estudiante: la barra del periodo vigente y
 * dos pestañas sobre `GET /me/matriculas`, "Actuales" (las activas del vigente) e "Historial" (todas,
 * con filtros). La pestaña, los filtros y la página viven en la URL (RUI-11); cada pestaña tiene sus
 * parámetros, que salen al cambiar de pestaña (supuesto 8). Al llegar de matricular, la matrícula
 * nueva lleva la marca "Nueva" hasta recargar.
 */
@Component({
  selector: 'sm-my-matriculas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ContentState,
    ContentTemplate,
    MatAnchor,
    MatriculaTable,
    MatTab,
    MatTabContent,
    MatTabGroup,
    RouterLink,
    SmDatePipe,
  ],
  templateUrl: './my-matriculas.html',
  styleUrl: './my-matriculas.scss',
})
export class MyMatriculas {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly nuevaId =
    (this.router.currentNavigation()?.extras.state as MyMatriculasState | undefined)?.nueva ?? null;

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly pestana = input<string>();
  readonly search = input<string>();
  readonly periodoId = input<string>();
  readonly estado = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly vigente = inject(PeriodosApi).vigenteResource();

  /** El vigente para la lista: `null` si no hay (`404`) o no se pudo saber; `undefined` mientras carga. */
  protected readonly vigenteValue = computed(() => {
    if (this.vigente.hasValue()) return this.vigente.value();
    return this.vigente.status() === 'error' ? null : undefined;
  });

  /** Sin periodo vigente (`404`): "Actuales" muestra el aviso y la barra no se muestra. */
  protected readonly noVigente = computed(() => {
    const error = this.vigente.error();
    return error !== undefined && asApiError(error).status === 404;
  });

  protected readonly selectedIndex = computed(() => Math.max(0, TABS.indexOf(this.pestana() as never)));

  /** Cambiar de pestaña deja solo la pestaña en la URL: los filtros son de la anterior (supuesto 8). */
  protected selectTab(index: number): void {
    if (index === this.selectedIndex()) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: index === 0 ? {} : { pestana: TABS[index] },
    });
  }
}

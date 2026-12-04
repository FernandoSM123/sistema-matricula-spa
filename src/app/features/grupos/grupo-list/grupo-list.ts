import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAnchor, MatIconButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map, Observable } from 'rxjs';
import { CursosApi } from '../../../api/cursos-api';
import { GruposApi } from '../../../api/grupos-api';
import type { CursoResponse, EstadoGrupo, GrupoResponse, Modalidad, ProfesorResponse } from '../../../api/models';
import { PeriodosApi } from '../../../api/periodos-api';
import { ProfesoresApi } from '../../../api/profesores-api';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { asApiError } from '../../../shared/ui/as-api-error';
import { Banner } from '../../../shared/ui/banner/banner';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { ColumnTemplate, PageChange, PaginatedList } from '../../../shared/ui/paginated-list/paginated-list';
import { PeriodoSelect, PeriodoValue, TODOS_PERIODOS } from '../../../shared/ui/periodo-select/periodo-select';
import { SearchOption, SearchSelect } from '../../../shared/ui/search-select/search-select';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { canAdvance, canCancel, canEdit, GrupoActions, NEXT_ESTADO, NextEstado } from '../grupo-actions';
import {
  ESTADOS_GRUPO,
  GrupoSelection,
  MODALIDADES,
  toGrupoQueryParams,
  toGrupoSelection,
  toGruposApiFilters,
} from './grupo-params';

/** Los periodos del filtro: los más recientes primero, como los ordena la API (supuesto 8). */
const PERIODOS_FILTER = { pageSize: 100 } as const;

/** Las coincidencias de los filtros de curso y profesor: hasta 10, incluidos los inactivos (decisión 3). */
const SEARCH_FILTER = { pageSize: 10, incluirInactivos: true } as const;

/** "ING-101 · Inglés conversacional I", como la columna Curso. */
function cursoText(curso: CursoResponse): string {
  return `${curso.codigo} · ${curso.nombre}`;
}

function profesorText(profesor: ProfesorResponse): string {
  return `${profesor.nombre} ${profesor.apellidos}`;
}

/** Los inactivos se marcan en la opción, porque el filtro también los busca. */
function inactiveDetail(activo: boolean): string | undefined {
  return activo ? undefined : 'Inactivo';
}

/**
 * `V-28` Grupos (RFF-23), la página de inicio del administrador. El estado del listado vive en la
 * URL y llega como `input()` (§3.4). Sin periodo en la URL, el vigente; sin vigente, todos, con un
 * aviso. El curso y el profesor se eligen con `SearchSelect`, que busca al presionar Enter
 * (decisión 3); con su id en la URL, la vista pide su nombre, y un id que no existe se quita.
 */
@Component({
  selector: 'sm-grupo-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Banner,
    ColumnTemplate,
    ContentState,
    ContentTemplate,
    FilterBar,
    MatAnchor,
    MatFormField,
    MatIcon,
    MatIconButton,
    MatLabel,
    MatMenu,
    MatMenuContent,
    MatMenuItem,
    MatMenuTrigger,
    MatOption,
    MatSelect,
    MatTooltip,
    PaginatedList,
    PeriodoSelect,
    ReactiveFormsModule,
    RouterLink,
    SearchSelect,
    SmLabelPipe,
    StatusBadge,
  ],
  templateUrl: './grupo-list.html',
  styleUrl: './grupo-list.scss',
})
export class GrupoList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly periodosApi = inject(PeriodosApi);
  private readonly cursosApi = inject(CursosApi);
  private readonly profesoresApi = inject(ProfesoresApi);

  // Los parámetros de la URL, con los nombres de la API (withComponentInputBinding, §3.4).
  readonly search = input<string>();
  readonly periodoId = input<string>();
  readonly cursoId = input<string>();
  readonly profesorId = input<string>();
  readonly estado = input<string>();
  readonly modalidad = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly estados = ESTADOS_GRUPO;
  protected readonly modalidades = MODALIDADES;

  protected readonly selection = computed(() =>
    toGrupoSelection({
      search: this.search(),
      periodoId: this.periodoId(),
      cursoId: this.cursoId(),
      profesorId: this.profesorId(),
      estado: this.estado(),
      modalidad: this.modalidad(),
      page: this.page(),
      pageSize: this.pageSize(),
    }),
  );

  protected readonly periodos = this.periodosApi.listResource(() => PERIODOS_FILTER);
  private readonly vigente = this.periodosApi.vigenteResource();

  /** El id del vigente; `null` si no hay (`404`) o no se pudo saber; `undefined` mientras carga. */
  private readonly vigenteId = computed<number | null | undefined>(() => {
    if (this.vigente.hasValue()) return this.vigente.value().id;
    return this.vigente.status() === 'error' ? null : undefined;
  });

  protected readonly vigenteSelectId = computed(() => this.vigenteId() ?? null);

  /** El periodo que muestra el filtro: el elegido o, sin elegir, el vigente (o todos si no hay). */
  protected readonly periodoValue = computed<PeriodoValue>(() => {
    const periodo = this.selection().periodo;
    if (periodo !== undefined) return periodo;
    const vigenteId = this.vigenteId();
    return vigenteId === undefined ? null : (vigenteId ?? TODOS_PERIODOS);
  });

  /** Sin vigente y sin periodo elegido: todos los periodos, con el aviso del wireframe. */
  protected readonly noVigente = computed(() => this.selection().periodo === undefined && this.vigenteId() === null);

  /** Los filtros de la consulta, comparados por valor, para no repetir la petición. */
  private readonly apiFilters = computed(() => toGruposApiFilters(this.selection(), this.vigenteId()), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });

  protected readonly grupos = inject(GruposApi).listResource(this.apiFilters);
  private readonly actions = inject(GrupoActions);

  /** Hay algún filtro aplicado; el periodo no cuenta, como en el wireframe (RUI-11, RUI-13). */
  protected readonly filtered = computed(() => {
    const { search, cursoId, profesorId, estado, modalidad } = this.selection();
    return !!search || !!cursoId || !!profesorId || !!estado || !!modalidad;
  });

  /** El nombre del periodo filtrado, para el vacío: "No hay grupos en el periodo 2026-III.". */
  protected readonly periodoNombre = computed(() => {
    const value = this.periodoValue();
    if (typeof value !== 'number') return null;
    const fromList = this.periodos.hasValue() ? this.periodos.value().items.find((p) => p.id === value) : undefined;
    const vigente = this.vigente.hasValue() ? this.vigente.value() : undefined;
    return fromList?.nombre ?? (vigente?.id === value ? vigente.nombre : null);
  });

  // Los filtros de curso y profesor (decisión 3): un control suelto, que sigue a la URL.
  protected readonly curso = new FormControl<number | null>(null);
  protected readonly profesor = new FormControl<number | null>(null);

  /** El curso y el profesor de la URL, para mostrar su nombre al recargar o volver atrás. */
  private readonly cursoFiltrado = this.cursosApi.getResource(() => this.selection().cursoId ?? null);
  private readonly profesorFiltrado = this.profesoresApi.getResource(() => this.selection().profesorId ?? null);

  protected readonly cursoInitialText = computed(() =>
    this.cursoFiltrado.hasValue() ? cursoText(this.cursoFiltrado.value()) : undefined,
  );
  protected readonly profesorInitialText = computed(() =>
    this.profesorFiltrado.hasValue() ? profesorText(this.profesorFiltrado.value()) : undefined,
  );

  protected readonly searchCursos = (text: string): Observable<SearchOption[]> =>
    this.cursosApi
      .list({ ...SEARCH_FILTER, search: text })
      .pipe(map((page) => page.items.map((c) => ({ id: c.id, text: cursoText(c), detail: inactiveDetail(c.activo) }))));

  protected readonly searchProfesores = (text: string): Observable<SearchOption[]> =>
    this.profesoresApi
      .list({ ...SEARCH_FILTER, search: text })
      .pipe(
        map((page) => page.items.map((p) => ({ id: p.id, text: profesorText(p), detail: inactiveDetail(p.activo) }))),
      );

  constructor() {
    // La URL manda: al volver atrás o limpiar los filtros, los controles toman su valor.
    effect(() => {
      const { cursoId, profesorId } = this.selection();
      if (this.curso.value !== (cursoId ?? null)) this.curso.setValue(cursoId ?? null, { emitEvent: false });
      if (this.profesor.value !== (profesorId ?? null)) {
        this.profesor.setValue(profesorId ?? null, { emitEvent: false });
      }
    });
    // Elegir una coincidencia aplica el filtro; la "x" (o escribir otra vez) lo quita.
    this.curso.valueChanges.pipe(takeUntilDestroyed()).subscribe((id) => {
      if (id !== (this.selection().cursoId ?? null)) this.applyFilter({ cursoId: id ?? undefined });
    });
    this.profesor.valueChanges.pipe(takeUntilDestroyed()).subscribe((id) => {
      if (id !== (this.selection().profesorId ?? null)) this.applyFilter({ profesorId: id ?? undefined });
    });
    // Un curso o un profesor de la URL que no existe se quita del filtro, sin dejar la dirección vieja.
    effect(() => {
      if (this.isNotFound(this.cursoFiltrado.error())) this.removeMissing({ cursoId: undefined });
    });
    effect(() => {
      if (this.isNotFound(this.profesorFiltrado.error())) this.removeMissing({ profesorId: undefined });
    });
  }

  protected applySearch(search: string): void {
    this.applyFilter({ search });
  }

  protected applyPeriodo(periodo: number | typeof TODOS_PERIODOS): void {
    this.applyFilter({ periodo });
  }

  protected applyEstado(estado: EstadoGrupo | undefined): void {
    this.applyFilter({ estado });
  }

  protected applyModalidad(modalidad: Modalidad | undefined): void {
    this.applyFilter({ modalidad });
  }

  /** Quita los filtros y conserva el periodo y el tamaño de página. */
  protected clearFilters(): void {
    const { periodo, pageSize } = this.selection();
    this.navigate({ periodo, page: 1, pageSize });
  }

  /** Cambiar de página o de tamaño conserva los filtros (RUI-10). */
  protected changePage({ page, pageSize }: PageChange): void {
    this.navigate({ ...this.selection(), page, pageSize });
  }

  protected readonly canEdit = canEdit;
  protected readonly canCancel = canCancel;
  protected readonly canAdvance = canAdvance;

  /** La acción de avance del estado, o `null` en Finalizado y Cancelado. */
  protected next(grupo: GrupoResponse): NextEstado | null {
    return NEXT_ESTADO[grupo.estado];
  }

  protected async advance(grupo: GrupoResponse): Promise<void> {
    this.after(await this.actions.advance(grupo));
  }

  protected async cancel(grupo: GrupoResponse): Promise<void> {
    this.after(await this.actions.cancel(grupo));
  }

  protected async remove(grupo: GrupoResponse): Promise<void> {
    this.after(await this.actions.remove(grupo));
  }

  /** Después de cualquier acción que cambió algo, el listado se recarga. */
  private after(result: 'changed' | 'removed' | null): void {
    if (result !== null) this.grupos.reload();
  }

  private isNotFound(error: unknown): boolean {
    return error !== undefined && asApiError(error).status === 404;
  }

  private applyFilter(change: Partial<GrupoSelection>): void {
    this.navigate({ ...this.selection(), ...change, page: 1 });
  }

  private removeMissing(change: Partial<GrupoSelection>): void {
    this.navigate({ ...this.selection(), ...change }, true);
  }

  private navigate(selection: GrupoSelection, replaceUrl = false): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toGrupoQueryParams(selection), replaceUrl });
  }
}

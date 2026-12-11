import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAnchor } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom, map, Observable, tap } from 'rxjs';
import type { ApiError } from '../../../api/api-error';
import { AulasApi } from '../../../api/aulas-api';
import { CursosApi } from '../../../api/cursos-api';
import { GruposApi } from '../../../api/grupos-api';
import type { AulaResponse, GrupoDetailResponse, Modalidad } from '../../../api/models';
import { PeriodosApi } from '../../../api/periodos-api';
import { ProfesoresApi } from '../../../api/profesores-api';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes-guard';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { toLabel } from '../../../shared/formatting/labels';
import { warnBeforeUnload } from '../../../shared/forms/before-unload';
import { FieldError } from '../../../shared/forms/field-error/field-error';
import { focusFirstError } from '../../../shared/forms/focus-first-error';
import { FormErrors } from '../../../shared/forms/form-errors/form-errors';
import { LIMITS } from '../../../shared/forms/limits';
import { retryCountdown } from '../../../shared/forms/retry-countdown';
import { applyServerErrors } from '../../../shared/forms/server-errors';
import { greaterThan, integer } from '../../../shared/forms/validators';
import { ActionError } from '../../../shared/ui/action-error/action-error';
import { Banner } from '../../../shared/ui/banner/banner';
import { ClearButton } from '../../../shared/ui/clear-button/clear-button';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';
import { NotificationService } from '../../../shared/ui/notification-service';
import { SearchOption, SearchSelect } from '../../../shared/ui/search-select/search-select';
import { SubmitButton } from '../../../shared/ui/submit-button/submit-button';
import { toId } from '../../route-id';
import { uppercase } from '../../uppercase';
import { MODALIDADES } from '../grupo-list/grupo-params';
import { syncAula, usesAula } from './grupo-aula';
import { editableFields } from './grupo-editable';
import { toGrupoForm, toGrupoRequest } from './grupo-request';

/** Las opciones de los selectores con búsqueda: hasta 10, solo activos (supuesto 9). */
const SEARCH_FILTER = { pageSize: 10 } as const;

/**
 * `V-29` Registrar o editar grupo (RFF-24), del administrador: `/grupos/nuevo` y
 * `/grupos/:id/editar`. El periodo, el curso, el profesor y el aula se eligen con `SearchSelect`
 * (RN-17); al registrar, el periodo empieza en el vigente. El aula depende de la modalidad
 * (`grupo-aula.ts`), y junto al cupo se muestra la capacidad del aula (RN-09, que decide la API).
 * Al editar, los campos siguen al estado (`grupo-editable.ts`, supuesto 4), y un grupo Finalizado o
 * Cancelado no muestra el formulario (supuesto 3). Los `409` y el `404` de un dato referenciado van
 * arriba, sin perder lo escrito (decisión 2). Con éxito abre el detalle (`V-30`) con su aviso. Con
 * cambios sin guardar, pregunta antes de salir (RUI-09).
 */
@Component({
  selector: 'sm-grupo-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActionError,
    Banner,
    ClearButton,
    ContentState,
    ContentTemplate,
    FieldError,
    FormErrors,
    MatAnchor,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    MatSuffix,
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    SearchSelect,
    SmLabelPipe,
    SubmitButton,
  ],
  templateUrl: './grupo-form.html',
  styleUrl: './grupo-form.scss',
})
export class GrupoForm implements HasUnsavedChanges {
  private readonly gruposApi = inject(GruposApi);
  private readonly periodosApi = inject(PeriodosApi);
  private readonly cursosApi = inject(CursosApi);
  private readonly profesoresApi = inject(ProfesoresApi);
  private readonly aulasApi = inject(AulasApi);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  /** El `:id` de `/grupos/:id/editar`; sin él, registro. */
  readonly id = input<string>();

  protected readonly editing = computed(() => this.id() !== undefined);
  protected readonly grupoId = computed(() => toId(this.id()));
  protected readonly grupo = this.gruposApi.getResource(() => (this.editing() ? this.grupoId() : null));

  protected readonly limits = LIMITS.grupo;
  protected readonly modalidades = MODALIDADES;
  protected readonly uppercase = uppercase;

  protected readonly form = inject(NonNullableFormBuilder).group({
    nrc: ['', [Validators.required, Validators.maxLength(LIMITS.grupo.nrc)]],
    periodoId: [null as number | null, Validators.required],
    cursoId: [null as number | null, Validators.required],
    profesorId: [null as number | null, Validators.required],
    modalidad: [null as Modalidad | null, Validators.required],
    aulaId: [null as number | null, Validators.required],
    cupo: [null as number | null, [Validators.required, integer, greaterThan(0)]],
  });

  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly formErrors = signal<string[]>([]);
  protected readonly waitSeconds = retryCountdown(this.error);

  /**
   * El vigente: al registrar, el periodo empieza en él; al registrar y al editar, se marca
   * "(vigente)", como en `PeriodoSelect` (COR-SPA-02 C-06). Al editar, se pide cuando llega un
   * grupo que se puede editar.
   */
  private readonly vigente = this.periodosApi.vigenteResource(
    () => !this.editing() || (this.loaded() !== null && this.editable().editable),
  );
  private readonly vigenteId = computed(() => (this.vigente.hasValue() ? this.vigente.value().id : null));

  /** El nombre de un periodo, con "(vigente)" si lo es. */
  private periodoText(id: number, nombre: string): string {
    return id === this.vigenteId() ? `${nombre} (vigente)` : nombre;
  }

  /** El grupo que se edita, cuando ya llegó. */
  private readonly loaded = computed<GrupoDetailResponse | null>(() =>
    this.editing() && this.grupo.hasValue() ? this.grupo.value() : null,
  );

  /** Si el grupo se edita y qué campos quedan deshabilitados, según su estado. */
  protected readonly editable = computed(() => {
    const grupo = this.loaded();
    return grupo ? editableFields(grupo.estado) : { editable: true, locked: [] };
  });

  /** El aviso de los campos limitados: "El grupo está Abierto: solo se pueden cambiar…". */
  protected readonly limitedEstado = computed(() => {
    const grupo = this.loaded();
    return grupo && this.editable().locked.length > 0 ? toLabel('estadoGrupo', grupo.estado) : null;
  });

  /** Los textos con los que empiezan los selectores: el vigente al registrar; el grupo al editar. */
  protected readonly initialText = computed(() => {
    const grupo = this.loaded();
    if (grupo) {
      return {
        periodo: this.periodoText(grupo.periodoId, grupo.periodoNombre),
        curso: `${grupo.cursoCodigo} · ${grupo.cursoNombre}`,
        profesor: grupo.profesorNombre,
        aula: grupo.aulaCodigo ?? undefined,
      };
    }
    if (!this.vigente.hasValue()) return { periodo: undefined };
    const vigente = this.vigente.value();
    return { periodo: this.periodoText(vigente.id, vigente.nombre) };
  });

  protected readonly modalidad = toSignal(this.form.controls.modalidad.valueChanges, {
    initialValue: this.form.controls.modalidad.value,
  });
  protected readonly showAula = computed(() => usesAula(this.modalidad()));
  private readonly aulaId = toSignal(this.form.controls.aulaId.valueChanges, {
    initialValue: this.form.controls.aulaId.value,
  });

  /** Las aulas de la última búsqueda, para la capacidad: `SearchSelect` solo guarda el id. */
  private readonly aulas = signal<ReadonlyMap<number, AulaResponse>>(new Map());
  /** Al editar, el aula del grupo, para su capacidad (`GET /aulas/{id}`). */
  private readonly grupoAula = this.aulasApi.getResource(() => this.loaded()?.aulaId ?? null);

  /** El texto junto al cupo (RN-09): la capacidad del aula, o por qué no hay, y el mínimo al editar. */
  protected readonly capacidad = computed(() => {
    const ocupados = this.loaded()?.cuposOcupados ?? 0;
    const minimo = ocupados > 0 ? ` No puede ser menor que los ${ocupados} cupos ocupados.` : '';
    if (!this.showAula()) return `Sin aula: el cupo no depende de una capacidad.${minimo}`;
    const id = this.aulaId();
    const grupoAula = this.grupoAula.hasValue() ? this.grupoAula.value() : undefined;
    const aula = id === null ? undefined : (this.aulas().get(id) ?? (grupoAula?.id === id ? grupoAula : undefined));
    return aula
      ? `Capacidad del aula ${aula.codigo}: ${aula.capacidad}.${minimo}`
      : `Elija un aula para ver su capacidad.${minimo}`;
  });

  /** "Cancelar": al detalle si se edita, al listado si se registra. */
  protected readonly cancelLink = computed(() => (this.editing() ? ['/grupos', this.id()] : ['/grupos']));

  protected readonly searchPeriodos = (text: string): Observable<SearchOption[]> =>
    this.periodosApi
      .list({ ...SEARCH_FILTER, search: text })
      .pipe(map((page) => page.items.map((p) => ({ id: p.id, text: this.periodoText(p.id, p.nombre) }))));

  protected readonly searchCursos = (text: string): Observable<SearchOption[]> =>
    this.cursosApi.list({ ...SEARCH_FILTER, search: text }).pipe(
      map((page) =>
        page.items.map((c) => ({
          id: c.id,
          text: `${c.codigo} · ${c.nombre}`,
          detail: `${toLabel('nivelCurso', c.nivel)} · ${c.duracionHoras} horas`,
        })),
      ),
    );

  protected readonly searchProfesores = (text: string): Observable<SearchOption[]> =>
    this.profesoresApi
      .list({ ...SEARCH_FILTER, search: text })
      .pipe(map((page) => page.items.map((p) => ({ id: p.id, text: `${p.nombre} ${p.apellidos}`, detail: p.cedula }))));

  protected readonly searchAulas = (text: string): Observable<SearchOption[]> =>
    this.aulasApi.list({ ...SEARCH_FILTER, search: text }).pipe(
      tap((page) => this.aulas.set(new Map(page.items.map((a) => [a.id, a])))),
      map((page) =>
        page.items.map((a) => ({
          id: a.id,
          text: a.codigo,
          detail: [`Capacidad ${a.capacidad}`, a.ubicacion].filter(Boolean).join(' · '),
        })),
      ),
    );

  constructor() {
    warnBeforeUnload(() => this.hasUnsavedChanges());
    // Al registrar, el periodo empieza en el vigente, si lo hay y el usuario no eligió otro.
    effect(() => {
      if (this.editing() || !this.vigente.hasValue()) return;
      const id = this.vigente.value().id;
      untracked(() => {
        const periodo = this.form.controls.periodoId;
        if (periodo.pristine && periodo.value === null) periodo.setValue(id);
      });
    });
    // Al editar, llena el formulario cuando llega el grupo, sin pisar lo que el usuario ya cambió,
    // y deshabilita lo que su estado no deja cambiar.
    effect(() => {
      const grupo = this.loaded();
      if (!grupo) return;
      const { locked } = editableFields(grupo.estado);
      untracked(() => {
        if (!this.form.pristine) return;
        this.form.reset(toGrupoForm(grupo));
        for (const field of locked) this.form.controls[field].disable({ emitEvent: false });
      });
    });
    // El aula sigue a la modalidad: desaparece en virtual.
    effect(() => {
      const modalidad = this.modalidad();
      untracked(() => syncAula(this.form.controls.aulaId, modalidad));
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected async submit(): Promise<void> {
    if (this.submitting()) return;
    this.formErrors.set([]);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstError(this.element);
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    // Con `getRawValue()`, los campos deshabilitados van con su valor sin cambio (supuesto 4).
    const body = toGrupoRequest(this.form.getRawValue());
    const id = this.grupoId();
    try {
      const grupo = await firstValueFrom(
        this.editing() && id !== null ? this.gruposApi.update(id, body) : this.gruposApi.create(body),
      );
      this.form.markAsPristine();
      this.notifications.success(this.editing() ? 'Cambios guardados' : 'Grupo registrado');
      await this.router.navigate(['/grupos', grupo.id]);
    } catch (e) {
      // Un 400 va a sus campos; un 409 o el 404 de un dato referenciado, arriba (decisión 2).
      const error = e as ApiError;
      this.error.set(error);
      this.formErrors.set(applyServerErrors(this.form, error));
      focusFirstError(this.element);
    } finally {
      this.submitting.set(false);
    }
  }
}

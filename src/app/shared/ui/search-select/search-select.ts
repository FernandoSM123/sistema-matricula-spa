import {
  AfterContentInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, FormGroupDirective, NgControl, NgForm, Validators } from '@angular/forms';
import { MatIconButton } from '@angular/material/button';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatAutocomplete, MatAutocompleteTrigger, MatOption } from '@angular/material/autocomplete';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  merge,
  Observable,
  of,
  startWith,
  switchMap,
} from 'rxjs';
import { FieldError } from '../../forms/field-error/field-error';

/** Una opción del selector: el id que se guarda, el texto que se muestra y un dato secundario. */
export interface SearchOption {
  id: number;
  text: string;
  /** El dato secundario del wireframe: "Básico · 48 horas". */
  detail?: string;
}

/** Retardo antes de buscar, para no pedir en cada tecla (§3.4). */
export const SEARCH_DELAY_MS = 300;
/** Opciones que se muestran como máximo (§6.2, fila 5). */
export const MAX_OPTIONS = 10;

/** Cuándo busca: mientras se escribe (formularios) o al presionar Enter (filtros de un listado). */
export type SearchOn = 'typing' | 'enter';

type Results =
  | { state: 'idle' }
  | { state: 'searching' }
  | { state: 'done'; options: readonly SearchOption[] }
  | { state: 'failed' };

/**
 * Selector con búsqueda (RUI-11, excepción; docs/arquitectura.md §6.2 fila 5), sobre
 * `mat-autocomplete`. Es un control de formulario (`formControlName`) cuyo valor es el `id` de la
 * opción elegida; muestra su `text`.
 *
 * - Sugiere mientras se escribe, con 300 ms de retardo y hasta 10 opciones. Con `searchOn: 'enter'`
 *   (los filtros de `V-28`, decisión 3 de SPEC-13-grupos), busca solo al presionar Enter, sin retardo,
 *   como la búsqueda de `FilterBar` (RUI-11); escribir otra vez quita las coincidencias anteriores.
 * - Escribir después de elegir quita la elección: el valor queda `null` hasta elegir otra opción.
 * - En un formulario de edición, `initialText` es el texto del valor que trae el formulario.
 * - Con texto o una opción elegida, la "x" ("Quitar") borra los dos. Funciona también con un
 *   `FormControl` suelto, fuera de un formulario.
 */
@Component({
  selector: 'sm-search-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FieldError,
    MatAutocomplete,
    MatAutocompleteTrigger,
    MatError,
    MatFormField,
    MatHint,
    MatIcon,
    MatIconButton,
    MatInput,
    MatLabel,
    MatOption,
    MatSuffix,
  ],
  templateUrl: './search-select.html',
  styleUrl: './search-select.scss',
})
export class SearchSelect implements ControlValueAccessor, AfterContentInit {
  /** El control del formulario, si lo hay. Se inyecta en lugar de `NG_VALUE_ACCESSOR` para mostrar sus errores. */
  protected readonly ngControl = inject(NgControl, { self: true, optional: true });
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  readonly label = input.required<string>();
  readonly search = input.required<(text: string) => Observable<readonly SearchOption[]>>();
  /** El texto del valor inicial, en los formularios de edición. */
  readonly initialText = input<string>();
  /** Para el mensaje del error: "Indique el curso." */
  readonly field = input<string>();
  readonly hint = input<string>();
  readonly placeholder = input('');
  /** El mensaje cuando la búsqueda no trae nada: "No hay profesores activos que coincidan." */
  readonly noResults = input('Sin resultados.');
  readonly searchOn = input<SearchOn>('typing');

  private readonly inputElement = viewChild.required<ElementRef<HTMLInputElement>>('box');
  private readonly matInput = viewChild(MatInput);
  private readonly trigger = viewChild.required(MatAutocompleteTrigger);

  protected readonly value = signal<number | null>(null);
  protected readonly disabled = signal(false);
  /** La opción elegida en esta sesión del control. */
  private readonly chosen = signal<SearchOption | null>(null);
  /** Lo que se está escribiendo; `null` si se muestra la opción elegida. */
  private readonly typed = signal<string | null>(null);
  /** Con `searchOn: 'enter'`, lo que se buscó con Enter (un objeto nuevo cada vez, para repetir la búsqueda). */
  private readonly entered = signal<{ text: string } | null>(null);

  protected readonly text = computed(() => {
    const typed = this.typed();
    if (typed !== null) return typed;
    const value = this.value();
    if (value === null) return '';
    const chosen = this.chosen();
    return chosen?.id === value ? chosen.text : (this.initialText() ?? '');
  });

  protected readonly results = toSignal(
    merge(
      toObservable(this.typed).pipe(
        filter(() => this.searchOn() === 'typing'),
        map((text) => text?.trim() ?? ''),
        distinctUntilChanged(),
        debounceTime(SEARCH_DELAY_MS),
      ),
      toObservable(this.entered).pipe(
        filter(() => this.searchOn() === 'enter'),
        map((entered) => entered?.text.trim() ?? ''),
      ),
    ).pipe(
      switchMap((text) =>
        text === ''
          ? of<Results>({ state: 'idle' })
          : this.search()(text).pipe(
              map((options): Results => ({ state: 'done', options: options.slice(0, MAX_OPTIONS) })),
              catchError(() => of<Results>({ state: 'failed' })),
              startWith<Results>({ state: 'searching' }),
            ),
      ),
    ),
    { initialValue: { state: 'idle' } as Results },
  );

  protected readonly options = computed(() => {
    const results = this.results();
    return results.state === 'done' ? results.options : [];
  });

  /** "Buscando…", "Sin resultados." o el fallo de la búsqueda, como una opción deshabilitada. */
  protected readonly message = computed(() => {
    const results = this.results();
    if (results.state === 'searching') return 'Buscando…';
    if (results.state === 'failed') return 'No se pudo buscar. Intente de nuevo.';
    if (results.state === 'done' && results.options.length === 0) return this.noResults();
    return null;
  });

  /** La "x": con texto escrito o con una opción elegida. */
  protected readonly clearable = computed(() => !this.disabled() && this.text() !== '');

  protected readonly clearLabel = computed(() => `Quitar ${this.label().toLocaleLowerCase('es-CR')}`);

  /** El asterisco de obligatorio sigue al control del formulario. */
  protected readonly required = signal(false);

  /** El borde rojo y el mensaje siguen al control del formulario, no al `input` interno. */
  protected readonly errorMatcher: ErrorStateMatcher = {
    isErrorState: (_control, form: FormGroupDirective | NgForm | null) => {
      const control = this.ngControl?.control;
      return !!control && control.invalid && (control.touched || !!form?.submitted);
    },
  };

  private onChange: (value: number | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    if (this.ngControl !== null) this.ngControl.valueAccessor = this;
  }

  /**
   * `formControlName` conecta su control después del `ngOnInit` de este componente, pero antes de
   * dibujarlo. `MatInput` solo calcula su estado de error si tiene su propio control, y el `input`
   * interno no lo tiene: se recalcula con cada evento del control (tocarlo, enviar, validar).
   */
  ngAfterContentInit(): void {
    const control = this.ngControl?.control;
    if (!control) return;
    this.required.set(control.hasValidator(Validators.required));
    control.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.matInput()?.updateErrorState(); // Puede llegar un evento antes de crear la vista.
      this.changeDetector.markForCheck();
    });
  }

  writeValue(value: number | null): void {
    this.value.set(value ?? null);
    this.typed.set(null);
    this.entered.set(null);
    if (this.chosen()?.id !== value) this.chosen.set(null);
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  protected readonly displayOption = (option: SearchOption | string | null): string =>
    typeof option === 'string' ? option : (option?.text ?? '');

  protected onInput(text: string): void {
    this.typed.set(text);
    this.entered.set(null);
    if (this.value() !== null) this.update(null);
  }

  /**
   * Enter con `searchOn: 'enter'`: busca lo escrito y abre el panel. Si hay una opción activa en el
   * panel, Enter la elige (lo hace `mat-autocomplete`) y no busca.
   */
  protected onEnter(event: Event): void {
    if (this.searchOn() !== 'enter') return;
    const trigger = this.trigger();
    if (trigger.panelOpen && trigger.activeOption) return;
    event.preventDefault();
    const text = this.typed();
    if (text === null) return;
    this.entered.set({ text });
    trigger.openPanel();
  }

  protected select(option: SearchOption): void {
    this.chosen.set(option);
    this.typed.set(null);
    this.update(option.id);
  }

  protected blur(): void {
    this.onTouched();
  }

  protected clear(): void {
    this.chosen.set(null);
    this.typed.set(null);
    this.entered.set(null);
    this.update(null);
    this.inputElement().nativeElement.focus();
  }

  private update(value: number | null): void {
    this.value.set(value);
    this.onChange(value);
  }
}

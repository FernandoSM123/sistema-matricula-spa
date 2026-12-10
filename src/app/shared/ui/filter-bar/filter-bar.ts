import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  linkedSignal,
  numberAttribute,
  output,
} from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import type { EstadoFilter } from '../../../api/models';
import { ESTADOS } from '../paginated-list/list-query';

/**
 * Barra de búsqueda y filtros de un listado (RUI-11, RUI-12, docs/arquitectura.md §6.2 fila 2).
 *
 * - La búsqueda se aplica con Enter o con la lupa ("Buscar"), no mientras se escribe. La lupa va
 *   fuera del campo, pegada a él; la "x" que borra el texto, dentro (decisión del usuario, 2026-12-01).
 * - Los filtros de la vista (listas, fechas) se proyectan y se aplican al cambiarlos.
 * - El selector "Estado" (Activos, Inactivos o Todos, RN-41), si la vista lo pide con `showEstado`:
 *   después de los filtros de la vista y antes de "Limpiar filtros". Sin `estado`, muestra Activos, y
 *   elegir Activos avisa con `undefined`, porque es el valor por defecto (COR-07 de la API).
 * - "Incluir inactivos", si la vista lo pide con `showInactive`; desmarcado por defecto. Se quita en
 *   T5 de filtro-estado, cuando las vistas usan el selector.
 * - "Limpiar filtros", solo con `filtered`. También vacía el campo, aunque lo escrito no se haya aplicado.
 * - Con `columns`, la búsqueda y los filtros van en una grilla de esa cantidad de columnas, en el
 *   orden en que se proyectan, y "Limpiar filtros" en una fila propia; sin él, se acomodan en filas
 *   según su ancho. Por debajo de 600 px, siempre uno debajo del otro.
 *
 * Solo avisa: la vista navega con los nuevos parámetros y vuelve a la página 1 (§3.4).
 */
@Component({
  selector: 'sm-filter-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButton,
    MatCheckbox,
    MatFormField,
    MatIcon,
    MatIconButton,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    MatSuffix,
    MatTooltip,
  ],
  templateUrl: './filter-bar.html',
  styleUrl: './filter-bar.scss',
})
export class FilterBar {
  /** La búsqueda aplicada, la de la URL. */
  readonly search = input('');
  readonly searchPlaceholder = input('');
  readonly showInactive = input(false, { transform: booleanAttribute });
  readonly inactive = input(false);
  readonly showEstado = input(false, { transform: booleanAttribute });
  /** El estado aplicado, el de la URL; sin él, Activos. */
  readonly estado = input<EstadoFilter>();
  /** Si hay algún filtro aplicado: muestra "Limpiar filtros". */
  readonly filtered = input(false);
  /** Columnas de la grilla de filtros; 0, sin grilla. */
  readonly columns = input(0, { transform: numberAttribute });

  readonly searchChange = output<string>();
  readonly inactiveChange = output<boolean>();
  /** El estado elegido; Activos, como `undefined`. */
  readonly estadoChange = output<EstadoFilter | undefined>();
  readonly clear = output<void>();

  protected readonly estados = ESTADOS;

  /** Lo escrito y todavía no aplicado. Vuelve a la búsqueda aplicada cuando esta cambia. */
  protected readonly draft = linkedSignal(() => this.search());

  /** La "x": vacía el campo y, si había una búsqueda aplicada, la quita. El foco vuelve al campo. */
  protected clearSearch(box: HTMLInputElement): void {
    this.draft.set('');
    if (this.search()) this.searchChange.emit('');
    box.focus();
  }

  /**
   * "Limpiar filtros" vacía también lo escrito sin aplicar: si la búsqueda aplicada ya estaba vacía,
   * `draft` no se recalcula y el texto se quedaba en el campo.
   */
  protected clearAll(): void {
    this.draft.set('');
    this.clear.emit();
  }

  protected applySearch(event: Event): void {
    event.preventDefault();
    const text = this.draft().trim();
    this.draft.set(text);
    if (text !== this.search()) this.searchChange.emit(text);
  }

  protected selectEstado(estado: EstadoFilter): void {
    this.estadoChange.emit(estado === 'Activos' ? undefined : estado);
  }
}

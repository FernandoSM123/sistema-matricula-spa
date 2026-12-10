import { signal, type WritableSignal } from '@angular/core';
import type { CambioEstadoPreviewResponse } from '../../../api/models';

/** Los grupos que acepta la API en una ejecución (supuesto 3 de SPEC-18-cambios-estado). */
export const MAX_GRUPOS = 500;

/**
 * Los grupos elegidos de una vista previa de `V-39` (RFF-42). Se crea de nuevo con cada respuesta
 * de la vista previa, con todos los grupos a cambiar y a cancelar elegidos (supuesto 1); los
 * excluidos no se eligen. Las casillas y el botón la leen; los ids se envían en el orden de la
 * vista previa.
 */
export class GruposSelection {
  /** Los grupos que se pueden elegir, en el orden de la vista previa. */
  private readonly order: readonly number[];
  // Se crea con su valor: la vista crea la selección dentro de un `computed`, donde no se puede escribir.
  private readonly selected: WritableSignal<ReadonlySet<number>>;

  private constructor(ids: readonly number[]) {
    this.order = ids;
    this.selected = signal<ReadonlySet<number>>(new Set(ids));
  }

  static of(preview: CambioEstadoPreviewResponse): GruposSelection {
    return new GruposSelection([...preview.aCambiar, ...preview.aCancelar].map((g) => g.grupoId));
  }

  has(id: number): boolean {
    return this.selected().has(id);
  }

  /** Los elegidos, en el orden de la vista previa: lo que se envía a la API. */
  ids(): number[] {
    const selected = this.selected();
    return this.order.filter((id) => selected.has(id));
  }

  /** Cuántos de `ids` están elegidos. */
  count(ids: readonly number[]): number {
    const selected = this.selected();
    return ids.filter((id) => selected.has(id)).length;
  }

  allSelected(ids: readonly number[]): boolean {
    return ids.length > 0 && this.count(ids) === ids.length;
  }

  /** Algunos, pero no todos: la casilla del encabezado queda a medias. */
  someSelected(ids: readonly number[]): boolean {
    const count = this.count(ids);
    return count > 0 && count < ids.length;
  }

  toggle(id: number): void {
    this.selected.update((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /** La casilla de una tabla: si estaban todos, los desmarca; si no, los marca. */
  toggleAll(ids: readonly number[]): void {
    const all = this.allSelected(ids);
    this.selected.update((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (all) next.delete(id);
        else next.add(id);
      }
      return next;
    });
  }
}

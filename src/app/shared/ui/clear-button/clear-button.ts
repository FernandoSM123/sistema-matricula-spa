import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { map, startWith, switchMap } from 'rxjs';

/**
 * La "x" que borra lo escrito en un campo de texto (decisión del usuario, 2026-12-01;
 * docs/arquitectura.md §5.1). Va como sufijo del campo:
 *
 * ```html
 * <mat-form-field>
 *   <mat-label>Nombre</mat-label>
 *   <input matInput formControlName="nombre" />
 *   <sm-clear-button matSuffix [control]="form.controls.nombre" label="Nombre" />
 * </mat-form-field>
 * ```
 *
 * Solo aparece con texto y con el control habilitado. Al borrar, el foco vuelve al campo, para no
 * perderlo cuando el botón desaparece.
 */
@Component({
  selector: 'sm-clear-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon, MatIconButton, MatTooltip],
  template: `
    @if (visible()) {
      <button matIconButton type="button" matTooltip="Borrar" [attr.aria-label]="ariaLabel()" (click)="clear()">
        <mat-icon svgIcon="close" aria-hidden="true" />
      </button>
    }
  `,
})
export class ClearButton {
  readonly control = input.required<FormControl<string>>();
  /** La etiqueta del campo, para "Borrar nombre". */
  readonly label = input.required<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly visible = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) =>
        control.events.pipe(
          startWith(null),
          map(() => control.enabled && control.value !== ''),
        ),
      ),
    ),
    { initialValue: false },
  );

  protected readonly ariaLabel = computed(() => `Borrar ${this.label().toLocaleLowerCase('es-CR')}`);

  protected clear(): void {
    const control = this.control();
    control.setValue('');
    control.markAsDirty();
    this.host.nativeElement
      .closest('mat-form-field')
      ?.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea')
      ?.focus();
  }
}

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { AccionAuditoria } from '../../../api/models';
import { toChangeRows } from '../audit-changes';

/**
 * La tabla de cambios de un registro de auditoría (RFF-39): Propiedad, Valor anterior y Valor nuevo
 * en las modificaciones; Propiedad y Valor en las creaciones y eliminaciones. Los textos salen de
 * `toChangeRows`, con interpolación: nunca como HTML.
 */
@Component({
  selector: 'sm-audit-changes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './audit-changes.html',
  styleUrl: './audit-changes.scss',
})
export class AuditChanges {
  readonly entidad = input.required<string>();
  readonly accion = input.required<AccionAuditoria>();
  readonly cambios = input.required<unknown>();

  protected readonly rows = computed(() => toChangeRows(this.entidad(), this.accion(), this.cambios()));
  protected readonly isModification = computed(() => this.accion() === 'Modificacion');
}

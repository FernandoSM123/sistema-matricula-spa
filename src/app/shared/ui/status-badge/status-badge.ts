import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { toLabel } from '../../formatting/labels';

/** Qué dato muestra la etiqueta. `activa` es `activo` en femenino, para las aulas. */
export type BadgeKind = 'estadoGrupo' | 'estadoMatricula' | 'activo' | 'activa' | 'marca';

/** Las marcas que no son un enum de la API (wireframe, sección 9). */
export type Marca = 'vigente' | 'yaMatriculado' | 'sinCupo' | 'nuevo' | 'nueva' | 'usted' | 'demo' | 'propietario';

type Tone = 'success' | 'error' | 'warning' | 'info' | 'neutral' | 'muted';
/** El refuerzo visual, para que el estado no dependa solo del color (RUI-20). */
type Shape = 'plain' | 'dashed' | 'filled' | 'double' | 'struck';

interface Badge {
  text: string;
  tone: Tone;
  shape: Shape;
}

const ESTADO_GRUPO: Record<string, Omit<Badge, 'text'>> = {
  Planificado: { tone: 'neutral', shape: 'dashed' },
  Abierto: { tone: 'success', shape: 'filled' },
  Cerrado: { tone: 'warning', shape: 'double' },
  EnCurso: { tone: 'info', shape: 'plain' },
  Finalizado: { tone: 'muted', shape: 'plain' },
  Cancelado: { tone: 'error', shape: 'struck' },
};

const ESTADO_MATRICULA: Record<string, Omit<Badge, 'text'>> = {
  Activa: { tone: 'success', shape: 'filled' },
  Retirada: { tone: 'muted', shape: 'plain' },
};

const MARCAS: Record<Marca, Badge> = {
  vigente: { text: 'Vigente', tone: 'info', shape: 'plain' },
  yaMatriculado: { text: 'Ya matriculado', tone: 'success', shape: 'plain' },
  sinCupo: { text: 'Sin cupo', tone: 'warning', shape: 'double' },
  /** El periodo recién registrado en `V-23` (supuesto 7 de SPEC-11-catalogos). */
  nuevo: { text: 'Nuevo', tone: 'neutral', shape: 'plain' },
  /** La matrícula recién registrada en `V-31` (supuesto 5 de SPEC-15-matricula). */
  nueva: { text: 'Nueva', tone: 'neutral', shape: 'plain' },
  /** El administrador de la sesión, en `V-11` y `V-13` (decisión 1 de SPEC-12-personas). */
  usted: { text: 'Usted', tone: 'neutral', shape: 'plain' },
  /** Las cuentas protegidas (RN-53), en personas (decisión 2 de SPEC-20-modo-demo). */
  demo: { text: 'Demostración', tone: 'neutral', shape: 'plain' },
  propietario: { text: 'Propietario', tone: 'neutral', shape: 'plain' },
};

const UNKNOWN: Omit<Badge, 'text'> = { tone: 'neutral', shape: 'plain' };

/** La etiqueta, el tono y el refuerzo de un estado (§6.6). Un valor desconocido, neutro con su texto. */
export function toBadge(kind: BadgeKind, value: string | boolean): Badge {
  switch (kind) {
    case 'activo':
      return value === true
        ? { text: 'Activo', tone: 'success', shape: 'plain' }
        : { text: 'Inactivo', tone: 'muted', shape: 'plain' };
    case 'activa':
      return value === true
        ? { text: 'Activa', tone: 'success', shape: 'plain' }
        : { text: 'Inactiva', tone: 'muted', shape: 'plain' };
    case 'marca':
      return MARCAS[value as Marca] ?? { text: String(value), ...UNKNOWN };
    case 'estadoGrupo':
    case 'estadoMatricula': {
      const text = toLabel(kind, String(value));
      const style = (kind === 'estadoGrupo' ? ESTADO_GRUPO : ESTADO_MATRICULA)[String(value)] ?? UNKNOWN;
      return { text, ...style };
    }
  }
}

/**
 * Etiqueta de estado (RUI-19, RUI-20, docs/arquitectura.md §6.2 fila 9): el texto legible, con el
 * tono de §6.6 y un refuerzo de forma (discontinuo, relleno, doble, tachado) que no depende del color.
 */
@Component({
  selector: 'sm-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '{{ badge().text }}',
  styleUrl: './status-badge.scss',
  host: { '[class]': '"tone-" + badge().tone + " shape-" + badge().shape' },
})
export class StatusBadge {
  readonly kind = input.required<BadgeKind>();
  readonly value = input.required<string | boolean>();

  protected readonly badge = computed(() => toBadge(this.kind(), this.value()));
}

import { ChangeDetectionStrategy, Component } from '@angular/core';

interface Swatch {
  readonly name: string;
  readonly use: string;
}

interface Tone {
  readonly name: string;
  readonly key: string;
  readonly use: string;
}

/** Las variables de la paleta (§6.6, SPEC-14-apariencia), agrupadas como en `_palette.scss`. */
const GROUPS: readonly { title: string; swatches: readonly Swatch[] }[] = [
  {
    title: '60 %, neutro',
    swatches: [
      { name: '--sm-background', use: 'Fondo de la página' },
      { name: '--sm-surface', use: 'Tarjetas, tablas, formularios y ventanas' },
      { name: '--sm-text', use: 'Texto principal' },
      { name: '--sm-text-secondary', use: 'Texto secundario' },
      { name: '--sm-control-border', use: 'Borde de los controles' },
      { name: '--sm-text-disabled', use: 'Texto deshabilitado' },
    ],
  },
  {
    title: '30 %, secundario',
    swatches: [
      { name: '--sm-brand', use: 'Barra superior' },
      { name: '--sm-text-on-brand', use: 'Texto sobre la barra' },
      { name: '--sm-brand-text', use: 'La marca como texto o borde (menú activo)' },
      { name: '--sm-secondary-soft', use: 'Menú lateral y encabezados' },
      { name: '--sm-secondary-active', use: 'Opción activa del menú' },
      { name: '--sm-menu-bg', use: 'Fondo de los menús' },
    ],
  },
  {
    title: '10 %, acento',
    swatches: [
      { name: '--sm-accent', use: 'Acción principal, enlaces y foco' },
      { name: '--sm-text-on-accent', use: 'Texto sobre el acento' },
      { name: '--sm-accent-hover', use: 'Acento al pasar el puntero' },
      { name: '--sm-focus-on-brand', use: 'Foco sobre la barra' },
    ],
  },
  {
    title: 'Card de acceso',
    swatches: [
      { name: '--sm-access-title', use: 'Título' },
      { name: '--sm-access-brand', use: 'Encabezado y círculo' },
      { name: '--sm-access-header-from', use: 'Inicio del degradado del encabezado' },
      { name: '--sm-access-footer-from', use: 'Inicio del degradado del pie' },
      { name: '--sm-access-footer-to', use: 'Fin del degradado del pie' },
    ],
  },
];

/** Los seis tonos de estado (RUI-20), con su texto, fondo y borde. */
const TONES: readonly Tone[] = [
  { name: 'Éxito', key: 'success', use: 'Abierto, Activa, Activo' },
  { name: 'Error', key: 'error', use: 'Cancelado; errores' },
  { name: 'Aviso', key: 'warning', use: 'Cerrado; avisos fijos' },
  { name: 'Información', key: 'info', use: 'En curso' },
  { name: 'Neutro', key: 'neutral', use: 'Planificado' },
  { name: 'Apagado', key: 'muted', use: 'Finalizado, Retirada, Inactivo' },
];

/**
 * Sección "Paleta" del catálogo (SPEC-14-apariencia, punto 10): cada variable y cada tono de estado en
 * el modo activo, para revisar los dos modos con el botón de la barra.
 */
@Component({
  selector: 'sm-palette-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (group of groups; track group.title) {
      <h3>{{ group.title }}</h3>
      <ul class="swatches">
        @for (swatch of group.swatches; track swatch.name) {
          <li>
            <span class="chip" [style.background]="'var(' + swatch.name + ')'" aria-hidden="true"></span>
            <code>{{ swatch.name }}</code>
            <span class="use">{{ swatch.use }}</span>
          </li>
        }
      </ul>
    }

    <h3>Estados (RUI-20)</h3>
    <ul class="tones">
      @for (tone of tones; track tone.key) {
        <li
          [style.color]="'var(--sm-' + tone.key + '-text)'"
          [style.background]="'var(--sm-' + tone.key + '-bg)'"
          [style.border-color]="'var(--sm-' + tone.key + '-border)'"
          [class.dashed]="tone.key === 'muted'"
        >
          <strong>{{ tone.name }}</strong>
          <span>{{ tone.use }}</span>
          <code>--sm-{{ tone.key }}-*</code>
        </li>
      }
    </ul>
  `,
  styles: `
    h3 {
      margin: var(--sm-space-3) 0 var(--sm-space-2);
      font-size: 1rem;
    }

    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
      gap: var(--sm-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .swatches li {
      display: grid;
      grid-template-columns: auto 1fr;
      column-gap: var(--sm-space-2);
      align-items: center;
    }

    .chip {
      grid-row: span 2;
      width: 40px;
      height: 40px;
      border: 1px solid var(--sm-control-border);
      border-radius: var(--sm-space-1);
    }

    code {
      font-size: 0.8125rem;
    }

    .use {
      color: var(--sm-text-secondary);
      font-size: 0.8125rem;
    }

    .tones li {
      display: grid;
      gap: var(--sm-space-1);
      padding: var(--sm-space-2) var(--sm-space-3);
      border: 1px solid;
      border-radius: var(--sm-space-1);
      font-size: 0.875rem;
    }

    .tones li.dashed {
      border-style: dashed;
    }
  `,
})
export class PaletteExample {
  protected readonly groups = GROUPS;
  protected readonly tones = TONES;
}

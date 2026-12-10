import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';

let nextId = 0;

/**
 * La card de las vistas de acceso (SPEC-14-apariencia, puntos 12 a 14): `V-02`, `V-03` y `V-04`.
 * Centrada, de 420 px (o `--sm-access-card-width`), con el encabezado y el pie de la marca, y el ícono en un círculo sobre el
 * borde entre el encabezado y el cuerpo. Con `gradient` (las tres vistas, decisión 5), el encabezado y
 * el pie van en degradado; sin él, en el color de la marca. El contenido va en el cuerpo, y lo que lleva `accessCardFooter`, en el pie:
 *
 * ```html
 * <sm-access-card icon="lock" heading="Iniciar sesión" subtitle="…" gradient>
 *   <form>…</form>
 *   <a accessCardFooter routerLink="/registro">¿No tiene cuenta? Regístrese</a>
 * </sm-access-card>
 * ```
 */
@Component({
  selector: 'sm-access-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon],
  templateUrl: './access-card.html',
  styleUrl: './access-card.scss',
  host: { '[class.gradient]': 'gradient()' },
})
export class AccessCard {
  /** El ícono del círculo, de los registrados en `core/config/icons.ts`. */
  readonly icon = input.required<string>();
  readonly heading = input.required<string>();
  readonly subtitle = input<string>();
  readonly gradient = input(false, { transform: booleanAttribute });

  protected readonly headingId = `sm-access-card-${nextId++}`;
}

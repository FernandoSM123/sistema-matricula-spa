import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatAnchor } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { MeApi } from '../../../api/me-api';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { SmDateTimePipe } from '../../../shared/formatting/date-time-pipe';
import { SmLabelPipe } from '../../../shared/formatting/label-pipe';
import { ContentState, ContentTemplate } from '../../../shared/ui/content-state/content-state';

/**
 * `V-06` Mi perfil (RFF-08, RF-14): los datos de la cuenta y los personales de quien inició sesión,
 * con `GET /me`. Cada visita vuelve a pedirlos, así que después de `V-08` se ven los nuevos
 * (decisión 2). El administrador edita sus datos en `V-12`, con su `personaId` (decisión 1;
 * SPEC-12-personas, alcance 6).
 */
@Component({
  selector: 'sm-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ContentState, ContentTemplate, MatAnchor, RouterLink, SmDatePipe, SmDateTimePipe, SmLabelPipe],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile {
  protected readonly profile = inject(MeApi).profileResource();
}

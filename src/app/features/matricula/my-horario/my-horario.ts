import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { SessionService } from '../../../core/session/session-service';
import { HorarioSection } from '../horario-section/horario-section';

/**
 * `V-34` Mi horario (RFF-36), del estudiante y del profesor: el encabezado con el texto de cada rol y
 * `HorarioSection` con `/me/horario`. El estudiante ve en cada bloque el aula y el profesor, y en el
 * vacío "Ver la oferta académica"; el profesor, el aula o "Virtual" (supuesto 4).
 */
@Component({
  selector: 'sm-my-horario',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HorarioSection],
  templateUrl: './my-horario.html',
  styleUrl: './my-horario.scss',
})
export class MyHorario {
  private readonly session = inject(SessionService);

  /** El `periodoId` de la URL (withComponentInputBinding, §3.4). */
  readonly periodoId = input<string>();

  protected readonly estudiante = computed(() => this.session.rol() === 'Estudiante');
}

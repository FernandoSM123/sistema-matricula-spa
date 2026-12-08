import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatAnchor } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { PeriodosApi } from '../../../api/periodos-api';
import { SmDatePipe } from '../../../shared/formatting/date-pipe';
import { ProfesorGrupos } from '../profesor-grupos/profesor-grupos';

/**
 * `V-35` Mis grupos (RFF-37), la página de inicio del profesor: el encabezado con "Ver mi horario",
 * la barra del periodo vigente con las fechas de clases y `ProfesorGrupos` con `/me/grupos`. Sin
 * vigente, la barra no aparece y la lista empieza en "Todos los periodos".
 */
@Component({
  selector: 'sm-my-grupos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatAnchor, ProfesorGrupos, RouterLink, SmDatePipe],
  templateUrl: './my-grupos.html',
  styleUrl: './my-grupos.scss',
})
export class MyGrupos {
  // Los parámetros de la URL (withComponentInputBinding, §3.4), para la lista.
  readonly periodoId = input<string>();
  readonly page = input<string>();
  readonly pageSize = input<string>();

  protected readonly vigente = inject(PeriodosApi).vigenteResource();
}

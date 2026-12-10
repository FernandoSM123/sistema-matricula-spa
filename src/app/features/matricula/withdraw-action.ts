import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { MatriculasApi } from '../../api/matriculas-api';
import { ConfirmService } from '../../shared/ui/confirm-service';
import { NotificationService } from '../../shared/ui/notification-service';
import { matriculaErrorHeading } from './matricula-error';

/**
 * Desde dónde se retira, que decide los textos (punto 6 de SPEC-15-matricula):
 *
 * - `'estudiante'`: el estudiante se retira de una matrícula suya ("Actuales" de `V-31`).
 * - `'estudiante-admin'`: el administrador retira una matrícula del estudiante (`V-16`).
 * - `'grupo-admin'`: el administrador retira a un inscrito del grupo (`V-30`).
 */
export type WithdrawContext = 'estudiante' | 'estudiante-admin' | 'grupo-admin';

/** Lo que el retiro necesita de la matrícula: sirve una `MatriculaResponse` o un inscrito de `V-30`. */
export interface WithdrawTarget {
  /** El id de la matrícula. */
  id: number;
  nrc: string;
  /** El código del curso: "ING-101". No se usa en `'grupo-admin'`. */
  cursoCodigo?: string;
  /** El nombre del estudiante: "María Fernanda" en `V-16`, el nombre completo en `V-30`. */
  estudianteNombre?: string;
}

const CUPO = 'Se libera su cupo y no se puede deshacer.';
const ADMIN = 'Como administrador, no se le aplican la fecha límite de retiro ni el estado del grupo.';

interface WithdrawTexts {
  title: string;
  message: string;
  action: string;
  notice: string;
}

/** Los textos de la ventana y del aviso de cada contexto, como el wireframe y el punto 6 de la spec. */
export function withdrawTexts(target: WithdrawTarget, context: WithdrawContext): WithdrawTexts {
  switch (context) {
    case 'estudiante':
      return {
        title: `¿Retirarse de ${target.cursoCodigo}, grupo ${target.nrc}?`,
        message: `${CUPO} Para volver, tendría que matricularse de nuevo, si todavía hay cupo y está en fechas de matrícula.`,
        action: 'Retirarme',
        notice: `Se retiró del grupo ${target.nrc}`,
      };
    case 'estudiante-admin':
      return {
        title: `¿Retirar a ${target.estudianteNombre} de ${target.cursoCodigo}, grupo ${target.nrc}?`,
        message: `${CUPO} Para volver, habría que hacer la matrícula de nuevo. ${ADMIN}`,
        action: 'Retirar',
        notice: `Matrícula del grupo ${target.nrc} retirada`,
      };
    case 'grupo-admin':
      return {
        title: `¿Retirar a ${target.estudianteNombre} del grupo ${target.nrc}?`,
        message: `${CUPO} ${ADMIN}`,
        action: 'Retirar',
        notice: 'Matrícula retirada',
      };
  }
}

/**
 * El retiro de una matrícula (RFF-33, RF-52), con la confirmación simple de RUI-07: la ventana
 * ejecuta `POST /matriculas/{id}/retiro` y, si la API lo rechaza (`RN-10`, `RN-11`, `RF-52`), muestra
 * el error con su título sin cerrarse. Devuelve `true` si retiró; quien llama recarga su lista.
 */
@Injectable({ providedIn: 'root' })
export class WithdrawAction {
  private readonly matriculasApi = inject(MatriculasApi);
  private readonly confirmService = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);

  async withdraw(target: WithdrawTarget, context: WithdrawContext): Promise<boolean> {
    const texts = withdrawTexts(target, context);
    const done = await this.confirmService.confirm({
      title: texts.title,
      message: texts.message,
      action: texts.action,
      running: 'Retirando…',
      run: () => firstValueFrom(this.matriculasApi.withdraw(target.id), { defaultValue: undefined }),
      errorHeading: matriculaErrorHeading,
    });
    if (!done) return false;
    this.notifications.success(texts.notice);
    return true;
  }
}

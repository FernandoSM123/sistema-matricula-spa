import { Router } from '@angular/router';
import { SessionService } from './session-service';

/**
 * RFF-03: descarta la sesión y abre `V-02` con el aviso "Su sesión terminó", una sola vez (sin
 * sesión no hace nada). La usan `errorInterceptor`, cuando la sesión ya no se puede renovar, y la
 * desactivación de la propia cuenta del administrador (RFF-16).
 *
 * @param volver la vista a la que se vuelve después de iniciar sesión. Por defecto, la actual; sin
 *   ella (`null`), `V-02` abre la página de inicio, porque la cuenta ya no puede volver ahí.
 */
export function endSession(session: SessionService, router: Router, volver: string | null = router.url): void {
  if (session.token() === null) return;
  session.end();
  const queryParams = volver === null ? { aviso: 'sesion-terminada' } : { volver, aviso: 'sesion-terminada' };
  void router.navigate(['/iniciar-sesion'], { queryParams });
}

import { Router } from '@angular/router';
import { AFTER_LOGIN_STATE } from '../../core/guards/after-login';
import { APP_PATHS, homeRoute } from '../../core/session/home-route';
import { SessionService } from '../../core/session/session-service';

/**
 * A dónde se va después de iniciar sesión (RFF-01) o de definir la contraseña (RFF-02), con la
 * sesión ya guardada:
 * - con un cambio pendiente, al cambio obligatorio, conservando `volver`;
 * - con `volver`, a esa vista; si el rol no puede usarla, `rolGuard` lleva a su inicio
 *   (`AFTER_LOGIN_STATE`, §4.3);
 * - si no, a la página de inicio del rol.
 *
 * `volver` ya debe venir validada con `safeReturnUrl` (§4.2).
 */
export function navigateAfterLogin(router: Router, session: SessionService, volver: string | null): Promise<boolean> {
  if (session.passwordChangePending()) {
    return router.navigate([APP_PATHS.passwordChange], { queryParams: volver ? { volver } : {} });
  }
  if (volver) return router.navigateByUrl(volver, { state: AFTER_LOGIN_STATE });
  return router.navigateByUrl(homeRoute(session));
}

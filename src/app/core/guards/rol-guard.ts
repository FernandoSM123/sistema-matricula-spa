import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { Rol } from '../../api/models';
import { APP_PATHS, homeRoute } from '../session/home-route';
import { SessionService } from '../session/session-service';
import { isAfterLogin } from './after-login';
import { checkSession } from './auth-guard';

/**
 * Las vistas de algunos roles (§4.3). Primero aplica la regla de `authGuard`, así sirve sola
 * como `canMatch` de un área de un solo rol (§2.5); con otro rol, lleva a `V-09`.
 *
 * Si la navegación es la vuelta después de iniciar sesión (`AFTER_LOGIN_STATE`), con otro rol lleva
 * a la página de inicio del rol: RFF-01 vuelve a la vista pedida solo si el rol puede usarla.
 */
export function rolGuard(...roles: Rol[]): CanActivateFn & CanMatchFn {
  return () => {
    const session = checkSession();
    if (session !== true) return session;
    const sessionService = inject(SessionService);
    const rol = sessionService.rol();
    if (rol !== null && roles.includes(rol)) return true;
    const router = inject(Router);
    return router.parseUrl(isAfterLogin(router) ? homeRoute(sessionService) : APP_PATHS.forbidden);
  };
}

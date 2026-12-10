import { Router } from '@angular/router';

/**
 * Marca del estado de la navegación con la que el inicio de sesión (`V-02`) y el cambio obligatorio
 * (`V-03`) abren la ruta de vuelta. Con ella, si el rol no puede abrir esa ruta, `rolGuard` lleva a
 * la página de inicio del rol en lugar de `V-09` (RFF-01, §2.5; supuesto 2 de SPEC-09-acceso).
 *
 * Se usa como `router.navigateByUrl(volver, { state: AFTER_LOGIN_STATE })`.
 */
export const AFTER_LOGIN_STATE = { afterLogin: true } as const;

/** Si la navegación en curso es la vuelta después de iniciar sesión. */
export function isAfterLogin(router: Router): boolean {
  return router.currentNavigation()?.extras.state?.['afterLogin'] === true;
}

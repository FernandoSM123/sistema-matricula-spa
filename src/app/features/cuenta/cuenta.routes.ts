import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/config/material-defaults';
import { authGuard } from '../../core/guards/auth-guard';

const APP_NAME = 'Sistema de Matrícula';

/**
 * Área `cuenta` (§2.4): `V-06` a `V-08`. Se carga en diferido desde `app.routes.ts` con el matcher
 * de sus primeros segmentos, que deben coincidir con las rutas de aquí. Registra las opciones de
 * Material, como cada área (§2.5, §6.1). Cada vista agrega su ruta con su tarea (SPEC-acceso).
 */
export default [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    children: [
      {
        path: 'mi-perfil',
        title: `Mi perfil · ${APP_NAME}`,
        canActivate: [authGuard],
        loadComponent: () => import('./profile/profile').then((m) => m.Profile),
      },
      {
        path: 'cambiar-contrasena',
        title: `Cambiar contraseña · ${APP_NAME}`,
        canActivate: [authGuard],
        loadComponent: () => import('./change-password/change-password').then((m) => m.ChangePassword),
      },
    ],
  },
] satisfies Routes;

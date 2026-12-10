import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/config/material-defaults';
import { guestGuard } from '../../core/guards/guest-guard';
import { passwordChangeGuard } from '../../core/guards/password-change-guard';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes-guard';

const APP_NAME = 'Sistema de Matrícula';

/**
 * Área `acceso` (§2.4): `V-02` a `V-05`. Se carga en diferido desde `app.routes.ts` con el matcher
 * de sus primeros segmentos, que deben coincidir con las rutas de aquí. Registra las opciones de
 * Material, como cada área (§2.5, §6.1). Cada vista agrega su ruta con su tarea (SPEC-09-acceso).
 */
export default [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    children: [
      {
        path: 'iniciar-sesion',
        title: `Iniciar sesión · ${APP_NAME}`,
        canActivate: [guestGuard],
        loadComponent: () => import('./login/login').then((m) => m.Login),
      },
      {
        path: 'cambio-obligatorio',
        title: `Defina su contraseña · ${APP_NAME}`,
        canActivate: [passwordChangeGuard],
        loadComponent: () =>
          import('./required-password-change/required-password-change').then((m) => m.RequiredPasswordChange),
      },
      {
        path: 'olvido-contrasena',
        title: `¿Olvidó su contraseña? · ${APP_NAME}`,
        canActivate: [guestGuard],
        loadComponent: () => import('./forgot-password/forgot-password').then((m) => m.ForgotPassword),
      },
      {
        path: 'registro',
        title: `Registrarse como estudiante · ${APP_NAME}`,
        canActivate: [guestGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./sign-up/sign-up').then((m) => m.SignUp),
      },
    ],
  },
] satisfies Routes;

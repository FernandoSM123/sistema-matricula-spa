import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/config/material-defaults';
import { authGuard } from '../../core/guards/auth-guard';
import { rolGuard } from '../../core/guards/rol-guard';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes-guard';

const APP_NAME = 'Sistema de Matrícula';

/**
 * Área `cuenta` (§2.4): `V-06` a `V-08`. Se carga en diferido desde `app.routes.ts` con el matcher
 * de sus primeros segmentos, que deben coincidir con las rutas de aquí. Registra las opciones de
 * Material, como cada área (§2.5, §6.1). Cada vista agrega su ruta con su tarea (SPEC-09-acceso).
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
      {
        path: 'mis-datos-contacto',
        title: `Editar mis datos de contacto · ${APP_NAME}`,
        canActivate: [rolGuard('Estudiante')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./contacto-form/contacto-form').then((m) => m.ContactoForm),
      },
    ],
  },
] satisfies Routes;

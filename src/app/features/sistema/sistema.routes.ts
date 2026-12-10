import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/config/material-defaults';

const APP_NAME = 'Sistema de Matrícula';

/**
 * Área `sistema` (§2.4): `V-36` a `V-38`, en `/auditoria` y `/errores`, solo para el administrador.
 * Se carga en diferido desde `app.routes.ts` con el matcher de sus primeros segmentos y
 * `canMatch: [rolGuard('Administrador')]`, así su código no se descarga para los demás roles
 * (§2.5, supuesto 1 de SPEC-16-sistema). Registra las opciones de Material, como cada área (§6.1).
 * Cada vista agrega su ruta con su tarea.
 */
export default [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    children: [
      {
        path: 'auditoria',
        title: `Auditoría · ${APP_NAME}`,
        loadComponent: () => import('./auditoria-list/auditoria-list').then((m) => m.AuditoriaList),
      },
      {
        path: 'errores',
        title: `Errores · ${APP_NAME}`,
        loadComponent: () => import('./error-list/error-list').then((m) => m.ErrorList),
      },
      {
        path: 'errores/:id',
        title: `Detalle de error · ${APP_NAME}`,
        loadComponent: () => import('./error-detail/error-detail').then((m) => m.ErrorDetail),
      },
    ],
  },
] satisfies Routes;

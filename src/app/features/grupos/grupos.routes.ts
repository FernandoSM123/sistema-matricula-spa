import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/config/material-defaults';
import { authGuard } from '../../core/guards/auth-guard';
import { rolGuard } from '../../core/guards/rol-guard';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes-guard';

const APP_NAME = 'Sistema de Matrícula';

/**
 * Área `grupos` (§2.4): `V-28` a `V-30` y `V-39` (`/grupos/cambios-estado`), en `/grupos`. Se carga en diferido desde `app.routes.ts`.
 * El listado y el formulario son del administrador; el detalle (`V-30`) lo abren también el
 * profesor y el estudiante, y la API decide qué grupos ve cada uno (RN-18). Registra las opciones de
 * Material, como cada área (§2.5, §6.1). Cada vista agrega su ruta con su tarea (SPEC-13-grupos).
 */
export default [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: `Grupos · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        loadComponent: () => import('./grupo-list/grupo-list').then((m) => m.GrupoList),
      },
      {
        path: 'nuevo',
        title: `Registrar grupo · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./grupo-form/grupo-form').then((m) => m.GrupoForm),
      },
      {
        // Antes de `:id`, que la tomaría como un id inválido (decisión 1 de SPEC-18-cambios-estado).
        path: 'cambios-estado',
        title: `Cambios de estado · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        loadComponent: () => import('./cambio-estado/cambio-estado').then((m) => m.CambioEstado),
      },
      {
        path: ':id/editar',
        title: `Editar grupo · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./grupo-form/grupo-form').then((m) => m.GrupoForm),
      },
      {
        path: ':id',
        title: `Grupo · ${APP_NAME}`,
        canActivate: [authGuard],
        loadComponent: () => import('./grupo-detail/grupo-detail').then((m) => m.GrupoDetail),
      },
    ],
  },
] satisfies Routes;

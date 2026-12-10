import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/config/material-defaults';
import { rolGuard } from '../../core/guards/rol-guard';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes-guard';

const APP_NAME = 'Sistema de Matrícula';

/**
 * Área `personas` (§2.4): `V-11` a `V-19`, en `/administradores`, `/estudiantes` y `/profesores`,
 * solo para el administrador. Se carga en diferido desde `app.routes.ts` con el matcher de sus
 * primeros segmentos, que deben coincidir con las rutas de aquí. Cada ruta lleva
 * `rolGuard('Administrador')`. Registra las opciones de Material,
 * como cada área (§2.5, §6.1). Cada vista agrega su ruta con su tarea (SPEC-12-personas).
 */
export default [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    children: [
      {
        path: 'administradores',
        title: `Administradores · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        loadComponent: () => import('./administrador-list/administrador-list').then((m) => m.AdministradorList),
      },
      {
        path: 'administradores/nuevo',
        title: `Registrar administrador · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./administrador-form/administrador-form').then((m) => m.AdministradorForm),
      },
      {
        path: 'administradores/:id/editar',
        title: `Editar administrador · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./administrador-form/administrador-form').then((m) => m.AdministradorForm),
      },
      {
        path: 'administradores/:id',
        title: `Detalle de administrador · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        loadComponent: () => import('./administrador-detail/administrador-detail').then((m) => m.AdministradorDetail),
      },
      {
        path: 'estudiantes',
        title: `Estudiantes · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        loadComponent: () => import('./estudiante-list/estudiante-list').then((m) => m.EstudianteList),
      },
      // Antes de `estudiantes/:id`, para que "nuevo" no se lea como un id.
      {
        path: 'estudiantes/nuevo',
        title: `Registrar estudiante · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./estudiante-form/estudiante-form').then((m) => m.EstudianteForm),
      },
      {
        path: 'estudiantes/:id/editar',
        title: `Editar estudiante · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./estudiante-form/estudiante-form').then((m) => m.EstudianteForm),
      },
      {
        path: 'estudiantes/:id',
        title: `Detalle de estudiante · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        loadComponent: () => import('./estudiante-detail/estudiante-detail').then((m) => m.EstudianteDetail),
      },
      {
        path: 'profesores',
        title: `Profesores · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        loadComponent: () => import('./profesor-list/profesor-list').then((m) => m.ProfesorList),
      },
      // Antes de `profesores/:id`, para que "nuevo" no se lea como un id.
      {
        path: 'profesores/nuevo',
        title: `Registrar profesor · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./profesor-form/profesor-form').then((m) => m.ProfesorForm),
      },
      {
        path: 'profesores/:id/editar',
        title: `Editar profesor · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./profesor-form/profesor-form').then((m) => m.ProfesorForm),
      },
      {
        path: 'profesores/:id',
        title: `Detalle de profesor · ${APP_NAME}`,
        canActivate: [rolGuard('Administrador')],
        loadComponent: () => import('./profesor-detail/profesor-detail').then((m) => m.ProfesorDetail),
      },
    ],
  },
] satisfies Routes;
